import 'reflect-metadata';
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA, HTTP_CODE_METADATA } from '@nestjs/common/constants.js';
import { describe, expect, it, vi } from 'vitest';
import { REQUIRED_PERMISSIONS_KEY } from '../../../auth/decorators/permissions.decorator.js';
import { ROLES_KEY } from '../../../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../../auth/guards/roles.guard.js';
import { Prisma, RoleName } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { FinanceService } from '../finance.service.js';
import { FinanceController } from '../finance.controller.js';

const actor = { role: RoleName.CASHIER, userId: 'cashier', email: null, fullName: 'User', phone: '' };
const money = (value: number) => new Prisma.Decimal(value);

function fixture() {
  const payment = {
    status: 'SUCCESS', amountPaid: money(12), changeAmount: money(2),
    paymentMethod: 'CASH', transactionCode: '', cashierId: 'submitter',
    transferVerifiedById: null as string | null, transferVerifiedAt: null as Date | null,
    refundRequests: [] as { status: string; amount?: Prisma.Decimal; executedAt?: Date; executionReference?: string }[],
    refunds: [] as { amount: Prisma.Decimal }[],
  };
  const table = { status: 'OCCUPIED', diningSessions: [{ id: 'session' }] };
  const order = { status: 'SERVED', orderItems: [{ itemStatus: 'SERVED', quantity: 2, unitPrice: money(5) }] };
  const session = {
    table, tableId: 'table', status: 'PAYING', endTime: null as Date | null, closedById: null as string | null,
    orders: [order], bills: [{ id: 'bill' }],
  };
  const bill = {
    status: 'PAID', sessionId: 'session', session, payments: [payment],
    finalAmount: money(10), subtotalAmount: money(10), discountAmount: money(0),
  };
  const audits: Prisma.AuditLogCreateManyInput[] = [];
  const tx = {
    $queryRaw: vi.fn(async (_query: Prisma.Sql) => []),
    bill: { findUnique: vi.fn(async () => bill) },
    table: { update: vi.fn(async ({ data }) => Object.assign(table, data)) },
    diningSession: { update: vi.fn(async ({ data }) => Object.assign(session, data)) },
    auditLog: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn(async ({ data }) => audits.push(data)),
      findFirst: vi.fn(async ({ where }) => audits.find(row =>
        row.entityId === where.entityId && row.action === where.action && row.userId === where.userId &&
        JSON.stringify(row.newValues) === JSON.stringify(where.newValues.equals))),
    },
  };
  // Serialize in-memory callers and restore tentative changes on failure.
  let tail = Promise.resolve();
  const db = {
    $transaction(work: (client: typeof tx) => Promise<unknown>) {
      const run = tail.then(async () => {
        const before = { ...session };
        const status = table.status;
        const count = audits.length;
        try { return await work(tx); }
        catch (error) {
          Object.assign(session, before);
          table.status = status;
          audits.length = count;
          throw error;
        }
      });
      tail = run.then(() => undefined, () => undefined);
      return run;
    },
  };
  const service = new FinanceService(db as unknown as PrismaService);
  return { service, bill, session, table, tx, audits, payment, order, close: () => service.closeBill('bill', actor) };
}

describe('Bill closure', () => {
  it('requires JWT, CASHIER and BILL_CLOSE and accepts no client overrides', () => {
    const handler = FinanceController.prototype.closeBill;
    expect(Reflect.getMetadata(GUARDS_METADATA, FinanceController)).toEqual([JwtAuthGuard, PermissionGuard]);
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toContain(RolesGuard);
    expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual(['CASHIER']);
    expect(Reflect.getMetadata(REQUIRED_PERMISSIONS_KEY, handler)).toEqual(['BILL_CLOSE']);
    expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(200);
    expect(() => new FinanceController(fixture().service).closeBill('bill', actor, { status: 'PAID' })).toThrow(BadRequestException);
  });

  it.each(Object.values(RoleName).filter(role => role !== 'CASHIER'))('denies %s before reading a bill', async role => {
    const f = fixture();
    await expect(f.service.closeBill('bill', { ...actor, role })).rejects.toThrow(ForbiddenException);
    expect(f.tx.bill.findUnique).not.toHaveBeenCalled();
  });

  it('locks in lifecycle order and records a single coherent closure across duplicate calls', async () => {
    const f = fixture();
    const [original, replay] = await Promise.all([f.close(), f.close()]);
    expect(original).toEqual(replay);
    expect(original).toMatchObject({ billId: 'bill', billStatus: 'PAID', sessionStatus: 'CLOSED', closedById: 'cashier' });
    expect(f.tx.$queryRaw.mock.calls.slice(0, 5).map(([q]) => q.sql.match(/FROM "([a-z_]+)"/)?.[1]))
      .toEqual(['tables', 'dining_sessions', 'orders', 'bills', 'payments']);
    expect(f.session.status).toBe('CLOSED');
    expect(f.table.status).toBe('CLEANING');
    expect(f.bill.status).toBe('PAID');
    expect(f.audits.map(a => a.action)).toEqual(['DINING_SESSION_CLOSED', 'TABLE_STATUS_CHANGED']);
    expect(f.tx.table.update).toHaveBeenCalledTimes(1);
  });

  it('replays the original actor and time after reuse without modifying the new session', async () => {
    const f = fixture();
    const result = await f.close();
    f.table.status = 'OCCUPIED';
    f.table.diningSessions = [{ id: 'new' }];
    await expect(f.service.closeBill('bill', { ...actor, userId: 'second' })).resolves.toEqual(result);
    expect(f.table).toEqual({ status: 'OCCUPIED', diningSessions: [{ id: 'new' }] });
    expect(f.tx.diningSession.update).toHaveBeenCalledTimes(1);
    expect(f.audits).toHaveLength(2);
  });

  it('rejects historical closure without matching evidence', async () => {
    const f = fixture();
    await f.close();
    f.audits.length = 0;
    await expect(f.close()).rejects.toThrow(ConflictException);
    expect(f.tx.table.update).toHaveBeenCalledTimes(1);
  });

  it.each([
    { statuses: ['APPROVED', 'PENDING'], code: 'BILL_CLOSURE_REFUND_PENDING' },
    { statuses: ['APPROVED'], code: 'BILL_CLOSURE_REFUND_APPROVED' },
  ])('returns $code without changing state', async ({ statuses, code }) => {
    const f = fixture();
    f.payment.refundRequests = statuses.map(status => ({ status }));
    const before = JSON.stringify(f.bill);
    await expect(f.close()).rejects.toMatchObject({ status: 409, response: { code } });
    expect(JSON.stringify(f.bill)).toEqual(before);
    expect(f.audits).toHaveLength(0);
  });

  it.each(['EXECUTED', 'REJECTED', 'legacy'])('preserves %s history and checks the net amount', async status => {
    const f = fixture();
    if (status === 'legacy') f.payment.refunds.push({ amount: money(2) });
    else f.payment.refundRequests.push(status === 'EXECUTED' ? { status, amount: money(2),
      executedAt: new Date(), executionReference: 'record' } : { status });
    if (status !== 'REJECTED') {
      await expect(f.close()).rejects.toMatchObject({ response: { code: 'BILL_OUTSTANDING_BALANCE' } });
      expect(f.audits).toHaveLength(0);
      f.bill.payments.push({ ...f.payment, amountPaid: money(2), changeAmount: money(0), refunds: [], refundRequests: [] });
    }
    const before = JSON.stringify(f.payment);
    await f.close();
    expect(f.table.status).toBe('CLEANING');
    expect(JSON.stringify(f.payment)).toBe(before);
  });

  it('rejects a REFUNDED flag without a completed amount', async () => {
    const f = fixture();
    f.payment.status = 'REFUNDED';
    await expect(f.close()).rejects.toMatchObject({ status: 409, response: { code: 'BILL_PAYMENT_HISTORY_INCONSISTENT' } });
    expect(f.tx.diningSession.update).not.toHaveBeenCalled();
    expect(f.audits).toHaveLength(0);
  });

  it.each([2, 10])('permits closure after a documented REFUNDED amount of %s is fully covered', async amount => {
    const f = fixture();
    f.payment.status = 'REFUNDED';
    f.payment.refundRequests.push({ status: 'EXECUTED', amount: money(amount), executedAt: new Date(), executionReference: 'reference' });
    await expect(f.close()).rejects.toMatchObject({ response: { code: 'BILL_OUTSTANDING_BALANCE' } });
    expect(f.session.status).toBe('PAYING');
    f.bill.payments.push({ ...f.payment, amountPaid: money(amount), changeAmount: money(0), status: 'SUCCESS', refundRequests: [] });
    await f.close();
    expect(f.table.status).toBe('CLEANING');
  });

  it.each(['PENDING', 'APPROVED'])('prioritizes %s across mixed and refunded tenders', async status => {
    const f = fixture();
    f.bill.payments.push({ ...f.payment, status: 'REFUNDED', refundRequests: [{ status }] });
    await expect(f.close()).rejects.toMatchObject({
      status: 409, response: { code: 'BILL_CLOSURE_REFUND_' + status },
    });
    expect(f.session.status).toBe('PAYING');
    expect(f.table.status).toBe('OCCUPIED');
    expect(f.audits).toHaveLength(0);
  });

  it('does not double-count overlapping legacy and executed evidence on a refunded payment', async () => {
    const f = fixture();
    f.bill.payments.push({ ...f.payment, status: 'REFUNDED', refunds: [{ amount: money(10) }],
      refundRequests: [{ status: 'EXECUTED', amount: money(10), executionReference: 'record', executedAt: new Date() }, { status: 'REJECTED' }] });
    const original = JSON.stringify(f.bill);
    await expect(f.close()).rejects.toMatchObject({
      status: 409, response: { code: 'BILL_PAYMENT_HISTORY_INCONSISTENT' },
    });
    expect(JSON.stringify(f.bill)).toEqual(original);
    expect(f.audits).toHaveLength(0);
  });

  it.each(['missing reference', 'missing verifier', 'missing time', 'self attestation', 'nonzero change'])(
    'rejects ambiguous bank success with %s before closing', async problem => {
      const f = fixture();
      Object.assign(f.payment, {
        paymentMethod: 'BANK_TRANSFER', transactionCode: problem === 'missing reference' ? ' ' : 'test-reference',
        transferVerifiedById: problem === 'self attestation' ? f.payment.cashierId :
          problem === 'missing verifier' ? null : 'reviewer',
        transferVerifiedAt: problem === 'missing time' ? null : new Date(),
        changeAmount: money(problem === 'nonzero change' ? 2 : 0),
      });
      await expect(f.close()).rejects.toThrow(ConflictException);
      expect(f.audits).toHaveLength(0);
      expect(f.session.status).toBe('PAYING');
      expect(f.table.status).toBe('OCCUPIED');
    });

  const invalid: Record<string, (f: ReturnType<typeof fixture>) => void> = {
    unknownTenderAlongsideCash: f => { f.bill.payments.push({ ...f.payment, status: 'UNKNOWN' }); },
    unknownRefund: f => { f.payment.refundRequests.push({ status: 'UNKNOWN' }); },
    negativeChange: f => { f.payment.changeAmount = money(-1); },
    invalidAmount: f => { f.payment.amountPaid = new Prisma.Decimal('NaN'); },
    unpaid: f => { f.bill.status = 'UNPAID'; },
    partial: f => { f.bill.status = 'PARTIALLY_PAID'; },
    pending: f => { f.payment.status = 'PENDING'; },
    failed: f => { f.payment.status = 'FAILED'; },
    excess: f => { f.payment.amountPaid = money(15); },
    insufficient: f => { f.payment.amountPaid = money(8); },
    total: f => { f.bill.subtotalAmount = money(11); },
    line: f => { f.order.orderItems[0]!.itemStatus = 'READY'; },
    parent: f => { f.order.status = 'IN_PROGRESS'; },
    session: f => { f.session.status = 'OPEN'; },
    table: f => { f.table.status = 'AVAILABLE'; },
    competing: f => { f.table.diningSessions.push({ id: 'other' }); },
    split: f => { f.session.bills.push({ id: 'other' }); },
  };
  it.each(Object.keys(invalid))('rejects invalid %s before making changes', async key => {
    const f = fixture();
    invalid[key]!(f);
    await expect(f.close()).rejects.toThrow(ConflictException);
    expect(f.tx.table.update).not.toHaveBeenCalled();
    expect(f.tx.diningSession.update).not.toHaveBeenCalled();
    expect(f.audits).toHaveLength(0);
  });

  it('rolls back the session, table and first audit when the second audit fails', async () => {
    const f = fixture();
    const before = JSON.stringify(f.bill);
    f.tx.auditLog.create.mockImplementationOnce(async ({ data }) => f.audits.push(data))
      .mockRejectedValueOnce(new Error('audit unavailable'));
    await expect(f.close()).rejects.toThrow('audit unavailable');
    expect(JSON.stringify(f.bill)).toBe(before);
    expect(f.audits).toHaveLength(0);
  });
});
