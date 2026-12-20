import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { ConflictException, ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import { REQUIRED_PERMISSIONS_KEY } from '../../../auth/decorators/permissions.decorator.js';
import { ROLES_KEY } from '../../../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../../auth/guards/roles.guard.js';
import { Prisma, RoleName, TableStatus } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { WorkflowsService } from '../../workflows/workflows.service.js';
import { AssignWaiterDto, ReassignWaiterDto } from '../dto/operations.dto.js';
import { AssignmentController } from '../operations.controller.js';
import { OperationsService } from '../operations.service.js';

const manager: AuthenticatedUser = { userId: randomUUID(), role: RoleName.MANAGER, email: null, phone: '', fullName: 'Manager' };
const first = { ...manager, role: RoleName.WAITER, userId: randomUUID() };
const second = { ...first, userId: randomUUID() };
const tableId = randomUUID(), shift = randomUUID();
const create = (expectedRosterVersion = 0) => ({
  tableId, waiterId: first.userId, expectedRosterVersion, operationId: randomUUID(),
});
const replace = () => ({ waiterId: second.userId, operationId: randomUUID() });

type Row = { id: string; tableId: string; waiterId: string; assignedById: string; shiftAssignmentId: string | null;
  endedAt: Date | null; endedById: string | null };
type Audit = { entityId: string; action: string; userId: string; entityName: string; newValues: Record<string, unknown> };

// Serialize only when the service takes the table lock. Roll back the simulated writes on failure.
function fixture() {
  const state = { rows: [] as Row[], audits: [] as Audit[] };
  const events: string[] = [];
  const activeWaiters = new Set<string>([first.userId, second.userId]);
  const grants = new Set(['WAITER_ASSIGNMENT_VIEW', 'WAITER_ASSIGNMENT_MANAGE']);
  const faults = { missedEnd: false, failedInsert: false, failedAudit: false, retries: 0 };
  const matches = (where: Pick<Row, 'tableId' | 'waiterId' | 'endedAt'>) =>
    state.rows.find(row => row.tableId === where.tableId && row.waiterId === where.waiterId && row.endedAt === where.endedAt);
  const table = {
    findUnique: vi.fn(async ({ where }) => where.id === tableId ?
      { id: tableId, status: TableStatus.CLEANING, updatedAt: new Date(0) } : null),
    update: vi.fn(async ({ data }) => ({ id: tableId, ...data })),
  };
  const assignments = {
    findUnique: vi.fn(async ({ where }) => state.rows.find(row => row.id === where.id)),
    findFirst: vi.fn(async ({ where }) => matches(where)),
    findMany: vi.fn(async ({ where }) => state.rows.filter(row =>
      !where || (row.tableId === where.tableId && row.endedAt === where.endedAt))),
    count: vi.fn(async ({ where }) => state.rows.filter(row => row.tableId === where.tableId).length),
    updateMany: vi.fn(async ({ where, data }) => {
      events.push('end');
      const row = state.rows.find(r => r.id === where.id && r.tableId === where.tableId && r.endedAt === where.endedAt);
      if (!row || faults.missedEnd) return { count: 0 };
      Object.assign(row, data);
      return { count: 1 };
    }),
    create: vi.fn(async ({ data }) => {
      events.push('create');
      if (faults.failedInsert) throw new Prisma.PrismaClientKnownRequestError('duplicate primary',
        { code: 'P2002', clientVersion: 'test' });
      const row: Row = { ...data, shiftAssignmentId: data.shiftAssignmentId ?? null, id: randomUUID(), endedAt: null, endedById: null };
      state.rows.push(row);
      return { ...row };
    }),
  };
  const auditLog = {
    findFirst: vi.fn(async ({ where }) => state.audits.find(a => a.userId === where.userId &&
      a.entityName === where.entityName && a.action === where.action &&
      a.newValues[where.newValues.path[0]] === where.newValues.equals)),
    create: vi.fn(async ({ data }) => {
      if (faults.failedAudit && data.action === 'WAITER_TABLE_ASSIGNED') throw new Error('audit rejected');
      state.audits.push(data);
    }),
  };
  let tail = Promise.resolve();
  const transaction = vi.fn(async (work: ((tx: unknown) => Promise<unknown>) | Promise<unknown>[], options?: { isolationLevel: string }) => {
    if (Array.isArray(work)) return Promise.all(work);
    expect(options?.isolationLevel).toBe('Serializable');
    let release: (() => void) | undefined;
    let snapshot: typeof state | undefined;
    const query = async (statement: Prisma.Sql) => {
      const [id, other] = statement.values;
      if (statement.sql.includes('JOIN "role_permissions"')) {
        expect(statement.sql).toContain('u."is_active"');
        expect(statement.sql).toContain('r."name" = \'MANAGER\'');
        expect(statement.sql).toContain('FOR SHARE OF u, rp');
        return id === manager.userId && grants.has(String(other)) ? [{ id }] : [];
      }
      if (statement.sql.includes('FROM "tables"')) {
        expect(statement.sql).toContain('FOR UPDATE');
        const previous = tail;
        tail = new Promise<void>(resolve => { release = resolve; });
        await previous;
        snapshot = structuredClone(state);
        events.push('table');
        return id === tableId ? [{ id }] : [];
      }
      if (statement.sql.includes('FROM "users"')) {
        expect(statement.sql).toContain('u."is_active"');
        expect(statement.sql).toContain('r."name" = \'WAITER\'');
        expect(statement.sql).toContain('FOR SHARE OF u');
        events.push('target');
        return activeWaiters.has(String(id)) ? [{ id }] : [];
      }
      if (statement.sql.includes('FROM "shift_assignments"')) {
        expect(statement.sql).toContain('FOR SHARE');
        return id === shift && other === first.userId ? [{ id }] : [];
      }
      if (statement.sql.includes('FROM "table_waiter_assignments"')) {
        expect(statement.sql).toContain('FOR SHARE');
        const row = matches({ tableId: String(id), waiterId: String(other), endedAt: null });
        return row ? [row] : [];
      }
      throw new Error('Unexpected lock');
    };
    try {
      const result = await work({ $queryRaw: query, table, tableWaiterAssignment: assignments, auditLog,
        diningSession: { findFirst: async () => null } });
      if (faults.retries > 0) { faults.retries--; throw { code: 'P2034' }; }
      return result;
    } catch (error) {
      if (snapshot) Object.assign(state, snapshot);
      throw error;
    } finally { release?.(); }
  });
  const scoped = (filter: { waiterId: string; endedAt: null }) => matches({ tableId, ...filter }) ? [{ tableId }] : [];
  const db = {
    $transaction: transaction, tableWaiterAssignment: assignments,
    table: { ...table, findMany: vi.fn(async ({ where }) => scoped(where.waiterAssignments.some)) },
    reservation: { findMany: vi.fn(async ({ where }) => scoped(where.table.waiterAssignments.some)) },
    diningSession: {
      findUnique: vi.fn(async () => ({ id: 'session', tableId })),
      findMany: vi.fn(async ({ where }) => scoped(where.table.waiterAssignments.some)),
    },
    order: {
      findMany: vi.fn(async ({ where }) => scoped(where.session.table.waiterAssignments.some)),
      count: vi.fn(async ({ where }) => scoped(where.session.table.waiterAssignments.some).length),
      findFirst: vi.fn(async ({ where }) => matches({ tableId, ...where.session.table.waiterAssignments.some })
        ? { id: 'order', waiterId: first.userId } : null),
    },
  };
  const prisma = db as unknown as PrismaService;
  return { service: new OperationsService(prisma), workflows: new WorkflowsService(prisma), state, assignments, events, grants,
    transaction, activeWaiters, faults, table };
}

describe('Manager assignment authority', () => {
  it('requires JWT, MANAGER and the corresponding grant on every endpoint', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AssignmentController)).toEqual([JwtAuthGuard, RolesGuard, PermissionGuard]);
    expect(Reflect.getMetadata(ROLES_KEY, AssignmentController)).toEqual(['MANAGER']);
    for (const method of ['list', 'create', 'reassign', 'end'] as const) {
      expect(Reflect.getMetadata(REQUIRED_PERMISSIONS_KEY, AssignmentController.prototype[method]))
        .toEqual([method === 'list' ? 'WAITER_ASSIGNMENT_VIEW' : 'WAITER_ASSIGNMENT_MANAGE']);
    }
  });

  it.each([RoleName.ADMIN, RoleName.CHEF, RoleName.CUSTOMER, RoleName.CASHIER, RoleName.WAITER])(
    'denies %s even when called directly', async role => {
      const { service, transaction } = fixture();
      const user = { ...manager, role };
      await expect(service.listAssignments(user)).rejects.toThrow(ForbiddenException);
      await expect(service.createAssignment(create(), user)).rejects.toThrow(ForbiddenException);
      await expect(service.reassignWaiter(randomUUID(), replace(), user)).rejects.toThrow(ForbiddenException);
      await expect(service.endAssignment(randomUUID(), user)).rejects.toThrow(ForbiddenException);
      expect(transaction).not.toHaveBeenCalled();
    });

  it('checks active Manager identity and separate live grants within the transaction', async () => {
    const { service, grants, state } = fixture();
    await expect(service.listAssignments({ ...manager, userId: randomUUID() })).rejects.toThrow(ForbiddenException);
    grants.delete('WAITER_ASSIGNMENT_MANAGE');
    expect(await service.listAssignments(manager)).toEqual([]);
    await expect(service.createAssignment(create(), manager)).rejects.toThrow(ForbiddenException);
    grants.clear();
    await expect(service.listAssignments(manager)).rejects.toThrow(ForbiddenException);
    expect(state.rows).toHaveLength(0);
  });

  it('validates operation identifiers and requires an explicit nonnegative integer for creation', () => {
    const errors = (data: unknown) => validateSync(plainToInstance(AssignWaiterDto, data, { enableImplicitConversion: true }));
    expect(errors(create())).toHaveLength(0);
    for (const version of [undefined, null, '', '0', false, -1, 1.5]) {
      expect(errors({ ...create(), expectedRosterVersion: version }).length).toBeGreaterThan(0);
    }
    expect(validateSync(plainToInstance(ReassignWaiterDto, { ...replace(), operationId: 'invalid' }))).toHaveLength(1);
  });
});

describe('Single primary assignment and handoff', () => {
  it('rejects self, missing table, ineligible target and a foreign shift without writing', async () => {
    const { service, state } = fixture();
    await expect(service.createAssignment({ ...create(), waiterId: manager.userId.toUpperCase() }, manager))
      .rejects.toThrow(ForbiddenException);
    await expect(service.createAssignment({ ...create(), tableId: randomUUID() }, manager)).rejects.toThrow(NotFoundException);
    await expect(service.createAssignment({ ...create(), waiterId: randomUUID() }, manager))
      .rejects.toThrow(UnprocessableEntityException);
    await expect(service.createAssignment({ ...create(), shiftAssignmentId: randomUUID() }, manager))
      .rejects.toThrow(UnprocessableEntityException);
    expect(state).toEqual({ rows: [], audits: [] });
  });

  it('serializes the handoff and correlates both audits without changing prior attribution', async () => {
    const { service, state, events, assignments } = fixture();
    const old = await service.createAssignment({ ...create(), shiftAssignmentId: shift }, manager);
    const command = replace();
    const next = await service.reassignWaiter(old.id, command, manager);
    expect(events).toEqual(['table', 'target', 'create', 'table', 'target', 'end', 'create']);
    expect(assignments.updateMany).toHaveBeenCalledWith({
      where: { id: old.id, tableId, endedAt: null }, data: { endedAt: expect.any(Date), endedById: manager.userId },
    });
    expect(state.rows[0]).toMatchObject({ ...old, endedAt: expect.any(Date), endedById: manager.userId, shiftAssignmentId: shift });
    expect(next).toMatchObject({ waiterId: second.userId, tableId, endedAt: null, assignedById: manager.userId });
    expect(state.audits.slice(1)).toMatchObject([
      { entityId: old.id, action: 'WAITER_TABLE_ASSIGNMENT_ENDED', newValues: { operationId: command.operationId } },
      { entityId: next.id, action: 'WAITER_TABLE_ASSIGNED', newValues: { operationId: command.operationId, previousId: old.id } },
    ]);
    const roster = await service.listAssignments(manager);
    expect(roster.map(r => r.rosterVersion)).toEqual([3, 3]);
    expect(assignments.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
      include: { table: { select: { tableNumber: true, floor: true } },
        waiter: { select: { id: true, fullName: true, isActive: true } } },
    }));
  });

  it('moves table, session and order access on commit and keeps the original waiter on the order', async () => {
    const { service } = fixture();
    const old = await service.createAssignment(create(), manager);
    await expect(service.getOrder('order', first)).resolves.toMatchObject({ waiterId: first.userId });
    await expect(service.getTable(tableId, second)).rejects.toThrow(ForbiddenException);
    const next = await service.reassignWaiter(old.id, replace(), manager);
    await expect(service.getTable(tableId, first)).rejects.toThrow(ForbiddenException);
    await expect(service.getSession('session', first)).rejects.toThrow(ForbiddenException);
    await expect(service.listSessions(first, tableId)).rejects.toThrow(ForbiddenException);
    await expect(service.getOrder('order', first)).rejects.toThrow(NotFoundException);
    await expect(service.createSession({ tableId }, first)).rejects.toThrow(ForbiddenException);
    await expect(service.updateTableStatus(tableId, TableStatus.AVAILABLE, first)).rejects.toThrow(ForbiddenException);
    await expect(service.getTable(tableId, second)).resolves.toMatchObject({ id: tableId });
    await expect(service.getSession('session', second)).resolves.toMatchObject({ tableId });
    await expect(service.getOrder('order', second)).resolves.toMatchObject({ waiterId: first.userId });
    await service.endAssignment(next.id, manager);
    await expect(service.getOrder('order', second)).rejects.toThrow(NotFoundException);
  });

  it('uses current coverage for table, session, order and reservation lists with unchanged identities', async () => {
    const { service, workflows } = fixture();
    const list = (actor: AuthenticatedUser) => Promise.all([
      service.listTables(actor), service.listSessions(actor), service.listOrders(actor, {}), workflows.listReservations(actor),
    ]).then(sets => sets.map(rows => Array.isArray(rows) ? rows.length : rows.data.length));
    const old = await service.createAssignment(create(), manager);
    expect(await list(first)).toEqual([1, 1, 1, 1]);
    expect(await list(second)).toEqual([0, 0, 0, 0]);
    await service.reassignWaiter(old.id, replace(), manager);
    expect(await list(first)).toEqual([0, 0, 0, 0]);
    expect(await list(second)).toEqual([1, 1, 1, 1]);
  });

  it('replays only the exact operation while its result remains current', async () => {
    const { service, state } = fixture();
    const request = create();
    const old = await service.createAssignment(request, manager);
    await expect(service.createAssignment(request, manager)).resolves.toEqual(old);
    await expect(service.createAssignment({ ...request, waiterId: second.userId }, manager)).rejects.toThrow(ConflictException);
    const command = replace();
    const next = await service.reassignWaiter(old.id, command, manager);
    await expect(service.reassignWaiter(old.id, command, manager)).resolves.toEqual(next);
    await expect(service.reassignWaiter(next.id, command, manager)).rejects.toThrow(ConflictException);
    await expect(service.createAssignment(request, manager)).rejects.toThrow(ConflictException);
    await expect(service.endAssignment(old.id, manager)).rejects.toThrow(ConflictException);
    await expect(service.reassignWaiter(old.id, replace(), manager)).rejects.toThrow(ConflictException);
    expect(state.rows).toHaveLength(2);
    expect(state.audits).toHaveLength(3);
  });

  it('rejects a changed replay payload after the optional shift reference has been cleared', async () => {
    const { service, state } = fixture();
    const request = create();
    await service.createAssignment({ ...request, shiftAssignmentId: shift }, manager);
    state.rows[0].shiftAssignmentId = null; // Simulate the existing ON DELETE SET NULL relation.
    await expect(service.createAssignment(request, manager)).rejects.toThrow(ConflictException);
    expect(state.audits).toHaveLength(1);
  });

  it('rejects delayed creates after coverage ends, even if their operation ID is new', async () => {
    const { service, state } = fixture();
    const delayed = create();
    const row = await service.createAssignment(create(), manager);
    await service.endAssignment(row.id, manager);
    await expect(service.createAssignment(delayed, manager)).rejects.toThrow(ConflictException);
    const [history] = await service.listAssignments(manager);
    expect(history.rosterVersion).toBe(2);
    await service.createAssignment(create(history.rosterVersion), manager);
    expect(state.rows).toHaveLength(2);
    expect(state.rows[0].endedAt).toBeInstanceOf(Date);
  });

  it('leaves the active assignment intact on invalid replacement or target deactivation', async () => {
    const { service, activeWaiters, state } = fixture();
    const old = await service.createAssignment(create(), manager);
    await expect(service.reassignWaiter(old.id, { ...replace(), waiterId: first.userId }, manager)).rejects.toThrow(ConflictException);
    await expect(service.reassignWaiter(old.id, { ...replace(), waiterId: manager.userId }, manager)).rejects.toThrow(ForbiddenException);
    activeWaiters.delete(second.userId);
    await expect(service.reassignWaiter(old.id, replace(), manager)).rejects.toThrow(UnprocessableEntityException);
    expect(state.rows).toEqual([old]);
    expect(state.audits).toHaveLength(1);
  });

  it('refuses ambiguous coverage and unknown assignment IDs', async () => {
    const { service, state } = fixture();
    await expect(service.endAssignment(randomUUID(), manager)).rejects.toThrow(NotFoundException);
    const old = await service.createAssignment(create(), manager);
    state.rows.push({ ...state.rows[0], id: randomUUID(), waiterId: second.userId });
    await expect(service.endAssignment(old.id, manager)).rejects.toThrow(ConflictException);
    expect(state.audits).toHaveLength(1);
  });

  it.each(['failedInsert', 'failedAudit', 'missedEnd'] as const)('rolls back a handoff on %s', async fault => {
    const { service, state, faults } = fixture();
    const old = await service.createAssignment(create(), manager);
    const before = structuredClone(state);
    faults[fault] = true;
    await expect(service.reassignWaiter(old.id, replace(), manager))
      .rejects.toThrow(fault === 'failedAudit' ? 'audit rejected' : ConflictException);
    expect(state).toEqual(before);
  });

  it('retries a serialization failure without duplicating the assignment or audit', async () => {
    const { service, transaction, state, faults } = fixture();
    faults.retries = 2;
    await service.createAssignment(create(), manager);
    expect(transaction).toHaveBeenCalledTimes(3);
    expect(state.rows).toHaveLength(1);
    expect(state.audits).toHaveLength(1);
  });

  it('revalidates the replacement when deactivation wins a serialization conflict', async () => {
    const { service, state, assignments, activeWaiters } = fixture();
    const old = await service.createAssignment(create(), manager);
    assignments.create.mockImplementationOnce(async () => {
      activeWaiters.delete(second.userId);
      throw { code: 'P2034' };
    });
    await expect(service.reassignWaiter(old.id, replace(), manager)).rejects.toThrow(UnprocessableEntityException);
    expect(state.rows).toEqual([old]);
    expect(state.audits).toHaveLength(1);
  });

  it('denies cleaning by the outgoing waiter queued behind a handoff', async () => {
    const { service, assignments, table } = fixture();
    const old = await service.createAssignment(create(), manager);
    const insert = assignments.create.getMockImplementation()!;
    let locked!: () => void, resume!: () => void;
    const transferring = new Promise<void>(resolve => { locked = resolve; });
    const gate = new Promise<void>(resolve => { resume = resolve; });
    assignments.create.mockImplementationOnce(async input => { locked(); await gate; return insert(input); });
    const handoff = service.reassignWaiter(old.id, replace(), manager);
    await transferring;
    const clean = (actor: AuthenticatedUser) =>
      service.updateTableStatus(tableId, TableStatus.AVAILABLE, actor, new Date(0).toISOString());
    const outgoing = clean(first);
    resume();
    await Promise.all([handoff, expect(outgoing).rejects.toThrow(ForbiddenException)]);
    expect(table.update).not.toHaveBeenCalled();
    await expect(clean(second)).resolves.toMatchObject({ status: TableStatus.AVAILABLE });
    expect(table.update).toHaveBeenCalledTimes(1);
  });

  it.each(['create', 'end', 'handoff', 'handoff versus end'])('permits one winner for competing %s requests', async kind => {
    const { service, state } = fixture();
    const id = kind === 'create' ? null : (await service.createAssignment(create(), manager)).id;
    const compete = (end: boolean) => !id ? service.createAssignment(create(), manager) :
      end ? service.endAssignment(id, manager) : service.reassignWaiter(id, replace(), manager);
    const results = await Promise.allSettled([compete(kind === 'end'), compete(kind.includes('end'))]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.find(r => r.status === 'rejected')).toMatchObject({ reason: expect.any(ConflictException) });
    const active = state.rows.filter(r => !r.endedAt);
    expect(active.length).toBeLessThanOrEqual(1);
    expect(state.audits).toHaveLength(2 * state.rows.length - active.length);
    if (id) expect(state.rows[0].endedAt).toBeInstanceOf(Date);
  });
});
