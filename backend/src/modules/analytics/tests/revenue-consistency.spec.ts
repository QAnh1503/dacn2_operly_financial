import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../../generated/prisma/client.js';
import {
  BillStatus,
  OrderItemStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { RevenueAnalyticsService } from '../revenue-analytics.service.js';

const D = (val: string | number) => new Prisma.Decimal(String(val));

function matchesCreatedAtRange(
  ts: Date,
  where?: { createdAt?: { gte?: Date; lt?: Date } },
): boolean {
  const gte = where?.createdAt?.gte;
  const lt = where?.createdAt?.lt;
  if (gte && ts < gte) return false;
  if (lt && ts >= lt) return false;
  return true;
}

describe('RevenueAnalyticsService Cross-Endpoint & Timezone Consistency (Batch 1)', () => {
  const findExecutions = vi.fn();
  let service: RevenueAnalyticsService;
  let dataset: {
    bills: Array<{
      createdAt: Date;
      status: BillStatus;
      subtotalAmount: Prisma.Decimal;
      discountAmount: Prisma.Decimal;
      finalAmount: Prisma.Decimal;
    }>;
    payments: Array<{
      createdAt: Date;
      status: PaymentStatus;
      paymentMethod: PaymentMethod;
      amountPaid: Prisma.Decimal;
      changeAmount: Prisma.Decimal;
    }>;
    refunds: Array<{
      createdAt: Date;
      amount: Prisma.Decimal;
      payment: { paymentMethod: PaymentMethod };
    }>;
    orders: Array<{
      createdAt: Date;
      status: OrderStatus;
      orderItems: Array<{
        itemStatus: OrderItemStatus;
        quantity: number;
        unitPrice: Prisma.Decimal;
        menuItemId: string;
        menuItem: {
          id: string;
          name: string;
          categoryId: string;
          category: { id: string; name: string };
        };
      }>;
    }>;
  };

  beforeEach(() => {
    dataset = {
      bills: [
        // Boundary: first second of 2026-10-01 in VN wall-clock-in-UTC convention
        {
          createdAt: new Date('2026-10-01T00:00:00.000Z'),
          status: BillStatus.PAID,
          subtotalAmount: D('300000'),
          discountAmount: D('0'),
          finalAmount: D('300000'),
        },
        // Boundary: last second of 2026-10-31 in VN wall-clock-in-UTC convention
        {
          createdAt: new Date('2026-10-31T23:59:59.000Z'),
          status: BillStatus.PAID,
          subtotalAmount: D('200000'),
          discountAmount: D('20000'),
          finalAmount: D('180000'),
        },
        // Outside upper boundary (2026-11-01) -> excluded
        {
          createdAt: new Date('2026-11-01T00:00:00.000Z'),
          status: BillStatus.PAID,
          subtotalAmount: D('999000'),
          discountAmount: D('0'),
          finalAmount: D('999000'),
        },
      ],
      payments: [
        // September payment (excluded from October collected totals)
        {
          createdAt: new Date('2026-09-29T18:00:00.000Z'),
          status: PaymentStatus.REFUNDED,
          paymentMethod: PaymentMethod.VNPAY,
          amountPaid: D('500000'),
          changeAmount: D('0'),
        },
        // October boundary start payment
        {
          createdAt: new Date('2026-10-01T00:00:00.000Z'),
          status: PaymentStatus.SUCCESS,
          paymentMethod: PaymentMethod.CASH,
          amountPaid: D('350000'),
          changeAmount: D('50000'),
        },
        // October boundary end payment
        {
          createdAt: new Date('2026-10-31T23:59:59.000Z'),
          status: PaymentStatus.SUCCESS,
          paymentMethod: PaymentMethod.MOMO,
          amountPaid: D('180000'),
          changeAmount: D('0'),
        },
        // Outside boundary (2026-11-01) -> excluded
        {
          createdAt: new Date('2026-11-01T00:00:00.000Z'),
          status: PaymentStatus.SUCCESS,
          paymentMethod: PaymentMethod.CASH,
          amountPaid: D('999000'),
          changeAmount: D('0'),
        },
      ],
      refunds: [
        // Cross-period refund: refund created in October for the September VNPAY payment
        {
          createdAt: new Date('2026-10-05T12:00:00.000Z'),
          amount: D('120000'),
          payment: { paymentMethod: PaymentMethod.VNPAY },
        },
        // November refund for an October CASH payment -> must NOT reduce October totals
        {
          createdAt: new Date('2026-11-02T09:00:00.000Z'),
          amount: D('80000'),
          payment: { paymentMethod: PaymentMethod.CASH },
        },
      ],
      orders: [
        {
          createdAt: new Date('2026-10-01T00:00:00.000Z'),
          status: OrderStatus.COMPLETED,
          orderItems: [
            {
              itemStatus: OrderItemStatus.SERVED,
              quantity: 2,
              unitPrice: D('150000'),
              menuItemId: 'dish-1',
              menuItem: {
                id: 'dish-1',
                name: 'Pho Bo',
                categoryId: 'cat-1',
                category: { id: 'cat-1', name: 'Noodles' },
              },
            },
          ],
        },
      ],
    };

    const prismaMock = {
      bill: {
        findMany: vi.fn(async (args?: { where?: { createdAt?: { gte?: Date; lt?: Date } } }) =>
          dataset.bills.filter((b) => matchesCreatedAtRange(b.createdAt, args?.where)),
        ),
      },
      payment: {
        findMany: vi.fn(async (args?: { where?: { createdAt?: { gte?: Date; lt?: Date } } }) =>
          dataset.payments.filter((p) => matchesCreatedAtRange(p.createdAt, args?.where)),
        ),
      },
      refundRequest: { findMany: findExecutions.mockReset().mockResolvedValue([]) },
      refund: {
        findMany: vi.fn(async (args?: { where?: { createdAt?: { gte?: Date; lt?: Date } } }) =>
          dataset.refunds.filter((r) => matchesCreatedAtRange(r.createdAt, args?.where)),
        ),
      },
      order: {
        findMany: vi.fn(async (args?: { where?: { createdAt?: { gte?: Date; lt?: Date } } }) =>
          dataset.orders.filter((o) => matchesCreatedAtRange(o.createdAt, args?.where)),
        ),
      },
    };

    service = new RevenueAnalyticsService(prismaMock as unknown as PrismaService);
  });

  it('adds execution once in its own period across all reports, never on approval', async () => {
    const executedAt = new Date('2026-10-09T12:00:00Z');
    const returned = { status: 'EXECUTED', executionReference: 'confirmed', amount: D(5000), executedAt };
    const receipt = { paymentMethod: 'CASH', amountPaid: D(10000), changeAmount: D(0),
      refunds: [] as { amount: Prisma.Decimal }[], refundRequests: [returned], status: 'SUCCESS' };
    findExecutions.mockImplementation(({ where }) => {
      expect(where.status).toBe('EXECUTED');
      const range = where.OR[0].executedAt;
      return executedAt >= range.gte && executedAt < range.lt ? [{ ...returned, payment: receipt }] : [];
    });
    const query = { startDate:'2026-10-01',endDate:'2026-10-31',timezone:'Asia/Ho_Chi_Minh' };
    const overview = await service.getRevenueOverview(query);
    const trends = await service.getRevenueTrends({ ...query, interval: 'day' });
    const breakdown = await service.getRevenueSalesBreakdown({ ...query, limit: 10 });
    expect(overview.collected.netCollectedRevenue).toBe(355000);
    expect(trends.summary.totalRefundsIssued).toBe(125000);
    expect(trends.data.find(b=>b.bucket==='2026-10-09')?.refundsIssued).toBe(5000);
    expect(breakdown.paymentMethods.totalNetCollected).toBe(355000);
    receipt.refunds.push({ amount: D(5000) });
    await expect(service.getRevenueOverview(query)).rejects.toThrow('Inconsistent');
  });

  it('produces identical collected, refund, and net collected totals across Overview, Trends, and Sales Breakdown', async () => {
    const baseQuery = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
    };

    const [overview, trends, breakdown] = await Promise.all([
      service.getRevenueOverview(baseQuery),
      service.getRevenueTrends({ ...baseQuery, interval: 'day' }),
      service.getRevenueSalesBreakdown({ ...baseQuery, limit: 10 }),
    ]);

    // Collected = (350k - 50k) + 180k = 480,000
    // Refunds in Oct = 120,000 (cross-period refund created in Oct for Sept payment; Nov refund excluded)
    // Net Collected = 480,000 - 120,000 = 360,000
    expect(overview.collected.amountCollected).toBe(480000);
    expect(overview.collected.periodRefundsIssued).toBe(120000);
    expect(overview.collected.netCollectedRevenue).toBe(360000);

    expect(trends.summary.totalCollectedRevenue).toBe(overview.collected.amountCollected);
    expect(trends.summary.totalRefundsIssued).toBe(overview.collected.periodRefundsIssued);
    expect(trends.summary.totalNetCollectedRevenue).toBe(overview.collected.netCollectedRevenue);

    expect(breakdown.paymentMethods.totalAmountCollected).toBe(overview.collected.amountCollected);
    expect(breakdown.paymentMethods.totalRefundsIssued).toBe(overview.collected.periodRefundsIssued);
    expect(breakdown.paymentMethods.totalNetCollected).toBe(overview.collected.netCollectedRevenue);

    // Also confirm cross-period VNPAY refund shows up under VNPAY even with 0 Oct VNPAY collections
    const vnpay = breakdown.paymentMethods.methods.find(
      (m) => m.paymentMethod === PaymentMethod.VNPAY,
    )!;
    expect(vnpay.amountCollected).toBe(0);
    expect(vnpay.refundAmount).toBe(120000);
    expect(vnpay.netCollected).toBe(-120000);

    // Also confirm boundary buckets in Trends match VN wall-clock dates
    const oct01 = trends.data.find((b) => b.bucket === '2026-10-01')!;
    const oct05 = trends.data.find((b) => b.bucket === '2026-10-05')!;
    const oct31 = trends.data.find((b) => b.bucket === '2026-10-31')!;
    expect(oct01.collectedRevenue).toBe(300000);
    expect(oct05.refundsIssued).toBe(120000);
    expect(oct05.netCollectedRevenue).toBe(-120000);
    expect(oct31.collectedRevenue).toBe(180000);
  });
});
