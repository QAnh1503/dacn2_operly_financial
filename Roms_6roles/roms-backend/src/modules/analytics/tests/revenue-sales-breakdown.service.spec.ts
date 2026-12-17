import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../../generated/prisma/client.js';
import {
  OrderItemStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { RevenueAnalyticsService } from '../revenue-analytics.service.js';

const D = (val: string | number) => new Prisma.Decimal(String(val));

function localDate(yyyy: number, mm: number, dd: number): Date {
  return new Date(Date.UTC(yyyy, mm - 1, dd, 10, 0, 0, 0));
}

const BASE_QUERY = {
  startDate: '2026-10-01',
  endDate: '2026-10-31',
  timezone: 'Asia/Ho_Chi_Minh',
  limit: 10,
  categoryId: undefined as string | undefined,
};

describe('RevenueAnalyticsService – Sales Breakdown', () => {
  let service: RevenueAnalyticsService;
  let prismaMock: {
    bill: { findMany: ReturnType<typeof vi.fn> };
    payment: { findMany: ReturnType<typeof vi.fn> };
    refundRequest: { findMany: ReturnType<typeof vi.fn> };
    refund: { findMany: ReturnType<typeof vi.fn> };
    order: { findMany: ReturnType<typeof vi.fn> };
  };

  beforeEach(() => {
    prismaMock = {
      bill: { findMany: vi.fn() },
      payment: { findMany: vi.fn() },
      refundRequest: { findMany: vi.fn().mockResolvedValue([]) },
      refund: { findMany: vi.fn().mockResolvedValue([]) },
      order: { findMany: vi.fn() },
    };
    service = new RevenueAnalyticsService(prismaMock as unknown as PrismaService);
  });

  // =========================================================================
  // 1. Basic dish aggregation
  // =========================================================================
  it('1. aggregates dish quantity and gross revenue correctly', async () => {
    prismaMock.order.findMany.mockResolvedValue([
      {
        orderItems: [
          {
            quantity: 2,
            unitPrice: D('100000'),
            menuItemId: 'item-A',
            menuItem: { id: 'item-A', name: 'Nem Ran', categoryId: 'cat-1', category: { id: 'cat-1', name: 'Khai vi' } },
          },
          {
            quantity: 1,
            unitPrice: D('150000'),
            menuItemId: 'item-B',
            menuItem: { id: 'item-B', name: 'Pho Bo', categoryId: 'cat-2', category: { id: 'cat-2', name: 'Mon chinh' } },
          },
        ],
      },
      {
        orderItems: [
          {
            quantity: 3,
            unitPrice: D('100000'),
            menuItemId: 'item-A',
            menuItem: { id: 'item-A', name: 'Nem Ran', categoryId: 'cat-1', category: { id: 'cat-1', name: 'Khai vi' } },
          },
        ],
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    // item-A: 5 units, 500000; item-B: 1 unit, 150000
    expect(result.dishSales.totalUnitsSold).toBe(6);
    expect(result.dishSales.totalEligibleGrossRevenue).toBe(650000);
    expect(result.dishSales.distinctDishCount).toBe(2);

    const topSellers = result.dishSales.topSellers;
    // item-A ranked 1st (5 units)
    expect(topSellers[0].menuItemId).toBe('item-A');
    expect(topSellers[0].quantitySold).toBe(5);
    expect(topSellers[0].grossRevenue).toBe(500000);
    expect(topSellers[0].rank).toBe(1);
    // item-B ranked 2nd (1 unit)
    expect(topSellers[1].menuItemId).toBe('item-B');
    expect(topSellers[1].quantitySold).toBe(1);
    expect(topSellers[1].grossRevenue).toBe(150000);
    expect(topSellers[1].rank).toBe(2);
  });

  // =========================================================================
  // 2. revenueSharePct calculation
  // =========================================================================
  it('2. calculates revenueSharePct correctly using Decimal arithmetic', async () => {
    prismaMock.order.findMany.mockResolvedValue([
      {
        orderItems: [
          {
            quantity: 1,
            unitPrice: D('750000'),
            menuItemId: 'item-A',
            menuItem: { id: 'item-A', name: 'Dish A', categoryId: 'cat-1', category: { id: 'cat-1', name: 'Cat A' } },
          },
          {
            quantity: 1,
            unitPrice: D('250000'),
            menuItemId: 'item-B',
            menuItem: { id: 'item-B', name: 'Dish B', categoryId: 'cat-1', category: { id: 'cat-1', name: 'Cat A' } },
          },
        ],
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    const dishA = result.dishSales.topSellers.find((d) => d.menuItemId === 'item-A')!;
    const dishB = result.dishSales.topSellers.find((d) => d.menuItemId === 'item-B')!;

    // total = 1000000; A = 75%, B = 25%
    expect(dishA.revenueSharePct).toBe(75);
    expect(dishB.revenueSharePct).toBe(25);
  });

  // =========================================================================
  // 3. Top/bottom seller ranking
  // =========================================================================
  it('3. returns topSellers and bottomSellers in correct order with correct ranks', async () => {
    // 3 dishes: A=5, B=3, C=1
    prismaMock.order.findMany.mockResolvedValue([
      {
        orderItems: [
          { quantity: 5, unitPrice: D('100000'), menuItemId: 'item-A', menuItem: { id: 'item-A', name: 'Dish A', categoryId: 'c1', category: { id: 'c1', name: 'Cat' } } },
          { quantity: 3, unitPrice: D('100000'), menuItemId: 'item-B', menuItem: { id: 'item-B', name: 'Dish B', categoryId: 'c1', category: { id: 'c1', name: 'Cat' } } },
          { quantity: 1, unitPrice: D('100000'), menuItemId: 'item-C', menuItem: { id: 'item-C', name: 'Dish C', categoryId: 'c1', category: { id: 'c1', name: 'Cat' } } },
        ],
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown({ ...BASE_QUERY, limit: 2 });

    expect(result.dishSales.topSellers).toHaveLength(2);
    expect(result.dishSales.topSellers[0].menuItemId).toBe('item-A');
    expect(result.dishSales.topSellers[0].rank).toBe(1);
    expect(result.dishSales.topSellers[1].menuItemId).toBe('item-B');
    expect(result.dishSales.topSellers[1].rank).toBe(2);

    expect(result.dishSales.bottomSellers).toHaveLength(2);
    expect(result.dishSales.bottomSellers[0].menuItemId).toBe('item-C');
    expect(result.dishSales.bottomSellers[1].menuItemId).toBe('item-B');
  });

  // =========================================================================
  // 4. Category aggregation
  // =========================================================================
  it('4. aggregates category revenue and quantity correctly', async () => {
    prismaMock.order.findMany.mockResolvedValue([
      {
        orderItems: [
          { quantity: 2, unitPrice: D('100000'), menuItemId: 'item-A', menuItem: { id: 'item-A', name: 'Dish A', categoryId: 'cat-1', category: { id: 'cat-1', name: 'Khai vi' } } },
          { quantity: 1, unitPrice: D('200000'), menuItemId: 'item-B', menuItem: { id: 'item-B', name: 'Dish B', categoryId: 'cat-2', category: { id: 'cat-2', name: 'Mon chinh' } } },
        ],
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    const categories = result.categoryBreakdown.categories;
    // cat-2 (Mon chinh) has higher gross: 200000; cat-1 (Khai vi): 200000
    const kv = categories.find((c) => c.categoryName === 'Khai vi')!;
    const mc = categories.find((c) => c.categoryName === 'Mon chinh')!;
    expect(kv).toBeDefined();
    expect(mc).toBeDefined();
    expect(kv.quantitySold).toBe(2);
    expect(kv.grossRevenue).toBe(200000);
    expect(mc.quantitySold).toBe(1);
    expect(mc.grossRevenue).toBe(200000);
    // Both are 50% of total 400000
    expect(kv.revenueSharePct).toBe(50);
    expect(mc.revenueSharePct).toBe(50);
  });

  // =========================================================================
  // 5. Uncategorized dishes handled explicitly
  // =========================================================================
  it('5. exposes uncategorized dishes explicitly rather than dropping them', async () => {
    prismaMock.order.findMany.mockResolvedValue([
      {
        orderItems: [
          {
            quantity: 1,
            unitPrice: D('100000'),
            menuItemId: 'item-X',
            menuItem: { id: 'item-X', name: 'Mystery Dish', categoryId: null, category: null },
          },
        ],
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    const uncat = result.categoryBreakdown.categories.find((c) => c.categoryId === null);
    expect(uncat).toBeDefined();
    expect(uncat!.categoryName).toBe('Uncategorized');
    expect(uncat!.grossRevenue).toBe(100000);
  });

  // =========================================================================
  // 6. Empty dataset returns zeros without crashing
  // =========================================================================
  it('6. handles empty datasets without errors', async () => {
    prismaMock.order.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    expect(result.dishSales.topSellers).toHaveLength(0);
    expect(result.dishSales.bottomSellers).toHaveLength(0);
    expect(result.dishSales.totalEligibleGrossRevenue).toBe(0);
    expect(result.dishSales.totalUnitsSold).toBe(0);
    expect(result.categoryBreakdown.categories).toHaveLength(0);
    expect(result.paymentMethods.totalAmountCollected).toBe(0);
    expect(result.paymentMethods.totalNetCollected).toBe(0);
  });

  // =========================================================================
  // 7. Payment method grouping
  // =========================================================================
  it('7. groups payments by method and computes netCollected and netCollectedSharePct', async () => {
    prismaMock.order.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([
      {
        paymentMethod: PaymentMethod.CASH,
        amountPaid: D('1000000'),
        changeAmount: D('50000'),
        refunds: [],
      },
      {
        paymentMethod: PaymentMethod.MOMO,
        amountPaid: D('500000'),
        changeAmount: D('0'),
        refunds: [],
      },
      {
        paymentMethod: PaymentMethod.CASH,
        amountPaid: D('200000'),
        changeAmount: D('0'),
        refunds: [],
      },
    ]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    // CASH: net = (1000000-50000) + 200000 = 1150000
    // MOMO: net = 500000
    // total net = 1650000
    const cash = result.paymentMethods.methods.find((m) => m.paymentMethod === PaymentMethod.CASH)!;
    const momo = result.paymentMethods.methods.find((m) => m.paymentMethod === PaymentMethod.MOMO)!;

    expect(cash).toBeDefined();
    expect(cash.amountCollected).toBe(1150000);
    expect(cash.changeAmountTotal).toBe(50000);
    expect(cash.refundAmount).toBe(0);
    expect(cash.netCollected).toBe(1150000);

    expect(momo).toBeDefined();
    expect(momo.amountCollected).toBe(500000);
    expect(momo.netCollected).toBe(500000);

    expect(result.paymentMethods.totalAmountCollected).toBe(1650000);
    expect(result.paymentMethods.totalNetCollected).toBe(1650000);

    // Share: CASH = 1150000/1650000 * 100 ≈ 69.70%
    expect(cash.netCollectedSharePct).toBeCloseTo(69.70, 1);
    expect(momo.netCollectedSharePct).toBeCloseTo(30.30, 1);
  });

  // =========================================================================
  // 8. Refunds deducted per method without double-counting (filtered by refund.createdAt)
  // =========================================================================
  it('8. deducts period refunds per payment method without double-counting', async () => {
    prismaMock.order.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([
      {
        paymentMethod: PaymentMethod.VNPAY,
        amountPaid: D('1000000'),
        changeAmount: D('0'),
      },
      {
        paymentMethod: PaymentMethod.CASH,
        amountPaid: D('500000'),
        changeAmount: D('0'),
      },
    ]);
    prismaMock.refund.findMany.mockResolvedValue([
      { amount: D('200000'), payment: { paymentMethod: PaymentMethod.VNPAY } },
      { amount: D('100000'), payment: { paymentMethod: PaymentMethod.VNPAY } },
    ]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    const vnpay = result.paymentMethods.methods.find((m) => m.paymentMethod === PaymentMethod.VNPAY)!;
    // net = 1000000 - 300000 = 700000
    expect(vnpay.amountCollected).toBe(1000000);
    expect(vnpay.refundAmount).toBe(300000);
    expect(vnpay.netCollected).toBe(700000);

    // Global totals
    expect(result.paymentMethods.totalAmountCollected).toBe(1500000);
    expect(result.paymentMethods.totalRefundsIssued).toBe(300000);
    expect(result.paymentMethods.totalNetCollected).toBe(1200000);
  });

  // =========================================================================
  // 8b. Cross-period refund attribution uses refund.createdAt independently
  // =========================================================================
  it('8b. attributes refunds by refund.createdAt even with zero new payments in period', async () => {
    prismaMock.order.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([
      { amount: D('150000'), payment: { paymentMethod: PaymentMethod.MOMO } },
    ]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    const momo = result.paymentMethods.methods.find((m) => m.paymentMethod === PaymentMethod.MOMO)!;
    expect(momo.transactionCount).toBe(0);
    expect(momo.amountCollected).toBe(0);
    expect(momo.refundAmount).toBe(150000);
    expect(momo.netCollected).toBe(-150000);
    expect(result.paymentMethods.totalRefundsIssued).toBe(150000);
    expect(result.paymentMethods.totalNetCollected).toBe(-150000);

    expect(prismaMock.refund.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          createdAt: {
            gte: new Date('2026-10-01T00:00:00.000Z'),
            lt: new Date('2026-11-01T00:00:00.000Z'),
          },
        },
      }),
    );
  });

  // =========================================================================
  // 9. Failed/PENDING payments excluded
  // =========================================================================
  it('9. excludes PENDING and FAILED payments from payment method metrics (mocked at query layer)', async () => {
    // The service query uses status: { in: [SUCCESS, REFUNDED] }, so prisma filters.
    // We test that the service processes only the records returned by prisma.
    prismaMock.order.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([
      // Only SUCCESS returned by mock (simulating DB filter)
      {
        paymentMethod: PaymentMethod.CASH,
        amountPaid: D('300000'),
        changeAmount: D('0'),
        refunds: [],
      },
    ]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);
    expect(result.paymentMethods.totalAmountCollected).toBe(300000);
  });

  // =========================================================================
  // 10. All 4 payment methods present in output (even with zero transactions)
  // =========================================================================
  it('10. all four payment methods appear in output even when some have zero transactions', async () => {
    prismaMock.order.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([
      {
        paymentMethod: PaymentMethod.CASH,
        amountPaid: D('100000'),
        changeAmount: D('0'),
        refunds: [],
      },
    ]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);

    const methods = result.paymentMethods.methods.map((m) => m.paymentMethod);
    expect(methods).toContain(PaymentMethod.CASH);
    expect(methods).toContain(PaymentMethod.BANK_TRANSFER);
    expect(methods).toContain(PaymentMethod.VNPAY);
    expect(methods).toContain(PaymentMethod.MOMO);
  });

  // =========================================================================
  // 11. categoryId filter is passed to prisma query (service does not silently ignore it)
  // =========================================================================
  it('11. categoryId filter is applied – only items matching filter appear in result', async () => {
    prismaMock.order.findMany.mockResolvedValue([
      {
        orderItems: [
          {
            quantity: 2,
            unitPrice: D('100000'),
            menuItemId: 'item-A',
            menuItem: { id: 'item-A', name: 'Dish A', categoryId: 'cat-filter', category: { id: 'cat-filter', name: 'Filtered Cat' } },
          },
        ],
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown({ ...BASE_QUERY, categoryId: 'cat-filter' });

    expect(result.dishSales.distinctDishCount).toBe(1);
    expect(result.dishSales.topSellers[0].categoryId).toBe('cat-filter');
    // Verify prisma was called with the categoryId filter in both outer order filter and inner orderItems select
    expect(prismaMock.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          orderItems: expect.objectContaining({
            some: expect.objectContaining({
              menuItem: { categoryId: 'cat-filter' },
            }),
          }),
        }),
        select: expect.objectContaining({
          orderItems: expect.objectContaining({
            where: expect.objectContaining({
              itemStatus: OrderItemStatus.SERVED,
              menuItem: { categoryId: 'cat-filter' },
            }),
          }),
        }),
      }),
    );
  });

  // =========================================================================
  // 12. Decimal safety: revenue calculation avoids JS float multiplication
  // =========================================================================
  it('12. grossRevenue uses Decimal multiplication for monetary accuracy', async () => {
    // 7 × 142857.14 = 999999.98 in float, but Decimal gives exact result
    prismaMock.order.findMany.mockResolvedValue([
      {
        orderItems: [
          {
            quantity: 7,
            unitPrice: D('142857.14'),
            menuItemId: 'item-A',
            menuItem: { id: 'item-A', name: 'Dish A', categoryId: 'c1', category: { id: 'c1', name: 'Cat' } },
          },
        ],
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);
    // 7 × 142857.14 = 999999.98 exactly with Decimal
    expect(result.dishSales.topSellers[0].grossRevenue).toBe(999999.98);
  });

  // =========================================================================
  // 13. calculationNote is present in response
  // =========================================================================
  it('13. calculationNote is present explaining gross revenue limitation', async () => {
    prismaMock.order.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.getRevenueSalesBreakdown(BASE_QUERY);
    expect(typeof result.dishSales.calculationNote).toBe('string');
    expect(result.dishSales.calculationNote.length).toBeGreaterThan(10);
  });
});
