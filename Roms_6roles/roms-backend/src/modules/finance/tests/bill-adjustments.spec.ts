import 'reflect-metadata';
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma, RoleName } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { BillAdjustmentsService, promotionDiscount } from '../bill-adjustments.service.js';
import { BillAdjustmentsController } from '../bill-adjustments.controller.js';
import { FinanceService, reconcileBill } from '../finance.service.js';

const d = (n: number) => new Prisma.Decimal(n);
const actor = { userId: 'cashier', role: RoleName.CASHIER, fullName: 'User', phone: '', email: null };
const manager = { ...actor, userId: 'manager', role: RoleName.MANAGER };
const approved = { decision: 'APPROVED', reason: 'verified' } as const;
const terms = { percentage: 10, reason: 'service' };
const promo = { id: 'promotion', code: 'PROMO', startDate: new Date(0), endDate: new Date('2099-01-01'),
  isActive: true, discountPercent: 25, discountAmount: null, maxDiscount: d(2), minOrderAmount: d(3) };

function setup() {
  const events: Prisma.AuditLogCreateManyInput[] = [];
  const row = { id: 'bill', status: 'UNPAID', sessionId: 'session', session: { status: 'PAYING' },
    _count: { payments: 0 }, subtotalAmount: d(10), finalAmount: d(10), discountAmount: d(0) };
  let seq = 0;
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'actor' }]),
    bill: { findUnique: vi.fn(async ({ where }) => ({ ...row, id: where.id })),
      findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn(async ({ data }) => Object.assign(row, data)),
      count: vi.fn().mockResolvedValue(1), create: vi.fn(async ({ data }) => ({ id: String(++seq), ...data })) },
    promotion: { findUnique: vi.fn().mockResolvedValue(promo), findMany: vi.fn().mockResolvedValue([promo]) },
    diningSession: { findUnique: vi.fn().mockResolvedValue({ id: 'session', status: 'PAYING' }) },
    orderItem: { findMany: vi.fn().mockResolvedValue([{ quantity: 1, unitPrice: d(10) }]) },
    auditLog: {
      findMany: vi.fn(async ({ where }) => events.filter(e => (!where.entityId || where.entityId === e.entityId) &&
        where.action.in.includes(e.action))),
      create: vi.fn(async ({ data }) => {
        const event = { id: String(++seq), ...data, createdAt: new Date() };
        events.push(event);
        return event;
      }),
    },
  };
  const db = { ...tx, $transaction: (fn: (db: typeof tx) => unknown) => fn(tx) } as unknown as PrismaService;
  return { service: new BillAdjustmentsService(db), finance: new FinanceService(db), row, events, tx };
}

describe('Cashier adjustments and Manager oversight', () => {
  it('uses only the original reviewed percentage, preserves actors and prevents replay', async () => {
    const { service, row } = setup();
    const req = await service.request('bill', terms, actor);
    await expect(service.apply('bill', req.id, actor)).rejects.toThrow(ConflictException);
    await expect(service.request('bill', terms, actor)).rejects.toThrow(ConflictException);
    await expect(service.decide('bill', req.id, approved, actor)).rejects.toThrow(ForbiddenException);
    await expect(service.decide('bill', req.id, approved, { ...manager, userId: actor.userId })).rejects.toThrow(ForbiddenException);
    await service.decide('bill', req.id, approved, manager);
    await expect(service.decide('bill', req.id, approved, manager)).rejects.toThrow(ConflictException);
    expect(() => new BillAdjustmentsController(service).apply('bill', req.id, actor, { amount: 9 })).toThrow(BadRequestException);
    await expect(service.apply('other', req.id, actor)).rejects.toThrow(NotFoundException);
    await service.apply('bill', req.id, actor);
    expect(row.finalAmount.toNumber()).toBe(9);
    expect(await service.requests(manager)).toMatchObject([{ id: req.id, requestedBy: 'cashier', status: 'APPLIED',
      review: { userId: 'manager' }, application: { userId: 'cashier' } }]);
    await expect(service.apply('bill', req.id, actor)).rejects.toThrow(ConflictException);
    await expect(service.promotion('bill', 'code', actor)).rejects.toThrow(ConflictException);
  });

  it('rejects conflicting terms, allows a new request after rejection and checks the original amount', async () => {
    const { service, row } = setup();
    await expect(service.request('bill', { ...terms, amount: 1 }, actor)).rejects.toThrow(UnprocessableEntityException);
    const r = await service.request('bill', terms, actor);
    await service.decide('bill', r.id, { ...approved, decision: 'REJECTED' }, manager);
    await expect(service.apply('bill', r.id, actor)).rejects.toThrow(ConflictException);
    const next = await service.request('bill', { amount: 1, reason: 'review' }, actor);
    await service.decide('bill', next.id, approved, manager);
    row.subtotalAmount = row.finalAmount = d(20);
    await expect(service.apply('bill', next.id, actor)).rejects.toThrow(ConflictException);
  });

  it('requires current authority and a pre-payment bill', async () => {
    const { service, tx, row } = setup();
    tx.$queryRaw.mockResolvedValueOnce([]);
    await expect(service.request('bill', terms, actor)).rejects.toThrow(ForbiddenException);
    row._count.payments = 1;
    await expect(service.request('bill', terms, actor)).rejects.toThrow(ConflictException);
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('applies a valid capped promotion and conserves every cent during a direct split', async () => {
    const { service, row, events, tx } = setup();
    await service.promotion('bill', 'code', actor);
    expect(row.finalAmount.toNumber()).toBe(8);
    const parts = [{ amount: 3, discountAmount: 1 }, { amount: 5, discountAmount: 1 }];
    await expect(service.split('bill', { parts }, manager)).rejects.toThrow(ForbiddenException);
    await expect(service.split('bill', { parts: [{ amount: 4 }, { amount: 4 }] }, actor)).rejects.toThrow(UnprocessableEntityException);
    expect(tx.bill.create).not.toHaveBeenCalled();
    const result = await service.split('bill', { parts }, actor);
    expect(row.status).toBe('VOIDED');
    expect(result.children.map(c => c.subtotalAmount.toNumber())).toEqual([4, 6]);
    expect(events.filter(e => e.action === 'BILL_SPLIT_CHILD')).toMatchObject([
      { newValues: { originalBillId: row.id } }, { newValues: { originalBillId: row.id } }]);
    expect(events.at(-1)?.newValues).toMatchObject({ children: result.children.map(c => ({ id: c.id })) });
    await expect(service.split('bill', { parts }, actor)).rejects.toThrow(ConflictException);
  });

  it('suggests only active promotions eligible for the served subtotal to Cashiers', async () => {
    const { service, tx } = setup();
    tx.promotion.findMany.mockResolvedValue([promo, { ...promo, id: 'expired', endDate: new Date(0) }]);
    const result = await service.eligiblePromotions('session', actor);
    expect(result).toMatchObject({
      subtotal: '10.00',
      promotions: [{ id: 'promotion', code: 'PROMO', discountAmount: '2.00', finalAmount: '8.00' }],
    });
    await expect(service.eligiblePromotions('session', manager)).rejects.toThrow(ForbiddenException);
  });

  it.each([{ isActive: false }, { minOrderAmount: d(12) }, { discountAmount: d(1) }, { endDate: new Date(0) }])(
    'denies ineligible promotion %j', overrides => {
      expect(() => promotionDiscount({ ...promo, ...overrides } as never, d(10))).toThrow(UnprocessableEntityException);
    });

  it.each([RoleName.ADMIN, RoleName.WAITER, RoleName.CHEF, RoleName.CUSTOMER])('keeps %s outside financial records', async role => {
    const { service, finance } = setup();
    await expect(finance.listBills({ ...actor, role })).rejects.toThrow(ForbiddenException);
    await expect(service.requests({ ...actor, role })).rejects.toThrow(ForbiddenException);
    await expect(service.request('bill', terms, { ...actor, role })).rejects.toThrow(ForbiddenException);
  });
});

describe('Reconciliation', () => {
  const receipt = { refunds: [], refundRequests: [], status: 'SUCCESS', paymentMethod: 'CASH', amountPaid: d(7), changeAmount: d(2) };
  const bill = { status: 'PARTIALLY_PAID', subtotalAmount: d(12), discountAmount: d(2), finalAmount: d(10) };
  it('separates reserved transfers from actual credits and excludes cash change', () => {
    const result = reconcileBill({ ...bill, payments: [receipt, { refunds: [], refundRequests: [], status: 'PENDING', paymentMethod: 'BANK_TRANSFER',
      amountPaid: d(3), changeAmount: d(0), transactionCode: 'reference' }] } as never);
    expect([result.credited, result.pending, result.outstanding].map(x => x?.toNumber())).toEqual([5, 3, 5]);
  });
  it.each([{ status: 'REFUNDED' }, { amountPaid: d(30) }, { paymentMethod: 'BANK_TRANSFER' }])(
    'does not invent an amount for %j', overrides => {
      expect(reconcileBill({ ...bill, payments: [{ ...receipt, ...overrides }] } as never).outstanding).toBeNull();
    });
});
