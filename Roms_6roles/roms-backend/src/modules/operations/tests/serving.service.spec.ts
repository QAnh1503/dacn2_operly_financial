import 'reflect-metadata';
import { ConflictException, ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { GUARDS_METADATA, HTTP_CODE_METADATA } from '@nestjs/common/constants.js';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import { REQUIRED_PERMISSIONS_KEY } from '../../../auth/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../../auth/guards/roles.guard.js';
import { OrderItemStatus, OrderStatus, Prisma, RoleName, SessionStatus, TableStatus } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { FinanceService } from '../../finance/finance.service.js';
import { OrdersController } from '../operations.controller.js';
import { OperationsService } from '../operations.service.js';

const waiter: AuthenticatedUser = { userId: 'waiter', role: RoleName.WAITER, email: null, phone: '', fullName: 'Test' };
const manager: AuthenticatedUser = { ...waiter, userId: 'manager', role: RoleName.MANAGER };

function mutex() {
  let tail = Promise.resolve();
  return async () => {
    const previous = tail; let release!: () => void;
    tail = new Promise<void>((resolve) => { release = resolve; });
    await previous; return release;
  };
}

// Deterministic row-lock/rollback simulation. These are unit tests, not PostgreSQL evidence.
function fixture() {
  const state = {
    order: OrderStatus.IN_PROGRESS as OrderStatus, session: SessionStatus.OPEN as SessionStatus,
    table: TableStatus.OCCUPIED as TableStatus, assigned: true, replacement: false,
    items: [OrderItemStatus.READY, OrderItemStatus.READY] as OrderItemStatus[], audits: [] as unknown[],
    activeSessions: [{ id: 'session' }],
  };
  const tableLock = mutex(), orderLock = mutex(), assignmentLock = mutex();
  let pause: 'serve' | 'end' | undefined, releaseGate!: () => void, signal!: () => void, endSignal!: () => void;
  const locked = new Promise<void>((resolve) => { signal = resolve; });
  const gate = new Promise<void>((resolve) => { releaseGate = resolve; });
  const endingStarted = new Promise<void>((resolve) => { endSignal = resolve; });
  let failAudit = false, failParent = false, failItem = false;
  const events: string[] = [];
  const readOrder = () => ({
    id: 'order', sessionId: 'session', waiterId: 'unrelated-original-waiter', status: state.order,
    session: { tableId: 'table', status: state.session, table: { status: state.table } },
    orderItems: state.items.map((itemStatus, i) => ({ id: `item-${i}`, itemStatus })),
  });
  const prisma = {
    order: {
      findUnique: vi.fn(async () => readOrder()),
      updateMany: vi.fn(async () => { if (failParent) return { count: 0 }; state.order = OrderStatus.SERVED; return { count: 1 }; }),
    },
    orderItem: {
      updateMany: vi.fn(async ({ where }: { where: { id: string } }) => {
        if (failItem) return { count: 0 };
        const i = Number(where.id.split('-')[1]); state.items[i] = OrderItemStatus.SERVED; return { count: 1 };
      }),
      findUniqueOrThrow: vi.fn(async ({ where }: { where: { id: string } }) => ({
        id: where.id, orderId: 'order', quantity: 3, itemStatus: state.items[Number(where.id.split('-')[1])], updatedAt: new Date(0),
      })),
    },
    diningSession: {
      findMany: vi.fn(async () => state.activeSessions),
      findUnique: vi.fn(async () => ({ id: 'session', status: state.session, orders: [{
        id: 'order', status: state.order, orderItems: state.items.map(() => ({ quantity: 3, unitPrice: new Prisma.Decimal(10) })),
      }] })),
    },
    table: { findUnique: vi.fn(async () => ({ id: 'table' })) },
    tableWaiterAssignment: {
      findUnique: vi.fn(async () => ({ tableId: 'table' })),
      findMany: vi.fn(async () => state.assigned ? [{ id: 'assignment', waiterId: waiter.userId, endedAt: null }] :
        state.replacement ? [{ id: 'next', waiterId: 'relief', endedAt: null }] : []),
    },
    $transaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => {
      const releases: (() => void)[] = [], audits: unknown[] = [];
      let snapshot: { order: OrderStatus; items: OrderItemStatus[] } | undefined;
      let priorAssignment: boolean | undefined;
      const tx = {
        ...prisma,
        tableWaiterAssignment: {
          ...prisma.tableWaiterAssignment,
          create: vi.fn(async () => {
            state.replacement = true;
            return { id: 'next', waiterId: 'relief', shiftAssignmentId: null, endedAt: null };
          }),
          updateMany: vi.fn(async () => {
            releases.push(await assignmentLock()); priorAssignment = state.assigned;
            if (pause === 'end') { pause = undefined; signal(); await gate; }
            state.assigned = false; events.push('assignment-ended'); return { count: 1 };
          }),
        },
        auditLog: {
          findFirst: vi.fn(async () => null),
          create: vi.fn(async (data: unknown) => { if (failAudit) throw new Error('Audit unavailable'); audits.push(data); }),
        },
        $queryRaw: vi.fn(async (sql: { strings: readonly string[]; values: unknown[] }) => {
          const text = sql.strings.join('?');
          if (text.includes('JOIN "role_permissions"')) {
            expect(sql.values).toContain('WAITER_ASSIGNMENT_MANAGE');
            endSignal();
            return [{ id: manager.userId }];
          }
          if (text.includes('FROM "tables"')) { releases.push(await tableLock()); events.push('table-lock'); }
          if (text.includes('FROM "orders"')) {
            expect(text).toContain('FOR UPDATE'); releases.push(await orderLock()); events.push('order-lock');
            snapshot = { order: state.order, items: [...state.items] };
          }
          if (text.includes('FROM "table_waiter_assignments"')) {
            expect(text).toContain('FOR SHARE'); expect(text).toContain('"ended_at" IS NULL');
            releases.push(await assignmentLock()); events.push('assignment-lock');
            if (pause === 'serve') { pause = undefined; signal(); await gate; }
            if (state.replacement && sql.values.includes('relief')) return [{ id: 'next' }];
            return state.assigned && sql.values.includes(waiter.userId) ? [{ id: 'assignment' }] : [];
          }
          return [{ id: 'locked' }];
        }),
      };
      try { const value = await work(tx); state.audits.push(...audits); return value; }
      catch (error) {
        if (snapshot) { state.order = snapshot.order; state.items = snapshot.items; }
        if (priorAssignment !== undefined) { state.assigned = priorAssignment; state.replacement = false; }
        throw error;
      } finally { releases.reverse().forEach((release) => release()); }
    }),
  };
  const db = prisma as unknown as PrismaService;
  return { state, prisma, events, service: new OperationsService(db), finance: new FinanceService(db),
    breakAudit: () => { failAudit = true; }, breakParent: () => { failParent = true; }, breakItem: () => { failItem = true; },
    pauseServe: () => { pause = 'serve'; }, pauseEnd: () => { pause = 'end'; }, locked, endingStarted, releaseGate,
  };
}

describe('Assigned WAITER whole-line serving', () => {
  it('serves the entire line, keeps a partial parent in progress, and records assignment evidence', async () => {
    const f = fixture(); const result = await f.service.serveOrderItem('order', 'item-0', waiter);
    expect(result).toMatchObject({ quantity: 3, itemStatus: 'SERVED', orderStatus: 'IN_PROGRESS' });
    expect(f.state.items).toEqual(['SERVED', 'READY']); expect(f.state.audits).toHaveLength(1);
    expect(f.state.audits[0]).toMatchObject({ data: { newValues: { assignmentId: 'assignment', orderId: 'order' }, userId: waiter.userId } });
    expect(f.events.indexOf('order-lock')).toBeLessThan(f.events.indexOf('assignment-lock'));
  });
  it('marks the parent served only when every eligible line is served', async () => {
    const f = fixture(); await f.service.serveOrderItem('order', 'item-0', waiter);
    expect((await f.service.serveOrderItem('order', 'item-1', waiter)).orderStatus).toBe('SERVED');
    expect(f.state.order).toBe('SERVED'); expect(f.state.audits).toHaveLength(2);
  });
  it('excludes rejected lines and requires at least one served line', async () => {
    const f = fixture(); f.state.items[1] = OrderItemStatus.REJECTED;
    expect((await f.service.serveOrderItem('order', 'item-0', waiter)).orderStatus).toBe('SERVED');
    const rejected = fixture(); rejected.state.items.fill(OrderItemStatus.REJECTED);
    await expect(rejected.service.serveOrderItem('order', 'item-0', waiter)).rejects.toBeInstanceOf(ConflictException);
    expect(rejected.state.audits).toHaveLength(0);
  });
  it.each(Object.values(RoleName).filter((role) => role !== RoleName.WAITER))('rejects actor role %s without queries', async (role) => {
    const f = fixture(); await expect(f.service.serveOrderItem('order', 'item-0', { ...waiter, role })).rejects.toBeInstanceOf(ForbiddenException);
    expect(f.prisma.$transaction).not.toHaveBeenCalled();
  });
  it('requires a current assignment rather than the original order waiter', async () => {
    const f = fixture(); f.state.assigned = false;
    await expect(f.service.serveOrderItem('order', 'item-0', waiter)).rejects.toBeInstanceOf(ForbiddenException);
    const other = fixture(); await expect(other.service.serveOrderItem('order', 'item-0', { ...waiter, userId: 'other-waiter' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(f.state.items).toEqual(['READY', 'READY']);
  });
  it.each([OrderItemStatus.PENDING, OrderItemStatus.COOKING, OrderItemStatus.REJECTED])('rejects line state %s', async (status) => {
    const f = fixture(); f.state.items[0] = status;
    await expect(f.service.serveOrderItem('order', 'item-0', waiter)).rejects.toBeInstanceOf(ConflictException);
    expect(f.state.items[0]).toBe(status); expect(f.state.audits).toHaveLength(0);
  });
  it.each([OrderStatus.CREATED, OrderStatus.CONFIRMED, OrderStatus.CANCELLED, OrderStatus.COMPLETED, OrderStatus.SERVED])('rejects ineligible or inconsistent parent %s', async (status) => {
    const f = fixture(); f.state.order = status;
    await expect(f.service.serveOrderItem('order', 'item-0', waiter)).rejects.toBeInstanceOf(ConflictException);
    expect(f.state.audits).toHaveLength(0);
  });
  it.each([SessionStatus.PAYING, SessionStatus.CLOSED, SessionStatus.CANCELLED])('rejects a new serving transition in session %s', async (status) => {
    const f = fixture(); f.state.session = status;
    await expect(f.service.serveOrderItem('order', 'item-0', waiter)).rejects.toBeInstanceOf(ConflictException);
  });
  it('rejects a non-occupied table, ambiguous session and mismatched item', async () => {
    const f = fixture(); f.state.table = TableStatus.CLEANING;
    await expect(f.service.serveOrderItem('order', 'item-0', waiter)).rejects.toBeInstanceOf(ConflictException);
    f.state.table = TableStatus.OCCUPIED; f.state.activeSessions = [{ id: 'session' }, { id: 'new-session' }];
    await expect(f.service.serveOrderItem('order', 'item-0', waiter)).rejects.toBeInstanceOf(ConflictException);
    await expect(f.service.serveOrderItem('order', 'unknown', waiter)).rejects.toThrow('Order item not found');
  });
  it('handles authorized replay without duplicate writes or audits, even after a valid terminal session', async () => {
    const f = fixture(); f.state.items[1] = OrderItemStatus.REJECTED;
    await f.service.serveOrderItem('order', 'item-0', waiter);
    f.state.session = SessionStatus.CLOSED; f.state.table = TableStatus.AVAILABLE;
    await f.service.serveOrderItem('order', 'item-0', waiter);
    expect(f.state.audits).toHaveLength(1); expect(f.prisma.orderItem.updateMany).toHaveBeenCalledTimes(1);
    expect(f.state.table).toBe(TableStatus.AVAILABLE);
  });
  it.each(['audit', 'parent', 'item'])('rolls back item, parent and audit when %s fails', async (failure) => {
    const f = fixture(); f.state.items[1] = OrderItemStatus.REJECTED;
    if (failure === 'audit') f.breakAudit(); if (failure === 'parent') f.breakParent(); if (failure === 'item') f.breakItem();
    await expect(f.service.serveOrderItem('order', 'item-0', waiter)).rejects.toThrow();
    expect(f.state.items).toEqual(['READY', 'REJECTED']); expect(f.state.order).toBe('IN_PROGRESS'); expect(f.state.audits).toHaveLength(0);
  });
  it('serializes simulated duplicate concurrent serving without duplicate audit', async () => {
    const f = fixture(); await Promise.all([f.service.serveOrderItem('order', 'item-0', waiter), f.service.serveOrderItem('order', 'item-0', waiter)]);
    expect(f.state.audits).toHaveLength(1); expect(f.prisma.orderItem.updateMany).toHaveBeenCalledTimes(1);
  });
  it('recalculates the parent consistently across simulated concurrent different lines', async () => {
    const f = fixture(); await Promise.all([f.service.serveOrderItem('order', 'item-0', waiter), f.service.serveOrderItem('order', 'item-1', waiter)]);
    expect(f.state.order).toBe('SERVED'); expect(f.state.items).toEqual(['SERVED', 'SERVED']); expect(f.state.audits).toHaveLength(2);
  });
  it('holds an active assignment until a simulated serving commit', async () => {
    const f = fixture(); f.pauseServe();
    const serving = f.service.serveOrderItem('order', 'item-0', waiter); await f.locked;
    const ending = f.service.endAssignment('assignment', manager); await f.endingStarted;
    expect(f.state.assigned).toBe(true); f.releaseGate(); await Promise.all([serving, ending]);
    expect(f.state.items[0]).toBe('SERVED'); expect(f.state.assigned).toBe(false);
  });
  it('rejects serving when simulated assignment ending wins first', async () => {
    const f = fixture(); f.pauseEnd();
    const ending = f.service.endAssignment('assignment', manager); await f.locked;
    const serving = f.service.serveOrderItem('order', 'item-0', waiter);
    const results = Promise.allSettled([ending, serving]); f.releaseGate();
    const outcomes = await results; expect(outcomes[0]!.status).toBe('fulfilled'); expect(outcomes[1]!.status).toBe('rejected');
    expect(f.state.items).toEqual(['READY', 'READY']); expect(f.state.assigned).toBe(false);
  });
  it('allows an already locked serving write to finish before a handoff', async () => {
    const f = fixture(); f.pauseServe();
    const serving = f.service.serveOrderItem('order', 'item-0', waiter);
    await f.locked;
    const handoff = f.service.reassignWaiter('assignment', { waiterId: 'relief', operationId: 'transfer' }, manager);
    await f.endingStarted;
    expect(f.state.replacement).toBe(false);
    f.releaseGate();
    await Promise.all([serving, handoff]);
    expect(f.state.items[0]).toBe('SERVED');
    expect(f.state.replacement).toBe(true);
    await expect(f.service.serveOrderItem('order', 'item-1', waiter)).rejects.toThrow(ForbiddenException);
  });
  it('denies a queued serving write after handoff and admits the replacement', async () => {
    const f = fixture(); f.pauseEnd();
    const handoff = f.service.reassignWaiter('assignment', { waiterId: 'relief', operationId: 'transfer' }, manager);
    await f.locked;
    const serving = f.service.serveOrderItem('order', 'item-0', waiter);
    f.releaseGate();
    await Promise.all([handoff, expect(serving).rejects.toThrow(ForbiddenException)]);
    expect(f.state.items[0]).toBe('READY');
    await f.service.serveOrderItem('order', 'item-0', { ...waiter, userId: 'relief' });
    expect(f.state.items[0]).toBe('SERVED');
  });
  it('keeps partial serving ineligible for the existing billing service', async () => {
    const f = fixture(); await f.service.serveOrderItem('order', 'item-0', waiter);
    await expect(f.finance.createBill({ sessionId: 'session' }, { ...waiter, role: RoleName.CASHIER })).rejects.toThrow('All billable orders must be served or completed');
    expect(f.state.order).toBe('IN_PROGRESS');
  });
  it('protects the serving route with JWT, permissions and WAITER role without accepting quantity overrides', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, OrdersController)).toEqual(expect.arrayContaining([JwtAuthGuard, PermissionGuard]));
    const handler = OrdersController.prototype.serve;
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toContain(RolesGuard);
    expect(Reflect.getMetadata(REQUIRED_PERMISSIONS_KEY, handler)).toEqual(['ORDER_SERVE']);
    expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(200);
    const controller = new OrdersController({ serveOrderItem: vi.fn() } as unknown as OperationsService);
    expect(() => controller.serve('order', 'item-0', waiter, { quantity: 1 })).toThrow('whole line');
    const guard = new RolesGuard(new Reflector());
    for (const role of Object.values(RoleName).filter((x) => x !== RoleName.WAITER)) {
      const context = { getClass: () => OrdersController, getHandler: () => handler,
        switchToHttp: () => ({ getRequest: () => ({ user: { ...waiter, role } }) }),
      } as unknown as ExecutionContext;
      expect(() => guard.canActivate(context)).toThrow();
    }
  });
});
