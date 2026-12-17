import { BadRequestException } from '@nestjs/common';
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

// ---------------------------------------------------------------------------
// Helpers for creating mock Decimal values
// ---------------------------------------------------------------------------
const D = (val: string | number) => new Prisma.Decimal(String(val));

// ---------------------------------------------------------------------------
// Shared mock setup
// ---------------------------------------------------------------------------

describe('RevenueAnalyticsService – Revenue Trends', () => {
  let service: RevenueAnalyticsService;
  let prismaMock: {
    bill: { findMany: ReturnType<typeof vi.fn> };
    payment: { findMany: ReturnType<typeof vi.fn> };
    refundRequest: { findMany: ReturnType<typeof vi.fn> };
    refund: { findMany: ReturnType<typeof vi.fn> };
    order: { findMany: ReturnType<typeof vi.fn> };
  };

  const baseQuery = {
    startDate: '2026-10-01',
    endDate: '2026-10-03',
    timezone: 'Asia/Ho_Chi_Minh',
  };

  // Returns a Date representing a local Vietnam calendar date as UTC (matching our storage convention)
  function localDate(yyyy: number, mm: number, dd: number, hh = 10): Date {
    return new Date(Date.UTC(yyyy, mm - 1, dd, hh, 0, 0, 0));
  }

  beforeEach(() => {
    prismaMock = {
      bill: { findMany: vi.fn() },
      payment: { findMany: vi.fn() },
      refundRequest: { findMany: vi.fn().mockResolvedValue([]) },
      refund: { findMany: vi.fn() },
      order: { findMany: vi.fn() },
    };
    service = new RevenueAnalyticsService(prismaMock as unknown as PrismaService);
  });

  // =========================================================================
  // 1. Daily interval
  // =========================================================================
  it('1. daily interval produces one bucket per calendar day with correct metrics', async () => {
    // Oct-01: 1 non-voided bill; Oct-02: nothing; Oct-03: 1 voided bill (excluded)
    prismaMock.bill.findMany.mockResolvedValue([
      {
        createdAt: localDate(2026, 10, 1),
        status: BillStatus.PAID,
        subtotalAmount: D('1000000'),
        discountAmount: D('100000'),
        finalAmount: D('900000'),
      },
      {
        createdAt: localDate(2026, 10, 3),
        status: BillStatus.VOIDED,
        subtotalAmount: D('500000'),
        discountAmount: D('0'),
        finalAmount: D('500000'),
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([
      {
        createdAt: localDate(2026, 10, 1),
        amountPaid: D('900000'),
        changeAmount: D('0'),
      },
    ]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([
      {
        createdAt: localDate(2026, 10, 1),
        orderItems: [{ itemStatus: OrderItemStatus.SERVED }],
      },
    ]);

    const result = await service.getRevenueTrends({ ...baseQuery, interval: 'day' });

    expect(result.period.interval).toBe('day');
    expect(result.data).toHaveLength(3); // Oct-01, Oct-02, Oct-03

    const oct01 = result.data.find((d) => d.bucket === '2026-10-01')!;
    expect(oct01).toBeDefined();
    expect(oct01.grossInvoicedSales).toBe(1000000);
    expect(oct01.totalDiscounts).toBe(100000);
    expect(oct01.invoicedNetSales).toBe(900000);
    expect(oct01.collectedRevenue).toBe(900000);
    expect(oct01.refundsIssued).toBe(0);
    expect(oct01.netCollectedRevenue).toBe(900000);
    expect(oct01.billCount).toBe(1);
    expect(oct01.orderCount).toBe(1);

    const oct02 = result.data.find((d) => d.bucket === '2026-10-02')!;
    expect(oct02.grossInvoicedSales).toBe(0);
    expect(oct02.billCount).toBe(0);

    const oct03 = result.data.find((d) => d.bucket === '2026-10-03')!;
    // VOIDED bill must be excluded from invoiced metrics
    expect(oct03.grossInvoicedSales).toBe(0);
    expect(oct03.billCount).toBe(0);
  });

  // =========================================================================
  // 2. Zero-fill: missing buckets are present with 0 values
  // =========================================================================
  it('2. zero-fills missing days when no transactions exist', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([]);

    const result = await service.getRevenueTrends({ ...baseQuery, interval: 'day' });

    expect(result.data).toHaveLength(3);
    for (const bucket of result.data) {
      expect(bucket.grossInvoicedSales).toBe(0);
      expect(bucket.netCollectedRevenue).toBe(0);
      expect(bucket.billCount).toBe(0);
      expect(bucket.orderCount).toBe(0);
    }

    expect(result.summary.totalGrossInvoicedSales).toBe(0);
    expect(result.summary.totalNetCollectedRevenue).toBe(0);
  });

  // =========================================================================
  // 3. Weekly interval
  // =========================================================================
  it('3. weekly interval groups by ISO week label', async () => {
    // Oct-01 is a Thursday (ISO week 2026-W40); Oct-06 is a Tuesday (ISO week 2026-W41)
    const query = { startDate: '2026-10-01', endDate: '2026-10-07', timezone: 'Asia/Ho_Chi_Minh', interval: 'week' as const };
    prismaMock.bill.findMany.mockResolvedValue([
      {
        createdAt: localDate(2026, 10, 1),
        status: BillStatus.PAID,
        subtotalAmount: D('500000'),
        discountAmount: D('0'),
        finalAmount: D('500000'),
      },
      {
        createdAt: localDate(2026, 10, 6),
        status: BillStatus.PAID,
        subtotalAmount: D('300000'),
        discountAmount: D('0'),
        finalAmount: D('300000'),
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([]);

    const result = await service.getRevenueTrends(query);

    expect(result.period.interval).toBe('week');
    // Oct-01 is in W40, Oct-06 is in W41 → 2 weeks
    expect(result.data.length).toBeGreaterThanOrEqual(2);

    const w40 = result.data.find((b) => b.bucket === '2026-W40');
    const w41 = result.data.find((b) => b.bucket === '2026-W41');
    expect(w40).toBeDefined();
    expect(w41).toBeDefined();
    expect(w40!.grossInvoicedSales).toBe(500000);
    expect(w41!.grossInvoicedSales).toBe(300000);
  });

  // =========================================================================
  // 4. Monthly interval
  // =========================================================================
  it('4. monthly interval groups by calendar month label', async () => {
    const query = { startDate: '2026-09-15', endDate: '2026-10-10', timezone: 'Asia/Ho_Chi_Minh', interval: 'month' as const };
    prismaMock.bill.findMany.mockResolvedValue([
      {
        createdAt: localDate(2026, 9, 20),
        status: BillStatus.PAID,
        subtotalAmount: D('1000000'),
        discountAmount: D('0'),
        finalAmount: D('1000000'),
      },
      {
        createdAt: localDate(2026, 10, 5),
        status: BillStatus.PAID,
        subtotalAmount: D('2000000'),
        discountAmount: D('0'),
        finalAmount: D('2000000'),
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([]);

    const result = await service.getRevenueTrends(query);

    expect(result.period.interval).toBe('month');
    const sep = result.data.find((b) => b.bucket === '2026-09');
    const oct = result.data.find((b) => b.bucket === '2026-10');
    expect(sep).toBeDefined();
    expect(oct).toBeDefined();
    expect(sep!.grossInvoicedSales).toBe(1000000);
    expect(oct!.grossInvoicedSales).toBe(2000000);
  });

  // =========================================================================
  // 5. Decimal safety: refunds are deducted from collected via Decimal math
  // =========================================================================
  it('5. deducts refunds from collected revenue using Decimal arithmetic', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([
      {
        createdAt: localDate(2026, 10, 1),
        amountPaid: D('1000000'),
        changeAmount: D('10000'),
      },
    ]);
    prismaMock.refund.findMany.mockResolvedValue([
      { createdAt: localDate(2026, 10, 1), amount: D('200000') },
    ]);
    prismaMock.order.findMany.mockResolvedValue([]);

    const result = await service.getRevenueTrends({ ...baseQuery, interval: 'day' });
    const oct01 = result.data.find((d) => d.bucket === '2026-10-01')!;

    // collectedRevenue = 1000000 - 10000 = 990000; refundsIssued = 200000; net = 790000
    expect(oct01.collectedRevenue).toBe(990000);
    expect(oct01.refundsIssued).toBe(200000);
    expect(oct01.netCollectedRevenue).toBe(790000);
  });

  // =========================================================================
  // 6. Summary totals aggregate across all buckets correctly
  // =========================================================================
  it('6. summary correctly totals across all daily buckets', async () => {
    prismaMock.bill.findMany.mockResolvedValue([
      { createdAt: localDate(2026, 10, 1), status: BillStatus.PAID, subtotalAmount: D('500000'), discountAmount: D('50000'), finalAmount: D('450000') },
      { createdAt: localDate(2026, 10, 2), status: BillStatus.PAID, subtotalAmount: D('300000'), discountAmount: D('0'), finalAmount: D('300000') },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([
      { createdAt: localDate(2026, 10, 1), amountPaid: D('450000'), changeAmount: D('0') },
      { createdAt: localDate(2026, 10, 2), amountPaid: D('300000'), changeAmount: D('0') },
    ]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([
      { createdAt: localDate(2026, 10, 1), orderItems: [{ itemStatus: OrderItemStatus.SERVED }] },
      { createdAt: localDate(2026, 10, 2), orderItems: [{ itemStatus: OrderItemStatus.SERVED }] },
    ]);

    const result = await service.getRevenueTrends({ ...baseQuery, interval: 'day' });

    expect(result.summary.totalGrossInvoicedSales).toBe(800000);
    expect(result.summary.totalDiscounts).toBe(50000);
    expect(result.summary.totalInvoicedNetSales).toBe(750000);
    expect(result.summary.totalNetCollectedRevenue).toBe(750000);
    expect(result.summary.totalBillCount).toBe(2);
    expect(result.summary.totalOrderCount).toBe(2);
  });

  // =========================================================================
  // 7. Custom comparison period
  // =========================================================================
  it('7. returns comparison metrics when compareStartDate and compareEndDate provided', async () => {
    // Current period: Oct-01 to Oct-03
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany
      // current period
      .mockResolvedValueOnce([
        { createdAt: localDate(2026, 10, 2), amountPaid: D('1000000'), changeAmount: D('0') },
      ])
      // comparison period
      .mockResolvedValueOnce([
        { amountPaid: D('500000'), changeAmount: D('0') },
      ]);
    prismaMock.refund.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    prismaMock.order.findMany
      .mockResolvedValueOnce([
        { createdAt: localDate(2026, 10, 1), orderItems: [{ itemStatus: OrderItemStatus.SERVED }] },
        { createdAt: localDate(2026, 10, 1), orderItems: [{ itemStatus: OrderItemStatus.SERVED }] },
      ])
      .mockResolvedValueOnce([
        { orderItems: [{ itemStatus: OrderItemStatus.SERVED }] },
      ]);

    const result = await service.getRevenueTrends({
      ...baseQuery,
      interval: 'day',
      compareStartDate: '2026-09-01',
      compareEndDate: '2026-09-03',
    });

    expect(result.comparison).toBeDefined();
    expect(result.comparison!.compareStartDate).toBe('2026-09-01');
    expect(result.comparison!.compareEndDate).toBe('2026-09-03');
    expect(result.comparison!.compareNetCollectedRevenue).toBe(500000);
    expect(result.comparison!.compareOrderCount).toBe(1);
    // current netCollected = 1000000; previous = 500000; growth = 100%
    expect(result.comparison!.revenueGrowthRatePct).toBe(100);
    expect(result.comparison!.revenueComparisonStatus).toBe('GROWTH');
    // orders: current = 2, previous = 1; growth = 100%
    expect(result.comparison!.ordersGrowthRatePct).toBe(100);
  });

  // =========================================================================
  // 8. Missing only one of compare dates → BadRequest
  // =========================================================================
  it('8. throws BadRequestException when only compareStartDate provided without compareEndDate', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([]);

    await expect(
      service.getRevenueTrends({
        ...baseQuery,
        compareStartDate: '2026-09-01',
        compareEndDate: undefined,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('8b. throws BadRequestException when only compareEndDate provided without compareStartDate', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([]);

    await expect(
      service.getRevenueTrends({
        ...baseQuery,
        compareStartDate: undefined,
        compareEndDate: '2026-09-30',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  // =========================================================================
  // 9. Zero previous period → NO_PREVIOUS_DATA
  // =========================================================================
  it('9. returns NO_PREVIOUS_DATA comparison status when comparison period has zero revenue', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany
      .mockResolvedValueOnce([
        { createdAt: localDate(2026, 10, 1), amountPaid: D('500000'), changeAmount: D('0') },
      ])
      .mockResolvedValueOnce([]); // comparison period: 0 payments
    prismaMock.refund.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    prismaMock.order.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

    const result = await service.getRevenueTrends({
      ...baseQuery,
      compareStartDate: '2026-09-01',
      compareEndDate: '2026-09-03',
    });

    expect(result.comparison!.revenueGrowthRatePct).toBeNull();
    expect(result.comparison!.revenueComparisonStatus).toBe('NO_PREVIOUS_DATA');
  });

  // =========================================================================
  // 10. Inclusive boundaries: transactions on startDate and endDate are included
  // =========================================================================
  it('10. inclusive boundaries: transactions on startDate and endDate are included', async () => {
    prismaMock.bill.findMany.mockResolvedValue([
      { createdAt: localDate(2026, 10, 1, 0), status: BillStatus.PAID, subtotalAmount: D('100000'), discountAmount: D('0'), finalAmount: D('100000') },
      { createdAt: localDate(2026, 10, 3, 23), status: BillStatus.PAID, subtotalAmount: D('200000'), discountAmount: D('0'), finalAmount: D('200000') },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([]);

    const result = await service.getRevenueTrends({ ...baseQuery, interval: 'day' });
    const oct01 = result.data.find((d) => d.bucket === '2026-10-01')!;
    const oct03 = result.data.find((d) => d.bucket === '2026-10-03')!;

    expect(oct01.grossInvoicedSales).toBe(100000);
    expect(oct03.grossInvoicedSales).toBe(200000);
    expect(result.summary.totalGrossInvoicedSales).toBe(300000);
  });

  // =========================================================================
  // 11. Orders without any SERVED item are excluded from orderCount
  // =========================================================================
  it('11. orders with no SERVED items are not counted in orderCount', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([
      {
        createdAt: localDate(2026, 10, 1),
        orderItems: [{ itemStatus: OrderItemStatus.REJECTED }],
      },
    ]);

    const result = await service.getRevenueTrends({ ...baseQuery, interval: 'day' });
    const oct01 = result.data.find((d) => d.bucket === '2026-10-01')!;
    expect(oct01.orderCount).toBe(0);
  });

  // =========================================================================
  // 12. Comparison range exceeding 366 days fails before running DB queries
  // =========================================================================
  it('12. fails fast when comparison range exceeds 366 days before querying DB', async () => {
    await expect(
      service.getRevenueTrends({
        ...baseQuery,
        compareStartDate: '2024-01-01',
        compareEndDate: '2026-01-01',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prismaMock.bill.findMany).not.toHaveBeenCalled();
    expect(prismaMock.payment.findMany).not.toHaveBeenCalled();
  });
});
