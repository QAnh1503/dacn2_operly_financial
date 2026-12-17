import 'reflect-metadata';
import { ConflictException, ForbiddenException, HttpException, ValidationPipe, type ExecutionContext } from '@nestjs/common';
import { GUARDS_METADATA, HEADERS_METADATA, ROUTE_ARGS_METADATA } from '@nestjs/common/constants.js';
import { Reflector } from '@nestjs/core';
import { validate } from 'class-validator';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import { REQUIRED_PERMISSIONS_KEY } from '../../../auth/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../../auth/guards/roles.guard.js';
import { Prisma, RoleName, SessionStatus, TableStatus } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { ResolveQrDto } from '../dto/qr.dto.js';
import { CreateCustomerOrderDto } from '../dto/operations.dto.js';
import { AdminQrController, CustomerQrController } from '../qr.controller.js';
import { QrRateLimitGuard } from '../guards/qr-rate-limit.guard.js';
import { OperationsService } from '../operations.service.js';
import { QrService } from '../qr.service.js';
import * as tokens from '../qr-token.js';

const customer: AuthenticatedUser = { userId: 'customer', role: RoleName.CUSTOMER, email: null, phone: '', fullName: 'Test' };
const admin = { ...customer, userId: 'admin', role: RoleName.ADMIN };

// In-memory transaction/lock simulation only: no Prisma client instance, socket or database.
function fixture(abortAtCommit: readonly number[] = []) {
  const state = {
    token: tokens.generateQrToken(), status: TableStatus.OCCUPIED as TableStatus,
    sessions: [{ id: 'session', status: SessionStatus.OPEN as SessionStatus }],
    orders: [] as { id: string; customerId: string }[], audits: [] as unknown[],
  };
  let tail = Promise.resolve();
  let pause = false;
  let signal!: () => void, releaseGate!: () => void;
  const locked = new Promise<void>((resolve) => { signal = resolve; });
  const gate = new Promise<void>((resolve) => { releaseGate = resolve; });
  let auditFailure = false, collisions = 0, dbFailure = false;
  let activeAdmin = true;
  let transactionsStarted = 0;
  const table = { id: 'table', tableNumber: '4' };
  const sessionLock = vi.fn(async (sql: Prisma.Sql) => {
    const [id, tableId] = sql.values;
    return state.sessions.filter((s) => tableId === table.id && s.id === id && s.status === SessionStatus.OPEN)
      .map((s) => ({ id: s.id }));
  });
  const prisma = {
    table: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; qrCodeToken?: string } }) => {
        if (dbFailure) throw new Error(state.token);
        if (where.id ? where.id !== table.id : where.qrCodeToken !== state.token) return null;
        return { ...table, status: state.status, qrCodeToken: state.token, diningSessions: state.sessions };
      }),
      findFirst: vi.fn(async ({ where }: { where: { id: string; qrCodeToken: string } }) => where.id === table.id && where.qrCodeToken === state.token ? { ...table, status: state.status } : null),
      update: vi.fn(async ({ data }: { data: { qrCodeToken: string } }) => {
        if (collisions-- > 0) throw { code: 'P2002' };
        state.token = data.qrCodeToken; return table;
      }),
    },
    user: { findUnique: vi.fn(async () => ({ isActive: activeAdmin, role: { name: RoleName.ADMIN } })) },
    diningSession: { findMany: vi.fn(async ({ where }: { where: { tableId: string } }) => {
      if (where.tableId === table.id) return state.sessions;
      return where.tableId === 'other-table' ? [{ id: 'other-session', status: SessionStatus.OPEN }] : [];
    }) },
    menuItem: { findMany: vi.fn(async () => [{ id: 'menu', price: new Prisma.Decimal(10), costPrice: new Prisma.Decimal(2) }]) },
    order: { create: vi.fn(async ({ data }: { data: { customerId: string } }) => {
      const order = { id: `order-${state.orders.length}`, customerId: data.customerId }; state.orders.push(order); return order;
    }) },
    auditLog: { create: vi.fn(async (data: unknown) => { if (auditFailure) throw new Error('Audit unavailable'); state.audits.push(data); }) },
    $transaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => {
      const attempt = ++transactionsStarted;
      let release: (() => void) | undefined;
      let snapshot: { token: string; orders: typeof state.orders; audits: unknown[] } | undefined;
      const tx = { ...prisma, $queryRaw: vi.fn(async (sql: Prisma.Sql) => {
        if (sql.strings.join('?').includes('FROM "dining_sessions"')) return sessionLock(sql);
        if (sql.strings.join('?').includes('FROM "tables"')) {
          const previous = tail; tail = new Promise<void>((resolve) => { release = resolve; });
          await previous;
          snapshot = { token: state.token, orders: [...state.orders], audits: [...state.audits] };
          if (pause) { pause = false; signal(); await gate; }
        }
        return [{ id: 'table' }];
      }) };
      try {
        const result = await work(tx);
        if (abortAtCommit.includes(attempt)) throw { code: 'P2034' };
        return result;
      }
      catch (error) { if (snapshot) Object.assign(state, snapshot); throw error; }
      finally { release?.(); }
    }),
  };
  const db = prisma as unknown as PrismaService;
  return {
    state, prisma, sessionLock, qr: new QrService(db), orders: new OperationsService(db),
    failAudit: () => { auditFailure = true; }, collide: (times: number) => { collisions = times; },
    failDatabase: () => { dbFailure = true; }, deactivateAdmin: () => { activeAdmin = false; },
    pauseFirst: () => { pause = true; }, locked, releaseGate,
  };
}

afterEach(() => vi.restoreAllMocks());

describe('Customer session locks', () => {
  it('rejects the open session of another table without requesting its lock', async () => {
    const f = fixture();
    const dto = { qrToken: f.state.token, sessionId: 'other-session', items: [{ menuItemId: 'menu', quantity: 1 }] };
    await expect(f.orders.createCustomerOrder(dto, customer)).rejects.toBeInstanceOf(ConflictException);
    expect(f.prisma.diningSession.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { tableId: 'table', status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
    }));
    expect(f.sessionLock).not.toHaveBeenCalled();
    expect(f.prisma.order.create).not.toHaveBeenCalled();
    expect(f.state.audits).toHaveLength(0);
  });

  it('requires the verified session to still belong to the table and be OPEN at lock acquisition', async () => {
    const f = fixture();
    f.prisma.diningSession.findMany.mockImplementationOnce(async () => {
      const observed = f.state.sessions.map((session) => ({ ...session }));
      f.state.sessions[0]!.status = SessionStatus.PAYING;
      return observed;
    });
    const dto = { qrToken: f.state.token, sessionId: 'session', items: [{ menuItemId: 'menu', quantity: 1 }] };
    await expect(f.orders.createCustomerOrder(dto, customer)).rejects.toBeInstanceOf(ConflictException);
    const [lock] = f.sessionLock.mock.calls[0]!;
    expect(lock.values).toEqual(['session', 'table']);
    expect(lock.sql).toMatch(/"id"\s*=\s*\?::uuid\s+AND "table_id"\s*=\s*\?::uuid\s+AND "status"\s*=\s*'OPEN'\s+FOR UPDATE/i);
    expect(f.prisma.order.create).not.toHaveBeenCalled();
    expect(f.state.audits).toHaveLength(0);
  });
});

describe('QR rotation retry budget', () => {
  it.each([
    { name: 'two serialization failures', collisions: 0, abortAtCommit: [1, 2] },
    { name: 'a collision and a serialization failure', collisions: 1, abortAtCommit: [2] },
  ])('commits exactly one rotation and audit after $name', async ({ collisions, abortAtCommit }) => {
    const f = fixture(abortAtCommit);
    const old = f.state.token;
    f.collide(collisions);
    const result = await f.qr.rotate('table', admin);
    expect(f.prisma.$transaction).toHaveBeenCalledTimes(3);
    expect(result.qrToken !== old && result.qrToken === f.state.token).toBe(true);
    expect(f.state.audits).toHaveLength(1);
    const audit = JSON.stringify(f.state.audits);
    expect(audit.includes(old) || audit.includes(result.qrToken)).toBe(false);
  });

  it('stops after three combined attempts and rolls back the token and audit', async () => {
    const f = fixture([2, 3]);
    const old = f.state.token;
    f.collide(1);
    await expect(f.qr.rotate('table', admin).then(() => undefined)).rejects.toBeInstanceOf(ConflictException);
    expect(f.prisma.$transaction).toHaveBeenCalledTimes(3);
    expect(f.state.token === old).toBe(true);
    expect(f.state.audits).toHaveLength(0);
  });

  it('reports a final collision after two aborted commits without starting a fourth transaction', async () => {
    const f = fixture([1, 2]);
    const old = f.state.token;
    const update = f.prisma.table.update.getMockImplementation()!;
    f.prisma.table.update.mockImplementationOnce(update).mockImplementationOnce(update)
      .mockRejectedValueOnce({ code: 'P2002' });
    await expect(f.qr.rotate('table', admin).then(() => undefined)).rejects.toMatchObject({ status: 503 });
    expect(f.prisma.$transaction).toHaveBeenCalledTimes(3);
    expect(f.state.token === old).toBe(true);
    expect(f.state.audits).toHaveLength(0);
  });

  it('does not retry a uniqueness error from the audit write', async () => {
    const f = fixture();
    const old = f.state.token;
    f.prisma.auditLog.create.mockRejectedValueOnce({ code: 'P2002' });
    await expect(f.qr.rotate('table', admin).then(() => undefined)).rejects.toThrow('QR rotation could not be completed');
    expect(f.prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(f.state.token === old).toBe(true);
    expect(f.state.audits).toHaveLength(0);
  });
});

describe('QR resolution and rotation', () => {
  it('returns only eligible table/session identity and performs no writes', async () => {
    const f = fixture();
    const result = await f.qr.resolve(f.state.token, customer);
    expect(result).toEqual({ table: { id: 'table', tableNumber: '4' }, session: { id: 'session', status: 'OPEN' } });
    expect(f.prisma.table.update).not.toHaveBeenCalled(); expect(f.state.audits).toHaveLength(0); expect(f.state.orders).toHaveLength(0);
  });
  it.each(Object.values(RoleName).filter((role) => role !== RoleName.CUSTOMER))('rejects resolver role %s', async (role) => {
    const f = fixture(); await expect(f.qr.resolve(f.state.token, { ...customer, role })).rejects.toBeInstanceOf(ForbiddenException);
    expect(f.prisma.table.findUnique).not.toHaveBeenCalled();
  });
  it.each(['', ' '.repeat(4), 'x'.repeat(513)])('rejects malformed input without querying', async (input) => {
    const f = fixture(); await expect(f.qr.resolve(input, customer)).rejects.toThrow('QR token input is invalid');
    expect(f.prisma.table.findUnique).not.toHaveBeenCalled();
  });
  it('rejects unknown tokens with a safe error', async () => {
    const f = fixture(); await expect(f.qr.resolve('unknown', customer)).rejects.toThrow('QR context was not found');
  });
  it.each([SessionStatus.PAYING, SessionStatus.CLOSED, SessionStatus.CANCELLED])('rejects inactive session %s', async (status) => {
    const f = fixture(); f.state.sessions[0]!.status = status;
    await expect(f.qr.resolve(f.state.token, customer)).rejects.toBeInstanceOf(ConflictException);
  });
  it.each([TableStatus.AVAILABLE, TableStatus.CLEANING, TableStatus.RESERVED])('rejects table state %s', async (status) => {
    const f = fixture(); f.state.status = status;
    await expect(f.qr.resolve(f.state.token, customer)).rejects.toBeInstanceOf(ConflictException);
  });
  it('rejects missing and ambiguous sessions', async () => {
    const f = fixture(); f.state.sessions = [];
    await expect(f.qr.resolve(f.state.token, customer)).rejects.toBeInstanceOf(ConflictException);
    f.state.sessions = [{ id: 'one', status: SessionStatus.OPEN }, { id: 'two', status: SessionStatus.OPEN }];
    await expect(f.qr.resolve(f.state.token, customer)).rejects.toBeInstanceOf(ConflictException);
  });
  it('rotates atomically, rejects the old token, and redacts audit secrets', async () => {
    const f = fixture(), old = f.state.token;
    const result = await f.qr.rotate('table', admin);
    expect(result.qrToken !== old).toBe(true); expect(result.qrToken === f.state.token).toBe(true);
    await expect(f.qr.resolve(old, customer)).rejects.toThrow('QR context was not found');
    await expect(f.qr.resolve(result.qrToken, customer)).resolves.toMatchObject({ session: { id: 'session' } });
    const audit = JSON.stringify(f.state.audits);
    expect(audit.includes(old) || audit.includes(result.qrToken)).toBe(false);
    expect(f.state.audits).toHaveLength(1);
  });
  it.each(Object.values(RoleName).filter((role) => role !== RoleName.ADMIN))('rejects rotation role %s', async (role) => {
    const f = fixture(); await expect(f.qr.rotate('table', { ...admin, role })).rejects.toBeInstanceOf(ForbiddenException);
    expect(f.prisma.$transaction).not.toHaveBeenCalled();
  });
  it('rechecks current Admin activation and table existence', async () => {
    const f = fixture(); f.deactivateAdmin();
    await expect(f.qr.rotate('table', admin)).rejects.toThrow('Current active Admin access is required');
    await expect(fixture().qr.rotate('missing', admin)).rejects.toThrow('Table not found');
  });
  it('rolls back token and audit on audit failure without exposing secrets', async () => {
    const f = fixture(), old = f.state.token; f.failAudit();
    await expect(f.qr.rotate('table', admin)).rejects.toThrow('QR rotation could not be completed');
    expect(f.state.token === old).toBe(true); expect(f.state.audits).toHaveLength(0);
  });
  it('retries unique collisions only in fresh transactions and bounds exhaustion', async () => {
    const f = fixture(); f.collide(2);
    await f.qr.rotate('table', admin);
    expect(f.prisma.$transaction).toHaveBeenCalledTimes(3); expect(f.state.audits).toHaveLength(1);
    const blocked = fixture(), old = blocked.state.token; blocked.collide(3);
    await expect(blocked.qr.rotate('table', admin)).rejects.toThrow('QR rotation could not be completed; retry later');
    expect(blocked.prisma.$transaction).toHaveBeenCalledTimes(3); expect(blocked.state.token === old).toBe(true);
  });
  it('does not count an unchanged token as a successful rotation', async () => {
    const f = fixture(); vi.spyOn(tokens, 'generateQrToken').mockReturnValue(f.state.token);
    await expect(f.qr.rotate('table', admin)).rejects.toThrow('QR rotation could not be completed; retry later');
    expect(f.state.audits).toHaveLength(0);
  });
  it('sanitizes unexpected query errors instead of echoing bound token values', async () => {
    const f = fixture(); f.failDatabase();
    try { await f.qr.resolve(f.state.token, customer); throw Error('Expected rejection'); }
    catch (error) { expect(error).toBeInstanceOf(HttpException); expect(String(error).includes(f.state.token)).toBe(false); }
  });
  it('supports shared resolution and records each customer order owner independently', async () => {
    const f = fixture(); const other = { ...customer, userId: 'other' };
    await Promise.all([f.qr.resolve(f.state.token, customer), f.qr.resolve(f.state.token, other)]);
    const dto = { qrToken: f.state.token, sessionId: 'session', items: [{ menuItemId: 'menu', quantity: 2 }] };
    await f.orders.createCustomerOrder(dto, customer); await f.orders.createCustomerOrder(dto, other);
    expect(f.state.orders.map((order) => order.customerId)).toEqual(['customer', 'other']);
  });
  it('rejects a session becoming PAYING after resolution', async () => {
    const f = fixture(); await f.qr.resolve(f.state.token, customer); f.state.sessions[0]!.status = SessionStatus.PAYING;
    await expect(f.orders.createCustomerOrder({ qrToken: f.state.token, sessionId: 'session', items: [{ menuItemId: 'menu', quantity: 1 }] }, customer)).rejects.toBeInstanceOf(ConflictException);
    expect(f.state.orders).toHaveLength(0);
  });
  it('revalidates an old token after rotation wins the simulated table lock', async () => {
    const f = fixture(), old = f.state.token; f.pauseFirst();
    const rotating = f.qr.rotate('table', admin); await f.locked;
    const ordering = f.orders.createCustomerOrder({ qrToken: old, sessionId: 'session', items: [{ menuItemId: 'menu', quantity: 1 }] }, customer);
    const outcomes = Promise.allSettled([rotating, ordering]); f.releaseGate();
    const results = await outcomes;
    expect(results[0]!.status).toBe('fulfilled'); expect(results[1]!.status).toBe('rejected'); expect(f.state.orders).toHaveLength(0);
  });
  it('preserves an order committed before a simulated concurrent rotation', async () => {
    const f = fixture(); f.pauseFirst();
    const ordering = f.orders.createCustomerOrder({ qrToken: f.state.token, sessionId: 'session', items: [{ menuItemId: 'menu', quantity: 1 }] }, customer);
    await f.locked; const rotating = f.qr.rotate('table', admin); const results = Promise.all([ordering, rotating]); f.releaseGate();
    await results; expect(f.state.orders).toHaveLength(1); expect(f.state.orders[0]!.customerId).toBe(customer.userId);
  });
});

describe('QR route contracts and seed token generation', () => {
  it.each([
    [CustomerQrController, 'resolve', RoleName.CUSTOMER, 'ORDER_CREATE_CUSTOMER'],
    [AdminQrController, 'rotate', RoleName.ADMIN, 'ADMIN_USER_MANAGE'],
  ] as const)('protects route %s with JWT, current permissions and role metadata', (controller, method, role, permission) => {
    const handler = controller.prototype[method as keyof typeof controller.prototype];
    const guards = Reflect.getMetadata(GUARDS_METADATA, controller);
    expect(guards).toEqual(expect.arrayContaining([JwtAuthGuard, RolesGuard, PermissionGuard]));
    if (controller === CustomerQrController) expect(guards).toContain(QrRateLimitGuard);
    expect(Reflect.getMetadata(REQUIRED_PERMISSIONS_KEY, handler)).toEqual([permission]);
    expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toContainEqual({ name: 'Cache-Control', value: 'no-store' });
    const context = (userRole?: RoleName) => ({ getHandler: () => handler, getClass: () => controller,
      switchToHttp: () => ({ getRequest: () => ({ user: userRole ? { ...customer, role: userRole } : undefined }) }),
    }) as unknown as ExecutionContext;
    const guard = new RolesGuard(new Reflector());
    expect(guard.canActivate(context(role))).toBe(true);
    expect(() => guard.canActivate(context())).toThrow();
    for (const denied of Object.values(RoleName).filter((x) => x !== role)) expect(() => guard.canActivate(context(denied))).toThrow();
  });
  it('rejects rotation request overrides', () => {
    const controller = new AdminQrController({ rotate: vi.fn() } as unknown as QrService);
    expect(() => controller.rotate('table', admin, { tableId: 'other' })).toThrow('QR rotation does not accept input fields');
  });
  it('validates token DTO without retaining value in validation messages', async () => {
    const dto = new ResolveQrDto(); dto.qrToken = ' ';
    const errors = await validate(dto, { validationError: { target: false, value: false } });
    expect(errors).toHaveLength(1); expect('target' in errors[0]!).toBe(false); expect('value' in errors[0]!).toBe(false);
  });
  it('validates the original resolver body with generic errors after the global pipe', async () => {
    const globalPipe = new ValidationPipe({ whitelist: true, transform: true, transformOptions: { enableImplicitConversion: true } });
    const metadata = { type: 'body' as const, metatype: Object };
    const args: Record<string, { index: number; pipes: ValidationPipe[] }> =
      Reflect.getMetadata(ROUTE_ARGS_METADATA, CustomerQrController, 'resolve');
    const resolverPipe = Object.values(args).find((arg) => arg.index === 0)!.pipes[0]!;
    const parse = async (body: unknown) => resolverPipe.transform(await globalPipe.transform(body, metadata), metadata);
    for (const body of [undefined, null, {}, { qrToken: 42 }, { qrToken: true }, { qrToken: ['value'] },
      { qrToken: 'value', tableId: 'override' }]) {
      await expect(parse(body)).rejects.toThrow('QR token input is invalid');
    }
    expect((await parse({ qrToken: 'case-Sensitive' })).qrToken === 'case-Sensitive').toBe(true);
  });
  it('keeps order tokens opaque with global implicit conversion enabled', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true, transformOptions: { enableImplicitConversion: true } });
    const id = '00000000-0000-4000-8000-000000000001';
    const body = { qrToken: 1234, sessionId: id, items: [{ menuItemId: id, quantity: 1 }] };
    await expect(pipe.transform(body, { type: 'body', metatype: CreateCustomerOrderDto })).rejects.toMatchObject({
      response: { message: expect.arrayContaining(['qrToken must be a string']) },
    });
  });
  it('generates independent secure opaque tokens and preserves existing tokens in seed updates', () => {
    const input = { tableNumber: '4', floor: 1, capacity: 4, status: TableStatus.AVAILABLE };
    const first = tokens.tableSeedArgs(input), second = tokens.tableSeedArgs(input);
    expect(/^[A-Za-z0-9_-]{43}$/.test(first.create.qrCodeToken)).toBe(true);
    expect(first.create.qrCodeToken !== second.create.qrCodeToken).toBe(true);
    expect(Object.keys(first.update)).not.toContain('qrCodeToken');
    expect(first.update).toEqual({ floor: 1, capacity: 4 });
  });
});
