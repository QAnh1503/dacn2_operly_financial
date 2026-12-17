import { consumeRecipe } from '../inventory/consume-recipe.js';
import { assertMoney, assertNumber } from '../numeric.js';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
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
import { lifecycleTransaction, lockTable } from '../operations/lifecycle-locks.js';
import type {
  CreateReservationDto,
  ReservationAvailabilityQueryDto,
  UpdateKitchenItemStatusDto,
  UpdateReservationStatusDto,
} from './dto/workflows.dto.js';

// Reservations store instants. Interpret offset-free local input in
// Asia/Ho_Chi_Minh (UTC+07), independently of the Node process timezone.
export function reservationInstant(input: string) {
  const local = /^\d{4}-\d\d-\d\d$/.test(input) ? input + 'T00:00:00' : input;
  const date = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(local) ? local : local + '+07:00');
  if (!Number.isFinite(date.getTime())) throw new UnprocessableEntityException('Invalid reservation time');
  return date;
}

export function requiredDeposit(total: Prisma.Decimal) {
  if (total.lt(0) || !total.isFinite()) throw new UnprocessableEntityException('Invalid pre-order amount');
  const amount = total.gt(300000) ? total.div(2) : new Prisma.Decimal(0);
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

@Injectable()
export class WorkflowsService {
  constructor(private readonly prisma: PrismaService) {}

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
    const customer = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: { isActive: true, fullName: true, phone: true },
    });
    if (!customer?.isActive) throw new ForbiddenException('Active Customer account is required');
    return this.prisma.$transaction(async (tx) => {
      const items = dto.preOrderItems ?? [];
      const ids = items.map(i => i.menuItemId.toLowerCase());
      const menu = ids.length ? await tx.menuItem.findMany({
        where: { id: { in: ids }, isAvailable: true, category: { isActive: true } }, select: { id: true, price: true },
      }) : [];
      const prices = new Map(menu.map(item => [item.id, item.price]));
      let total = new Prisma.Decimal(0);
      const lines = items.map(line => {
        assertNumber(line.quantity, 1, 2147483647);
        const price = prices.get(line.menuItemId.toLowerCase());
        if (!price || price.lt(0) || !Number.isSafeInteger(line.quantity) || line.quantity < 1) {
          throw new UnprocessableEntityException('Invalid or unavailable pre-order item');
        }
        assertMoney(price);
        total = total.plus(price.mul(line.quantity));
        return { menuItemId: line.menuItemId, quantity: line.quantity, unitPrice: price.toFixed(2) };
      });
      assertMoney(total);
      const depositAmount = requiredDeposit(total);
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
      return reservation;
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
    if (user.role !== RoleName.MANAGER) return rows;
    // All persisted payments currently have a mandatory bill owner.
    return rows.map(row => ({ ...row, depositReview: depositReview(row.depositStatus) }));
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
