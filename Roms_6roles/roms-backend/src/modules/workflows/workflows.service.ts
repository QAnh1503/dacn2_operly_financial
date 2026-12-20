import { consumeRecipe } from '../inventory/consume-recipe.js';
import { assertMoney, assertNumber } from '../numeric.js';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  OrderItemStatus,
  OrderStatus,
  Prisma,
  ReservationStatus,
  RoleName,
} from '../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService, type EmailNotificationResult } from '../mail/mail.service.js';
import { lifecycleTransaction, lockTable } from '../operations/lifecycle-locks.js';
import type {
  CreateReservationDto,
  ReservationAvailabilityQueryDto,
  UpdateKitchenItemStatusDto,
  UpdateReservationStatusDto,
} from './dto/workflows.dto.js';

export const RESERVATION_OPERATING_HOURS = {
  openTime: '08:00',
  closeTime: '22:00',
  openMinutes: 8 * 60,
  closeMinutes: 22 * 60,
  stepMinutes: 15,
  timezone: 'Asia/Ho_Chi_Minh',
} as const;

// Reservations store instants. Interpret offset-free local input in
// Asia/Ho_Chi_Minh (UTC+07), independently of the Node process timezone.
export function reservationInstant(input: string) {
  const local = /^\d{4}-\d\d-\d\d$/.test(input) ? input + 'T00:00:00' : input;
  const date = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(local) ? local : local + '+07:00');
  if (!Number.isFinite(date.getTime())) throw new UnprocessableEntityException('Invalid reservation time');
  return date;
}

export function assertReservationOperatingHours(date: Date) {
  // Convert instant to Vietnam local time (UTC+07) regardless of server TZ.
  const vnTime = new Date(date.getTime() + 7 * 3600_000);
  const minutes = vnTime.getUTCHours() * 60 + vnTime.getUTCMinutes();
  const seconds = vnTime.getUTCSeconds();
  const ms = vnTime.getUTCMilliseconds();
  if (
    minutes < RESERVATION_OPERATING_HOURS.openMinutes ||
    minutes > RESERVATION_OPERATING_HOURS.closeMinutes
  ) {
    throw new UnprocessableEntityException(
      `Reservation time must be between ${RESERVATION_OPERATING_HOURS.openTime} and ${RESERVATION_OPERATING_HOURS.closeTime} (${RESERVATION_OPERATING_HOURS.timezone})`,
    );
  }
  if (minutes % RESERVATION_OPERATING_HOURS.stepMinutes !== 0 || seconds !== 0 || ms !== 0) {
    throw new UnprocessableEntityException(
      `Reservation time must follow ${RESERVATION_OPERATING_HOURS.stepMinutes}-minute intervals`,
    );
  }
}

export const RESERVATION_DEPOSIT_THRESHOLD_USD = new Prisma.Decimal(50);
export const RESERVATION_DEPOSIT_RATE = new Prisma.Decimal('0.30');

export function requiredDeposit(total: Prisma.Decimal) {
  if (total.lt(0) || !total.isFinite()) throw new UnprocessableEntityException('Invalid pre-order amount');
  const amount = total.gt(RESERVATION_DEPOSIT_THRESHOLD_USD)
    ? total.mul(RESERVATION_DEPOSIT_RATE).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
    : new Prisma.Decimal(0);
  if (amount.decimalPlaces() > 2 || amount.gt('9999999999.99')) {
    throw new UnprocessableEntityException('Exact deposit cannot be represented');
  }
  return amount;
}

function depositReview(status: string) {
  if (status === 'PAID') return 'UNLINKED_PAID';
  if (status === 'REFUNDED') return 'UNLINKED_REFUND';
  return null;
}

type PreOrderAuditLine = {
  menuItemId: string;
  menuItemName?: string;
  quantity: number;
  unitPrice: string;
};

function reservationPreOrderDetails(value: Prisma.JsonValue | null) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { lines: [] as PreOrderAuditLine[], total: '0.00' };
  }
  const fields = value as Prisma.JsonObject;
  const lines = Array.isArray(fields.preOrderItems)
    ? fields.preOrderItems.flatMap((value): PreOrderAuditLine[] => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
        const line = value as Prisma.JsonObject;
        if (typeof line.menuItemId !== 'string' ||
            typeof line.quantity !== 'number' ||
            typeof line.unitPrice !== 'string') return [];
        return [{
          menuItemId: line.menuItemId,
          ...(typeof line.menuItemName === 'string' ? { menuItemName: line.menuItemName } : {}),
          quantity: line.quantity,
          unitPrice: line.unitPrice,
        }];
      })
    : [];
  return {
    lines,
    total: typeof fields.preOrderTotal === 'string' ? fields.preOrderTotal : '0.00',
  };
}

@Injectable()
export class WorkflowsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly mailService?: MailService,
  ) {}

  async getKitchenQueue(user: AuthenticatedUser) {
    this.assertKitchenRole(user);
    const queue = await this.prisma.order.findMany({
      where: {
        status: { in: [OrderStatus.CREATED, OrderStatus.CONFIRMED, OrderStatus.IN_PROGRESS] },
        orderItems: {
          some: {
            itemStatus: { in: [OrderItemStatus.PENDING, OrderItemStatus.COOKING, OrderItemStatus.READY] },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        orderCode: true,
        status: true,
        createdAt: true,
        session: { select: { sessionCode: true, table: { select: { tableNumber: true } } } },
        orderItems: {
          where: {
            itemStatus: { in: [OrderItemStatus.PENDING, OrderItemStatus.COOKING, OrderItemStatus.READY] },
          },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            quantity: true,
            notes: true,
            itemStatus: true,
            menuItem: { select: { name: true } },
          },
        },
      },
    });
    const ids = queue.flatMap(order => order.orderItems.map(line => line.id));
    const flags = await this.prisma.auditLog.findMany({
      where: { entityName: 'order_items', action: 'KITCHEN_PRIORITIZED', entityId: { in: ids } },
      select: { entityId: true },
    });
    const urgent = new Set(flags.map(f => f.entityId));
    const first = (a: { priority: boolean }, b: { priority: boolean }) => Number(b.priority) - Number(a.priority);
    return queue.map(order => {
      const orderItems = order.orderItems.map(line => ({ ...line, priority: urgent.has(line.id) })).sort(first);
      return { ...order, orderItems, priority: orderItems.some(line => line.priority) };
    }).sort(first);
  }

  async prioritize(id: string, actor: AuthenticatedUser) {
    this.assertKitchenRole(actor);
    return this.prisma.$transaction(async tx => {
      const item = await tx.orderItem.findUnique({ where: { id }, select: { orderId: true } });
      if (!item) throw new NotFoundException('Order item not found');
      await tx.$queryRaw(Prisma.sql`SELECT id FROM orders WHERE id=${item.orderId}::uuid FOR UPDATE`);
      const eligible = await tx.orderItem.findFirst({ where: { id, orderId: item.orderId,
        itemStatus: { in: ['PENDING','COOKING'] },
        order: { status: { in: ['CREATED','CONFIRMED','IN_PROGRESS'] }, session: { status: 'OPEN' } } } });
      if (!eligible) throw new ConflictException('Preparation no longer eligible for priority');
      const where = { action: 'KITCHEN_PRIORITIZED', entityName: 'order_items', entityId: id };
      if (!await tx.auditLog.findFirst({ where, select: { id: true } })) {
        await tx.auditLog.create({ data: { ...where, userId: actor.userId, newValues: { orderId: item.orderId } } });
      }
      return { id, priority: true };
    });
  }

  async updateKitchenItem(
    id: string,
    dto: UpdateKitchenItemStatusDto,
    user: AuthenticatedUser,
  ) {
    this.assertKitchenRole(user);
    const rejection = dto.status === OrderItemStatus.REJECTED;
    if (rejection ? !dto.rejectionReason?.trim() :
      (dto.rejectionReason != null || (dto.status !== 'COOKING' && dto.status !== 'READY'))) {
      throw new UnprocessableEntityException('Use a supported kitchen transition and give a reason only for rejection');
    }
    return this.prisma.$transaction(async (tx) => {
      // This lookup locates the parent only; state is read again after its lock.
      const parent = await tx.orderItem.findUnique({ where: { id }, select: { orderId: true } });
      if (!parent) throw new NotFoundException('Order item not found');
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${parent.orderId}::uuid FOR UPDATE`);
      const order = await tx.order.findUnique({ where: { id: parent.orderId }, select: { id: true, status: true } });
      if (!order) throw new NotFoundException('Order not found');
      if (order.status !== OrderStatus.CREATED && order.status !== OrderStatus.CONFIRMED && order.status !== OrderStatus.IN_PROGRESS) {
        throw new ConflictException('Order is not eligible for kitchen preparation');
      }
      const item = await tx.orderItem.findUnique({
        where: { id },
        select: { id: true, orderId: true, itemStatus: true, menuItemId: true, quantity: true },
      });
      if (!item) throw new NotFoundException('Order item not found');
      if (item.orderId !== order.id) throw new ConflictException('Order item changed; reload the kitchen queue');
      if (rejection) {
        if (item.itemStatus !== 'PENDING') throw new ConflictException('Only a pending line can be rejected');
        const rejectionReason = dto.rejectionReason!.trim();
        const changed = await tx.orderItem.updateMany({
          where: { id, orderId: order.id, itemStatus: 'PENDING' }, data: { itemStatus: 'REJECTED', rejectionReason },
        });
        if (!changed.count) throw new ConflictException('Order item changed');
        const lines = await tx.orderItem.findMany({ where: { orderId: order.id, itemStatus: { not: 'REJECTED' } },
          select: { unitPrice: true, quantity: true, itemStatus: true } });
        const totalAmount = lines.reduce((sum, line) => sum.plus(line.unitPrice.mul(line.quantity)), new Prisma.Decimal(0));
        const status = !lines.length ? 'CANCELLED' : lines.every(line => line.itemStatus === 'SERVED') ? 'SERVED' : order.status;
        await tx.order.update({ where: { id: order.id }, data: { status, totalAmount } });
        await tx.auditLog.create({ data: { action: 'KITCHEN_ITEM_STATUS_CHANGED', userId: user.userId,
          entityName: 'order_items', entityId: id, oldValues: { status: item.itemStatus, orderStatus: order.status },
          newValues: { role: user.role, orderId: order.id, status: 'REJECTED', rejectionReason, orderStatus: status, total: totalAmount.toString() } } });
        return { id, orderId: order.id, quantity: item.quantity, itemStatus: dto.status, rejectionReason, orderStatus: status };
      }
      const nextAllowed =
        (item.itemStatus === OrderItemStatus.PENDING && dto.status === OrderItemStatus.COOKING) ||
        (item.itemStatus === OrderItemStatus.COOKING && dto.status === OrderItemStatus.READY);
      if (!nextAllowed) throw new ConflictException('Illegal kitchen item status transition');

      // Reject a failed parent transition before mutating the item. Both roll back together.
      if (order.status === OrderStatus.CREATED || order.status === OrderStatus.CONFIRMED) {
        const transitioned = await tx.order.updateMany({
          where: { id: order.id, status: order.status },
          data: { status: OrderStatus.IN_PROGRESS },
        });
        if (transitioned.count !== 1) throw new ConflictException('Order state changed; reload the kitchen queue');
      }
      const result = await tx.orderItem.updateMany({
        where: { id, itemStatus: item.itemStatus },
        data: { itemStatus: dto.status },
      });
      if (result.count !== 1) throw new ConflictException('Order item changed; reload the kitchen queue');

      if (dto.status === OrderItemStatus.COOKING) await consumeRecipe(tx, item, user.userId);
      const updated = await tx.orderItem.findUniqueOrThrow({
        where: { id },
        select: { id: true, orderId: true, quantity: true, itemStatus: true, updatedAt: true },
      });
      await tx.auditLog.create({ data: { userId: user.userId, action: 'KITCHEN_ITEM_STATUS_CHANGED', entityName: 'order_items', entityId: id, oldValues: { status: item.itemStatus }, newValues: { status: updated.itemStatus, orderId: item.orderId } } });
      return updated;
    });
  }

  getReservationOperatingHours() {
    return { ...RESERVATION_OPERATING_HOURS };
  }

  async getReservationAvailability(query: ReservationAvailabilityQueryDto) {
    assertNumber(query.partySize, 1, 50);
    const date = reservationInstant(query.reservationTime);
    const exactTimeConflicts = await this.prisma.reservation.findMany({
      where: {
        reservationTime: date,
        status: { in: [ReservationStatus.PENDING, ReservationStatus.CONFIRMED] },
        tableId: { not: null },
      },
      select: { tableId: true },
    });
    const occupied = new Set(exactTimeConflicts.flatMap((reservation) => reservation.tableId ?? []));
    const tables = await this.prisma.table.findMany({
      where: { capacity: { gte: query.partySize }, status: 'AVAILABLE',
        diningSessions: { none: { status: { in: ['OPEN', 'PAYING'] } } } },
      orderBy: [{ capacity: 'asc' }, { tableNumber: 'asc' }],
      select: { id: true, tableNumber: true, capacity: true },
    });
    return {
      reservationTime: date.toISOString(),
      partySize: query.partySize,
      availabilityIsProvisional: true,
      tables: tables.filter((table) => !occupied.has(table.id)),
    };
  }

  async createReservation(dto: CreateReservationDto, user: AuthenticatedUser) {
    if (user.role !== RoleName.CUSTOMER) {
      throw new ForbiddenException('Only Customers may create their own reservations');
    }
    assertNumber(dto.partySize, 1, 50);
    const reservationTime = reservationInstant(dto.reservationTime);
    if (reservationTime.getTime() <= Date.now()) {
      throw new UnprocessableEntityException('Reservation time must be in the future');
    }
    assertReservationOperatingHours(reservationTime);
    const customer = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: { isActive: true, fullName: true, phone: true, email: true },
    });
    if (!customer?.isActive) throw new ForbiddenException('Active Customer account is required');
    const created = await this.prisma.$transaction(async (tx) => {
      const items = dto.preOrderItems ?? [];
      const ids = items.map(i => i.menuItemId.toLowerCase());
      const menu = ids.length ? await tx.menuItem.findMany({
        where: { id: { in: ids }, isAvailable: true, category: { isActive: true } }, select: { id: true, name: true, price: true },
      }) : [];
      const prices = new Map(menu.map(item => [item.id, item]));
      let total = new Prisma.Decimal(0);
      const lines = items.map(line => {
        assertNumber(line.quantity, 1, 2147483647);
        const menuItem = prices.get(line.menuItemId.toLowerCase());
        if (!menuItem || menuItem.price.lt(0) || !Number.isSafeInteger(line.quantity) || line.quantity < 1) {
          throw new UnprocessableEntityException('Invalid or unavailable pre-order item');
        }
        const price = menuItem.price;
        assertMoney(price);
        total = total.plus(price.mul(line.quantity));
        return {
          menuItemId: line.menuItemId,
          menuItemName: menuItem.name,
          quantity: line.quantity,
          unitPrice: price.toFixed(2),
        };
      });
      assertMoney(total);
      const depositAmount = requiredDeposit(total);
      const remainingAmount = Prisma.Decimal.max(0, total.minus(depositAmount));
      const reservation = await tx.reservation.create({
        data: {
          customerId: user.userId,
          depositAmount,
          guestName: customer.fullName,
          guestPhone: customer.phone,
          partySize: dto.partySize,
          reservationTime,
          specialRequest: dto.specialRequest,
          status: ReservationStatus.PENDING,
        },
        select: {
          id: true,
          guestName: true,
          partySize: true,
          reservationTime: true,
          specialRequest: true,
          depositAmount: true,
          depositStatus: true,
          status: true,
          createdAt: true,
        },
      });
      await tx.auditLog.create({ data: { userId: user.userId, action: 'RESERVATION_CREATED', entityName: 'reservations', entityId: reservation.id, newValues: {
        partySize: reservation.partySize, reservationTime: reservation.reservationTime.toISOString(), status: reservation.status,
        preOrderItems: lines, preOrderTotal: total.toFixed(2), requiredDeposit: depositAmount.toFixed(2),
      } } });
      return {
        ...reservation,
        preOrderTotal: total.toFixed(2),
        remainingAmount: remainingAmount.toFixed(2),
        lines,
        depositAmountFormatted: depositAmount.toFixed(2),
        reservationItems: lines.map(line => ({
          reservationId: reservation.id,
          menuItemId: line.menuItemId,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          menuItem: { id: line.menuItemId, name: line.menuItemName, price: line.unitPrice },
        })),
      };
    });

    let emailNotification: EmailNotificationResult | undefined;
    if (this.mailService) {
      try {
        emailNotification = await this.mailService.sendReservationConfirmation({
          recipientEmail: customer.email ?? null,
          customerName: created.guestName,
          reservationId: created.id,
          partySize: created.partySize,
          reservationTime: created.reservationTime,
          specialRequest: created.specialRequest,
          items: created.lines,
          preOrderTotal: created.preOrderTotal,
          depositAmount: created.depositAmountFormatted,
          depositStatus: created.depositStatus,
        });
      } catch (error) {
        emailNotification = {
          status: 'FAILED',
          sent: false,
          recipient: customer.email ?? null,
          reason: error instanceof Error ? error.message : 'Email delivery failed',
        };
      }
    }

    const { lines: _lines, depositAmountFormatted: _dep, ...response } = created;
    return emailNotification ? { ...response, emailNotification } : response;
  }

  async getReservation(id: string, user: AuthenticatedUser) {
    const where: Prisma.ReservationWhereInput = {
      id,
      ...(user.role === RoleName.CUSTOMER ? { customerId: user.userId } : {}),
      ...(user.role === RoleName.WAITER ? {
        table: { waiterAssignments: { some: { waiterId: user.userId, endedAt: null } } },
      } : {}),
    };
    const row = await this.prisma.reservation.findFirst({
      where,
      select: {
        id: true,
        customerId: true,
        guestName: true,
        guestPhone: true,
        partySize: true,
        reservationTime: true,
        specialRequest: true,
        tableId: true,
        status: true,
        depositAmount: true,
        depositStatus: true,
        createdAt: true,
      },
    });
    if (!row) throw new NotFoundException('Reservation not found');
    const [reservation] = await this.attachReservationPreOrders([row]);
    return user.role === RoleName.MANAGER
      ? { ...reservation, depositReview: depositReview(reservation.depositStatus) }
      : reservation;
  }

  private async attachReservationPreOrders<T extends { id: string }>(rows: T[]) {
    if (!rows.length) return [];
    const reservationIds = rows.map(row => row.id).filter(Boolean);
    if (!reservationIds.length) return rows;
    const events = await this.prisma.auditLog.findMany({
      where: { entityName: 'reservations', entityId: { in: reservationIds }, action: 'RESERVATION_CREATED' },
      select: { entityId: true, newValues: true },
    });
    const detailByReservation = new Map(events.map(event => [event.entityId, reservationPreOrderDetails(event.newValues)]));
    const menuIds = [...new Set([...detailByReservation.values()].flatMap(detail => detail.lines.map(line => line.menuItemId)))];
    const menuItems = menuIds.length ? await this.prisma.menuItem.findMany({
      where: { id: { in: menuIds } },
      select: { id: true, name: true, price: true, imageUrl: true, description: true },
    }) : [];
    const menuById = new Map(menuItems.map(item => [item.id, item]));
    return rows.map(row => {
      const details = detailByReservation.get(row.id);
      if (!details) return row;
      return {
        ...row,
        preOrderTotal: details.total,
        remainingAmount: Prisma.Decimal.max(
          0,
          new Prisma.Decimal(details.total).minus(
            new Prisma.Decimal((row as { depositAmount?: Prisma.Decimal | string | number }).depositAmount ?? 0),
          ),
        ).toFixed(2),
        reservationItems: details.lines.map(line => {
          const menuItem = menuById.get(line.menuItemId);
          return {
            reservationId: row.id,
            menuItemId: line.menuItemId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            menuItem: {
              id: line.menuItemId,
              name: line.menuItemName ?? menuItem?.name ?? 'Unavailable item',
              price: line.unitPrice,
              imageUrl: menuItem?.imageUrl ?? null,
              description: menuItem?.description ?? null,
            },
          };
        }),
      };
    });
  }

  async listReservations(user: AuthenticatedUser) {
    const rows = await this.prisma.reservation.findMany({
      where:
        user.role === RoleName.CUSTOMER
          ? { customerId: user.userId }
          : user.role === RoleName.WAITER
            ? {
                table: {
                  waiterAssignments: { some: { waiterId: user.userId, endedAt: null } },
                },
              }
            : {},
      orderBy: { reservationTime: 'asc' },
      select: {
        id: true,
        customerId: true,
        guestName: true,
        guestPhone: true,
        partySize: true,
        reservationTime: true,
        specialRequest: true,
        tableId: true,
        status: true,
        depositAmount: true,
        depositStatus: true,
        createdAt: true,
      },
    });
    const reservations = await this.attachReservationPreOrders(rows);
    if (user.role !== RoleName.MANAGER) return reservations;
    // All persisted payments currently have a mandatory bill owner.
    return reservations.map(row => ({ ...row, depositReview: depositReview(row.depositStatus) }));
  }

  async cancelReservation(id: string, user: AuthenticatedUser) {
    if (user.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access required');
    return lifecycleTransaction(this.prisma, async tx => {
      const customerId = user.userId;
      const [owned] = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT id FROM reservations WHERE id=${id}::uuid AND customer_id=${customerId}::uuid FOR UPDATE`);
      if (!owned) throw new NotFoundException('Reservation not found');
      const row = await tx.reservation.findUnique({ where: { id: owned.id },
        select: { id: true, customerId: true, status: true, reservationTime: true, tableId: true,
          diningSession: { select: { id: true } }, depositAmount: true, depositStatus: true } });
      if (!row || row.customerId !== customerId) throw new NotFoundException('Reservation not found');
      const audit = { entityName: 'reservations', entityId: row.id, userId: customerId, action: 'RESERVATION_CANCELLED' };
      if (row.status === 'CANCELLED' && await tx.auditLog.findFirst({ where: audit, select: { id: true } })) {
        return { id: row.id, status: row.status };
      }
      // Read the clock after acquiring the lock, including on a retry. The
      // elapsed interval is independent of locale and crosses midnight safely.
      const earliest = new Date(Date.now() + 5 * 3600000);
      if (row.status !== 'PENDING' || row.diningSession || row.tableId || row.reservationTime < earliest) {
        throw new ConflictException('Requires a pending unallocated booking at least five hours away');
      }
      const changed = await tx.reservation.updateMany({
        where: { id: row.id, customerId, status: 'PENDING', tableId: null, diningSession: null,
          reservationTime: { equals: row.reservationTime, gte: earliest } }, data: { status: 'CANCELLED' },
      });
      if (changed.count !== 1) throw new ConflictException('Reservation changed');
      // Deposit fields are historical evidence, never proof of a refund or forfeiture.
      await tx.auditLog.create({ data: { ...audit, oldValues: { status: row.status },
        newValues: { status: 'CANCELLED', reservationTime: row.reservationTime.toISOString(),
          depositReview: depositReview(row.depositStatus), recordedDepositAmount: row.depositAmount.toFixed(2), recordedDepositStatus: row.depositStatus } } });
      return { id: row.id, status: ReservationStatus.CANCELLED };
    });
  }

  async allocateTable(id: string, tableId: string, actor: AuthenticatedUser) {
    if (actor.role !== 'MANAGER') throw new ForbiddenException('Manager required');
    return lifecycleTransaction(this.prisma, async tx => {
      // Same ordering as opening a session. The row locks protect both competing
      // bookings for one table and competing tables for one booking.
      await lockTable(tx, tableId);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM reservations WHERE id=${id}::uuid FOR UPDATE`);
      const row = await tx.reservation.findUnique({ where: { id }, select: { id: true, tableId: true,
        reservationTime: true, partySize: true, status: true, diningSession: { select: { id: true } } } });
      if (!row) throw new NotFoundException('Reservation not found');
      if (row.status !== 'CONFIRMED' || row.diningSession || row.reservationTime.getTime() <= Date.now()) {
        throw new ConflictException('An unseated future confirmed reservation is required');
      }
      const table = await tx.table.findUnique({ where: { id: tableId },
        select: { id: true, capacity: true, status: true, diningSessions: {
          where: { status: { in: ['OPEN','PAYING'] } }, select: { id: true }, take: 1 } } });
      if (!table) throw new NotFoundException('Table not found');
      if (table.capacity < row.partySize || table.status !== 'AVAILABLE' || table.diningSessions.length) {
        throw new ConflictException('Table unavailable or insufficient capacity');
      }
      if (row.tableId === table.id) return { id: row.id, tableId: table.id };
      if (row.tableId || await tx.reservation.findFirst({ where: { tableId: table.id,
        reservationTime: row.reservationTime, status: { in: ['PENDING','CONFIRMED'] } }, select: { id: true } })) {
        throw new ConflictException('Reservation or table already allocated for this start');
      }
      const changed = await tx.reservation.updateMany({
        where: { id, status: 'CONFIRMED', tableId: null, diningSession: null }, data: { tableId: table.id },
      });
      if (changed.count !== 1) throw new ConflictException('Reservation changed');
      await tx.auditLog.create({ data: { userId: actor.userId, action: 'RESERVATION_TABLE_ALLOCATED',
        entityName: 'reservations', entityId: row.id,
        newValues: { tableId: table.id, reservationTime: row.reservationTime.toISOString() } } });
      return { id: row.id, tableId: table.id };
    });
  }

  async confirmReservation(id: string, dto: UpdateReservationStatusDto, user: AuthenticatedUser) {
    if (dto.status !== ReservationStatus.CONFIRMED) {
      throw new UnprocessableEntityException('Only reservation confirmation is enabled');
    }
    return lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const current = await tx.reservation.findUnique({ where: { id }, select: { id: true, status: true } });
      if (!current) throw new NotFoundException('Reservation not found');
      if (current.status !== ReservationStatus.PENDING) throw new ConflictException('Only pending reservations may be confirmed');
      const result = await tx.reservation.updateMany({ where: { id, status: ReservationStatus.PENDING }, data: { status: ReservationStatus.CONFIRMED } });
      if (result.count !== 1) throw new ConflictException('Reservation changed; reload and retry');
      const reservation = await tx.reservation.findUniqueOrThrow({
        where: { id },
        select: { id: true, customerId: true, partySize: true, reservationTime: true, status: true, tableId: true },
      });
      await tx.auditLog.create({ data: { userId: user.userId, action: 'RESERVATION_CONFIRMED', entityName: 'reservations', entityId: id, oldValues: { status: current.status }, newValues: { status: reservation.status } } });
      return reservation;
    });
  }

  private assertKitchenRole(user: AuthenticatedUser) {
    if (user.role !== RoleName.MANAGER && user.role !== RoleName.CHEF) {
      throw new ForbiddenException('Kitchen access is restricted to Chef and authorized management');
    }
  }
}
