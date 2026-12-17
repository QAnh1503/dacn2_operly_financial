import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { Prisma } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { FinanceService } from '../finance.service.js';

const cashier = { role: 'CASHIER' as const, userId: 'worker', fullName: 'Employee', phone: '', email: null };
const money = (n: number) => new Prisma.Decimal(n);

// Model two overlapping snapshots and reject a duplicate primary key at commit.
// A conflict discards the losing transaction's private writes.
function fixture() {
  type Row = Record<string, any>;
  const payments: Row[] = [], requests: Row[] = [], audits = new Map<string, Row>();
  let transactions = 0, collisions = 0;
  const db = { async $transaction(work: (tx: unknown) => Promise<unknown>) {
    transactions++;
    const snapshot = new Map(audits);
    const add: Row[] = [], claims: Row[] = [], events: Row[] = [];
    const tx = {
      $queryRaw: async () => [],
      bill: { findUnique: () => ({ id: 'bill', status: 'PARTIALLY_PAID', session: { status: 'PAYING' },
        finalAmount: money(200), payments: [...payments] }), update: () => ({}) },
      payment: {
        findUnique: () => payments[0],
        findUniqueOrThrow: ({ where }: Row) => payments.find(p => p.id === where.id),
        create: ({ data }: Row) => {
          const row = { ...data, id: randomUUID(), refunds: [], refundRequests: [...requests] };
          add.push(row); return row;
        },
      },
      refund: { aggregate: () => ({ _sum: { amount: null } }) },
      refundRequest: {
        aggregate: () => ({ _sum: { amount: requests.reduce((n,r) => n.plus(r.amount), money(0)) } }),
        create: ({ data }: Row) => { const row = { id: randomUUID(), ...data }; claims.push(row); return row; },
        findUniqueOrThrow: ({ where }: Row) => requests.find(r => r.id === where.id),
      },
      auditLog: { findUnique: ({ where }: Row) => snapshot.get(where.id), findMany: () => [],
        create: ({ data }: Row) => events.push(data) },
    };
    const result = await work(tx);
    for (const event of events) {
      if (audits.has(event.id)) { collisions++; throw { code: 'P2002' }; }
      audits.set(event.id, event);
    }
    payments.push(...add); requests.push(...claims);
    return result;
  } };
  const service = new FinanceService(db as unknown as PrismaService);
  return { payments, requests, audits, stats: () => ({ transactions, collisions }),
    cash: (key?: string, amountPaid = 25, actor = cashier) =>
      service.recordPayment('bill', { paymentMethod: 'CASH', amountPaid }, actor, key),
    refund: (key?: string, amount = 5) =>
      service.requestRefund({ paymentId: payments[0].id, amount, reason: 'return' }, cashier, key) };
}

describe('commit fence for financial retries', () => {
  it('races partial cash, replays a lost response and preserves distinct equal tenders', async () => {
    const f = fixture(), id = randomUUID();
    const [a,b] = await Promise.all([f.cash(id), f.cash(id)]);
    expect(a.id).toBe(b.id);
    expect(f.stats()).toEqual({ transactions: 3, collisions: 1 });
    expect((await f.cash(id)).id).toBe(a.id);
    await f.cash(randomUUID());
    expect(f.payments).toHaveLength(2);
    expect(f.audits.size).toBe(2);
  });
  it('races refund requests and permits a second legitimate refund with another key', async () => {
    const f = fixture(), id = randomUUID();
    await f.cash(randomUUID());
    const [a,b] = await Promise.all([f.refund(id), f.refund(id)]);
    expect(a.id).toBe(b.id);
    expect(f.stats().collisions).toBe(1);
    expect((await f.refund(id)).id).toBe(a.id);
    await f.refund(randomUUID());
    expect(f.requests).toHaveLength(2);
    expect(f.audits.size).toBe(3);
  });
  it('replays the original status without changing later decisions or payment state', async () => {
    const f = fixture(), paymentKey = randomUUID(), requestKey = randomUUID();
    await f.cash(paymentKey);
    await f.refund(requestKey);
    f.requests[0].status = 'EXECUTED';
    f.payments[0].status = 'REFUNDED';
    expect((await f.cash(paymentKey)).status).toBe('SUCCESS');
    expect((await f.refund(requestKey)).status).toBe('PENDING');
    expect(f.requests[0].status).toBe('EXECUTED');
    expect(f.payments[0].status).toBe('REFUNDED');
    expect(f.audits.size).toBe(2);
  });
  it('rejects missing keys, altered intent, different actor and cross-action reuse', async () => {
    const f = fixture(), id = randomUUID();
    await expect(f.cash()).rejects.toThrow('Idempotency-Key');
    await expect(f.cash('bad')).rejects.toThrow('Idempotency-Key');
    await f.cash(id);
    await expect(f.cash(id, 10)).rejects.toThrow('Idempotency-Key');
    await expect(f.cash(id, 25, { ...cashier, userId: 'other' })).rejects.toThrow('Idempotency-Key');
    await expect(f.refund(id)).rejects.toThrow('Idempotency-Key');
    await expect(f.refund()).rejects.toThrow('Idempotency-Key');
    expect(f.audits.size).toBe(1);
  });
});
