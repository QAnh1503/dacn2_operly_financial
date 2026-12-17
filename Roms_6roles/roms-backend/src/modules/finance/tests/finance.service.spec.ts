import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  ConflictException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PaymentStatus, RefundRequestStatus, RoleName } from '../../../generated/prisma/enums.js';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { FinanceService } from '../finance.service.js';
import { CreatePaymentDto } from '../dto/finance.dto.js';
import { Prisma } from '../../../generated/prisma/client.js';

function makeService() {
  const prisma = {
    bill: { create: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    diningSession: { findUnique: vi.fn(), update: vi.fn() },
    payment: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    promotion: { findUnique: vi.fn() },
    refund: { aggregate: vi.fn() },
    refundRequest: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn(), findMany: vi.fn(), aggregate: vi.fn(), findUniqueOrThrow: vi.fn() },
    auditLog: { findUnique: vi.fn(), create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn().mockResolvedValue([]) },
    $queryRaw: vi.fn(),
    $transaction: vi.fn(async (callback: unknown) =>
      typeof callback === 'function' ? callback(prisma) : Promise.all(callback as Promise<unknown>[]),
    ),
  };
  return { service: new FinanceService(prisma as unknown as PrismaService), prisma };
}

const cashier: AuthenticatedUser = {
  userId: 'cashier-id', email: null, phone: 'n/a', fullName: 'Cashier', role: RoleName.CASHIER,
};
const manager: AuthenticatedUser = { ...cashier, userId: 'manager-id', role: RoleName.MANAGER };
const admin: AuthenticatedUser = {
  userId: 'admin-id', email: null, phone: 'n/a', fullName: 'Admin', role: RoleName.ADMIN,
};

describe('FinanceService policy and refund safety', () => {
  it.each([[], [{ itemStatus: 'READY' }]].map((lines) => ({ lines })))('rejects a served parent with ineligible lines $lines', async ({ lines }) => {
    const { service, prisma } = makeService();
    prisma.diningSession.findUnique.mockResolvedValue({
      status: 'OPEN', orders: [{ status: 'SERVED', orderItems: lines }],
    });
    await expect(service.createBill({ sessionId: 'session' }, cashier)).rejects.toThrow('All billable orders must be served');
    expect(prisma.bill.create).not.toHaveBeenCalled();
  });

  it('rechecks settlement after a conflict and applies only remaining cash after change', async () => {
    const { service, prisma } = makeService();
    const amount = (value: number) => new Prisma.Decimal(value);
    prisma.$transaction.mockRejectedValueOnce({ code: 'P2034' });
    prisma.bill.findUnique.mockResolvedValue({
      session: { status: 'PAYING' }, status: 'PARTIALLY_PAID', finalAmount: amount(10),
      payments: [{ refunds: [], refundRequests: [], amountPaid: amount(4), changeAmount: amount(0), status: 'SUCCESS' }],
    });
    prisma.payment.create.mockResolvedValue({ id: 'payment' });
    await service.recordPayment('bill', { paymentMethod: 'CASH', amountPaid: 8 }, cashier, 'de72fb17-12cc-4851-88a2-61b853792543');
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    expect(prisma.payment.create.mock.calls[0]![0].data.changeAmount.toString()).toBe('2');
    expect(prisma.bill.update.mock.calls[0]![0].data.status).toBe('PAID');
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it('limits refund history to the requesting cashier', () => {
    const { service, prisma } = makeService();
    expect(() => service.listMyRefundRequests(admin)).toThrow(ForbiddenException);
    service.listMyRefundRequests(cashier);
    expect(prisma.refundRequest.findMany.mock.calls[0]![0].where).toEqual({ requesterId: cashier.userId });
  });

  it('rejects a non-Cashier refund requester', async () => {
    const { service } = makeService();
    await expect(
      service.requestRefund({ paymentId: 'payment-id', amount: 5, reason: 'Duplicate' }, admin),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('prevents self-approval of refund requests', async () => {
    const { service, prisma } = makeService();
    prisma.refundRequest.findUnique.mockResolvedValue({
      id: 'request-id',
      requesterId: manager.userId,
      status: RefundRequestStatus.PENDING,
      paymentId: 'payment-id',
    });
    await expect(
      service.decideRefund('request-id', { decision: 'APPROVED', note: 'Reviewed' }, manager),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.refundRequest.updateMany).not.toHaveBeenCalled();
  });

  it('denies transfer verification to ADMIN', async () => {
    const { service } = makeService();
    await expect(
      service.verifyBankTransfer('payment-id', { bankStatus: 'CREDITED' }, admin),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it.each(['APPROVED', 'REJECTED'] as const)('records a Manager decision %s independently from execution', async decision => {
    const { service, prisma } = makeService();
    prisma.payment.findUnique.mockResolvedValue({ id: 'p', refunds: [], refundRequests: [], billId: 'b', status: 'SUCCESS',
      amountPaid: new Prisma.Decimal(10), changeAmount: new Prisma.Decimal(1) });
    prisma.refundRequest.findUnique.mockResolvedValue({ paymentId: 'p', requesterId: cashier.userId, status: 'PENDING' });
    prisma.refundRequest.aggregate.mockResolvedValue({ _sum: { amount: new Prisma.Decimal(4) } });
    prisma.refund.aggregate.mockResolvedValue({ _sum: { amount: null } });
    prisma.refundRequest.updateMany.mockResolvedValue({ count: 1 });
    await service.decideRefund('id', { decision, note: 'Reviewed' }, manager);
    const write = prisma.refundRequest.updateMany.mock.calls[0]![0];
    expect(write.where).toMatchObject({ status: 'PENDING', requesterId: { not: manager.userId } });
    expect(write.data).toMatchObject({ status: decision, reviewerId: manager.userId });
    expect(write.data.executedAt).toBeUndefined();
    expect(prisma.auditLog.create.mock.calls[0]![0].data.action).toBe('REFUND_' + decision);
    prisma.refundRequest.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.decideRefund('id', { decision, note: 'Reviewed' }, manager)).rejects.toThrow(ConflictException);
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it.each([admin, cashier])('denies $role refund oversight even with stale grants', async actor => {
    const { service, prisma } = makeService();
    await expect(service.decideRefund('id', { decision: 'APPROVED', note: 'Reviewed' }, actor)).rejects.toThrow(ForbiddenException);
    await expect(service.listAllRefundRequests(actor)).rejects.toThrow(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it.each(Object.values(RoleName).filter(role => role !== RoleName.CASHIER))('does not authorize %s as an unapproved executor', async role => {
    const { service, prisma } = makeService();
    await expect(service.executeRefund('id', { executionReference: 'test' }, { ...manager, role })).rejects.toThrow(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('allows only a distinct Manager approval followed by a separate Cashier execution', async () => {
    const { service, prisma } = makeService();
    const req = { id: 'r', paymentId: 'p', requesterId: cashier.userId, amount: new Prisma.Decimal(4),
      status: 'APPROVED', reviewerId: manager.userId, reviewedAt: new Date() };
    prisma.refundRequest.findUnique.mockResolvedValue(req);
    prisma.payment.findUnique.mockResolvedValue({ id: 'p', billId: 'b', amountPaid: new Prisma.Decimal(8),
      status: 'SUCCESS', changeAmount: new Prisma.Decimal(0), refunds: [], refundRequests: [req] });
    prisma.refund.aggregate.mockResolvedValue({ _sum: { amount: null } });
    prisma.refundRequest.aggregate.mockResolvedValue({ _sum: { amount: req.amount } });
    const execute = () => service.executeRefund('r', { executionReference: 'receipt' }, cashier);
    await expect(execute()).rejects.toThrow('Manager approval');
    expect(prisma.refundRequest.updateMany).not.toHaveBeenCalled();
    prisma.auditLog.findFirst.mockResolvedValue({ id: 'approval' });
    prisma.refundRequest.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    await execute();
    expect(prisma.refundRequest.updateMany.mock.calls[0]![0]).toMatchObject({
      where: { id: 'r', status: 'APPROVED', executedAt: null },
      data: { status: 'EXECUTED', executorId: cashier.userId, executionReference: 'receipt' },
    });
    await expect(execute()).rejects.toThrow(ConflictException);
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  function bank() {
    const { service, prisma } = makeService();
    const payment = { id: 'p', billId: 'bill', cashierId: cashier.userId, amountPaid: new Prisma.Decimal(10),
      changeAmount: new Prisma.Decimal(0), paymentMethod: 'BANK_TRANSFER', status: 'PENDING', transactionCode: 'tx',
      refundRequests: [], refunds: [] };
    const proof = { transactionCode: 'tx', receivingAccount: 'destination', evidenceReference: 'statement-item',
      currency: 'VND', amount: 10, bankStatus: 'CREDITED', source: 'BANK_STATEMENT' } as const;
    prisma.payment.findUnique.mockResolvedValue(payment);
    prisma.payment.updateMany.mockResolvedValue({ count: 1 });
    prisma.bill.findUnique.mockResolvedValue({ status: 'UNPAID', session: { status: 'PAYING' },
      finalAmount: new Prisma.Decimal(10), payments: [payment] });
    const hash = (s: string) => createHash('sha256').update(s).digest('hex');
    prisma.auditLog.findMany.mockResolvedValue([{ newValues: {
      account: hash('destination'), transaction: hash('tx'), amountPaid: '10', currency: 'VND', billId: 'bill',
    } }]);
    return { service, prisma, payment, proof };
  }

  it.each(['CREDITED', 'FAILED', 'REJECTED', 'REVERSED'] as const)('records definitive bank evidence %s once', async bankStatus => {
    const { service, prisma, proof } = bank();
    const verify = () => service.verifyBankTransfer('p', { ...proof, bankStatus }, manager);
    const status = bankStatus === 'CREDITED' ? 'SUCCESS' : 'FAILED';
    expect(await verify()).toEqual({ id: 'p', status });
    const mutation = prisma.payment.updateMany.mock.calls[0]![0];
    expect(mutation).toMatchObject({ where: { status: 'PENDING' }, data: { status, transferVerifiedById: manager.userId } });
    expect(prisma.bill.update).toHaveBeenCalledTimes(status === 'SUCCESS' ? 1 : 0);
    expect(JSON.stringify(prisma.auditLog.create.mock.calls)).not.toContain('destination');
    prisma.payment.updateMany.mockResolvedValue({ count: 0 });
    await expect(verify()).rejects.toThrow(ConflictException);
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it.each([{ source: undefined }, { source: 'SCREENSHOT' }, { bankStatus: 'TIMEOUT' }, { bankStatus: 'PENDING' },
    { bankStatus: undefined }, { currency: 'USD' }, { amount: 1 }, { receivingAccount: 'different' },
    { transactionCode: 'different' }, { evidenceReference: ' ' }])('leaves ambiguous transfer pending %j', async values => {
    const { service, prisma, proof } = bank();
    const result = await service.verifyBankTransfer('p', { ...proof, ...values } as never, manager);
    expect(result.status).toBe('PENDING');
    expect(prisma.payment.updateMany).not.toHaveBeenCalled();
    expect(prisma.bill.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('refuses self-verification even after a role change and rejects missing submission evidence', async () => {
    const { service, prisma, proof } = bank();
    await expect(service.verifyBankTransfer('p', proof, cashier)).rejects.toThrow(ForbiddenException);
    await expect(service.verifyBankTransfer('p', proof, { ...manager, userId: cashier.userId })).rejects.toThrow(ForbiddenException);
    prisma.auditLog.findMany.mockResolvedValue([]);
    expect((await service.verifyBankTransfer('p', proof, manager)).status).toBe('PENDING');
    expect(prisma.payment.updateMany).not.toHaveBeenCalled();
  });

  it('requires a reason for a refund request', async () => {
    const { service } = makeService();
    await expect(
      service.requestRefund({ paymentId: 'payment-id', amount: 5, reason: '  ' }, cashier),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('locks bill, payment and request in order and rejects a changed payment link', async () => {
    const { service, prisma } = makeService();
    const request = { id: 'request', requesterId: 'cashier', paymentId: 'p', status: 'APPROVED' };
    prisma.refundRequest.findUnique.mockResolvedValueOnce(request).mockResolvedValueOnce({ ...request, paymentId: 'other' });
    prisma.payment.findUnique.mockResolvedValue({ id: 'p', refunds: [], refundRequests: [], billId: 'bill', status: 'SUCCESS', amountPaid: new Prisma.Decimal(10), changeAmount: new Prisma.Decimal(0) });
    await expect(service.decideRefund('request', { decision: 'APPROVED', note: 'Reviewed' }, manager))
      .rejects.toThrow('Refund request changed');
    expect(prisma.$queryRaw.mock.calls.map(([s]) => s.sql)).toEqual([
      expect.stringContaining('FROM "bills"'), expect.stringContaining('FROM "payments"'),
      expect.stringContaining('FROM "refund_requests"'),
    ]);
    expect(prisma.refundRequest.updateMany).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('refuses to reserve a refund on an unsubstantiated bank success', async () => {
    const { service, prisma } = makeService();
    prisma.payment.findUnique.mockResolvedValue({ id: 'p', refunds: [], refundRequests: [], billId: 'bill', status: 'SUCCESS',
      amountPaid: new Prisma.Decimal(10), changeAmount: new Prisma.Decimal(0), paymentMethod: 'BANK_TRANSFER',
      transactionCode: 'ref', transferVerifiedAt: null, transferVerifiedById: null });
    await expect(service.requestRefund({ paymentId: 'p', amount: 1, reason: 'duplicate' }, cashier, 'de72fb17-12cc-4851-88a2-61b853792543'))
      .rejects.toThrow(ConflictException);
    expect(prisma.refundRequest.create).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('rechecks the bill after locking a refund payment', async () => {
    const { service, prisma } = makeService();
    prisma.payment.findUnique.mockResolvedValueOnce({ billId: 'old' }).mockResolvedValueOnce({ billId: 'new' });
    await expect(service.requestRefund({ paymentId: 'p', amount: 1, reason: 'test' }, cashier, 'de72fb17-12cc-4851-88a2-61b853792543'))
      .rejects.toThrow('Payment changed');
    expect(prisma.refundRequest.create).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it.each([{ amountPaid: true }, { amountPaid: [12] }, { transactionCode: 123 }, { transactionCode: false }])(
    'rejects implicit transfer field conversions %j', fields => {
      const dto = plainToInstance(CreatePaymentDto, {
        paymentMethod: 'BANK_TRANSFER', transactionCode: 'test', amountPaid: 12, ...fields,
      }, { enableImplicitConversion: true });
      expect(validateSync(dto).length).toBeGreaterThan(0);
    });

  it.each([0, -1, NaN, Infinity, 1.001])('rejects invalid transfer amount %s before starting a transaction', async amountPaid => {
    const { service, prisma } = makeService();
    await expect(service.recordPayment('b', { paymentMethod: 'BANK_TRANSFER', amountPaid, transactionCode: 'test' }, cashier))
      .rejects.toThrow(UnprocessableEntityException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('reserves a pending transfer without crediting the bill and rejects reused capacity', async () => {
    const { service, prisma } = makeService();
    const dto = { paymentMethod: 'BANK_TRANSFER' as const, amountPaid: 10, transactionCode: '  transfer-test  ', receivingAccount: 'test-destination' };
    const bill = { id: 'b', session: { status: 'PAYING' }, status: 'UNPAID', finalAmount: new Prisma.Decimal(10), payments: [] };
    prisma.bill.findUnique.mockResolvedValueOnce(bill);
    prisma.payment.create.mockResolvedValue({ id: 'payment' });
    await service.recordPayment('bill', dto, cashier);
    const pending = prisma.payment.create.mock.calls[0]![0].data;
    expect(pending).toMatchObject({ cashierId: cashier.userId, transactionCode: 'transfer-test', status: 'PENDING' });
    expect(prisma.auditLog.create.mock.calls[0]![0].data).toMatchObject({
      action: 'BANK_TRANSFER_SUBMITTED', entityId: 'payment', newValues: { status: 'PENDING' },
    });
    prisma.bill.findUnique.mockResolvedValueOnce({ ...bill, payments: [{ ...pending, refunds: [], refundRequests: [] }] });
    await expect(service.recordPayment('bill', dto, cashier)).rejects.toThrow(ConflictException);
    expect(prisma.bill.update).not.toHaveBeenCalled();
    expect(prisma.payment.create).toHaveBeenCalledTimes(1);
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
