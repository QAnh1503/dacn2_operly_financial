import { assertMoney, assertNumber } from '../numeric.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma, RoleName, SessionStatus, TableStatus, OrderStatus, OrderItemStatus } from '../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { lifecycleTransaction, lockSession, lockTable } from './lifecycle-locks.js';
import type {
  AssignWaiterDto,
  CreateCustomerOrderDto,
  CreateDiningSessionDto,
  CreateStaffOrderDto,
  CreateTableDto,
  OrderListQueryDto,
  ReassignWaiterDto,
  UpdateTableDto,
} from './dto/operations.dto.js';

const tableSelect = {
  id: true,
  tableNumber: true,
  floor: true,
  capacity: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  diningSessions: {
    where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
    select: { id: true, sessionCode: true, status: true, startTime: true, customerCount: true },
    take: 1,
    orderBy: { startTime: 'desc' },
  },
} satisfies Prisma.TableSelect;

const sessionSelect = {
  id: true,
  sessionCode: true,
  tableId: true,
  reservationId: true,
  customerCount: true,
  status: true,
  startTime: true,
  endTime: true,
  table: { select: { id: true, tableNumber: true, floor: true, status: true } },
} satisfies Prisma.DiningSessionSelect;

const orderSelect = {
  id: true,
  orderCode: true,
  sessionId: true,
  waiterId: true,
  status: true,
  totalAmount: true,
  createdAt: true,
  updatedAt: true,
  session: { select: { id: true, sessionCode: true, table: { select: { id: true, tableNumber: true, floor: true } } } },
  orderItems: {
    select: {
      id: true,
      menuItemId: true,
      quantity: true,
      unitPrice: true,
      notes: true,
      itemStatus: true,
      menuItem: { select: { name: true } },
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.OrderSelect;

const orderListSelect = {
  id: true,
  orderCode: true,
  sessionId: true,
  waiterId: true,
  status: true,
  totalAmount: true,
  createdAt: true,
  updatedAt: true,
  session: {
    select: {
      id: true,
      sessionCode: true,
      customerCount: true,
      table: { select: { id: true, tableNumber: true, floor: true } },
    },
  },
} satisfies Prisma.OrderSelect;

const waiterOrderSelect = {
  id: true,
  orderCode: true,
  sessionId: true,
  status: true,
  totalAmount: true,
  createdAt: true,
  session: {
    select: {
      id: true,
      sessionCode: true,
      customerCount: true,
      status: true,
      table: { select: { id: true, tableNumber: true, floor: true, capacity: true, status: true } },
    },
  },
  orderItems: {
    select: {
      id: true,
      quantity: true,
      notes: true,
      itemStatus: true,
      menuItem: { select: { name: true } },
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.OrderSelect;

@Injectable()
export class OperationsService {
  constructor(private readonly prisma: PrismaService) {}

  listTables(user: AuthenticatedUser) {
    return this.prisma.table.findMany({
      where:
        user.role === RoleName.WAITER
          ? { waiterAssignments: { some: { waiterId: user.userId, endedAt: null } } }
          : undefined,
      orderBy: [{ floor: 'asc' }, { tableNumber: 'asc' }],
      select: tableSelect,
    });
  }

  async getTable(id: string, user: AuthenticatedUser) {
    const table = await this.prisma.table.findUnique({ where: { id }, select: tableSelect });
    if (!table) throw new NotFoundException('Table not found');
    await this.assertWaiterAssigned(user, id);
    return table;
  }

  async createTable(dto: CreateTableDto, user: AuthenticatedUser) {
    const tableNumber = dto.tableNumber.trim();
    if (!tableNumber) throw new BadRequestException('Table number is required');
    const existing = await this.prisma.table.findFirst({ where: { tableNumber }, select: { id: true } });
    if (existing) throw new ConflictException('Table number already exists');
    const table = await this.prisma.table.create({
      data: {
        tableNumber,
        floor: dto.floor ?? 1,
        capacity: dto.capacity ?? 4,
        status: TableStatus.AVAILABLE,
        qrCodeToken: `QR-OPERLY-${tableNumber}-${randomUUID().slice(0, 6)}`,
      },
      select: tableSelect,
    });
    await this.prisma.auditLog.create({
      data: { userId: user.userId, action: 'TABLE_CREATED', entityName: 'tables', entityId: table.id, newValues: { tableNumber: table.tableNumber, floor: table.floor, capacity: table.capacity } },
    });
    return table;
  }

  async updateTable(id: string, dto: UpdateTableDto, user: AuthenticatedUser) {
    const current = await this.prisma.table.findUnique({ where: { id }, select: { id: true, tableNumber: true, floor: true, capacity: true, status: true } });
    if (!current) throw new NotFoundException('Table not found');
    const nextNumber = dto.tableNumber?.trim();
    if (nextNumber && nextNumber !== current.tableNumber) {
      const dup = await this.prisma.table.findFirst({ where: { tableNumber: nextNumber, id: { not: id } }, select: { id: true } });
      if (dup) throw new ConflictException('Table number already exists');
    }
    const updated = await this.prisma.table.update({
      where: { id },
      data: {
        ...(nextNumber ? { tableNumber: nextNumber } : {}),
        ...(dto.floor !== undefined ? { floor: dto.floor } : {}),
        ...(dto.capacity !== undefined ? { capacity: dto.capacity } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
      select: tableSelect,
    });
    await this.prisma.auditLog.create({
      data: { userId: user.userId, action: 'TABLE_UPDATED', entityName: 'tables', entityId: id, oldValues: current, newValues: { tableNumber: updated.tableNumber, floor: updated.floor, capacity: updated.capacity, status: updated.status } },
    });
    return updated;
  }

  async deleteTable(id: string, user: AuthenticatedUser) {
    const current = await this.prisma.table.findUnique({ where: { id }, select: { id: true, tableNumber: true } });
    if (!current) throw new NotFoundException('Table not found');
    const [sessionCount, reservationCount] = await Promise.all([
      this.prisma.diningSession.count({ where: { tableId: id } }),
      this.prisma.reservation.count({ where: { tableId: id } }),
    ]);
    if (sessionCount > 0 || reservationCount > 0) {
      throw new ConflictException('Cannot delete a table that has dining sessions or reservations');
    }
    await this.prisma.tableWaiterAssignment.deleteMany({ where: { tableId: id } });
    await this.prisma.table.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: { userId: user.userId, action: 'TABLE_DELETED', entityName: 'tables', entityId: id, oldValues: current },
    });
    return { id, deleted: true };
  }

  async updateTableStatus(id: string, status: TableStatus, user: AuthenticatedUser, expectedUpdatedAt?: string) {
    if (user.role !== RoleName.WAITER && user.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Table status changes require authorized management or an assigned waiter');
    }
    return lifecycleTransaction(this.prisma, async (tx) => {
      await lockTable(tx, id);
      if (user.role === RoleName.WAITER) await this.lockWaiterAssignment(tx, id, user.userId);
      const current = await tx.table.findUnique({ where: { id }, select: { id: true, status: true, updatedAt: true } });
      if (!current) throw new NotFoundException('Table not found');
      // The same table can reach CLEANING repeatedly. Tie completion to the observed cycle.
      if (expectedUpdatedAt && Date.parse(expectedUpdatedAt) !== current.updatedAt.getTime()) {
        throw new ConflictException('Table changed; reload before updating its status');
      }
      if (current.status === TableStatus.CLEANING && status === TableStatus.AVAILABLE && !expectedUpdatedAt) {
        throw new ConflictException('Cleaning completion requires the current table updatedAt as expectedUpdatedAt');
      }
      const activeSession = await tx.diningSession.findFirst({
        where: { tableId: id, status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
        select: { id: true },
      });
      if (status === TableStatus.AVAILABLE && activeSession) throw new ConflictException('A table with an active session cannot be marked available');
      if (status === TableStatus.CLEANING && activeSession) throw new ConflictException('An active session must be closed before cleaning');
      if (status === TableStatus.OCCUPIED && !activeSession) throw new ConflictException('An occupied table must have an active dining session');
      if (status === TableStatus.RESERVED && activeSession) throw new ConflictException('A table with an active session cannot be marked reserved');
      const table = await tx.table.update({ where: { id }, data: { status }, select: tableSelect });
      await tx.auditLog.create({ data: { userId: user.userId, action: 'TABLE_STATUS_CHANGED', entityName: 'tables', entityId: id, oldValues: { status: current.status }, newValues: { status } } });
      return table;
    });
  }

  async listSessions(user: AuthenticatedUser, tableId?: string) {
    if (user.role === RoleName.WAITER && tableId) {
      await this.assertWaiterAssigned(user, tableId);
    }
    return this.prisma.diningSession.findMany({
      where: {
        ...(tableId ? { tableId } : {}),
        ...(user.role === RoleName.WAITER
          ? { table: { waiterAssignments: { some: { waiterId: user.userId, endedAt: null } } } }
          : {}),
      },
      orderBy: { startTime: 'desc' },
      select: sessionSelect,
    });
  }

  async getSession(id: string, user: AuthenticatedUser) {
    const session = await this.prisma.diningSession.findUnique({
      where: { id },
      select: sessionSelect,
    });
    if (!session) throw new NotFoundException('Dining session not found');
    await this.assertWaiterAssigned(user, session.tableId);
    return session;
  }

  async callForPayment(id: string, actor: AuthenticatedUser) {
    if (actor.role !== 'WAITER') throw new ForbiddenException('Waiter access required');
    return this.prisma.$transaction(async tx => {
      const located = await tx.diningSession.findFirst({ where: { id,
        table: { waiterAssignments: { some: { waiterId: actor.userId, endedAt: null } } } },
        select: { tableId: true } });
      if (!located) throw new NotFoundException('Session not found');
      await lockTable(tx, located.tableId);
      await lockSession(tx, id);
      const assignmentId = await this.lockWaiterAssignment(tx, located.tableId, actor.userId);
      const session = await tx.diningSession.findFirst({
        where: { id, tableId: located.tableId, status: 'OPEN', table: { status: 'OCCUPIED' } },
        select: { orders: { where: { status: { not: 'CANCELLED' } }, select: { id: true } } },
      });
      if (!session?.orders.length) throw new ConflictException('Open session with orders required');
      const where = { entityName: 'dining_sessions', entityId: id, action: 'PAYMENT_CALLED' };
      const select = { id: true, entityId: true, createdAt: true };
      const existing = await tx.auditLog.findFirst({ where, select });
      if (existing) return existing;
      return tx.auditLog.create({ data: { ...where, userId: actor.userId,
        newValues: { assignmentId, tableId: located.tableId, orderIds: session.orders.map(o => o.id) } }, select });
    });
  }

  async paymentCalls() {
    const active = await this.prisma.diningSession.findMany({
      where: { status: 'OPEN', table: { status: 'OCCUPIED' } }, select: { id: true },
    });
    return this.prisma.auditLog.findMany({
      where: { entityName: 'dining_sessions', action: 'PAYMENT_CALLED', entityId: { in: active.map(s => s.id) } },
      orderBy: { createdAt: 'asc' }, select: { id: true, entityId: true, userId: true, createdAt: true, newValues: true },
    });
  }

  async createSession(dto: CreateDiningSessionDto, user: AuthenticatedUser) {
    if (dto.customerCount !== undefined) assertNumber(dto.customerCount, 1, 50);
    return lifecycleTransaction(
      this.prisma,
      async (tx) => {
        await lockTable(tx, dto.tableId);
        // Link only the reservation allocated to this table. Coordinate with
        // confirmation before taking the waiter's shared assignment lock.
        if (dto.reservationId) {
          await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations"
            WHERE "id" = ${dto.reservationId}::uuid AND "table_id" = ${dto.tableId}::uuid FOR UPDATE`);
        }
        if (user.role === RoleName.WAITER) await this.lockWaiterAssignment(tx, dto.tableId, user.userId);
        const table = await tx.table.findUnique({ where: { id: dto.tableId }, select: { status: true, capacity: true } });
        if (!table) throw new NotFoundException('Table not found');
        if (dto.customerCount && dto.customerCount > table.capacity) throw new ConflictException('Table capacity exceeded');
        if (table.status !== TableStatus.AVAILABLE) {
          throw new ConflictException('Only an available table can start a session');
        }
        const active = await tx.diningSession.findFirst({
          where: { tableId: dto.tableId, status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
          select: { id: true },
        });
        if (active) throw new ConflictException('Table already has an active session');

        if (dto.reservationId) {
          const reservation = await tx.reservation.findUnique({
            where: { id: dto.reservationId },
            select: { id: true, tableId: true, partySize: true, status: true, diningSession: { select: { id: true } } },
          });
          if (!reservation || reservation.tableId !== dto.tableId || reservation.status !== 'CONFIRMED') {
            throw new UnprocessableEntityException('Reservation is not confirmed for this table');
          }
          if (reservation.partySize > table.capacity) throw new ConflictException('Reservation exceeds table capacity');
          if (reservation.diningSession) throw new ConflictException('Reservation already has a dining session');
        }

        const session = await tx.diningSession.create({
          data: {
            sessionCode: `SES-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`,
            tableId: dto.tableId,
            reservationId: dto.reservationId,
            openedById: user.userId,
            customerCount: dto.customerCount ?? 1,
            status: SessionStatus.OPEN,
          },
          select: sessionSelect,
        });
        await tx.table.update({ where: { id: dto.tableId }, data: { status: TableStatus.OCCUPIED } });
        await tx.auditLog.create({ data: { userId: user.userId, action: 'DINING_SESSION_OPENED', entityName: 'dining_sessions', entityId: session.id, newValues: { tableId: dto.tableId, customerCount: session.customerCount, reservationId: dto.reservationId ?? null } } });
        return session;
      },
    );
  }

  async listAssignments(actor: AuthenticatedUser) {
    this.requireManager(actor);
    return lifecycleTransaction(this.prisma, async (tx) => {
      await this.lockAssignmentAuthority(tx, actor.userId, 'WAITER_ASSIGNMENT_VIEW');
      const rows = await tx.tableWaiterAssignment.findMany({
        orderBy: [{ assignedAt: 'desc' }, { id: 'desc' }],
        include: {
          table: { select: { tableNumber: true, floor: true } },
          waiter: { select: { id: true, fullName: true, isActive: true } },
        },
      });
      // Retained history advances once on creation and once on termination.
      const versions = new Map<string, number>();
      for (const row of rows) {
        versions.set(row.tableId, (versions.get(row.tableId) ?? 0) + (row.endedAt ? 2 : 1));
      }
      return rows.map(row => ({ ...row, rosterVersion: versions.get(row.tableId)! }));
    });
  }

  async createAssignment(dto: AssignWaiterDto, actor: AuthenticatedUser) {
    return this.changeAssignment({ kind: 'create', dto }, actor);
  }

  async reassignWaiter(id: string, dto: ReassignWaiterDto, actor: AuthenticatedUser) {
    return this.changeAssignment({ kind: 'reassign', id, dto }, actor);
  }

  async endAssignment(id: string, actor: AuthenticatedUser) {
    return this.changeAssignment({ kind: 'end', id }, actor);
  }

  private requireManager(actor: AuthenticatedUser) {
    if (actor.role !== RoleName.MANAGER) throw new ForbiddenException('Manager access is required');
  }

  private async lockAssignmentAuthority(
    tx: Prisma.TransactionClient,
    actorId: string,
    code: 'WAITER_ASSIGNMENT_VIEW' | 'WAITER_ASSIGNMENT_MANAGE',
  ) {
    // Pin both the active Manager and the actual grant through commit.
    const [actor] = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT u."id" FROM "users" u
      JOIN "roles" r ON r."id" = u."role_id"
      JOIN "role_permissions" rp ON rp."role_id" = r."id"
      JOIN "permissions" p ON p."id" = rp."permission_id"
      WHERE u."id" = ${actorId}::uuid AND u."is_active"
        AND r."name" = 'MANAGER' AND p."code" = ${code}
      FOR SHARE OF u, rp
    `);
    if (!actor) throw new ForbiddenException('Active Manager permission is required');
  }

  private async lockAssignmentTarget(tx: Prisma.TransactionClient, dto: ReassignWaiterDto) {
    const [waiter] = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT u."id" FROM "users" u JOIN "roles" r ON r."id" = u."role_id"
      WHERE u."id" = ${dto.waiterId}::uuid AND u."is_active" AND r."name" = 'WAITER'
      FOR SHARE OF u
    `);
    if (!waiter) throw new UnprocessableEntityException('Assignment target must be an active WAITER');
    if (dto.shiftAssignmentId) {
      const [shift] = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT "id" FROM "shift_assignments"
        WHERE "id" = ${dto.shiftAssignmentId}::uuid AND "user_id" = ${dto.waiterId}::uuid FOR SHARE
      `);
      if (!shift) throw new UnprocessableEntityException('Shift assignment must belong to the selected waiter');
    }
  }

  private async changeAssignment(
    command: { kind: 'create'; dto: AssignWaiterDto } |
      { kind: 'reassign'; id: string; dto: ReassignWaiterDto } |
      { kind: 'end'; id: string },
    actor: AuthenticatedUser,
  ) {
    this.requireManager(actor);
    if (command.kind !== 'end' && command.dto.waiterId.toLowerCase() === actor.userId.toLowerCase()) {
      throw new ForbiddenException('Self-assignment is not allowed');
    }
    const conflict = () => new ConflictException('Assignment changed; reload the current roster');
    try {
      return await lifecycleTransaction(this.prisma, async tx => {
        await this.lockAssignmentAuthority(tx, actor.userId, 'WAITER_ASSIGNMENT_MANAGE');
        const previousId = command.kind === 'create' ? null : command.id.toLowerCase();
        const tableId = command.kind === 'create' ? command.dto.tableId.toLowerCase() :
          (await tx.tableWaiterAssignment.findUnique({
            where: { id: command.id }, select: { tableId: true },
          }))?.tableId;
        if (!tableId) throw new NotFoundException('Waiter assignment not found');

        // Same table lock as session opening, serving, cleaning and staff orders.
        // Never lock an assignment first or take a parent order lock afterwards.
        await lockTable(tx, tableId);
        if (!await tx.table.findUnique({ where: { id: tableId }, select: { id: true } })) {
          throw new NotFoundException('Table not found');
        }
        const active = await tx.tableWaiterAssignment.findMany({
          where: { tableId, endedAt: null }, take: 2,
        });
        if (active.length > 1) throw conflict();
        const current = active[0];
        const operationId = command.kind === 'end' ? randomUUID() : command.dto.operationId.toLowerCase();
        const version = command.kind === 'create' ? command.dto.expectedRosterVersion : null;
        if (command.kind !== 'end') {
          const replay = await tx.auditLog.findFirst({
            where: {
              userId: actor.userId, entityName: 'table_waiter_assignments', action: 'WAITER_TABLE_ASSIGNED',
              newValues: { path: ['operationId'], equals: operationId },
            },
            select: { entityId: true, newValues: true },
          });
          if (replay) {
            const recorded = replay.newValues as Prisma.JsonObject;
            if (!current || current.id !== replay.entityId || current.waiterId !== command.dto.waiterId.toLowerCase() ||
              current.shiftAssignmentId !== (command.dto.shiftAssignmentId?.toLowerCase() ?? null) ||
              recorded.shiftAssignmentId !== current.shiftAssignmentId ||
              recorded.previousId !== previousId || recorded.expectedRosterVersion !== version) throw conflict();
            return current;
          }
        }
        if (command.kind === 'create') {
          // An empty table can have prior assignments. Zero is valid only for a new roster.
          if (current || version !== 2 * await tx.tableWaiterAssignment.count({ where: { tableId } })) throw conflict();
        } else if (!current || current.id !== previousId) {
          throw conflict();
        }
        if (command.kind !== 'end') {
          if (current?.waiterId === command.dto.waiterId.toLowerCase()) throw conflict();
          await this.lockAssignmentTarget(tx, command.dto);
        }
        if (current) {
          const endedAt = new Date();
          const ended = await tx.tableWaiterAssignment.updateMany({
            where: { id: current.id, tableId, endedAt: null },
            data: { endedAt, endedById: actor.userId },
          });
          if (ended.count !== 1) throw conflict();
          await tx.auditLog.create({ data: {
            userId: actor.userId, action: 'WAITER_TABLE_ASSIGNMENT_ENDED',
            entityName: 'table_waiter_assignments', entityId: current.id,
            oldValues: { endedAt: null, waiterId: current.waiterId, tableId },
            newValues: { endedAt: endedAt.toISOString(), endedById: actor.userId, operationId },
          } });
          if (command.kind === 'end') return { ...current, endedAt, endedById: actor.userId };
        }
        if (command.kind === 'end') throw conflict();
        const assignment = await tx.tableWaiterAssignment.create({ data: {
          tableId, waiterId: command.dto.waiterId, assignedById: actor.userId,
          shiftAssignmentId: command.dto.shiftAssignmentId,
        } });
        await tx.auditLog.create({ data: {
          userId: actor.userId, action: 'WAITER_TABLE_ASSIGNED',
          entityName: 'table_waiter_assignments', entityId: assignment.id,
          newValues: {
            tableId, waiterId: assignment.waiterId, shiftAssignmentId: assignment.shiftAssignmentId,
            operationId, previousId, expectedRosterVersion: version,
          },
        } });
        return assignment;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw conflict();
      throw error;
    }
  }

  async listOrders(user: AuthenticatedUser, query: OrderListQueryDto) {
    const where: Prisma.OrderWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.sessionId ? { sessionId: query.sessionId } : {}),
      ...(user.role === RoleName.CUSTOMER
        ? { customerId: user.userId }
        : user.role === RoleName.WAITER
          ? { session: { table: { waiterAssignments: { some: { waiterId: user.userId, endedAt: null } } } } }
          : {}),
    };
    const page = query.page || 1;
    const pageSize = query.pageSize || 50;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: orderListSelect,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { data, pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) } };
  }

  async listWaiterOrders(user: AuthenticatedUser, query: OrderListQueryDto) {
    if (user.role !== RoleName.WAITER) throw new ForbiddenException('Waiter access is required');
    const where: Prisma.OrderWhereInput = {
      ...(query.status
        ? { status: query.status }
        : { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.COMPLETED] } }),
      ...(query.sessionId ? { sessionId: query.sessionId } : {}),
      session: {
        status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] },
        table: { waiterAssignments: { some: { waiterId: user.userId, endedAt: null } } },
      },
    };
    const page = query.page || 1;
    const pageSize = query.pageSize || 50;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: waiterOrderSelect,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { data, pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) } };
  }

  async getOrder(id: string, user: AuthenticatedUser) {
    const where: Prisma.OrderWhereInput = {
      id,
      ...(user.role === RoleName.CUSTOMER
        ? { customerId: user.userId }
        : user.role === RoleName.WAITER
          ? { session: { table: { waiterAssignments: { some: { waiterId: user.userId, endedAt: null } } } } }
          : {}),
    };
    const order = await this.prisma.order.findFirst({ where, select: orderSelect });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async createStaffOrder(dto: CreateStaffOrderDto, user: AuthenticatedUser) {
    if (user.role === RoleName.CUSTOMER) throw new ForbiddenException('Customer orders require a QR table token');
    return this.createOrder(dto.sessionId, dto.items, user, 'STAFF');
  }

  async serveOrderItem(orderId: string, itemId: string, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.WAITER) throw new ForbiddenException('Waiter access is required');
    return lifecycleTransaction(this.prisma, async (tx) => {
      // This first lookup locates locks only. Re-read all eligibility after acquiring them.
      const located = await tx.order.findUnique({
        where: { id: orderId }, select: { sessionId: true, session: { select: { tableId: true } } },
      });
      if (!located) throw new NotFoundException('Order item not found');
      await lockTable(tx, located.session.tableId);
      await lockSession(tx, located.sessionId);
      // Share the existing preparation/cancellation parent-order lock protocol.
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${orderId}::uuid FOR UPDATE`);
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          id: true, sessionId: true, status: true,
          session: { select: { tableId: true, status: true, table: { select: { status: true } } } },
          orderItems: { select: { id: true, itemStatus: true } },
        },
      });
      if (!order || order.sessionId !== located.sessionId || order.session.tableId !== located.session.tableId) {
        throw new ConflictException('Order context changed; reload and retry');
      }
      const item = order.orderItems.find((line) => line.id === itemId);
      if (!item) throw new NotFoundException('Order item not found');
      const assignmentId = await this.lockWaiterAssignment(tx, order.session.tableId, actor.userId);
      if (order.status !== OrderStatus.IN_PROGRESS && order.status !== OrderStatus.SERVED && order.status !== OrderStatus.COMPLETED) {
        throw new ConflictException('Order is not eligible for serving');
      }
      const eligible = order.orderItems.filter((line) => line.itemStatus !== OrderItemStatus.REJECTED);
      const allServed = eligible.length > 0 && eligible.every((line) => line.itemStatus === OrderItemStatus.SERVED);
      if (((order.status === OrderStatus.SERVED || order.status === OrderStatus.COMPLETED) && !allServed) ||
        (order.status === OrderStatus.IN_PROGRESS && allServed)) {
        throw new ConflictException('Order and item serving states are inconsistent');
      }
      const select = { id: true, orderId: true, quantity: true, itemStatus: true, updatedAt: true } as const;
      if (item.itemStatus === OrderItemStatus.SERVED) {
        if (order.session.status === SessionStatus.CANCELLED ||
          (order.session.status === SessionStatus.CLOSED && order.status === OrderStatus.IN_PROGRESS)) {
          throw new ConflictException('Order is not eligible for serving');
        }
        const existing = await tx.orderItem.findUniqueOrThrow({ where: { id: itemId }, select });
        return { ...existing, orderStatus: order.status };
      }
      if (item.itemStatus !== OrderItemStatus.READY || order.status !== OrderStatus.IN_PROGRESS ||
        order.session.status !== SessionStatus.OPEN || order.session.table.status !== TableStatus.OCCUPIED) {
        throw new ConflictException('Only ready lines in an open dining session can be served');
      }
      const activeSessions = await tx.diningSession.findMany({
        where: { tableId: order.session.tableId, status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
        select: { id: true }, take: 2,
      });
      if (activeSessions.length !== 1 || activeSessions[0]?.id !== order.sessionId) {
        throw new ConflictException('Dining session is not the active session for this table');
      }
      const changed = await tx.orderItem.updateMany({
        where: { id: itemId, orderId, itemStatus: OrderItemStatus.READY }, data: { itemStatus: OrderItemStatus.SERVED },
      });
      if (changed.count !== 1) throw new ConflictException('Order item changed; reload and retry');
      const nextStatus = eligible.every((line) => line.id === itemId || line.itemStatus === OrderItemStatus.SERVED)
        ? OrderStatus.SERVED : OrderStatus.IN_PROGRESS;
      if (nextStatus === OrderStatus.SERVED) {
        const parent = await tx.order.updateMany({ where: { id: orderId, status: OrderStatus.IN_PROGRESS }, data: { status: nextStatus } });
        if (parent.count !== 1) throw new ConflictException('Order state changed; reload and retry');
      }
      await tx.auditLog.create({ data: {
        userId: actor.userId, action: 'ORDER_ITEM_SERVED', entityName: 'order_items', entityId: itemId,
        oldValues: { itemStatus: item.itemStatus, orderStatus: order.status },
        newValues: { itemStatus: OrderItemStatus.SERVED, orderStatus: nextStatus, orderId, sessionId: order.sessionId, assignmentId },
      } });
      const updated = await tx.orderItem.findUniqueOrThrow({ where: { id: itemId }, select });
      return { ...updated, orderStatus: nextStatus };
    });
  }

  async createCustomerOrder(dto: CreateCustomerOrderDto, user: AuthenticatedUser) {
    if (user.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access is required');
    if (typeof dto.qrToken !== 'string' || !dto.qrToken.trim() || dto.qrToken.length > 512) throw new BadRequestException('QR token input is invalid');
    try {
      return await lifecycleTransaction(this.prisma, async (tx) => {
        const located = await tx.table.findUnique({ where: { qrCodeToken: dto.qrToken }, select: { id: true } });
        if (!located) throw new NotFoundException('QR table token is invalid');
        await lockTable(tx, located.id);
        const table = await tx.table.findFirst({
          where: { id: located.id, qrCodeToken: dto.qrToken },
          select: { id: true, status: true },
        });
        if (!table) throw new NotFoundException('QR table token is invalid');
        if (table.status !== TableStatus.OCCUPIED) {
          throw new ConflictException('QR table has no active dining session');
        }
        const sessions = await tx.diningSession.findMany({
          where: { tableId: table.id, status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
          select: { id: true, status: true }, take: 2,
        });
        const session = sessions[0];
        if (!session || sessions.length !== 1 || session.id !== dto.sessionId || session.status !== SessionStatus.OPEN) {
          throw new ConflictException('Dining session is not active for this QR table');
        }
        // Lock only the verified row, with its table and eligibility checked at acquisition.
        const locked = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
          SELECT "id" FROM "dining_sessions"
          WHERE "id" = ${session.id}::uuid AND "table_id" = ${table.id}::uuid AND "status" = 'OPEN'
          FOR UPDATE
        `);
        if (locked.length !== 1) throw new ConflictException('Dining session is not active for this QR table');
        return this.createOrderInTransaction(tx, session.id, dto.items, user, 'CUSTOMER');
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Customer order could not be completed');
    }
  }

  async cancelOwnOrder(id: string, user: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      // Serialize cancellation and preparation on the parent before reading item state.
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const order = await tx.order.findUnique({
        where: { id },
        select: {
          id: true,
          customerId: true,
          status: true,
          sessionId: true,
          orderItems: { select: { itemStatus: true } },
          session: {
            select: {
              bills: {
                where: { status: { not: 'VOIDED' } },
                select: { id: true, payments: { select: { id: true } } },
              },
            },
          },
        },
      });
      if (!order || order.customerId !== user.userId) throw new NotFoundException('Order not found');
      if (order.status !== OrderStatus.CREATED && order.status !== OrderStatus.CONFIRMED) {
        throw new ConflictException('Order cannot be cancelled after preparation starts');
      }
      if (order.orderItems.some((item) => item.itemStatus !== OrderItemStatus.PENDING && item.itemStatus !== OrderItemStatus.REJECTED)) {
        throw new ConflictException('Order cannot be cancelled after preparation starts');
      }
      if (order.session.bills.length) {
        throw new ConflictException('Order cannot be cancelled after a bill has been created');
      }
      const updated = await tx.order.updateMany({
        where: { id, customerId: user.userId, status: order.status },
        data: { status: OrderStatus.CANCELLED },
      });
      if (updated.count !== 1) throw new ConflictException('Order state changed; retry after reloading');
      const cancelled = await tx.order.findUniqueOrThrow({ where: { id }, select: orderSelect });
      await tx.auditLog.create({ data: { userId: user.userId, action: 'CUSTOMER_ORDER_CANCELLED', entityName: 'orders', entityId: id, oldValues: { status: order.status }, newValues: { status: OrderStatus.CANCELLED } } });
      return cancelled;
    });
  }

  private async createOrder(
    sessionId: string,
    items: CreateStaffOrderDto['items'],
    user: AuthenticatedUser,
    kind: 'STAFF' | 'CUSTOMER',
  ) {
    return lifecycleTransaction(
      this.prisma,
      async (tx) => {
        const located = await tx.diningSession.findUnique({ where: { id: sessionId }, select: { tableId: true } });
        if (!located) throw new ConflictException('Orders can only be added to an open dining session');
        await lockTable(tx, located.tableId);
        await lockSession(tx, sessionId);
        const session = await tx.diningSession.findUnique({
          where: { id: sessionId },
          select: { tableId: true, status: true, table: { select: { status: true } } },
        });
        if (!session || session.tableId !== located.tableId || session.status !== SessionStatus.OPEN ||
            session.table.status !== TableStatus.OCCUPIED) {
          throw new ConflictException('Orders can only be added to an open dining session');
        }
        if (kind === 'STAFF' && user.role === RoleName.WAITER) {
          await this.lockWaiterAssignment(tx, session.tableId, user.userId);
        }
        return this.createOrderInTransaction(tx, sessionId, items, user, kind);
      },
    );
  }

  private async createOrderInTransaction(
    tx: Prisma.TransactionClient,
    sessionId: string,
    items: CreateStaffOrderDto['items'],
    user: AuthenticatedUser,
    kind: 'STAFF' | 'CUSTOMER',
  ) {
    for (const item of items) assertNumber(item.quantity, 1, 100);
    if (!items.length) throw new BadRequestException('At least one order item is required');
    if (new Set(items.map((item) => item.menuItemId)).size !== items.length) {
      throw new BadRequestException('A menu item may appear only once per order');
    }
    const menuItems = await tx.menuItem.findMany({
      where: {
        id: { in: items.map((item) => item.menuItemId) },
        isAvailable: true,
        category: { isActive: true },
      },
      select: { id: true, name: true, price: true, costPrice: true },
    });
    if (menuItems.length !== items.length) {
      throw new UnprocessableEntityException('One or more menu items are unavailable');
    }
    const byId = new Map(menuItems.map((item) => [item.id, item]));
    let total = new Prisma.Decimal(0);
    const orderItems = items.map((item) => {
      const menuItem = byId.get(item.menuItemId)!;
      total = total.plus(menuItem.price.mul(item.quantity));
      return {
        menuItemId: menuItem.id,
        quantity: item.quantity,
        unitPrice: menuItem.price,
        costPrice: menuItem.costPrice ?? new Prisma.Decimal(0),
        notes: item.notes,
      };
    });
    assertMoney(total);
    const order = await tx.order.create({
      data: {
        orderCode: `ORD-${randomUUID().replaceAll('-', '').slice(0, 20).toUpperCase()}`,
        sessionId,
        waiterId: kind === 'STAFF' && user.role === RoleName.WAITER ? user.userId : undefined,
        customerId: kind === 'CUSTOMER' ? user.userId : undefined,
        totalAmount: total,
        orderItems: { create: orderItems },
      },
      select: orderSelect,
    });
    await tx.auditLog.create({ data: { userId: user.userId, action: kind === 'CUSTOMER' ? 'CUSTOMER_ORDER_CREATED' : 'STAFF_ORDER_CREATED', entityName: 'orders', entityId: order.id, newValues: { sessionId, itemCount: items.length, totalAmount: total.toString(), customerId: kind === 'CUSTOMER' ? user.userId : null } } });
    return order;
  }

  private async lockWaiterAssignment(tx: Prisma.TransactionClient, tableId: string, waiterId: string) {
    // A concurrent assignment end must wait until the authorized write commits.
    const [assignment] = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT "id" FROM "table_waiter_assignments"
      WHERE "table_id" = ${tableId}::uuid AND "waiter_id" = ${waiterId}::uuid
        AND "ended_at" IS NULL
      ORDER BY "id" LIMIT 1 FOR SHARE
    `);
    if (!assignment) throw new ForbiddenException('Waiter is not assigned to this table');
    return assignment.id;
  }

  private async assertWaiterAssigned(
    user: AuthenticatedUser,
    tableId: string,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    if (user.role !== RoleName.WAITER) return;
    const assignment = await tx.tableWaiterAssignment.findFirst({
      where: { waiterId: user.userId, tableId, endedAt: null },
      select: { id: true },
    });
    if (!assignment) throw new ForbiddenException('Waiter is not assigned to this table');
  }
}
