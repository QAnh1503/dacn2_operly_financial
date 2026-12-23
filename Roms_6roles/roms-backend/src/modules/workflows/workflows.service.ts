import { consumeRecipe } from '../inventory/consume-recipe.js';
import { assertMoney, assertNumber, MAX_STOCK } from '../numeric.js';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  DepositStatus,
  OrderItemStatus,
  OrderStatus,
  Prisma,
  ReservationStatus,
  RoleName,
  StockMovementType,
} from '../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService, type EmailNotificationResult } from '../mail/mail.service.js';
import { lifecycleTransaction, lockTable } from '../operations/lifecycle-locks.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import type {
  ConfirmReservationDepositDto,
  CreateReservationDto,
  RecordKitchenWasteDto,
  RejectReservationDto,
  ReservationAvailabilityQueryDto,
  SubmitReservationDepositTransferDto,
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
    @Optional() private readonly realtime?: RealtimeGateway,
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
        session: {
          select: {
            id: true,
            sessionCode: true,
            customerCount: true,
            table: { select: { id: true, tableNumber: true, floor: true } },
          },
        },
        orderItems: {
          where: {
            itemStatus: { in: [OrderItemStatus.PENDING, OrderItemStatus.COOKING, OrderItemStatus.READY] },
          },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            menuItemId: true,
            quantity: true,
            notes: true,
            itemStatus: true,
            rejectionReason: true,
            createdAt: true,
            menuItem: {
              select: {
                id: true,
                name: true,
                category: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });
    const ids = queue.flatMap(order => order.orderItems.map(line => line.id));
    const [priorityLogs, wasteLogs] = ids.length
      ? await Promise.all([
          this.prisma.auditLog.findMany({
            where: {
              entityName: 'order_items',
              action: { in: ['KITCHEN_PRIORITIZED', 'KITCHEN_UNPRIORITIZED'] },
              entityId: { in: ids },
            },
            orderBy: { createdAt: 'asc' },
            select: { entityId: true, action: true },
          }),
          this.prisma.auditLog.findMany({
            where: { entityName: 'order_items', action: 'KITCHEN_ITEM_WASTE', entityId: { in: ids } },
            orderBy: { createdAt: 'desc' },
            select: { entityId: true, newValues: true },
          }),
        ])
      : [[], []];
    const urgent = new Set<string>();
    for (const log of priorityLogs) {
      if (!log.entityId) continue;
      if (log.action === 'KITCHEN_PRIORITIZED') urgent.add(log.entityId);
      else urgent.delete(log.entityId);
    }
    const wasteByItem = new Map<string, string>();
    for (const w of wasteLogs) {
      if (w.entityId && !wasteByItem.has(w.entityId)) {
        const val = (w.newValues ?? {}) as Prisma.JsonObject;
        wasteByItem.set(w.entityId, typeof val.reason === 'string' ? val.reason : 'Đã báo hao hụt');
      }
    }
    const first = (a: { priority: boolean }, b: { priority: boolean }) => Number(b.priority) - Number(a.priority);
    return queue.map(order => {
      const orderItems = order.orderItems
        .map(line => ({
          ...line,
          priority: urgent.has(line.id),
          wasteReported: wasteByItem.has(line.id),
          wasteReason: wasteByItem.get(line.id) ?? null,
        }))
        .sort(first);
      return { ...order, orderItems, priority: orderItems.some(line => line.priority) };
    }).sort(first);
  }

  async prioritize(id: string, actor: AuthenticatedUser, toggle = false) {
    this.assertKitchenRole(actor);
    const result = await this.prisma.$transaction(async tx => {
      const item = await tx.orderItem.findUnique({
        where: { id },
        select: {
          orderId: true,
          itemStatus: true,
          quantity: true,
          menuItem: { select: { name: true } },
          order: {
            select: {
              orderCode: true,
              status: true,
              customerId: true,
              session: { select: { tableId: true, table: { select: { tableNumber: true } } } },
            },
          },
        },
      });
      if (!item) throw new NotFoundException('Order item not found');
      await tx.$queryRaw(Prisma.sql`SELECT id FROM orders WHERE id=${item.orderId}::uuid FOR UPDATE`);
      const eligible = await tx.orderItem.findFirst({ where: { id, orderId: item.orderId,
        itemStatus: { in: ['PENDING','COOKING'] },
        order: { status: { in: ['CREATED','CONFIRMED','IN_PROGRESS'] }, session: { status: 'OPEN' } } } });
      if (!eligible) throw new ConflictException('Preparation no longer eligible for priority');
      const latest = await tx.auditLog.findFirst({
        where: {
          entityName: 'order_items',
          entityId: id,
          action: { in: ['KITCHEN_PRIORITIZED', 'KITCHEN_UNPRIORITIZED'] },
        },
        orderBy: { createdAt: 'desc' },
        select: { action: true },
      });
      const currentlyPrioritized = latest?.action === 'KITCHEN_PRIORITIZED';
      if (toggle && currentlyPrioritized) {
        await tx.auditLog.create({
          data: {
            action: 'KITCHEN_UNPRIORITIZED',
            entityName: 'order_items',
            entityId: id,
            userId: actor.userId,
            newValues: { orderId: item.orderId },
          },
        });
        return {
          id,
          priority: false,
          changed: true,
          item,
        };
      }
      if (!currentlyPrioritized) {
        await tx.auditLog.create({
          data: {
            action: 'KITCHEN_PRIORITIZED',
            entityName: 'order_items',
            entityId: id,
            userId: actor.userId,
            newValues: { orderId: item.orderId },
          },
        });
      }
      return {
        id,
        priority: true,
        changed: !currentlyPrioritized,
        item,
      };
    });
    if (result.changed) {
      this.realtime?.emitKitchenItemUpdated({
        orderId: result.item.orderId,
        orderCode: result.item.order.orderCode,
        itemId: id,
        itemStatus: result.item.itemStatus,
        orderStatus: result.item.order.status,
        tableId: result.item.order.session.tableId,
        tableNumber: result.item.order.session.table.tableNumber,
        dishName: result.item.menuItem.name,
        quantity: result.item.quantity,
        customerIds: result.item.order.customerId ? [result.item.order.customerId] : [],
      });
    }
    return { id: result.id, priority: result.priority };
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
    const outcome = await this.prisma.$transaction(async (tx) => {
      // This lookup locates the parent only; state is read again after its lock.
      const parent = await tx.orderItem.findUnique({ where: { id }, select: { orderId: true } });
      if (!parent) throw new NotFoundException('Order item not found');
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${parent.orderId}::uuid FOR UPDATE`);
      const order = await tx.order.findUnique({
        where: { id: parent.orderId },
        select: {
          id: true,
          orderCode: true,
          status: true,
          customerId: true,
          session: { select: { tableId: true, table: { select: { tableNumber: true } } } },
        },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (order.status !== OrderStatus.CREATED && order.status !== OrderStatus.CONFIRMED && order.status !== OrderStatus.IN_PROGRESS) {
        throw new ConflictException('Order is not eligible for kitchen preparation');
      }
      const item = await tx.orderItem.findUnique({
        where: { id },
        select: { id: true, orderId: true, itemStatus: true, menuItemId: true, quantity: true, menuItem: { select: { name: true } } },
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
        return {
          response: { id, orderId: order.id, quantity: item.quantity, itemStatus: dto.status, rejectionReason, orderStatus: status },
          event: {
            orderId: order.id,
            orderCode: order.orderCode ?? '',
            itemId: id,
            itemStatus: dto.status,
            orderStatus: status,
            tableId: order.session?.tableId ?? '',
            tableNumber: order.session?.table?.tableNumber ?? '',
            dishName: item.menuItem?.name ?? '',
            quantity: item.quantity,
            rejectionReason,
            customerIds: order.customerId ? [order.customerId] : [],
          },
        };
      }
      const nextAllowed =
        (item.itemStatus === OrderItemStatus.PENDING && dto.status === OrderItemStatus.COOKING) ||
        (item.itemStatus === OrderItemStatus.COOKING && dto.status === OrderItemStatus.READY);
      if (!nextAllowed) throw new ConflictException('Illegal kitchen item status transition');

      // Reject a failed parent transition before mutating the item. Both roll back together.
      let orderStatus = order.status;
      if (order.status === OrderStatus.CREATED || order.status === OrderStatus.CONFIRMED) {
        const transitioned = await tx.order.updateMany({
          where: { id: order.id, status: order.status },
          data: { status: OrderStatus.IN_PROGRESS },
        });
        if (transitioned.count !== 1) throw new ConflictException('Order state changed; reload the kitchen queue');
        orderStatus = OrderStatus.IN_PROGRESS;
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
      return {
        response: updated,
        event: {
          orderId: order.id,
          orderCode: order.orderCode ?? '',
          itemId: id,
          itemStatus: updated.itemStatus,
          orderStatus,
          tableId: order.session?.tableId ?? '',
          tableNumber: order.session?.table?.tableNumber ?? '',
          dishName: item.menuItem?.name ?? '',
          quantity: item.quantity,
          customerIds: order.customerId ? [order.customerId] : [],
        },
      };
    });
    this.realtime?.emitKitchenItemUpdated(outcome.event);
    return outcome.response;
  }

  async cookAllOrderItems(orderId: string, user: AuthenticatedUser) {
    this.assertKitchenRole(user);
    const outcome = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${orderId}::uuid FOR UPDATE`);
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          orderCode: true,
          status: true,
          customerId: true,
          session: { select: { tableId: true, table: { select: { tableNumber: true } } } },
          orderItems: {
            where: { itemStatus: OrderItemStatus.PENDING },
            select: { id: true, menuItemId: true, quantity: true, menuItem: { select: { name: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (order.status !== OrderStatus.CREATED && order.status !== OrderStatus.CONFIRMED && order.status !== OrderStatus.IN_PROGRESS) {
        throw new ConflictException('Order is not eligible for kitchen preparation');
      }
      if (!order.orderItems.length) {
        return { orderId, updatedCount: 0, updatedItemIds: [], events: [] };
      }
      if (order.status === OrderStatus.CREATED || order.status === OrderStatus.CONFIRMED) {
        await tx.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.IN_PROGRESS },
        });
      }
      const updatedItemIds: string[] = [];
      const events: Array<Parameters<RealtimeGateway['emitKitchenItemUpdated']>[0]> = [];
      for (const item of order.orderItems) {
        const res = await tx.orderItem.updateMany({
          where: { id: item.id, itemStatus: OrderItemStatus.PENDING },
          data: { itemStatus: OrderItemStatus.COOKING },
        });
        if (res.count !== 1) throw new ConflictException('Order item changed; reload the kitchen queue');
        await consumeRecipe(tx, item, user.userId);
        await tx.auditLog.create({
          data: {
            userId: user.userId,
            action: 'KITCHEN_ITEM_STATUS_CHANGED',
            entityName: 'order_items',
            entityId: item.id,
            oldValues: { status: OrderItemStatus.PENDING },
            newValues: { status: OrderItemStatus.COOKING, orderId: order.id, batchAction: 'COOK_ALL' },
          },
        });
        updatedItemIds.push(item.id);
        events.push({
          orderId: order.id,
          orderCode: order.orderCode,
          itemId: item.id,
          itemStatus: OrderItemStatus.COOKING,
          orderStatus: OrderStatus.IN_PROGRESS,
          tableId: order.session.tableId,
          tableNumber: order.session.table.tableNumber,
          dishName: item.menuItem.name,
          quantity: item.quantity,
          customerIds: order.customerId ? [order.customerId] : [],
        });
      }
      return { orderId, updatedCount: updatedItemIds.length, updatedItemIds, events };
    });
    for (const ev of outcome.events) {
      this.realtime?.emitKitchenItemUpdated(ev);
    }
    return {
      orderId: outcome.orderId,
      updatedCount: outcome.updatedCount,
      updatedItemIds: outcome.updatedItemIds,
    };
  }

  async readyAllOrderItems(orderId: string, user: AuthenticatedUser) {
    this.assertKitchenRole(user);
    const outcome = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${orderId}::uuid FOR UPDATE`);
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          orderCode: true,
          status: true,
          customerId: true,
          session: { select: { tableId: true, table: { select: { tableNumber: true } } } },
          orderItems: {
            // Strict rule: ready-all must ONLY finish items currently COOKING, never PENDING.
            where: { itemStatus: OrderItemStatus.COOKING },
            select: { id: true, quantity: true, menuItem: { select: { name: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (order.status !== OrderStatus.CREATED && order.status !== OrderStatus.CONFIRMED && order.status !== OrderStatus.IN_PROGRESS) {
        throw new ConflictException('Order is not eligible for kitchen preparation');
      }
      if (!order.orderItems.length) {
        return { orderId, updatedCount: 0, updatedItemIds: [], events: [] };
      }
      const updatedItemIds: string[] = [];
      const events: Array<Parameters<RealtimeGateway['emitKitchenItemUpdated']>[0]> = [];
      for (const item of order.orderItems) {
        const res = await tx.orderItem.updateMany({
          where: { id: item.id, itemStatus: OrderItemStatus.COOKING },
          data: { itemStatus: OrderItemStatus.READY },
        });
        if (res.count !== 1) throw new ConflictException('Order item changed; reload the kitchen queue');
        await tx.auditLog.create({
          data: {
            userId: user.userId,
            action: 'KITCHEN_ITEM_STATUS_CHANGED',
            entityName: 'order_items',
            entityId: item.id,
            oldValues: { status: OrderItemStatus.COOKING },
            newValues: { status: OrderItemStatus.READY, orderId: order.id, batchAction: 'READY_ALL' },
          },
        });
        updatedItemIds.push(item.id);
        events.push({
          orderId: order.id,
          orderCode: order.orderCode,
          itemId: item.id,
          itemStatus: OrderItemStatus.READY,
          orderStatus: order.status,
          tableId: order.session.tableId,
          tableNumber: order.session.table.tableNumber,
          dishName: item.menuItem.name,
          quantity: item.quantity,
          customerIds: order.customerId ? [order.customerId] : [],
        });
      }
      return { orderId, updatedCount: updatedItemIds.length, updatedItemIds, events };
    });
    for (const ev of outcome.events) {
      this.realtime?.emitKitchenItemUpdated(ev);
    }
    return {
      orderId: outcome.orderId,
      updatedCount: outcome.updatedCount,
      updatedItemIds: outcome.updatedItemIds,
    };
  }

  async recordKitchenItemWaste(id: string, dto: RecordKitchenWasteDto, user: AuthenticatedUser) {
    this.assertKitchenRole(user);
    const reason = dto.reason?.trim();
    if (!reason) throw new UnprocessableEntityException('Waste reason is required');
    const idempotencyKey = dto.idempotencyKey?.trim() || null;

    const outcome = await this.prisma.$transaction(async (tx) => {
      const located = await tx.orderItem.findUnique({ where: { id }, select: { orderId: true } });
      if (!located) throw new NotFoundException('Order item not found');
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${located.orderId}::uuid FOR UPDATE`);

      const existingWaste = await tx.auditLog.findFirst({
        where: { entityName: 'order_items', entityId: id, action: 'KITCHEN_ITEM_WASTE' },
        select: { id: true, createdAt: true, newValues: true },
      });
      if (existingWaste) {
        const prev = (existingWaste.newValues ?? {}) as Prisma.JsonObject;
        return {
          response: {
            id,
            alreadyRecorded: true,
            reason: typeof prev.reason === 'string' ? prev.reason : reason,
            movementCount: 0,
            recordedAt: existingWaste.createdAt,
          },
          event: null,
        };
      }

      const item = await tx.orderItem.findUnique({
        where: { id },
        select: {
          id: true,
          orderId: true,
          menuItemId: true,
          quantity: true,
          itemStatus: true,
          menuItem: { select: { name: true } },
          order: {
            select: {
              orderCode: true,
              status: true,
              customerId: true,
              session: { select: { tableId: true, table: { select: { tableNumber: true } } } },
            },
          },
        },
      });
      if (!item) throw new NotFoundException('Order item not found');
      if (item.itemStatus === OrderItemStatus.REJECTED) {
        throw new ConflictException('Cannot record waste for a rejected item');
      }

      const recipe = await tx.recipe.findMany({
        where: { menuItemId: item.menuItemId },
        orderBy: { inventoryItemId: 'asc' },
        select: { inventoryItemId: true, quantityRequired: true },
      });
      let movementCount = 0;
      for (const ingredient of recipe) {
        const required = ingredient.quantityRequired.mul(item.quantity);
        if (!required.isFinite() || required.lte(0) || required.gt(MAX_STOCK) || required.decimalPlaces() > 3) {
          throw new ConflictException('Invalid recipe quantity');
        }
        const inv = await tx.inventoryItem.findUnique({
          where: { id: ingredient.inventoryItemId },
          select: { id: true, currentStock: true },
        });
        if (!inv || inv.currentStock.lte(0)) continue;
        const deduct = Prisma.Decimal.min(inv.currentStock, required);
        const updatedInv = await tx.inventoryItem.updateMany({
          where: { id: inv.id, currentStock: { gte: deduct } },
          data: { currentStock: { decrement: deduct } },
        });
        if (updatedInv.count !== 1) throw new ConflictException('Inventory stock changed; retry waste entry');
        const { currentStock } = await tx.inventoryItem.findUniqueOrThrow({
          where: { id: inv.id },
          select: { currentStock: true },
        });
        await tx.stockMovement.create({
          data: {
            inventoryItemId: inv.id,
            orderItemId: item.id,
            createdById: user.userId,
            movementType: StockMovementType.WASTE_SPOILED,
            quantity: deduct,
            balanceAfter: currentStock,
            note: reason,
          },
        });
        movementCount += 1;
      }

      const audit = await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'KITCHEN_ITEM_WASTE',
          entityName: 'order_items',
          entityId: id,
          newValues: {
            orderId: item.orderId,
            menuItemId: item.menuItemId,
            dishName: item.menuItem.name,
            reason,
            movementCount,
            ...(idempotencyKey ? { idempotencyKey } : {}),
          },
        },
        select: { id: true, createdAt: true },
      });

      return {
        response: {
          id,
          alreadyRecorded: false,
          reason,
          movementCount,
          recordedAt: audit.createdAt,
        },
        event: {
          orderId: item.orderId,
          orderCode: item.order.orderCode,
          itemId: id,
          itemStatus: item.itemStatus,
          orderStatus: item.order.status,
          tableId: item.order.session.tableId,
          tableNumber: item.order.session.table.tableNumber,
          dishName: item.menuItem.name,
          quantity: item.quantity,
          customerIds: item.order.customerId ? [item.order.customerId] : [],
        },
      };
    });
    if (outcome.event) {
      this.realtime?.emitKitchenItemUpdated(outcome.event);
    }
    return outcome.response;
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
    this.realtime?.emitReservationUpdated({
      reservationId: created.id,
      status: created.status,
      depositStatus: created.depositStatus,
      customerId: user.userId,
    });
    return {
      ...response,
      isRejected: false,
      rejectionReason: null,
      paymentInfo: {
        paymentStatus:
          Number(created.depositAmount) > 0 ? 'AWAITING_APPROVAL' : 'NOT_REQUIRED',
        paymentReference: null,
        qrPayload: null,
        transferSubmittedAt: null,
        confirmedAt: null,
      },
      ...(emailNotification ? { emailNotification } : {}),
    };
  }

  async getReservation(id: string, user: AuthenticatedUser) {
    const where: Prisma.ReservationWhereInput = {
      id,
      ...(user.role === RoleName.CUSTOMER ? { customerId: user.userId } : {}),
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

  private async attachReservationPreOrders<
    T extends {
      id: string;
      status?: ReservationStatus;
      depositAmount?: Prisma.Decimal | string | number;
      depositStatus?: DepositStatus;
    },
  >(rows: T[]) {
    if (!rows.length) return [];
    const reservationIds = rows.map(row => row.id).filter(Boolean);
    if (!reservationIds.length) return rows;
    const events = await this.prisma.auditLog.findMany({
      where: {
        entityName: 'reservations',
        entityId: { in: reservationIds },
        action: {
          in: [
            'RESERVATION_CREATED',
            'RESERVATION_REJECTED',
            'RESERVATION_DEPOSIT_INITIATED',
            'RESERVATION_DEPOSIT_SUBMITTED',
            'RESERVATION_DEPOSIT_CONFIRMED',
          ],
        },
      },
      orderBy: { createdAt: 'asc' },
      select: { entityId: true, action: true, createdAt: true, newValues: true },
    });
    const detailByReservation = new Map<string, ReturnType<typeof reservationPreOrderDetails>>();
    const rejectionByReservation = new Map<string, string>();
    const depositInitByReservation = new Map<string, { paymentReference: string; qrPayload: string }>();
    const depositSubmittedByReservation = new Map<string, Date>();
    const depositConfirmedByReservation = new Map<string, Date>();

    for (const event of events) {
      if (!event.entityId) continue;
      const val = (event.newValues ?? {}) as Prisma.JsonObject;
      if (event.action === 'RESERVATION_CREATED') {
        detailByReservation.set(event.entityId, reservationPreOrderDetails(event.newValues));
      } else if (event.action === 'RESERVATION_REJECTED' && typeof val.reason === 'string') {
        rejectionByReservation.set(event.entityId, val.reason);
      } else if (event.action === 'RESERVATION_DEPOSIT_INITIATED') {
        if (typeof val.paymentReference === 'string' && typeof val.qrPayload === 'string') {
          depositInitByReservation.set(event.entityId, {
            paymentReference: val.paymentReference,
            qrPayload: val.qrPayload,
          });
        }
      } else if (event.action === 'RESERVATION_DEPOSIT_SUBMITTED') {
        depositSubmittedByReservation.set(event.entityId, event.createdAt);
      } else if (event.action === 'RESERVATION_DEPOSIT_CONFIRMED') {
        depositConfirmedByReservation.set(event.entityId, event.createdAt);
      }
    }

    const menuIds = [...new Set([...detailByReservation.values()].flatMap(detail => detail.lines.map(line => line.menuItemId)))];
    const menuItems = menuIds.length ? await this.prisma.menuItem.findMany({
      where: { id: { in: menuIds } },
      select: { id: true, name: true, price: true, imageUrl: true, description: true },
    }) : [];
    const menuById = new Map(menuItems.map(item => [item.id, item]));
    return rows.map(row => {
      const details = detailByReservation.get(row.id);
      const rejectionReason = rejectionByReservation.get(row.id) ?? null;
      const isRejected = Boolean(rejectionReason) && row.status === ReservationStatus.CANCELLED;
      const depositAmt = Number(row.depositAmount ?? 0);
      const isConfirmed = row.status === ReservationStatus.CONFIRMED;
      const init = isConfirmed && depositAmt > 0 ? depositInitByReservation.get(row.id) ?? null : null;
      const submittedAt = depositSubmittedByReservation.get(row.id) ?? null;
      const confirmedAt = depositConfirmedByReservation.get(row.id) ?? null;

      let paymentStatus:
        | 'NOT_REQUIRED'
        | 'AWAITING_APPROVAL'
        | 'AWAITING_PAYMENT'
        | 'PENDING_VERIFICATION'
        | 'PAID'
        | 'CANCELLED' = 'NOT_REQUIRED';
      if (row.status === ReservationStatus.CANCELLED) {
        paymentStatus = 'CANCELLED';
      } else if (row.depositStatus === DepositStatus.PAID) {
        paymentStatus = 'PAID';
      } else if (depositAmt <= 0) {
        paymentStatus = 'NOT_REQUIRED';
      } else if (row.status === ReservationStatus.PENDING) {
        paymentStatus = 'AWAITING_APPROVAL';
      } else if (submittedAt) {
        paymentStatus = 'PENDING_VERIFICATION';
      } else {
        paymentStatus = 'AWAITING_PAYMENT';
      }

      const paymentInfo = {
        paymentStatus,
        paymentReference: init?.paymentReference ?? null,
        qrPayload: init?.qrPayload ?? null,
        transferSubmittedAt: submittedAt,
        confirmedAt,
      };

      if (!details) {
        return {
          ...row,
          isRejected,
          rejectionReason,
          paymentInfo,
        };
      }
      return {
        ...row,
        isRejected,
        rejectionReason,
        paymentInfo,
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
          : {},
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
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
    const outcome = await lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const current = await tx.reservation.findUnique({ where: { id }, select: { id: true, status: true } });
      if (!current) throw new NotFoundException('Reservation not found');
      if (current.status !== ReservationStatus.PENDING) throw new ConflictException('Only pending reservations may be confirmed');
      const result = await tx.reservation.updateMany({ where: { id, status: ReservationStatus.PENDING }, data: { status: ReservationStatus.CONFIRMED } });
      if (result.count !== 1) throw new ConflictException('Reservation changed; reload and retry');
      const updated = await tx.reservation.findUniqueOrThrow({
        where: { id },
        select: {
          id: true,
          customerId: true,
          partySize: true,
          reservationTime: true,
          status: true,
          tableId: true,
          table: { select: { tableNumber: true } },
          depositAmount: true,
          depositStatus: true,
        },
      });
      const createdLog = await tx.auditLog.findFirst({
        where: { entityName: 'reservations', entityId: id, action: 'RESERVATION_CREATED' },
        select: { newValues: true },
      });
      const preOrderDetails = reservationPreOrderDetails(createdLog?.newValues ?? null);
      const hasPreOrder = preOrderDetails.lines.length > 0;
      const reservationTimeIso = updated.reservationTime instanceof Date
        ? updated.reservationTime.toISOString()
        : null;
      const depositAmountStr = updated.depositAmount != null
        ? updated.depositAmount.toFixed(2)
        : null;
      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'RESERVATION_CONFIRMED',
          entityName: 'reservations',
          entityId: id,
          oldValues: { status: current.status },
          newValues: {
            status: updated.status,
            reservationTime: reservationTimeIso,
            partySize: updated.partySize ?? null,
            tableNumber: updated.table?.tableNumber ?? null,
            depositAmount: depositAmountStr,
            hasPreOrder,
          },
        },
      });
      return { updated, hasPreOrder, reservationTimeIso, depositAmountStr };
    });
    const { updated: reservation, hasPreOrder, reservationTimeIso, depositAmountStr } = outcome;
    this.realtime?.emitReservationUpdated({
      reservationId: reservation.id,
      status: reservation.status,
      depositStatus: reservation.depositStatus,
      customerId: reservation.customerId,
      reservationTime: reservationTimeIso ?? undefined,
      partySize: reservation.partySize,
      tableNumber: reservation.table?.tableNumber ?? null,
      depositAmount: depositAmountStr ?? undefined,
      hasPreOrder,
    });
    return reservation;
  }

  async rejectReservation(id: string, dto: RejectReservationDto, user: AuthenticatedUser) {
    if (user.role !== RoleName.MANAGER) throw new ForbiddenException('Manager access is required');
    const reason = dto.reason?.trim();
    if (!reason) throw new UnprocessableEntityException('Rejection reason is required');

    const reservation = await lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const current = await tx.reservation.findUnique({
        where: { id },
        select: {
          id: true,
          customerId: true,
          status: true,
          depositStatus: true,
          reservationTime: true,
          partySize: true,
          table: { select: { tableNumber: true } },
          diningSession: { select: { id: true } },
        },
      });
      if (!current) throw new NotFoundException('Reservation not found');
      if (current.diningSession) {
        throw new ConflictException('Cannot reject a reservation with an active dining session');
      }
      if (current.status !== ReservationStatus.PENDING && current.status !== ReservationStatus.CONFIRMED) {
        throw new ConflictException('Only pending or confirmed reservations can be rejected');
      }
      const changed = await tx.reservation.updateMany({
        where: { id, status: current.status },
        data: { status: ReservationStatus.CANCELLED },
      });
      if (changed.count !== 1) throw new ConflictException('Reservation changed; reload and retry');
      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'RESERVATION_REJECTED',
          entityName: 'reservations',
          entityId: id,
          oldValues: { status: current.status },
          newValues: {
            status: ReservationStatus.CANCELLED,
            reason,
            rejectedBy: user.userId,
            reservationTime: current.reservationTime.toISOString(),
            partySize: current.partySize,
          },
        },
      });
      return {
        id: current.id,
        customerId: current.customerId,
        status: ReservationStatus.CANCELLED,
        depositStatus: current.depositStatus,
        reservationTime: current.reservationTime.toISOString(),
        partySize: current.partySize,
        tableNumber: current.table?.tableNumber ?? null,
        isRejected: true,
        rejectionReason: reason,
      };
    });
    this.realtime?.emitReservationUpdated({
      reservationId: reservation.id,
      status: reservation.status,
      depositStatus: reservation.depositStatus,
      customerId: reservation.customerId,
      reservationTime: reservation.reservationTime,
      partySize: reservation.partySize,
      tableNumber: reservation.tableNumber,
      rejectionReason: reason,
    });
    return reservation;
  }

  async initiateReservationDepositPayment(id: string, user: AuthenticatedUser) {
    if (user.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access required');
    return lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const row = await tx.reservation.findFirst({
        where: { id, customerId: user.userId },
        select: { id: true, status: true, depositAmount: true, depositStatus: true },
      });
      if (!row) throw new NotFoundException('Reservation not found');
      if (row.status === ReservationStatus.PENDING) {
        throw new ConflictException('Đặt bàn cần được Quản lý phê duyệt trước khi thanh toán đặt cọc');
      }
      if (row.status !== ReservationStatus.CONFIRMED) {
        throw new ConflictException('Đặt bàn hiện không ở trạng thái hợp lệ để thanh toán');
      }
      const depositAmount = row.depositAmount;
      if (depositAmount.lte(0)) {
        throw new ConflictException('Đặt bàn này không yêu cầu đặt cọc');
      }
      if (row.depositStatus === DepositStatus.PAID) {
        throw new ConflictException('Tiền đặt cọc đã được xác nhận thanh toán');
      }

      const existing = await tx.auditLog.findFirst({
        where: { entityName: 'reservations', entityId: id, action: 'RESERVATION_DEPOSIT_INITIATED' },
        orderBy: { createdAt: 'desc' },
        select: { newValues: true },
      });
      let paymentReference: string;
      let qrPayload: string;
      if (
        existing?.newValues &&
        typeof (existing.newValues as Prisma.JsonObject).paymentReference === 'string' &&
        typeof (existing.newValues as Prisma.JsonObject).qrPayload === 'string'
      ) {
        const val = existing.newValues as Prisma.JsonObject;
        paymentReference = String(val.paymentReference);
        qrPayload = String(val.qrPayload);
      } else {
        paymentReference = `ROMS-DEP-${id.slice(0, 8).toUpperCase()}`;
        qrPayload = `ROMS_DEP|REF:${paymentReference}|RES:${id}|AMOUNT:${depositAmount.toFixed(2)}|CURRENCY:USD`;
        await tx.auditLog.create({
          data: {
            userId: user.userId,
            action: 'RESERVATION_DEPOSIT_INITIATED',
            entityName: 'reservations',
            entityId: id,
            newValues: {
              paymentReference,
              qrPayload,
              amount: depositAmount.toFixed(2),
              currency: 'USD',
            },
          },
        });
      }

      const submitted = await tx.auditLog.findFirst({
        where: { entityName: 'reservations', entityId: id, action: 'RESERVATION_DEPOSIT_SUBMITTED' },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });

      return {
        reservationId: id,
        paymentReference,
        qrPayload,
        amount: depositAmount.toFixed(2),
        currency: 'USD',
        depositStatus: row.depositStatus,
        paymentStatus: submitted ? 'PENDING_VERIFICATION' : 'AWAITING_PAYMENT',
        transferSubmittedAt: submitted?.createdAt ?? null,
      };
    });
  }

  async submitReservationDepositTransfer(
    id: string,
    dto: SubmitReservationDepositTransferDto,
    user: AuthenticatedUser,
  ) {
    if (user.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access required');
    const result = await lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const row = await tx.reservation.findFirst({
        where: { id, customerId: user.userId },
        select: { id: true, customerId: true, status: true, depositAmount: true, depositStatus: true },
      });
      if (!row) throw new NotFoundException('Reservation not found');
      if (row.status !== ReservationStatus.CONFIRMED || row.depositAmount.lte(0)) {
        throw new ConflictException('Đặt bàn chưa sẵn sàng để xác nhận chuyển khoản');
      }
      if (row.depositStatus === DepositStatus.PAID) {
        return {
          reservationId: id,
          customerId: row.customerId,
          depositStatus: row.depositStatus,
          paymentStatus: 'PAID' as const,
        };
      }
      const paymentReference = `ROMS-DEP-${id.slice(0, 8).toUpperCase()}`;
      const existingSubmitted = await tx.auditLog.findFirst({
        where: { entityName: 'reservations', entityId: id, action: 'RESERVATION_DEPOSIT_SUBMITTED' },
        orderBy: { createdAt: 'desc' },
        select: { id: true, createdAt: true },
      });
      if (existingSubmitted) {
        return {
          reservationId: id,
          customerId: row.customerId,
          depositStatus: row.depositStatus,
          paymentStatus: 'PENDING_VERIFICATION' as const,
          submittedAt: existingSubmitted.createdAt,
        };
      }
      const created = await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'RESERVATION_DEPOSIT_SUBMITTED',
          entityName: 'reservations',
          entityId: id,
          newValues: {
            paymentReference,
            transferReference: dto.transferReference?.trim() || null,
            note: dto.note?.trim() || null,
            amount: row.depositAmount.toFixed(2),
          },
        },
        select: { createdAt: true },
      });
      return {
        reservationId: id,
        customerId: row.customerId,
        depositStatus: row.depositStatus,
        paymentStatus: 'PENDING_VERIFICATION' as const,
        submittedAt: created.createdAt,
      };
    });
    this.realtime?.emitReservationUpdated({
      reservationId: result.reservationId,
      status: ReservationStatus.CONFIRMED,
      depositStatus: result.depositStatus,
      customerId: result.customerId,
    });
    return result;
  }

  async confirmReservationDepositPayment(
    id: string,
    dto: ConfirmReservationDepositDto,
    user: AuthenticatedUser,
  ) {
    if (user.role !== RoleName.MANAGER && user.role !== RoleName.CASHIER) {
      throw new ForbiddenException('Manager or Cashier access is required');
    }
    const outcome = await lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const row = await tx.reservation.findUnique({
        where: { id },
        select: {
          id: true,
          customerId: true,
          guestName: true,
          partySize: true,
          reservationTime: true,
          specialRequest: true,
          status: true,
          depositAmount: true,
          depositStatus: true,
          customer: { select: { email: true } },
        },
      });
      if (!row) throw new NotFoundException('Reservation not found');
      if (row.status !== ReservationStatus.CONFIRMED) {
        throw new ConflictException('Reservation must be confirmed before verifying deposit payment');
      }
      if (row.depositAmount.lte(0)) {
        throw new ConflictException('Reservation does not require a deposit');
      }
      if (row.depositStatus === DepositStatus.PAID) {
        return {
          row,
          alreadyPaid: true,
        };
      }
      const changed = await tx.reservation.updateMany({
        where: { id, status: ReservationStatus.CONFIRMED, depositStatus: DepositStatus.PENDING },
        data: { depositStatus: DepositStatus.PAID },
      });
      if (changed.count !== 1) throw new ConflictException('Deposit status changed; reload and retry');
      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'RESERVATION_DEPOSIT_CONFIRMED',
          entityName: 'reservations',
          entityId: id,
          oldValues: { depositStatus: row.depositStatus },
          newValues: {
            depositStatus: DepositStatus.PAID,
            amount: row.depositAmount.toFixed(2),
            receiptReference: dto.receiptReference?.trim() || null,
            note: dto.note?.trim() || null,
          },
        },
      });
      return {
        row: { ...row, depositStatus: DepositStatus.PAID },
        alreadyPaid: false,
      };
    });

    this.realtime?.emitReservationUpdated({
      reservationId: outcome.row.id,
      status: outcome.row.status,
      depositStatus: DepositStatus.PAID,
      customerId: outcome.row.customerId,
    });

    let emailNotification: EmailNotificationResult | undefined;
    if (this.mailService && outcome.row.customer?.email) {
      const receiptOutcome = await this.sendReservationPaidReceiptOnce(
        id,
        user.userId,
        {
          id: outcome.row.id,
          guestName: outcome.row.guestName,
          partySize: outcome.row.partySize,
          reservationTime: outcome.row.reservationTime,
          specialRequest: outcome.row.specialRequest,
          depositAmount: outcome.row.depositAmount,
          recipientEmail: outcome.row.customer.email,
        },
      );
      emailNotification = receiptOutcome.emailNotification;
    }

    return {
      reservationId: outcome.row.id,
      status: outcome.row.status,
      depositStatus: DepositStatus.PAID,
      depositAmount: outcome.row.depositAmount.toFixed(2),
      alreadyPaid: outcome.alreadyPaid,
      ...(emailNotification ? { emailNotification } : {}),
    };
  }

  async completeReservationDepositPayment(
    id: string,
    dto: SubmitReservationDepositTransferDto,
    user: AuthenticatedUser,
  ) {
    if (user.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access required');
    const state = await lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const row = await tx.reservation.findFirst({
        where: { id, customerId: user.userId },
        select: {
          id: true,
          customerId: true,
          guestName: true,
          partySize: true,
          reservationTime: true,
          specialRequest: true,
          status: true,
          depositAmount: true,
          depositStatus: true,
          customer: { select: { email: true } },
        },
      });
      if (!row) throw new NotFoundException('Reservation not found');
      if (row.status !== ReservationStatus.CONFIRMED || row.depositAmount.lte(0)) {
        throw new ConflictException('Đặt bàn chưa ở trạng thái hợp lệ để hoàn tất đặt cọc');
      }

      if (row.depositStatus === DepositStatus.PAID) {
        return {
          paid: true,
          row,
          submittedNow: false,
        };
      }

      const paymentReference = `ROMS-DEP-${id.slice(0, 8).toUpperCase()}`;
      const existingSubmitted = await tx.auditLog.findFirst({
        where: { entityName: 'reservations', entityId: id, action: 'RESERVATION_DEPOSIT_SUBMITTED' },
        select: { id: true },
      });
      if (!existingSubmitted) {
        await tx.auditLog.create({
          data: {
            userId: user.userId,
            action: 'RESERVATION_DEPOSIT_SUBMITTED',
            entityName: 'reservations',
            entityId: id,
            newValues: {
              paymentReference,
              transferReference: dto.transferReference?.trim() || null,
              note: dto.note?.trim() || null,
              amount: row.depositAmount.toFixed(2),
            },
          },
        });
      }
      return {
        paid: false,
        row,
        submittedNow: !existingSubmitted,
      };
    });

    if (!state.paid) {
      if (state.submittedNow) {
        this.realtime?.emitReservationUpdated({
          reservationId: state.row.id,
          status: state.row.status,
          depositStatus: state.row.depositStatus,
          customerId: state.row.customerId,
        });
      }
      return {
        reservationId: state.row.id,
        paid: false,
        depositStatus: state.row.depositStatus,
        paymentStatus: 'PENDING_VERIFICATION' as const,
        emailSent: false,
        emailAlreadySent: false,
        message:
          'Đã ghi nhận yêu cầu hoàn tất thanh toán. Trạng thái sẽ chuyển sang Đã thanh toán ngay sau khi Quản lý hoặc Thu ngân xác nhận giao dịch.',
      };
    }

    const receiptOutcome = await this.sendReservationPaidReceiptOnce(id, user.userId, {
      id: state.row.id,
      guestName: state.row.guestName,
      partySize: state.row.partySize,
      reservationTime: state.row.reservationTime,
      specialRequest: state.row.specialRequest,
      depositAmount: state.row.depositAmount,
      recipientEmail: state.row.customer?.email ?? null,
    });

    return {
      reservationId: state.row.id,
      paid: true,
      depositStatus: DepositStatus.PAID,
      paymentStatus: 'PAID' as const,
      emailSent: Boolean(receiptOutcome.emailNotification?.sent),
      emailAlreadySent: receiptOutcome.emailAlreadySent,
      ...(receiptOutcome.emailNotification ? { emailNotification: receiptOutcome.emailNotification } : {}),
    };
  }

  private async sendReservationPaidReceiptOnce(
    reservationId: string,
    actorUserId: string,
    row: {
      id: string;
      guestName: string;
      partySize: number;
      reservationTime: Date;
      specialRequest: string | null;
      depositAmount: Prisma.Decimal;
      recipientEmail: string | null;
    },
  ): Promise<{ emailAlreadySent: boolean; emailNotification?: EmailNotificationResult }> {
    const existingReceiptLog = await this.prisma.auditLog.findFirst({
      where: {
        entityName: 'reservations',
        entityId: reservationId,
        action: 'RESERVATION_PAYMENT_RECEIPT_EMAILED',
      },
      select: { id: true },
    });
    if (existingReceiptLog) {
      return { emailAlreadySent: true };
    }
    if (!this.mailService || !row.recipientEmail) {
      return { emailAlreadySent: false };
    }
    try {
      const audit = await this.prisma.auditLog.findFirst({
        where: { entityName: 'reservations', entityId: reservationId, action: 'RESERVATION_CREATED' },
        select: { newValues: true },
      });
      const details = reservationPreOrderDetails(audit?.newValues ?? null);
      const emailNotification = await this.mailService.sendReservationConfirmation({
        recipientEmail: row.recipientEmail,
        customerName: row.guestName,
        reservationId: row.id,
        partySize: row.partySize,
        reservationTime: row.reservationTime,
        specialRequest: row.specialRequest,
        items: details.lines.map((line) => ({
          menuItemId: line.menuItemId,
          menuItemName: line.menuItemName ?? 'Món đặt trước',
          quantity: line.quantity,
          unitPrice: line.unitPrice,
        })),
        preOrderTotal: details.total,
        depositAmount: row.depositAmount.toFixed(2),
        depositStatus: DepositStatus.PAID,
        isPaymentReceipt: true,
        paymentConfirmed: true,
      });
      if (emailNotification.sent) {
        await this.prisma.auditLog.create({
          data: {
            userId: actorUserId,
            action: 'RESERVATION_PAYMENT_RECEIPT_EMAILED',
            entityName: 'reservations',
            entityId: reservationId,
            newValues: {
              recipient: emailNotification.recipient,
              messageId: emailNotification.messageId ?? null,
            },
          },
        });
      }
      return { emailAlreadySent: false, emailNotification };
    } catch {
      return { emailAlreadySent: false };
    }
  }

  private assertKitchenRole(user: AuthenticatedUser) {
    if (user.role !== RoleName.MANAGER && user.role !== RoleName.CHEF) {
      throw new ForbiddenException('Kitchen access is restricted to Chef and authorized management');
    }
  }
}
