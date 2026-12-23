import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Controller, Get, Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import { CurrentUser, type AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { getJwtSecret } from '../../auth/strategies/jwt.strategy.js';
import { RoleName } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';

type SocketUser = {
  userId: string;
  role: RoleName;
  fullName: string;
};

@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RealtimeGateway implements OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server?: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const authToken =
        typeof client.handshake.auth?.token === 'string'
          ? client.handshake.auth.token
          : undefined;
      const headerAuth =
        typeof client.handshake.headers?.authorization === 'string'
          ? client.handshake.headers.authorization.replace(/^Bearer\s+/i, '')
          : undefined;
      const token = (authToken || headerAuth || '').trim();
      if (!token) {
        client.disconnect(true);
        return;
      }

      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token, {
        secret: getJwtSecret(),
      });
      if (!payload?.sub) {
        client.disconnect(true);
        return;
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          isActive: true,
          fullName: true,
          role: { select: { name: true } },
        },
      });
      if (!user || !user.isActive) {
        client.disconnect(true);
        return;
      }

      const socketUser: SocketUser = {
        userId: user.id,
        role: user.role.name,
        fullName: user.fullName,
      };
      client.data.user = socketUser;
      await client.join(`user:${user.id}`);
      await client.join(`role:${user.role.name}`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'unknown';
      this.logger.debug(`Rejected unauthenticated socket connection: ${msg}`);
      client.emit('auth:error', {
        code: msg.toLowerCase().includes('expired') ? 'TOKEN_EXPIRED' : 'UNAUTHORIZED',
      });
      client.disconnect(true);
    }
  }

  @SubscribeMessage('table:join')
  async handleJoinTable(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { tableId?: string },
  ) {
    const user = client.data.user as SocketUser | undefined;
    const tableId = typeof body?.tableId === 'string' ? body.tableId.trim() : '';
    if (!user || !tableId) return { joined: false };

    if (user.role === RoleName.CUSTOMER) {
      const ownSession = await this.prisma.diningSession.findFirst({
        where: {
          tableId,
          status: { in: ['OPEN', 'PAYING'] },
          OR: [
            { openedById: user.userId },
            { orders: { some: { customerId: user.userId } } },
          ],
        },
        select: { id: true },
      });
      if (!ownSession) return { joined: false, reason: 'FORBIDDEN' };
    } else if (
      user.role !== RoleName.CHEF &&
      user.role !== RoleName.WAITER &&
      user.role !== RoleName.MANAGER &&
      user.role !== RoleName.CASHIER
    ) {
      return { joined: false, reason: 'FORBIDDEN' };
    }

    await client.join(`table:${tableId}`);
    return { joined: true, tableId };
  }

  @SubscribeMessage('table:leave')
  async handleLeaveTable(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { tableId?: string },
  ) {
    const tableId = typeof body?.tableId === 'string' ? body.tableId.trim() : '';
    if (!tableId) return { left: false };
    await client.leave(`table:${tableId}`);
    return { left: true, tableId };
  }

  private async resolveWaiterRoomsForTable(tableId: string): Promise<string[]> {
    const activeAssignments = await this.prisma.tableWaiterAssignment.findMany({
      where: { tableId, endedAt: null },
      select: { waiterId: true },
    });
    if (activeAssignments.length > 0) {
      return [...new Set(activeAssignments.map((row) => `user:${row.waiterId}`))];
    }
    return [`role:${RoleName.WAITER}`];
  }

  private emitToRooms(rooms: string[], event: string, data: Record<string, unknown>) {
    if (!this.server) return;
    const uniqueRooms = [...new Set(rooms.filter(Boolean))];
    if (uniqueRooms.length === 0) return;
    const envelope = {
      eventId: randomUUID(),
      emittedAt: new Date().toISOString(),
      ...data,
    };
    let chain = this.server.to(uniqueRooms[0]!);
    for (let i = 1; i < uniqueRooms.length; i += 1) {
      chain = chain.to(uniqueRooms[i]!);
    }
    chain.emit(event, envelope);
  }

  async emitOrderCreated(payload: {
    orderId: string;
    orderCode: string;
    sessionId: string;
    tableId: string;
    tableNumber: string;
    customerId?: string | null;
    itemCount: number;
    isAddition?: boolean;
  }) {
    const waiterRooms = await this.resolveWaiterRoomsForTable(payload.tableId);
    const rooms = [
      `role:${RoleName.CHEF}`,
      `role:${RoleName.MANAGER}`,
      `role:${RoleName.CASHIER}`,
      ...waiterRooms,
      `table:${payload.tableId}`,
      ...(payload.customerId ? [`user:${payload.customerId}`] : []),
    ];
    this.emitToRooms(rooms, 'order:new', payload);
    this.emitToRooms([`role:${RoleName.CHEF}`, `role:${RoleName.MANAGER}`], 'kitchen:queue-updated', payload);
  }

  async emitKitchenItemUpdated(payload: {
    orderId: string;
    orderCode: string;
    itemId: string;
    itemStatus: string;
    orderStatus?: string;
    tableId: string;
    tableNumber: string;
    dishName?: string;
    quantity?: number;
    rejectionReason?: string | null;
    customerIds?: string[];
  }) {
    const waiterRooms = await this.resolveWaiterRoomsForTable(payload.tableId);
    const customerRooms = (payload.customerIds ?? []).map((id) => `user:${id}`);
    const rooms = [
      `role:${RoleName.CHEF}`,
      `role:${RoleName.MANAGER}`,
      `role:${RoleName.CASHIER}`,
      ...waiterRooms,
      `table:${payload.tableId}`,
      ...customerRooms,
    ];
    this.emitToRooms(rooms, 'order:item-updated', payload);
    this.emitToRooms([`role:${RoleName.CHEF}`, `role:${RoleName.MANAGER}`], 'kitchen:queue-updated', payload);
    if (payload.itemStatus === 'READY') {
      this.emitToRooms([...waiterRooms, `role:${RoleName.MANAGER}`, `role:${RoleName.CASHIER}`, ...customerRooms], 'order:ready', payload);
    }
    if (payload.itemStatus === 'SERVED') {
      this.emitToRooms([...waiterRooms, `role:${RoleName.MANAGER}`, `role:${RoleName.CASHIER}`, ...customerRooms], 'order:served', payload);
    }
  }

  async emitWaiterAlert(
    event:
      | 'waiter:assistance-requested'
      | 'waiter:payment-requested'
      | 'waiter:assistance-acknowledged',
    payload: {
      alertId: string;
      sessionId: string;
      tableId: string;
      tableNumber: string;
      customerId?: string | null;
      note?: string | null;
      status: string;
    },
  ) {
    const waiterRooms = await this.resolveWaiterRoomsForTable(payload.tableId);
    const rooms = [
      ...waiterRooms,
      `role:${RoleName.MANAGER}`,
      `table:${payload.tableId}`,
      ...(event === 'waiter:payment-requested' || event === 'waiter:assistance-acknowledged'
        ? [`role:${RoleName.CASHIER}`]
        : []),
      ...(payload.customerId ? [`user:${payload.customerId}`] : []),
    ];
    this.emitToRooms(rooms, event, payload);
  }

  emitReservationUpdated(payload: {
    reservationId: string;
    status: string;
    depositStatus: string;
    customerId: string;
    reservationTime?: string;
    partySize?: number;
    tableNumber?: string | null;
    depositAmount?: string;
    hasPreOrder?: boolean;
    rejectionReason?: string | null;
  }) {
    this.emitToRooms(
      [`user:${payload.customerId}`, `role:${RoleName.MANAGER}`, `role:${RoleName.CASHIER}`],
      'reservation:updated',
      payload,
    );
  }

  emitMenuAvailabilityUpdated(payload: {
    menuItemId: string;
    isAvailable: boolean;
    name?: string;
  }) {
    this.emitToRooms(
      [
        `role:${RoleName.CUSTOMER}`,
        `role:${RoleName.CHEF}`,
        `role:${RoleName.WAITER}`,
        `role:${RoleName.MANAGER}`,
      ],
      'menu:availability-updated',
      payload,
    );
  }

  emitTableTopologyUpdated(payload: {
    action: 'MERGED' | 'SPLIT';
    tableIds: string[];
    primaryTableId?: string;
    targetTableId?: string;
    sessionIds: string[];
  }) {
    this.emitToRooms(
      [
        `role:${RoleName.WAITER}`,
        `role:${RoleName.CHEF}`,
        `role:${RoleName.MANAGER}`,
        `role:${RoleName.CASHIER}`,
        ...payload.tableIds.map((id) => `table:${id}`),
      ],
      'tables:updated',
      payload,
    );
    this.emitToRooms([`role:${RoleName.CHEF}`, `role:${RoleName.MANAGER}`], 'kitchen:queue-updated', payload);
  }

  emitBillUpdated(payload: {
    billId: string;
    sessionId: string;
    action: 'CREATED' | 'PAYMENT_RECORDED' | 'SPLIT' | 'PROMOTION_APPLIED' | 'DISCOUNT_APPLIED';
  }) {
    this.emitToRooms(
      [`role:${RoleName.CASHIER}`, `role:${RoleName.MANAGER}`, `role:${RoleName.WAITER}`],
      'bill:updated',
      payload,
    );
  }

  emitBillPaid(payload: {
    billId: string;
    billCode: string;
    sessionId: string;
    tableId: string;
    tableNumber: string;
    finalAmount: string;
    paymentMethod?: string;
    customerIds: string[];
  }) {
    const customerRooms = (payload.customerIds ?? []).map((id) => `user:${id}`);
    this.emitToRooms(
      [
        `role:${RoleName.CASHIER}`,
        `role:${RoleName.MANAGER}`,
        `role:${RoleName.WAITER}`,
        `table:${payload.tableId}`,
        ...customerRooms,
      ],
      'bill:paid',
      payload,
    );
  }

  emitWaiterPreorderDue(payload: {
    reservationId: string;
    guestName: string;
    guestPhone: string;
    partySize: number;
    reservationTime: string;
    tableId: string | null;
    tableNumber: string | null;
    itemCount: number;
    items: Array<{
      menuItemId: string;
      menuItemName: string | null;
      quantity: number;
      unitPrice: string | null;
    }>;
  }) {
    this.emitToRooms(
      [`role:${RoleName.WAITER}`, `role:${RoleName.MANAGER}`],
      'waiter:preorder-due',
      payload,
    );
  }
}

@ApiTags('Notifications')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('api/v1/notifications')
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  async myNotifications(@CurrentUser() user: AuthenticatedUser) {
    if (user.role === RoleName.CUSTOMER) {
      const [reservations, ownOrders] = await Promise.all([
        this.prisma.reservation.findMany({
          where: { customerId: user.userId },
          select: { id: true, diningSession: { select: { id: true } } },
          take: 50,
        }),
        this.prisma.order.findMany({
          where: { customerId: user.userId },
          select: { id: true, sessionId: true },
          take: 50,
        }),
      ]);
      const reservationIds = reservations.map((r) => r.id);
      const orderIds = ownOrders.map((o) => o.id);
      const sessionIds = [
        ...new Set([
          ...ownOrders.map((o) => o.sessionId),
          ...reservations.map((r) => r.diningSession?.id).filter((id): id is string => Boolean(id)),
        ]),
      ];
      const logs = await this.prisma.auditLog.findMany({
        where: {
          OR: [
            ...(reservationIds.length
              ? [
                  {
                    entityName: 'reservations',
                    entityId: { in: reservationIds },
                    action: {
                      in: [
                        'RESERVATION_CONFIRMED',
                        'RESERVATION_REJECTED',
                        'RESERVATION_DEPOSIT_CONFIRMED',
                      ],
                    },
                  },
                ]
              : []),
            ...(sessionIds.length
              ? [
                  {
                    entityName: 'dining_sessions',
                    entityId: { in: sessionIds },
                    action: {
                      in: [
                        'WAITER_CALLED',
                        'WAITER_ALERT_ACKNOWLEDGED',
                        'PAYMENT_CALLED',
                        'CUSTOMER_PAYMENT_NOTIFIED',
                      ],
                    },
                  },
                ]
              : []),
            ...(orderIds.length
              ? [
                  {
                    entityName: 'orders',
                    entityId: { in: orderIds },
                    action: { in: ['CUSTOMER_ORDER_CREATED'] },
                  },
                ]
              : []),
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: { id: true, action: true, entityName: true, entityId: true, newValues: true, createdAt: true },
      });
      return logs;
    }

    const roleActions: Record<string, string[]> = {
      [RoleName.CHEF]: [
        'CUSTOMER_ORDER_CREATED',
        'STAFF_ORDER_CREATED',
        'KITCHEN_PRIORITIZED',
        'KITCHEN_ITEM_WASTE',
      ],
      [RoleName.WAITER]: [
        'WAITER_CALLED',
        'PAYMENT_CALLED',
        'KITCHEN_ITEM_STATUS_CHANGED',
        'RESERVATION_PREORDER_DUE',
      ],
      [RoleName.CASHIER]: ['PAYMENT_CALLED', 'RESERVATION_DEPOSIT_SUBMITTED'],
      [RoleName.MANAGER]: [
        'RESERVATION_CREATED',
        'RESERVATION_DEPOSIT_SUBMITTED',
        'WAITER_CALLED',
        'PAYMENT_CALLED',
      ],
    };

    const actions = roleActions[user.role] ?? [];
    if (!actions.length) return [];

    return this.prisma.auditLog.findMany({
      where: { action: { in: actions } },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: { id: true, action: true, entityName: true, entityId: true, newValues: true, createdAt: true },
    });
  }
}
