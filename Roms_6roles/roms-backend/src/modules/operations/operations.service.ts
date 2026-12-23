import { assertMoney, assertNumber } from '../numeric.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma, RoleName, SessionStatus, TableStatus, OrderStatus, OrderItemStatus, ReservationStatus } from '../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import { lifecycleTransaction, lockSession, lockTable } from './lifecycle-locks.js';
import type {
  AssignWaiterDto,
  CreateCustomerDineInOrderDto,
  CreateCustomerOrderDto,
  CreateDiningSessionDto,
  CreateStaffOrderDto,
  CreateTableDto,
  CustomerWaiterCallDto,
  MergeTablesDto,
  OrderListQueryDto,
  ReassignWaiterDto,
  SeatPreOrderReservationDto,
  SplitOrderItemsDto,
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
  customerId: true,
  status: true,
  totalAmount: true,
  createdAt: true,
  updatedAt: true,
  customer: { select: { id: true, fullName: true, phone: true } },
  waiter: { select: { id: true, fullName: true } },
  session: {
    select: {
      id: true,
      sessionCode: true,
      customerCount: true,
      reservation: { select: { id: true, guestName: true, guestPhone: true } },
      table: {
        select: {
          id: true,
          tableNumber: true,
          floor: true,
          waiterAssignments: {
            where: { endedAt: null },
            take: 1,
            select: { waiter: { select: { id: true, fullName: true } } },
          },
        },
      },
    },
  },
  orderItems: {
    select: {
      id: true,
      menuItemId: true,
      quantity: true,
      unitPrice: true,
      notes: true,
      itemStatus: true,
      rejectionReason: true,
      createdAt: true,
      menuItem: { select: { name: true, category: { select: { name: true } } } },
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.OrderSelect;

const orderListSelect = {
  id: true,
  orderCode: true,
  sessionId: true,
  waiterId: true,
  customerId: true,
  status: true,
  totalAmount: true,
  createdAt: true,
  updatedAt: true,
  customer: { select: { id: true, fullName: true, phone: true } },
  waiter: { select: { id: true, fullName: true } },
  session: {
    select: {
      id: true,
      sessionCode: true,
      customerCount: true,
      reservation: { select: { id: true, guestName: true, guestPhone: true } },
      table: {
        select: {
          id: true,
          tableNumber: true,
          floor: true,
          waiterAssignments: {
            where: { endedAt: null },
            take: 1,
            select: { waiter: { select: { id: true, fullName: true } } },
          },
        },
      },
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

function extractReservationPreOrderLines(newValues: Prisma.JsonValue | null | undefined) {
  if (!newValues || typeof newValues !== 'object' || Array.isArray(newValues)) {
    return [];
  }
  const rawItems = (newValues as Prisma.JsonObject).preOrderItems;
  if (!Array.isArray(rawItems)) return [];
  const lines: Array<{
    menuItemId: string;
    quantity: number;
    menuItemName: string | null;
    unitPrice: string | null;
  }> = [];
  for (const item of rawItems) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const obj = item as Prisma.JsonObject;
    const menuItemId = typeof obj.menuItemId === 'string' ? obj.menuItemId : null;
    const qty = Number(obj.quantity ?? 0);
    if (!menuItemId || !Number.isInteger(qty) || qty < 1) continue;
    lines.push({
      menuItemId,
      quantity: qty,
      menuItemName: typeof obj.menuItemName === 'string' ? obj.menuItemName : null,
      unitPrice:
        typeof obj.unitPrice === 'string' || typeof obj.unitPrice === 'number'
          ? String(obj.unitPrice)
          : null,
    });
  }
  return lines;
}

@Injectable()
export class OperationsService implements OnModuleInit, OnModuleDestroy {
  private preOrderReminderTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly realtime?: RealtimeGateway,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === 'test' || process.env.VITEST) return;
    this.preOrderReminderTimer = setInterval(() => {
      void this.checkAndAlertDuePreOrderReservations().catch(() => undefined);
    }, 15_000);
    this.preOrderReminderTimer.unref?.();
  }

  onModuleDestroy() {
    if (this.preOrderReminderTimer) {
      clearInterval(this.preOrderReminderTimer);
      this.preOrderReminderTimer = null;
    }
  }

  async listTables(_user: AuthenticatedUser) {
    const tables = await this.prisma.table.findMany({
      orderBy: [{ floor: 'asc' }, { tableNumber: 'asc' }],
      select: tableSelect,
    });
    if (
      typeof this.prisma.auditLog?.findMany !== 'function' ||
      typeof this.prisma.diningSession?.findMany !== 'function'
    ) {
      return tables;
    }
    const mergeLogs = await this.prisma.auditLog.findMany({
      where: { entityName: 'dining_sessions', action: 'TABLES_MERGED' },
      orderBy: { createdAt: 'desc' },
      take: 40,
      select: { entityId: true, newValues: true },
    });
    if (!mergeLogs.length) return tables;
    const sessionIds = [
      ...new Set(mergeLogs.map((l) => l.entityId).filter((v): v is string => Boolean(v))),
    ];
    const openSessions = sessionIds.length
      ? await this.prisma.diningSession.findMany({
          where: { id: { in: sessionIds }, status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
          select: { id: true },
        })
      : [];
    const activeSet = new Set(openSessions.map((s) => s.id));
    const groupByTableId = new Map<
      string,
      {
        groupId: string;
        primaryTableId: string;
        primaryTableNumber: string;
        tableIds: string[];
        tableNumbers: string[];
      }
    >();
    for (const log of mergeLogs) {
      if (!log.entityId || !activeSet.has(log.entityId)) continue;
      const val = (log.newValues ?? {}) as Prisma.JsonObject;
      const tableIds = Array.isArray(val.tableIds)
        ? val.tableIds.filter((x): x is string => typeof x === 'string')
        : [];
      const tableNumbers = Array.isArray(val.tableNumbers)
        ? val.tableNumbers.filter((x): x is string => typeof x === 'string')
        : [];
      const primaryTableId = typeof val.primaryTableId === 'string' ? val.primaryTableId : '';
      const primaryTableNumber =
        typeof val.primaryTableNumber === 'string' ? val.primaryTableNumber : '';
      const groupId = typeof val.groupId === 'string' ? val.groupId : log.entityId;
      if (!primaryTableId || tableIds.length < 2) continue;
      for (const tid of tableIds) {
        if (!groupByTableId.has(tid)) {
          groupByTableId.set(tid, {
            groupId,
            primaryTableId,
            primaryTableNumber,
            tableIds,
            tableNumbers,
          });
        }
      }
    }
    return tables.map((t) => ({
      ...t,
      mergeGroup: groupByTableId.get(t.id) ?? null,
    }));
  }

  async getTable(id: string, _user: AuthenticatedUser) {
    const table = await this.prisma.table.findUnique({ where: { id }, select: tableSelect });
    if (!table) throw new NotFoundException('Table not found');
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
      throw new ForbiddenException('Table status changes require authorized management or waiter access');
    }
    return lifecycleTransaction(this.prisma, async (tx) => {
      await lockTable(tx, id);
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

  async mergeTables(dto: MergeTablesDto, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.WAITER && actor.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Waiter or Manager access is required');
    }
    const sortedIds = [...new Set(dto.tableIds.map((id) => id.trim()))].sort();
    if (sortedIds.length < 2) {
      throw new BadRequestException('Select at least 2 tables to merge');
    }
    if (!sortedIds.includes(dto.primaryTableId)) {
      throw new BadRequestException('Primary table must be included in merged tables');
    }

    const outcome = await lifecycleTransaction(this.prisma, async (tx) => {
      for (const id of sortedIds) {
        await lockTable(tx, id);
      }

      const tables = await tx.table.findMany({
        where: { id: { in: sortedIds } },
        select: {
          id: true,
          tableNumber: true,
          floor: true,
          capacity: true,
          status: true,
          diningSessions: {
            where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
            select: {
              id: true,
              sessionCode: true,
              status: true,
              customerCount: true,
              bills: {
                where: { status: { not: 'VOIDED' } },
                select: { id: true, status: true, discountAmount: true, payments: { select: { id: true } } },
              },
            },
            orderBy: { startTime: 'desc' },
          },
        },
      });
      if (tables.length !== sortedIds.length) {
        throw new NotFoundException('One or more selected tables were not found');
      }

      for (const table of tables) {
        if (table.status !== TableStatus.AVAILABLE && table.status !== TableStatus.OCCUPIED) {
          throw new ConflictException(`Bàn ${table.tableNumber} hiện ở trạng thái ${table.status}, không thể gộp`);
        }
        if (table.diningSessions.some((s) => s.status === SessionStatus.PAYING)) {
          throw new ConflictException(`Bàn ${table.tableNumber} đang chờ thanh toán, không thể gộp`);
        }
        for (const sess of table.diningSessions) {
          if (sess.bills.some((b) => b.payments.length > 0 || b.status !== 'UNPAID')) {
            throw new ConflictException(`Bàn ${table.tableNumber} đã có hóa đơn thanh toán, không thể gộp`);
          }
        }
      }

      const byId = new Map(tables.map((t) => [t.id, t]));
      const primaryTable = byId.get(dto.primaryTableId)!;
      const allOpenSessions = tables.flatMap((t) => t.diningSessions);
      const totalCustomerCount = Math.max(
        1,
        allOpenSessions.reduce((sum, s) => sum + (s.customerCount || 1), 0),
      );

      let primarySession = primaryTable.diningSessions[0] ?? null;
      if (primarySession) {
        await lockSession(tx, primarySession.id);
        await tx.diningSession.update({
          where: { id: primarySession.id },
          data: { customerCount: totalCustomerCount },
        });
      } else {
        await tx.table.update({
          where: { id: primaryTable.id },
          data: { status: TableStatus.OCCUPIED },
        });
        const created = await tx.diningSession.create({
          data: {
            sessionCode: `SES-${randomUUID().replaceAll('-', '').slice(0, 14).toUpperCase()}`,
            tableId: primaryTable.id,
            openedById: actor.userId,
            customerCount: totalCustomerCount,
            status: SessionStatus.OPEN,
          },
          select: { id: true, sessionCode: true, status: true, customerCount: true },
        });
        primarySession = { ...created, bills: [] };
      }

      const movedOrderIds: string[] = [];
      const closedSessionIds: string[] = [];

      for (const table of tables) {
        if (table.id === primaryTable.id) continue;
        for (const secSession of table.diningSessions) {
          await lockSession(tx, secSession.id);
          await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "session_id" = ${secSession.id}::uuid FOR UPDATE`);
          const ordersToMove = await tx.order.findMany({
            where: { sessionId: secSession.id },
            select: { id: true },
          });
          if (ordersToMove.length > 0) {
            movedOrderIds.push(...ordersToMove.map((o) => o.id));
            await tx.order.updateMany({
              where: { sessionId: secSession.id },
              data: { sessionId: primarySession.id },
            });
          }
          await tx.bill.updateMany({
            where: { sessionId: secSession.id, status: 'UNPAID' },
            data: { status: 'VOIDED' },
          });
          await tx.diningSession.update({
            where: { id: secSession.id },
            data: {
              status: SessionStatus.CLOSED,
              endTime: new Date(),
              closedById: actor.userId,
            },
          });
          closedSessionIds.push(secSession.id);
        }
        await tx.table.update({
          where: { id: table.id },
          data: { status: TableStatus.OCCUPIED },
        });
      }

      await this.syncDraftBillAmounts(tx, primarySession.id);

      const groupId = randomUUID();
      const totalCapacity = tables.reduce((sum, t) => sum + t.capacity, 0);
      const tableNumbers = tables.map((t) => t.tableNumber);

      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          action: 'TABLES_MERGED',
          entityName: 'dining_sessions',
          entityId: primarySession.id,
          newValues: {
            groupId,
            primaryTableId: primaryTable.id,
            primaryTableNumber: primaryTable.tableNumber,
            tableIds: sortedIds,
            tableNumbers,
            totalCapacity,
            primarySessionId: primarySession.id,
            closedSessionIds,
            movedOrderIds,
          },
        },
      });

      return {
        groupId,
        primaryTableId: primaryTable.id,
        primaryTableNumber: primaryTable.tableNumber,
        primarySessionId: primarySession.id,
        tableIds: sortedIds,
        tableNumbers,
        totalCapacity,
        movedOrderCount: movedOrderIds.length,
        closedSessionIds,
      };
    });

    this.realtime?.emitTableTopologyUpdated({
      action: 'MERGED',
      tableIds: outcome.tableIds,
      primaryTableId: outcome.primaryTableId,
      sessionIds: [outcome.primarySessionId, ...outcome.closedSessionIds],
    });

    return outcome;
  }

  async splitOrderItems(sourceTableId: string, dto: SplitOrderItemsDto, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.WAITER && actor.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Waiter or Manager access is required');
    }
    if (sourceTableId === dto.targetTableId) {
      throw new BadRequestException('Bàn đích phải khác bàn nguồn');
    }
    if (!dto.items.length) {
      throw new BadRequestException('Vui lòng chọn ít nhất một món để tách');
    }

    const pairLockOrder = [sourceTableId, dto.targetTableId].sort();
    const outcome = await lifecycleTransaction(this.prisma, async (tx) => {
      for (const tid of pairLockOrder) {
        await lockTable(tx, tid);
      }

      const sourceTable = await tx.table.findUnique({
        where: { id: sourceTableId },
        select: {
          id: true,
          tableNumber: true,
          status: true,
          diningSessions: {
            where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
            select: {
              id: true,
              status: true,
              bills: {
                where: { status: { not: 'VOIDED' } },
                select: { id: true, status: true, payments: { select: { id: true } } },
              },
            },
            take: 2,
            orderBy: { startTime: 'desc' },
          },
        },
      });
      const targetTable = await tx.table.findUnique({
        where: { id: dto.targetTableId },
        select: {
          id: true,
          tableNumber: true,
          status: true,
          diningSessions: {
            where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
            select: {
              id: true,
              status: true,
              bills: {
                where: { status: { not: 'VOIDED' } },
                select: { id: true, status: true, payments: { select: { id: true } } },
              },
            },
            take: 2,
            orderBy: { startTime: 'desc' },
          },
        },
      });

      if (!sourceTable || !targetTable) {
        throw new NotFoundException('Không tìm thấy bàn nguồn hoặc bàn đích');
      }

      const sourceSession = sourceTable.diningSessions[0] ?? null;
      if (!sourceSession || sourceSession.status !== SessionStatus.OPEN) {
        throw new ConflictException(`Bàn ${sourceTable.tableNumber} không có phiên phục vụ đang mở để tách món`);
      }
      if (sourceSession.bills.some((b) => b.payments.length > 0 || b.status !== 'UNPAID')) {
        throw new ConflictException('Không thể tách món từ bàn đã có giao dịch thanh toán');
      }

      if (targetTable.status !== TableStatus.AVAILABLE && targetTable.status !== TableStatus.OCCUPIED) {
        throw new ConflictException(`Bàn đích ${targetTable.tableNumber} hiện không khả dụng để nhận món`);
      }
      const existingTargetSession = targetTable.diningSessions[0] ?? null;
      if (existingTargetSession && existingTargetSession.status !== SessionStatus.OPEN) {
        throw new ConflictException(`Bàn đích ${targetTable.tableNumber} đang chờ thanh toán`);
      }
      if (existingTargetSession?.bills.some((b) => b.payments.length > 0 || b.status !== 'UNPAID')) {
        throw new ConflictException(`Bàn đích ${targetTable.tableNumber} đã có hóa đơn thanh toán`);
      }

      await lockSession(tx, sourceSession.id);
      if (existingTargetSession) {
        await lockSession(tx, existingTargetSession.id);
      }

      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "session_id" = ${sourceSession.id}::uuid FOR UPDATE`);

      const requestedById = new Map<string, number>();
      for (const reqLine of dto.items) {
        assertNumber(reqLine.quantity, 1, 100);
        if (requestedById.has(reqLine.orderItemId)) {
          throw new BadRequestException('Mỗi món chỉ được khai báo một lần trong yêu cầu tách');
        }
        requestedById.set(reqLine.orderItemId, reqLine.quantity);
      }

      const sourceItems = await tx.orderItem.findMany({
        where: {
          id: { in: [...requestedById.keys()] },
          order: { sessionId: sourceSession.id, status: { not: OrderStatus.CANCELLED } },
        },
        select: {
          id: true,
          orderId: true,
          menuItemId: true,
          quantity: true,
          unitPrice: true,
          costPrice: true,
          notes: true,
          itemStatus: true,
          menuItem: { select: { name: true } },
        },
      });

      if (sourceItems.length !== requestedById.size) {
        throw new ConflictException('Một hoặc nhiều món không thuộc phiên bàn nguồn hoặc đã bị hủy');
      }

      for (const line of sourceItems) {
        const moveQty = requestedById.get(line.id)!;
        if (line.itemStatus === OrderItemStatus.REJECTED) {
          throw new ConflictException(`Món ${line.menuItem.name} đã bị từ chối, không thể tách`);
        }
        if (moveQty > line.quantity) {
          throw new ConflictException(
            `Số lượng tách cho ${line.menuItem.name} (${moveQty}) vượt quá số lượng hiện có (${line.quantity})`,
          );
        }
      }

      let targetSessionId = existingTargetSession?.id ?? '';
      if (!targetSessionId) {
        await tx.table.update({
          where: { id: targetTable.id },
          data: { status: TableStatus.OCCUPIED },
        });
        const createdSession = await tx.diningSession.create({
          data: {
            sessionCode: `SES-${randomUUID().replaceAll('-', '').slice(0, 14).toUpperCase()}`,
            tableId: targetTable.id,
            openedById: actor.userId,
            customerCount: 1,
            status: SessionStatus.OPEN,
          },
          select: { id: true },
        });
        targetSessionId = createdSession.id;
      }

      const splitStatuses = sourceItems.map((l) => l.itemStatus);
      const targetOrderStatus = splitStatuses.every((s) => s === OrderItemStatus.SERVED)
        ? OrderStatus.SERVED
        : splitStatuses.some(
              (s) => s === OrderItemStatus.COOKING || s === OrderItemStatus.READY || s === OrderItemStatus.SERVED,
            )
          ? OrderStatus.IN_PROGRESS
          : OrderStatus.CREATED;

      const targetTotal = sourceItems.reduce((sum, line) => {
        const moveQty = requestedById.get(line.id)!;
        return sum.plus(line.unitPrice.mul(moveQty));
      }, new Prisma.Decimal(0));
      assertMoney(targetTotal);

      const targetOrder = await tx.order.create({
        data: {
          orderCode: `ORD-${randomUUID().replaceAll('-', '').slice(0, 20).toUpperCase()}`,
          sessionId: targetSessionId,
          waiterId: actor.role === RoleName.WAITER ? actor.userId : undefined,
          status: targetOrderStatus,
          totalAmount: targetTotal,
        },
        select: { id: true, orderCode: true },
      });

      const affectedOrderIds = new Set<string>();
      const movedDetails: Array<{
        orderItemId: string;
        menuItemId: string;
        dishName: string;
        quantityMoved: number;
      }> = [];

      for (const line of sourceItems) {
        const moveQty = requestedById.get(line.id)!;
        affectedOrderIds.add(line.orderId);
        movedDetails.push({
          orderItemId: line.id,
          menuItemId: line.menuItemId,
          dishName: line.menuItem.name,
          quantityMoved: moveQty,
        });

        if (moveQty === line.quantity) {
          await tx.orderItem.update({
            where: { id: line.id },
            data: { orderId: targetOrder.id },
          });
        } else {
          await tx.orderItem.update({
            where: { id: line.id },
            data: { quantity: line.quantity - moveQty },
          });
          await tx.orderItem.create({
            data: {
              orderId: targetOrder.id,
              menuItemId: line.menuItemId,
              quantity: moveQty,
              unitPrice: line.unitPrice,
              costPrice: line.costPrice,
              notes: line.notes,
              itemStatus: line.itemStatus,
            },
          });
        }
      }

      for (const srcOrderId of affectedOrderIds) {
        const remainingLines = await tx.orderItem.findMany({
          where: { orderId: srcOrderId, itemStatus: { not: OrderItemStatus.REJECTED } },
          select: { unitPrice: true, quantity: true, itemStatus: true },
        });
        const newSrcTotal = remainingLines.reduce(
          (sum, l) => sum.plus(l.unitPrice.mul(l.quantity)),
          new Prisma.Decimal(0),
        );
        const newSrcStatus = !remainingLines.length
          ? OrderStatus.CANCELLED
          : remainingLines.every((l) => l.itemStatus === OrderItemStatus.SERVED)
            ? OrderStatus.SERVED
            : undefined;
        await tx.order.update({
          where: { id: srcOrderId },
          data: {
            totalAmount: newSrcTotal,
            ...(newSrcStatus ? { status: newSrcStatus } : {}),
          },
        });
      }

      await this.syncDraftBillAmounts(tx, sourceSession.id);
      await this.syncDraftBillAmounts(tx, targetSessionId);

      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          action: 'ORDER_ITEMS_SPLIT',
          entityName: 'dining_sessions',
          entityId: sourceSession.id,
          newValues: {
            sourceTableId: sourceTable.id,
            sourceTableNumber: sourceTable.tableNumber,
            targetTableId: targetTable.id,
            targetTableNumber: targetTable.tableNumber,
            sourceSessionId: sourceSession.id,
            targetSessionId,
            targetOrderId: targetOrder.id,
            targetOrderCode: targetOrder.orderCode,
            movedItems: movedDetails,
          },
        },
      });

      return {
        sourceTableId: sourceTable.id,
        sourceTableNumber: sourceTable.tableNumber,
        targetTableId: targetTable.id,
        targetTableNumber: targetTable.tableNumber,
        sourceSessionId: sourceSession.id,
        targetSessionId,
        targetOrderId: targetOrder.id,
        targetOrderCode: targetOrder.orderCode,
        movedItems: movedDetails,
      };
    });

    this.realtime?.emitTableTopologyUpdated({
      action: 'SPLIT',
      tableIds: [sourceTableId, dto.targetTableId],
      targetTableId: dto.targetTableId,
      sessionIds: [outcome.sourceSessionId, outcome.targetSessionId],
    });

    return outcome;
  }

  private async syncDraftBillAmounts(tx: Prisma.TransactionClient, sessionId: string) {
    const bills = await tx.bill.findMany({
      where: { sessionId, status: 'UNPAID' },
      select: { id: true, discountAmount: true, payments: { select: { id: true } } },
    });
    const draftBills = bills.filter((b) => b.payments.length === 0);
    if (!draftBills.length) return;
    const activeOrders = await tx.order.findMany({
      where: { sessionId, status: { not: OrderStatus.CANCELLED } },
      select: { totalAmount: true },
    });
    const subtotal = activeOrders.reduce((sum, o) => sum.plus(o.totalAmount), new Prisma.Decimal(0));
    for (const bill of draftBills) {
      if (subtotal.lte(0)) {
        await tx.bill.update({ where: { id: bill.id }, data: { status: 'VOIDED' } });
      } else {
        const finalAmount = Prisma.Decimal.max(0, subtotal.minus(bill.discountAmount));
        await tx.bill.update({
          where: { id: bill.id },
          data: { subtotalAmount: subtotal, finalAmount },
        });
      }
    }
  }

  async listSessions(_user: AuthenticatedUser, tableId?: string) {
    return this.prisma.diningSession.findMany({
      where: {
        ...(tableId ? { tableId } : {}),
      },
      orderBy: { startTime: 'desc' },
      select: sessionSelect,
    });
  }

  async getSession(id: string, _user: AuthenticatedUser) {
    const session = await this.prisma.diningSession.findUnique({
      where: { id },
      select: sessionSelect,
    });
    if (!session) throw new NotFoundException('Dining session not found');
    return session;
  }

  async callForPayment(id: string, actor: AuthenticatedUser) {
    if (actor.role !== 'WAITER') throw new ForbiddenException('Waiter access required');
    return this.prisma.$transaction(async tx => {
      const located = await tx.diningSession.findFirst({ where: { id }, select: { tableId: true } });
      if (!located) throw new NotFoundException('Session not found');
      await lockTable(tx, located.tableId);
      await lockSession(tx, id);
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
        newValues: { tableId: located.tableId, orderIds: session.orders.map(o => o.id) } }, select });
    });
  }

  async listCashierSessions(actor: AuthenticatedUser, includeClosed = false) {
    if (actor.role !== RoleName.CASHIER && actor.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Cashier or Manager access is required');
    }

    const activeWhere: Prisma.DiningSessionWhereInput = {
      status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] },
    };

    const sessionQuerySelect = {
      id: true,
      sessionCode: true,
      status: true,
      customerCount: true,
      startTime: true,
      endTime: true,
      tableId: true,
      table: {
        select: {
          id: true,
          tableNumber: true,
          floor: true,
          capacity: true,
          status: true,
        },
      },
      reservation: {
        select: {
          id: true,
          guestName: true,
          guestPhone: true,
          partySize: true,
        },
      },
      orders: {
        where: { status: { not: OrderStatus.CANCELLED } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          orderCode: true,
          status: true,
          totalAmount: true,
          createdAt: true,
          customer: { select: { id: true, fullName: true, phone: true } },
          waiter: { select: { id: true, fullName: true } },
          orderItems: {
            where: { itemStatus: { not: OrderItemStatus.REJECTED } },
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              menuItemId: true,
              quantity: true,
              unitPrice: true,
              notes: true,
              itemStatus: true,
              menuItem: { select: { id: true, name: true } },
            },
          },
        },
      },
      bills: {
        where: { status: { not: 'VOIDED' } },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          billCode: true,
          status: true,
          subtotalAmount: true,
          discountAmount: true,
          finalAmount: true,
          promotionId: true,
          cashier: { select: { fullName: true } },
          promotion: { select: { code: true } },
          createdAt: true,
          updatedAt: true,
          payments: {
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              paymentMethod: true,
              amountPaid: true,
              changeAmount: true,
              status: true,
              transactionCode: true,
              createdAt: true,
            },
          },
        },
      },
    } satisfies Prisma.DiningSessionSelect;

    const [openRows, closedRows] = await Promise.all([
      this.prisma.diningSession.findMany({
        where: activeWhere,
        orderBy: { startTime: 'desc' },
        select: sessionQuerySelect,
      }),
      includeClosed
        ? this.prisma.diningSession.findMany({
            where: { status: SessionStatus.CLOSED },
            orderBy: [{ endTime: 'desc' }, { startTime: 'desc' }],
            take: 30,
            select: sessionQuerySelect,
          })
        : Promise.resolve([]),
    ]);

    const rows = [...openRows, ...closedRows];
    if (!rows.length) return [];

    const sessionIds = rows.map((r) => r.id);
    const [paymentLogs, mergeLogs] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: {
          entityName: 'dining_sessions',
          entityId: { in: sessionIds },
          action: 'PAYMENT_CALLED',
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          entityId: true,
          createdAt: true,
          newValues: true,
          user: { select: { fullName: true } },
        },
      }),
      this.prisma.auditLog.findMany({
        where: {
          entityName: 'dining_sessions',
          entityId: { in: sessionIds },
          action: 'TABLES_MERGED',
        },
        orderBy: { createdAt: 'desc' },
        select: { entityId: true, newValues: true },
      }),
    ]);

    const ackLogs = paymentLogs.length
      ? await this.prisma.auditLog.findMany({
          where: {
            entityName: 'audit_logs',
            entityId: { in: paymentLogs.map((l) => l.id) },
            action: 'WAITER_ALERT_ACKNOWLEDGED',
          },
          select: { entityId: true, createdAt: true },
        })
      : [];
    const ackByCallId = new Map(ackLogs.map((a) => [a.entityId, a]));

    const latestCallBySession = new Map<
      string,
      {
        callId: string;
        createdAt: Date;
        requestedBy: string | null;
        acknowledged: boolean;
        acknowledgedAt: Date | null;
      }
    >();
    for (const log of paymentLogs) {
      if (!log.entityId || latestCallBySession.has(log.entityId)) continue;
      const val = (log.newValues ?? {}) as Prisma.JsonObject;
      const ack = ackByCallId.get(log.id);
      latestCallBySession.set(log.entityId, {
        callId: log.id,
        createdAt: log.createdAt,
        requestedBy:
          typeof val.requestedBy === 'string'
            ? val.requestedBy
            : log.user?.fullName ?? null,
        acknowledged: Boolean(ack),
        acknowledgedAt: ack?.createdAt ?? null,
      });
    }

    const mergeBySession = new Map<string, { tableNumbers: string[]; primaryTableNumber: string }>();
    for (const m of mergeLogs) {
      if (!m.entityId || mergeBySession.has(m.entityId)) continue;
      const val = (m.newValues ?? {}) as Prisma.JsonObject;
      const nums = Array.isArray(val.tableNumbers)
        ? val.tableNumbers.filter((x): x is string => typeof x === 'string')
        : [];
      const primary = typeof val.primaryTableNumber === 'string' ? val.primaryTableNumber : '';
      if (nums.length >= 2) {
        mergeBySession.set(m.entityId, { tableNumbers: nums, primaryTableNumber: primary });
      }
    }

    return rows
      .filter((s) => s.orders.length > 0 || s.bills.length > 0 || latestCallBySession.has(s.id))
      .map((s) => {
        const call = latestCallBySession.get(s.id) ?? null;
        const merge = mergeBySession.get(s.id) ?? null;
        const items = s.orders.flatMap((o) =>
          o.orderItems.map((line) => ({
            id: line.id,
            orderId: o.id,
            orderCode: o.orderCode,
            orderCreatedAt: o.createdAt,
            menuItemId: line.menuItemId,
            name: line.menuItem.name,
            quantity: line.quantity,
            unitPrice: Number(line.unitPrice),
            lineTotal: Number(line.unitPrice) * line.quantity,
            notes: line.notes ?? null,
            itemStatus: line.itemStatus,
          })),
        );
        const subtotal = items.reduce((sum, l) => sum + l.lineTotal, 0);
        const totalItemCount = items.reduce((sum, l) => sum + l.quantity, 0);
        const allServed = items.length > 0 && items.every((l) => l.itemStatus === OrderItemStatus.SERVED);
        const customerObj =
          s.orders.find((o) => o.customer)?.customer ??
          (s.reservation
            ? { id: s.reservation.id, fullName: s.reservation.guestName, phone: s.reservation.guestPhone }
            : null);

        const bills = s.bills.map((b) => ({
          ...b,
          subtotalAmount: Number(b.subtotalAmount),
          discountAmount: Number(b.discountAmount),
          finalAmount: Number(b.finalAmount),
          payments: b.payments.map((p) => ({
            ...p,
            amountPaid: Number(p.amountPaid),
            changeAmount: Number(p.changeAmount),
          })),
        }));

        const allBillsPaid = bills.length > 0 && bills.every((b) => b.status === 'PAID');
        const hasPendingTransfer = bills.some((b) => b.payments.some((p) => p.status === 'PENDING'));
        const paymentRequested = Boolean(call) || s.status === SessionStatus.PAYING;
        const queueState: 'PAID' | 'PAYMENT_REQUESTED' | 'ACTIVE' =
          s.status === SessionStatus.CLOSED
            ? 'PAID'
            : paymentRequested ||
                allBillsPaid ||
                bills.some((b) => b.status === 'UNPAID' || b.status === 'PARTIALLY_PAID')
              ? 'PAYMENT_REQUESTED'
              : 'ACTIVE';

        return {
          sessionId: s.id,
          sessionCode: s.sessionCode,
          sessionStatus: s.status,
          queueState,
          startTime: s.startTime,
          endTime: s.endTime,
          customerCount: s.customerCount,
          customerName: customerObj?.fullName ?? null,
          customerPhone: customerObj?.phone ?? null,
          table: s.table,
          mergeGroup: merge,
          orders: s.orders.map((o) => ({
            id: o.id,
            orderCode: o.orderCode,
            status: o.status,
            totalAmount: Number(o.totalAmount),
            createdAt: o.createdAt,
            waiterName: o.waiter?.fullName ?? null,
          })),
          items,
          itemLineCount: items.length,
          totalItemCount,
          subtotal: Number(subtotal.toFixed(2)),
          allServed,
          orderStatus: s.orders[0]?.status ?? null,
          paymentStatus: allBillsPaid
            ? 'PAID'
            : hasPendingTransfer
              ? 'PENDING_VERIFICATION'
              : bills.some((b) => b.status === 'PARTIALLY_PAID')
                ? 'PARTIALLY_PAID'
                : 'UNPAID',
          paymentRequested,
          paymentCallId: call?.callId ?? null,
          paymentRequestedAt: call?.createdAt ?? null,
          paymentRequestedBy: call?.requestedBy ?? null,
          waiterAcknowledged: call?.acknowledged ?? false,
          waiterAcknowledgedAt: call?.acknowledgedAt ?? null,
          bills,
        };
      });
  }

  async paymentCalls() {
    const active = await this.prisma.diningSession.findMany({
      where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] }, table: { status: 'OCCUPIED' } },
      select: { id: true },
    });
    return this.prisma.auditLog.findMany({
      where: { entityName: 'dining_sessions', action: 'PAYMENT_CALLED', entityId: { in: active.map(s => s.id) } },
      orderBy: { createdAt: 'asc' }, select: { id: true, entityId: true, userId: true, createdAt: true, newValues: true },
    });
  }

  async listWaiterAlerts(_actor: AuthenticatedUser) {
    const activeSessions = await this.prisma.diningSession.findMany({
      where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
      select: {
        id: true,
        sessionCode: true,
        status: true,
        table: { select: { id: true, tableNumber: true, floor: true } },
      },
    });
    if (!activeSessions.length) return [];
    const sessionById = new Map(activeSessions.map((s) => [s.id, s]));
    const logs = await this.prisma.auditLog.findMany({
      where: {
        entityName: 'dining_sessions',
        entityId: { in: activeSessions.map((s) => s.id) },
        action: { in: ['WAITER_CALLED', 'PAYMENT_CALLED'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
      select: {
        id: true,
        entityId: true,
        action: true,
        userId: true,
        createdAt: true,
        newValues: true,
        user: { select: { fullName: true } },
      },
    });
    if (!logs.length) return [];
    const ackLogs = await this.prisma.auditLog.findMany({
      where: {
        entityName: 'audit_logs',
        action: 'WAITER_ALERT_ACKNOWLEDGED',
        entityId: { in: logs.map((l) => l.id) },
      },
      select: { entityId: true, createdAt: true, userId: true },
    });
    const ackByAlertId = new Map(ackLogs.map((a) => [a.entityId, a]));

    return logs
      .filter((l) => l.entityId && sessionById.has(l.entityId))
      .map((l) => {
        const session = sessionById.get(l.entityId!)!;
        const payload = (l.newValues ?? {}) as Prisma.JsonObject;
        const ack = ackByAlertId.get(l.id);
        return {
          id: l.id,
          type: l.action === 'PAYMENT_CALLED' ? 'PAYMENT' : 'ASSISTANCE',
          sessionId: session.id,
          sessionCode: session.sessionCode,
          tableId: session.table.id,
          tableNumber: session.table.tableNumber,
          floor: session.table.floor,
          note: typeof payload.note === 'string' ? payload.note : null,
          requestedBy: typeof payload.requestedBy === 'string' ? payload.requestedBy : l.user?.fullName ?? null,
          createdAt: l.createdAt,
          acknowledged: Boolean(ack),
          acknowledgedAt: ack?.createdAt ?? null,
        };
      })
      .filter((alert) => !alert.acknowledged);
  }

  async acknowledgeWaiterAlert(alertId: string, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.WAITER && actor.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Waiter or Manager access required');
    }
    const source = await this.prisma.auditLog.findFirst({
      where: {
        id: alertId,
        entityName: 'dining_sessions',
        action: { in: ['WAITER_CALLED', 'PAYMENT_CALLED'] },
      },
      select: { id: true, entityId: true, userId: true },
    });
    if (!source || !source.entityId) throw new NotFoundException('Waiter alert not found');

    const session = await this.prisma.diningSession.findUnique({
      where: { id: source.entityId },
      select: { id: true, table: { select: { id: true, tableNumber: true } } },
    });

    const existing = await this.prisma.auditLog.findFirst({
      where: { entityName: 'audit_logs', entityId: alertId, action: 'WAITER_ALERT_ACKNOWLEDGED' },
      select: { id: true, entityId: true, createdAt: true },
    });
    if (existing) return existing;

    const ack = await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        action: 'WAITER_ALERT_ACKNOWLEDGED',
        entityName: 'audit_logs',
        entityId: alertId,
        newValues: { sessionId: source.entityId, tableId: session?.table.id ?? null },
      },
      select: { id: true, entityId: true, createdAt: true },
    });
    if (session) {
      this.realtime?.emitWaiterAlert('waiter:assistance-acknowledged', {
        alertId,
        sessionId: session.id,
        tableId: session.table.id,
        tableNumber: session.table.tableNumber,
        customerId: source.userId ?? undefined,
        status: 'ACKNOWLEDGED',
      });
    }
    return ack;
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
    const q = query.search?.trim();
    const where: Prisma.OrderWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.sessionId ? { sessionId: query.sessionId } : {}),
      ...(user.role === RoleName.CUSTOMER ? { customerId: user.userId } : {}),
      ...(q
        ? {
            OR: [
              { orderCode: { contains: q, mode: 'insensitive' } },
              { session: { sessionCode: { contains: q, mode: 'insensitive' } } },
              { session: { table: { tableNumber: { contains: q, mode: 'insensitive' } } } },
              { customer: { fullName: { contains: q, mode: 'insensitive' } } },
              { session: { reservation: { guestName: { contains: q, mode: 'insensitive' } } } },
              { waiter: { fullName: { contains: q, mode: 'insensitive' } } },
            ],
          }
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
      ...(user.role === RoleName.CUSTOMER ? { customerId: user.userId } : {}),
    };
    const order = await this.prisma.order.findFirst({ where, select: orderSelect });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async createStaffOrder(dto: CreateStaffOrderDto, user: AuthenticatedUser) {
    if (user.role === RoleName.CUSTOMER) throw new ForbiddenException('Customer orders require a QR table token');
    const order = await this.createOrder(dto.sessionId, dto.items, user, 'STAFF');
    this.emitOrderCreatedEvent(order, false);
    return order;
  }

  async serveOrderItem(orderId: string, itemId: string, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.WAITER) throw new ForbiddenException('Waiter access is required');
    const result = await lifecycleTransaction(this.prisma, async (tx) => {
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
          id: true, sessionId: true, orderCode: true, customerId: true, status: true,
          session: { select: { tableId: true, status: true, table: { select: { status: true, tableNumber: true } } } },
          orderItems: { select: { id: true, itemStatus: true, quantity: true, menuItem: { select: { name: true } } } },
        },
      });
      if (!order || order.sessionId !== located.sessionId || order.session.tableId !== located.session.tableId) {
        throw new ConflictException('Order context changed; reload and retry');
      }
      const item = order.orderItems.find((line) => line.id === itemId);
      if (!item) throw new NotFoundException('Order item not found');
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
        return {
          ...existing,
          orderStatus: order.status,
          _realtime: null,
        };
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
        newValues: { itemStatus: OrderItemStatus.SERVED, orderStatus: nextStatus, orderId, sessionId: order.sessionId },
      } });
      const updated = await tx.orderItem.findUniqueOrThrow({ where: { id: itemId }, select });
      return {
        ...updated,
        orderStatus: nextStatus,
        _realtime: {
          orderId,
          orderCode: order.orderCode ?? '',
          itemId,
          itemStatus: OrderItemStatus.SERVED,
          orderStatus: nextStatus,
          tableId: order.session?.tableId ?? '',
          tableNumber: order.session?.table?.tableNumber ?? '',
          dishName: item.menuItem?.name ?? '',
          quantity: item.quantity ?? 1,
          customerIds: order.customerId ? [order.customerId] : [],
        },
      };
    });
    if (result._realtime) {
      this.realtime?.emitKitchenItemUpdated(result._realtime);
    }
    const { _realtime: _ignored, ...response } = result;
    return response;
  }

  async createCustomerOrder(dto: CreateCustomerOrderDto, user: AuthenticatedUser) {
    if (user.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access is required');
    if (typeof dto.qrToken !== 'string' || !dto.qrToken.trim() || dto.qrToken.length > 512) throw new BadRequestException('QR token input is invalid');
    try {
      const order = await lifecycleTransaction(this.prisma, async (tx) => {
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
      this.emitOrderCreatedEvent(order, true);
      return order;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Customer order could not be completed');
    }
  }

  async listCustomerTables(user?: AuthenticatedUser) {
    const tables = await this.prisma.table.findMany({
      orderBy: [{ floor: 'asc' }, { tableNumber: 'asc' }],
      select: {
        id: true,
        tableNumber: true,
        floor: true,
        capacity: true,
        status: true,
        diningSessions: {
          where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
          select: {
            id: true,
            sessionCode: true,
            status: true,
            openedById: true,
            orders: {
              where: { status: { not: OrderStatus.CANCELLED } },
              select: { customerId: true },
            },
          },
          take: 1,
          orderBy: { startTime: 'desc' },
        },
      },
    });
    return tables.map((t) => {
      const activeSession = t.diningSessions[0] ?? null;
      const isOwnActiveSession = Boolean(
        user &&
          activeSession &&
          (activeSession.openedById === user.userId ||
            activeSession.orders.some((o) => o.customerId === user.userId)),
      );
      return {
        id: t.id,
        tableNumber: t.tableNumber,
        floor: t.floor,
        capacity: t.capacity,
        status: t.status,
        isOwnActiveSession,
        diningSessions: activeSession
          ? [{ id: activeSession.id, sessionCode: activeSession.sessionCode, status: activeSession.status }]
          : [],
      };
    });
  }

  async createCustomerDineInOrder(dto: CreateCustomerDineInOrderDto, user: AuthenticatedUser) {
    if (user.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access is required');
    const result = await lifecycleTransaction(this.prisma, async (tx) => {
      await lockTable(tx, dto.tableId);
      const table = await tx.table.findUnique({
        where: { id: dto.tableId },
        select: { id: true, tableNumber: true, status: true, capacity: true },
      });
      if (!table) throw new NotFoundException('Table not found');
      const activeSessions = await tx.diningSession.findMany({
        where: { tableId: table.id, status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
        select: {
          id: true,
          status: true,
          openedById: true,
          orders: {
            where: { status: { not: OrderStatus.CANCELLED } },
            select: { id: true, customerId: true },
          },
        },
        orderBy: { startTime: 'desc' },
        take: 2,
      });
      const existingSession = activeSessions[0] ?? null;
      let sessionId: string;
      let isAddition = false;

      if (!existingSession) {
        if (table.status !== TableStatus.AVAILABLE) {
          throw new ConflictException('Selected table is no longer available');
        }
        await tx.table.update({
          where: { id: table.id },
          data: { status: TableStatus.OCCUPIED },
        });
        const createdSession = await tx.diningSession.create({
          data: {
            sessionCode: `SES-${randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`,
            tableId: table.id,
            openedById: user.userId,
            customerCount: dto.customerCount ?? Math.min(2, table.capacity),
            status: SessionStatus.OPEN,
          },
          select: { id: true },
        });
        await tx.auditLog.create({
          data: {
            userId: user.userId,
            action: 'DINING_SESSION_OPENED',
            entityName: 'dining_sessions',
            entityId: createdSession.id,
            newValues: { tableId: table.id, customerCount: dto.customerCount ?? Math.min(2, table.capacity), source: 'CUSTOMER_DINE_IN' },
          },
        });
        sessionId = createdSession.id;
      } else {
        if (existingSession.status !== SessionStatus.OPEN) {
          throw new ConflictException('This dining session is already awaiting payment');
        }
        const ownsSession =
          existingSession.openedById === user.userId ||
          existingSession.orders.some((o) => o.customerId === user.userId);
        const hasOtherCustomerOrders = existingSession.orders.some(
          (o) => o.customerId && o.customerId !== user.userId,
        );
        if (!ownsSession || hasOtherCustomerOrders) {
          throw new ConflictException('Selected table is currently occupied');
        }
        await lockSession(tx, existingSession.id);
        sessionId = existingSession.id;
        isAddition = existingSession.orders.length > 0;
      }
      const order = await this.createOrderInTransaction(tx, sessionId, dto.items, user, 'CUSTOMER');
      return { order, isAddition };
    });
    this.emitOrderCreatedEvent(result.order, result.isAddition);
    return result.order;
  }

  async listCustomerActiveOrders(user: AuthenticatedUser, tableId?: string) {
    if (user.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access is required');
    const orders = await this.prisma.order.findMany({
      where: {
        customerId: user.userId,
        OR: [
          { status: { not: OrderStatus.CANCELLED } },
          { orderItems: { some: { itemStatus: OrderItemStatus.REJECTED } } },
        ],
        session: {
          status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] },
          ...(tableId ? { tableId } : {}),
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: orderSelect,
    });
    if (!orders.length) return [];
    const sessionIds = Array.from(new Set(orders.map((o) => o.sessionId)));
    const callLogs = await this.prisma.auditLog.findMany({
      where: {
        entityName: 'dining_sessions',
        entityId: { in: sessionIds },
        action: { in: ['WAITER_CALLED', 'PAYMENT_CALLED'] },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, entityId: true, action: true, createdAt: true },
    });
    const ackLogs = callLogs.length
      ? await this.prisma.auditLog.findMany({
          where: {
            entityName: 'audit_logs',
            action: 'WAITER_ALERT_ACKNOWLEDGED',
            entityId: { in: callLogs.map((l) => l.id) },
          },
          select: { entityId: true },
        })
      : [];
    const ackedIds = new Set(ackLogs.map((a) => a.entityId));
    const latestWaiterCallBySession = new Map<string, { createdAt: Date; acknowledged: boolean }>();
    const paymentCallBySession = new Map<string, { createdAt: Date; acknowledged: boolean }>();
    for (const log of callLogs) {
      if (!log.entityId) continue;
      if (log.action === 'WAITER_CALLED' && !latestWaiterCallBySession.has(log.entityId)) {
        latestWaiterCallBySession.set(log.entityId, {
          createdAt: log.createdAt,
          acknowledged: ackedIds.has(log.id),
        });
      }
      if (log.action === 'PAYMENT_CALLED' && !paymentCallBySession.has(log.entityId)) {
        paymentCallBySession.set(log.entityId, {
          createdAt: log.createdAt,
          acknowledged: ackedIds.has(log.id),
        });
      }
    }
    return orders.map((order) => ({
      ...order,
      waiterCall: latestWaiterCallBySession.get(order.sessionId) ?? null,
      paymentCall: paymentCallBySession.get(order.sessionId) ?? null,
    }));
  }

  async customerCallWaiter(sessionId: string, dto: CustomerWaiterCallDto, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access is required');
    const result = await this.prisma.$transaction(async (tx) => {
      const located = await tx.diningSession.findFirst({ where: { id: sessionId }, select: { tableId: true } });
      if (!located) throw new NotFoundException('Session not found');
      await lockTable(tx, located.tableId);
      await lockSession(tx, sessionId);
      const session = await tx.diningSession.findFirst({
        where: { id: sessionId, tableId: located.tableId, status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
        select: {
          table: { select: { id: true, tableNumber: true } },
          orders: {
            where: { customerId: actor.userId, status: { not: OrderStatus.CANCELLED } },
            select: { id: true },
          },
        },
      });
      if (!session?.orders.length) throw new ConflictException('No active customer orders found in this session');
      const select = { id: true, entityId: true, createdAt: true };
      const recent = await tx.auditLog.findFirst({
        where: { entityName: 'dining_sessions', entityId: sessionId, action: 'WAITER_CALLED' },
        orderBy: { createdAt: 'desc' },
        select,
      });
      if (recent) {
        const acked = await tx.auditLog.findFirst({
          where: { entityName: 'audit_logs', entityId: recent.id, action: 'WAITER_ALERT_ACKNOWLEDGED' },
          select: { id: true },
        });
        if (acked || Date.now() - recent.createdAt.getTime() < 30_000) {
          return {
            ...recent,
            cooldownActive: !acked,
            alreadyAcknowledged: Boolean(acked),
            table: session.table,
            createdNew: false,
          };
        }
      }
      const created = await tx.auditLog.create({
        data: {
          entityName: 'dining_sessions',
          entityId: sessionId,
          action: 'WAITER_CALLED',
          userId: actor.userId,
          newValues: {
            tableId: located.tableId,
            tableNumber: session.table.tableNumber,
            orderIds: session.orders.map((o) => o.id),
            note: dto?.note?.trim() || null,
            requestedBy: 'CUSTOMER',
          },
        },
        select,
      });
      return { ...created, cooldownActive: false, table: session.table, createdNew: true };
    });
    if (result.createdNew) {
      this.realtime?.emitWaiterAlert('waiter:assistance-requested', {
        alertId: result.id,
        sessionId,
        tableId: result.table.id,
        tableNumber: result.table.tableNumber,
        customerId: actor.userId,
        note: dto?.note?.trim() || undefined,
        status: 'PENDING',
      });
    }
    return {
      id: result.id,
      entityId: result.entityId,
      createdAt: result.createdAt,
      cooldownActive: result.cooldownActive,
    };
  }

  async customerCallForPayment(sessionId: string, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access is required');
    const result = await this.prisma.$transaction(async (tx) => {
      const located = await tx.diningSession.findFirst({ where: { id: sessionId }, select: { tableId: true } });
      if (!located) throw new NotFoundException('Session not found');
      await lockTable(tx, located.tableId);
      await lockSession(tx, sessionId);
      const session = await tx.diningSession.findFirst({
        where: { id: sessionId, tableId: located.tableId, status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
        select: {
          table: { select: { id: true, tableNumber: true } },
          orders: {
            where: { customerId: actor.userId, status: { not: OrderStatus.CANCELLED } },
            select: { id: true },
          },
        },
      });
      if (!session?.orders.length) throw new ConflictException('No active customer orders found in this session');
      const where = { entityName: 'dining_sessions', entityId: sessionId, action: 'PAYMENT_CALLED' };
      const select = { id: true, entityId: true, createdAt: true };
      const existing = await tx.auditLog.findFirst({ where, select });
      if (existing) return { ...existing, table: session.table, createdNew: false };
      const created = await tx.auditLog.create({
        data: {
          ...where,
          userId: actor.userId,
          newValues: {
            tableId: located.tableId,
            tableNumber: session.table.tableNumber,
            orderIds: session.orders.map((o) => o.id),
            requestedBy: 'CUSTOMER',
          },
        },
        select,
      });
      return { ...created, table: session.table, createdNew: true };
    });
    if (result.createdNew) {
      this.realtime?.emitWaiterAlert('waiter:payment-requested', {
        alertId: result.id,
        sessionId,
        tableId: result.table.id,
        tableNumber: result.table.tableNumber,
        customerId: actor.userId,
        status: 'PENDING',
      });
    }
    return {
      id: result.id,
      entityId: result.entityId,
      createdAt: result.createdAt,
    };
  }

  private emitOrderCreatedEvent(
    order: {
      id: string;
      orderCode: string;
      sessionId: string;
      customerId: string | null;
      session: { table: { id: string; tableNumber: string } };
      orderItems: Array<unknown>;
    },
    isAddition: boolean,
  ) {
    this.realtime?.emitOrderCreated({
      orderId: order.id,
      orderCode: order.orderCode,
      sessionId: order.sessionId,
      tableId: order.session.table.id,
      tableNumber: order.session.table.tableNumber,
      customerId: order.customerId ?? undefined,
      itemCount: order.orderItems.length,
      isAddition,
    });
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

  async checkAndAlertDuePreOrderReservations() {
    if (typeof this.prisma.reservation?.findMany !== 'function') return [];
    const now = Date.now();
    const dueBefore = new Date(now + 60_000);
    const windowStart = new Date(now - 2 * 3600_000);

    const candidates = await this.prisma.reservation.findMany({
      where: {
        status: ReservationStatus.CONFIRMED,
        diningSession: { is: null },
        reservationTime: { gte: windowStart, lte: dueBefore },
      },
      select: {
        id: true,
        guestName: true,
        guestPhone: true,
        partySize: true,
        reservationTime: true,
        tableId: true,
        table: { select: { tableNumber: true } },
      },
      orderBy: { reservationTime: 'asc' },
      take: 30,
    });
    if (!candidates.length) return [];

    const candidateIds = candidates.map((c) => c.id);
    const [createdLogs, alertedLogs] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: { entityName: 'reservations', entityId: { in: candidateIds }, action: 'RESERVATION_CREATED' },
        select: { entityId: true, newValues: true },
      }),
      this.prisma.auditLog.findMany({
        where: { entityName: 'reservations', entityId: { in: candidateIds }, action: 'RESERVATION_PREORDER_DUE' },
        select: { entityId: true },
      }),
    ]);

    const preOrderById = new Map<string, ReturnType<typeof extractReservationPreOrderLines>>();
    for (const log of createdLogs) {
      if (!log.entityId) continue;
      const lines = extractReservationPreOrderLines(log.newValues);
      if (lines.length > 0) preOrderById.set(log.entityId, lines);
    }
    const alreadyAlerted = new Set(alertedLogs.map((l) => l.entityId).filter(Boolean));
    const menuIds = [...new Set([...preOrderById.values()].flat().map((l) => l.menuItemId))];
    const menuItems = menuIds.length
      ? await this.prisma.menuItem.findMany({
          where: { id: { in: menuIds } },
          select: { id: true, name: true, price: true },
        })
      : [];
    const menuById = new Map(menuItems.map((m) => [m.id, m]));

    const alerted: string[] = [];
    for (const res of candidates) {
      if (alreadyAlerted.has(res.id)) continue;
      const lines = preOrderById.get(res.id);
      if (!lines || !lines.length) continue;

      const items = lines.map((line) => {
        const dbItem = menuById.get(line.menuItemId);
        return {
          menuItemId: line.menuItemId,
          menuItemName: dbItem?.name ?? line.menuItemName,
          quantity: line.quantity,
          unitPrice: dbItem?.price?.toFixed(2) ?? line.unitPrice,
        };
      });

      await this.prisma.auditLog.create({
        data: {
          action: 'RESERVATION_PREORDER_DUE',
          entityName: 'reservations',
          entityId: res.id,
          newValues: {
            reservationId: res.id,
            guestName: res.guestName,
            partySize: res.partySize,
            reservationTime: res.reservationTime.toISOString(),
            itemCount: items.length,
            items,
          },
        },
      });
      this.realtime?.emitWaiterPreorderDue({
        reservationId: res.id,
        guestName: res.guestName,
        guestPhone: res.guestPhone,
        partySize: res.partySize,
        reservationTime: res.reservationTime.toISOString(),
        tableId: res.tableId ?? null,
        tableNumber: res.table?.tableNumber ?? null,
        itemCount: items.length,
        items,
      });
      alerted.push(res.id);
    }
    return alerted;
  }

  async listWaiterUpcomingPreOrders(actor: AuthenticatedUser) {
    if (actor.role !== RoleName.WAITER && actor.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Waiter or Manager access is required');
    }
    await this.checkAndAlertDuePreOrderReservations().catch(() => undefined);

    const now = Date.now();
    const dueBefore = new Date(now + 60_000);
    const windowStart = new Date(now - 2 * 3600_000);

    const rows = await this.prisma.reservation.findMany({
      where: {
        reservationTime: { gte: windowStart, lte: dueBefore },
        OR: [
          { status: ReservationStatus.CONFIRMED, diningSession: { is: null } },
          {
            status: ReservationStatus.COMPLETED,
            diningSession: { is: { status: SessionStatus.OPEN, orders: { none: {} } } },
          },
        ],
      },
      select: {
        id: true,
        customerId: true,
        guestName: true,
        guestPhone: true,
        partySize: true,
        reservationTime: true,
        specialRequest: true,
        status: true,
        depositAmount: true,
        depositStatus: true,
        tableId: true,
        table: { select: { id: true, tableNumber: true, floor: true, capacity: true } },
        diningSession: {
          select: {
            id: true,
            sessionCode: true,
            tableId: true,
            table: { select: { id: true, tableNumber: true, floor: true } },
          },
        },
      },
      orderBy: { reservationTime: 'asc' },
      take: 30,
    });
    if (!rows.length) return [];

    const ids = rows.map((r) => r.id);
    const logs = await this.prisma.auditLog.findMany({
      where: {
        entityName: 'reservations',
        entityId: { in: ids },
        action: { in: ['RESERVATION_CREATED', 'RESERVATION_PREORDER_PUSHED_TO_KITCHEN'] },
      },
      select: { entityId: true, action: true, newValues: true },
    });

    const preOrderById = new Map<string, ReturnType<typeof extractReservationPreOrderLines>>();
    const pushedSet = new Set<string>();
    for (const log of logs) {
      if (!log.entityId) continue;
      if (log.action === 'RESERVATION_CREATED') {
        const lines = extractReservationPreOrderLines(log.newValues);
        if (lines.length > 0) preOrderById.set(log.entityId, lines);
      } else if (log.action === 'RESERVATION_PREORDER_PUSHED_TO_KITCHEN') {
        pushedSet.add(log.entityId);
      }
    }

    const menuIds = [...new Set([...preOrderById.values()].flat().map((l) => l.menuItemId))];
    const menuItems = menuIds.length
      ? await this.prisma.menuItem.findMany({
          where: { id: { in: menuIds } },
          select: { id: true, name: true, price: true, isAvailable: true },
        })
      : [];
    const menuById = new Map(menuItems.map((m) => [m.id, m]));

    return rows
      .filter((r) => preOrderById.has(r.id) && !pushedSet.has(r.id))
      .map((r) => {
        const lines = preOrderById.get(r.id) ?? [];
        const items = lines.map((line) => {
          const dbItem = menuById.get(line.menuItemId);
          return {
            menuItemId: line.menuItemId,
            menuItemName: dbItem?.name ?? line.menuItemName ?? 'Món đặt trước',
            quantity: line.quantity,
            unitPrice: dbItem?.price?.toFixed(2) ?? line.unitPrice ?? '0.00',
            isAvailable: dbItem?.isAvailable ?? true,
          };
        });
        return {
          reservationId: r.id,
          guestName: r.guestName,
          guestPhone: r.guestPhone,
          partySize: r.partySize,
          reservationTime: r.reservationTime.toISOString(),
          specialRequest: r.specialRequest,
          status: r.status,
          depositAmount: r.depositAmount.toFixed(2),
          depositStatus: r.depositStatus,
          seatedSession: r.diningSession
            ? {
                id: r.diningSession.id,
                sessionCode: r.diningSession.sessionCode,
                tableId: r.diningSession.tableId,
                tableNumber: r.diningSession.table?.tableNumber ?? null,
              }
            : null,
          items,
        };
      });
  }

  async seatPreOrderReservation(
    reservationId: string,
    dto: SeatPreOrderReservationDto,
    actor: AuthenticatedUser,
  ) {
    if (actor.role !== RoleName.WAITER && actor.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Waiter or Manager access is required');
    }
    const sortedIds = [...new Set(dto.tableIds.map((id) => id.trim()))].sort();
    if (!sortedIds.length) {
      throw new BadRequestException('Vui lòng chọn ít nhất một bàn');
    }
    if (!sortedIds.includes(dto.primaryTableId)) {
      throw new BadRequestException('Bàn chính phải nằm trong danh sách bàn đã chọn');
    }

    const result = await lifecycleTransaction(this.prisma, async (tx) => {
      for (const tid of sortedIds) {
        await lockTable(tx, tid);
      }
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${reservationId}::uuid FOR UPDATE`);

      const reservation = await tx.reservation.findUnique({
        where: { id: reservationId },
        select: {
          id: true,
          customerId: true,
          guestName: true,
          partySize: true,
          status: true,
          diningSession: { select: { id: true } },
        },
      });
      if (!reservation) throw new NotFoundException('Không tìm thấy đơn đặt bàn');
      if (reservation.diningSession) {
        throw new ConflictException('Đơn đặt bàn này đã được xếp bàn phục vụ');
      }
      if (reservation.status !== ReservationStatus.CONFIRMED) {
        throw new ConflictException('Đơn đặt bàn phải ở trạng thái Đã xác nhận trước khi xếp bàn');
      }

      const tables = await tx.table.findMany({
        where: { id: { in: sortedIds } },
        select: {
          id: true,
          tableNumber: true,
          floor: true,
          capacity: true,
          status: true,
          diningSessions: {
            where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
            select: { id: true },
            take: 1,
          },
        },
      });
      if (tables.length !== sortedIds.length) {
        throw new NotFoundException('Không tìm thấy một hoặc nhiều bàn đã chọn');
      }

      for (const t of tables) {
        if (t.status !== TableStatus.AVAILABLE || t.diningSessions.length > 0) {
          throw new ConflictException(`Bàn ${t.tableNumber} hiện không trống để tiếp nhận khách`);
        }
      }

      const totalCapacity = tables.reduce((sum, t) => sum + t.capacity, 0);
      if (totalCapacity < reservation.partySize) {
        throw new ConflictException(
          `Tổng sức chứa các bàn đã chọn (${totalCapacity} chỗ) nhỏ hơn số khách đặt bàn (${reservation.partySize} khách). Hãy chọn thêm bàn hoặc ghép bàn.`,
        );
      }

      const byId = new Map(tables.map((t) => [t.id, t]));
      const primaryTable = byId.get(dto.primaryTableId)!;

      await tx.table.updateMany({
        where: { id: { in: sortedIds } },
        data: { status: TableStatus.OCCUPIED },
      });

      const session = await tx.diningSession.create({
        data: {
          sessionCode: `SES-${randomUUID().replaceAll('-', '').slice(0, 14).toUpperCase()}`,
          tableId: primaryTable.id,
          reservationId: reservation.id,
          openedById: actor.userId,
          customerCount: reservation.partySize,
          status: SessionStatus.OPEN,
        },
        select: { id: true, sessionCode: true },
      });

      await tx.reservation.update({
        where: { id: reservation.id },
        data: { status: ReservationStatus.COMPLETED, tableId: primaryTable.id },
      });

      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          action: 'DINING_SESSION_OPENED',
          entityName: 'dining_sessions',
          entityId: session.id,
          newValues: {
            tableId: primaryTable.id,
            tableIds: sortedIds,
            reservationId: reservation.id,
            customerCount: reservation.partySize,
            source: 'RESERVATION_PREORDER_SEAT',
          },
        },
      });

      if (sortedIds.length >= 2) {
        await tx.auditLog.create({
          data: {
            userId: actor.userId,
            action: 'TABLES_MERGED',
            entityName: 'dining_sessions',
            entityId: session.id,
            newValues: {
              groupId: randomUUID(),
              primaryTableId: primaryTable.id,
              primaryTableNumber: primaryTable.tableNumber,
              tableIds: sortedIds,
              tableNumbers: tables.map((t) => t.tableNumber),
              totalCapacity,
              primarySessionId: session.id,
              reservationId: reservation.id,
            },
          },
        });
      }

      let createdOrder: Prisma.OrderGetPayload<{ select: typeof orderSelect }> | null = null;
      if (dto.pushToKitchen) {
        createdOrder = await this.createOrderForReservationInTransaction(
          tx,
          reservation.id,
          reservation.customerId,
          session.id,
          actor,
        );
      }

      return {
        reservationId: reservation.id,
        sessionId: session.id,
        sessionCode: session.sessionCode,
        primaryTableId: primaryTable.id,
        primaryTableNumber: primaryTable.tableNumber,
        tableIds: sortedIds,
        tableNumbers: tables.map((t) => t.tableNumber),
        totalCapacity,
        order: createdOrder,
      };
    });

    this.realtime?.emitTableTopologyUpdated({
      action: 'MERGED',
      tableIds: result.tableIds,
      primaryTableId: result.primaryTableId,
      sessionIds: [result.sessionId],
    });

    if (result.order) {
      this.emitOrderCreatedEvent(result.order, false);
    }

    return result;
  }

  async pushReservationPreOrderToKitchen(reservationId: string, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.WAITER && actor.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Waiter or Manager access is required');
    }

    const order = await lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "reservations" WHERE "id" = ${reservationId}::uuid FOR UPDATE`);
      const reservation = await tx.reservation.findUnique({
        where: { id: reservationId },
        select: {
          id: true,
          customerId: true,
          diningSession: { select: { id: true, tableId: true, status: true } },
        },
      });
      if (!reservation) throw new NotFoundException('Không tìm thấy đơn đặt bàn');
      if (!reservation.diningSession || reservation.diningSession.status !== SessionStatus.OPEN) {
        throw new ConflictException('Vui lòng xếp bàn mở phiên trước khi đẩy món xuống bếp');
      }
      await lockTable(tx, reservation.diningSession.tableId);
      await lockSession(tx, reservation.diningSession.id);

      const alreadyPushed = await tx.auditLog.findFirst({
        where: {
          entityName: 'reservations',
          entityId: reservation.id,
          action: 'RESERVATION_PREORDER_PUSHED_TO_KITCHEN',
        },
        select: { id: true },
      });
      if (alreadyPushed) {
        throw new ConflictException('Món đặt trước của đặt bàn này đã được đẩy xuống bếp');
      }

      return this.createOrderForReservationInTransaction(
        tx,
        reservation.id,
        reservation.customerId,
        reservation.diningSession.id,
        actor,
      );
    });

    this.emitOrderCreatedEvent(order, false);
    return order;
  }

  private async createOrderForReservationInTransaction(
    tx: Prisma.TransactionClient,
    reservationId: string,
    customerId: string,
    sessionId: string,
    actor: AuthenticatedUser,
  ) {
    const createdLog = await tx.auditLog.findFirst({
      where: { entityName: 'reservations', entityId: reservationId, action: 'RESERVATION_CREATED' },
      select: { newValues: true },
    });
    const lines = extractReservationPreOrderLines(createdLog?.newValues ?? null);
    if (!lines.length) {
      throw new ConflictException('Đơn đặt bàn này không có món đặt trước');
    }

    const menuItems = await tx.menuItem.findMany({
      where: { id: { in: lines.map((l) => l.menuItemId) }, isAvailable: true },
      select: { id: true, name: true, price: true, costPrice: true },
    });
    if (menuItems.length !== lines.length) {
      throw new UnprocessableEntityException('Một hoặc nhiều món đặt trước hiện đã hết hoặc ngừng phục vụ');
    }
    const byId = new Map(menuItems.map((m) => [m.id, m]));
    let total = new Prisma.Decimal(0);
    const orderItems = lines.map((line) => {
      const m = byId.get(line.menuItemId)!;
      total = total.plus(m.price.mul(line.quantity));
      return {
        menuItemId: m.id,
        quantity: line.quantity,
        unitPrice: m.price,
        costPrice: m.costPrice ?? new Prisma.Decimal(0),
      };
    });
    assertMoney(total);

    const order = await tx.order.create({
      data: {
        orderCode: `ORD-${randomUUID().replaceAll('-', '').slice(0, 20).toUpperCase()}`,
        sessionId,
        waiterId: actor.role === RoleName.WAITER ? actor.userId : undefined,
        customerId,
        totalAmount: total,
        orderItems: { create: orderItems },
      },
      select: orderSelect,
    });

    await tx.auditLog.create({
      data: {
        userId: actor.userId,
        action: 'RESERVATION_PREORDER_PUSHED_TO_KITCHEN',
        entityName: 'reservations',
        entityId: reservationId,
        newValues: {
          orderId: order.id,
          orderCode: order.orderCode,
          sessionId,
          itemCount: lines.length,
          totalAmount: total.toString(),
        },
      },
    });
    await tx.auditLog.create({
      data: {
        userId: actor.userId,
        action: 'STAFF_ORDER_CREATED',
        entityName: 'orders',
        entityId: order.id,
        newValues: {
          sessionId,
          reservationId,
          customerId,
          itemCount: lines.length,
          totalAmount: total.toString(),
        },
      },
    });

    return order;
  }

  async cancelOrderItem(orderId: string, itemId: string, actor: AuthenticatedUser) {
    if (
      actor.role !== RoleName.CASHIER &&
      actor.role !== RoleName.WAITER &&
      actor.role !== RoleName.MANAGER
    ) {
      throw new ForbiddenException('Staff access is required');
    }

    const outcome = await lifecycleTransaction(this.prisma, async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "id" = ${orderId}::uuid FOR UPDATE`);
      const item = await tx.orderItem.findFirst({
        where: { id: itemId, orderId },
        select: {
          id: true,
          orderId: true,
          itemStatus: true,
          quantity: true,
          menuItem: { select: { name: true } },
          order: {
            select: {
              id: true,
              sessionId: true,
              status: true,
              session: {
                select: {
                  tableId: true,
                  status: true,
                  bills: {
                    where: { status: { not: 'VOIDED' } },
                    select: { id: true, status: true, payments: { select: { id: true } } },
                  },
                },
              },
            },
          },
        },
      });
      if (!item) throw new NotFoundException('Không tìm thấy món trong đơn hàng');
      if (item.itemStatus === OrderItemStatus.REJECTED) {
        throw new ConflictException('Món này đã được hủy trước đó');
      }
      if (
        item.order.session.status === SessionStatus.CLOSED ||
        item.order.session.status === SessionStatus.CANCELLED
      ) {
        throw new ConflictException('Không thể hủy món trên phiên bàn đã đóng');
      }
      if (item.order.session.bills.some((b) => b.payments.length > 0 || b.status === 'PAID')) {
        throw new ConflictException('Không thể hủy món khi hóa đơn đã phát sinh giao dịch thanh toán');
      }

      await lockTable(tx, item.order.session.tableId);
      await lockSession(tx, item.order.sessionId);

      await tx.orderItem.update({
        where: { id: item.id },
        data: {
          itemStatus: OrderItemStatus.REJECTED,
          rejectionReason: `Hủy món bởi ${actor.role === RoleName.CASHIER ? 'Thu ngân' : actor.role === RoleName.MANAGER ? 'Quản lý' : 'Phục vụ'}`,
        },
      });

      const remaining = await tx.orderItem.findMany({
        where: { orderId, itemStatus: { not: OrderItemStatus.REJECTED } },
        select: { unitPrice: true, quantity: true, itemStatus: true },
      });
      const nextTotal = remaining.reduce(
        (sum, line) => sum.plus(line.unitPrice.mul(line.quantity)),
        new Prisma.Decimal(0),
      );
      const nextStatus = !remaining.length
        ? OrderStatus.CANCELLED
        : remaining.every((l) => l.itemStatus === OrderItemStatus.SERVED)
          ? OrderStatus.SERVED
          : undefined;

      await tx.order.update({
        where: { id: orderId },
        data: {
          totalAmount: nextTotal,
          ...(nextStatus ? { status: nextStatus } : {}),
        },
      });

      await this.syncDraftBillAmounts(tx, item.order.sessionId);

      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          action: 'ORDER_ITEM_CANCELLED_BY_STAFF',
          entityName: 'order_items',
          entityId: item.id,
          newValues: {
            orderId,
            sessionId: item.order.sessionId,
            dishName: item.menuItem.name,
            quantity: item.quantity,
            previousStatus: item.itemStatus,
          },
        },
      });

      return {
        orderId,
        itemId: item.id,
        sessionId: item.order.sessionId,
        tableId: item.order.session.tableId,
        orderTotalAmount: nextTotal.toFixed(2),
      };
    });

    this.realtime?.emitTableTopologyUpdated({
      action: 'SPLIT',
      tableIds: [outcome.tableId],
      sessionIds: [outcome.sessionId],
    });

    return outcome;
  }

  async lookupMemberByPhone(phoneRaw: string, actor: AuthenticatedUser) {
    if (
      actor.role !== RoleName.CASHIER &&
      actor.role !== RoleName.MANAGER &&
      actor.role !== RoleName.WAITER
    ) {
      throw new ForbiddenException('Staff access is required');
    }
    const phone = (phoneRaw ?? '').trim();
    if (!phone) {
      throw new BadRequestException('Vui lòng nhập số điện thoại khách hàng');
    }
    const user = await this.prisma.user.findFirst({
      where: {
        phone,
        isActive: true,
        role: { name: RoleName.CUSTOMER },
      },
      select: {
        id: true,
        fullName: true,
        phone: true,
        email: true,
        createdAt: true,
        _count: {
          select: {
            customerOrders: true,
            reservations: true,
          },
        },
      },
    });
    if (!user) {
      return { found: false, member: null };
    }
    return {
      found: true,
      member: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        orderCount: user._count.customerOrders,
        reservationCount: user._count.reservations,
        isVip: user._count.customerOrders >= 5 || user._count.reservations >= 3,
      },
    };
  }
}
