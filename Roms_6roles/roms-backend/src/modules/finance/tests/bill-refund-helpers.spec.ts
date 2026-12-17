import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { FinanceService } from '../finance.service.js';
import { collections, type Receipt } from '../payment-evidence.js';

const money = (n: number) => new Prisma.Decimal(n);
const actor = { userId: 'cashier', role: 'CASHIER' as const, email: null, phone: 'n/a', fullName: 'Cashier' };
const payment = {
  id: 'p', billId: 'bill', cashierId: actor.userId, paymentMethod: 'CASH', status: 'SUCCESS',
  amountPaid: money(100), changeAmount: money(20), transactionCode: null,
  transferVerifiedById: null, transferVerifiedAt: null, transferVerificationNote: null,
  refunds: [{ amount: money(10) }], refundRequests: [],
} satisfies Receipt & { id: string; billId: string };

function billRefund() {
  const tx = {
    $queryRaw: vi.fn(),
    payment: { findUnique: vi.fn().mockResolvedValue(payment) },
    refund: { aggregate: vi.fn().mockResolvedValue({ _sum: { amount: money(10) } }) },
    refundRequest: {
      aggregate: vi.fn().mockResolvedValue({ _sum: { amount: null } }),
      create: vi.fn(async ({ data }) => ({ ...data, id: 'request' })),
    },
    auditLog: { findUnique: vi.fn(), create: vi.fn() },
  };
  const prisma = { $transaction: (work: (client: typeof tx) => unknown) => work(tx) };
  const service = new FinanceService(prisma as unknown as PrismaService);
  return { tx, request: (amount: number) => service.requestRefund({ paymentId: payment.id, amount, reason: '  return  ' }, actor, 'de72fb17-12cc-4851-88a2-61b853792543') };
}

describe('bill refund helper extraction', () => {
  it('retains net bill credit, reserves only remaining capacity and audits a pending bill request', async () => {
    const { tx, request } = billRefund();
    expect(collections([payment]).credited.toString()).toBe('70');
    const data = { paymentId: 'p', requesterId: actor.userId, amount: money(70), reason: 'return', status: 'PENDING' };
    await expect(request(70)).resolves.toEqual({ ...data, id: 'request' });
    expect(tx.refundRequest.create.mock.calls[0][0].data).toEqual(data);
    expect(tx.refundRequest.aggregate).toHaveBeenCalledWith({
      where: { paymentId: 'p', status: { not: 'REJECTED' } }, _sum: { amount: true },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({ data: {
      id: 'de72fb17-12cc-4851-88a2-61b853792543', userId: actor.userId, action: 'REFUND_REQUESTED', entityName: 'refund_requests', entityId: 'request',
      newValues: { fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/), paymentId: 'p', amount: '70', reason: 'return' },
    } });
  });

  it('rejects excess capacity before creating a request or audit', async () => {
    const { tx, request } = billRefund();
    await expect(request(70.01)).rejects.toThrow('Cumulative refunds');
    expect(tx.refundRequest.create).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('propagates audit failure to the enclosing transaction', async () => {
    const { tx, request } = billRefund();
    tx.auditLog.create.mockRejectedValueOnce(new Error('audit failed'));
    await expect(request(70)).rejects.toThrow('audit failed');
  });
});
