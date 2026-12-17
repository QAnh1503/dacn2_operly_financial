import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../../generated/prisma/client.js';
import {
  BillStatus,
  OrderItemStatus,
  OrderStatus,
  PaymentStatus,
} from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { RevenueAnalyticsService } from '../revenue-analytics.service.js';

describe('RevenueAnalyticsService (Revenue Overview)', () => {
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
      refund: { findMany: vi.fn() },
      order: { findMany: vi.fn() },
    };
    service = new RevenueAnalyticsService(prismaMock as unknown as PrismaService);
  });

  const query = {
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    timezone: 'Asia/Ho_Chi_Minh',
  };

  it('1. correctly aggregates bills and partitions statuses, excluding VOIDED from revenue using Decimal-safe math', async () => {
    prismaMock.bill.findMany.mockResolvedValue([
      {
        status: BillStatus.PAID,
        subtotalAmount: new Prisma.Decimal('1000000.00'),
        discountAmount: new Prisma.Decimal('100000.00'),
        finalAmount: new Prisma.Decimal('900000.00'),
      },
      {
        status: BillStatus.PARTIALLY_PAID,
        subtotalAmount: new Prisma.Decimal('500000.00'),
        discountAmount: new Prisma.Decimal('0.00'),
        finalAmount: new Prisma.Decimal('500000.00'),
      },
      {
        status: BillStatus.UNPAID,
        subtotalAmount: new Prisma.Decimal('300000.00'),
        discountAmount: new Prisma.Decimal('0.00'),
        finalAmount: new Prisma.Decimal('300000.00'),
      },
      {
        status: BillStatus.VOIDED,
        subtotalAmount: new Prisma.Decimal('200000.00'),
        discountAmount: new Prisma.Decimal('0.00'),
        finalAmount: new Prisma.Decimal('200000.00'),
      },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([]);

    const result = await service.getRevenueOverview(query);

    // Bill partition
    expect(result.invoiced.totalBills).toBe(4);
    expect(result.invoiced.nonVoidedBillsCount).toBe(3);
    expect(result.invoiced.paidBillsCount).toBe(1);
    expect(result.invoiced.partiallyPaidBillsCount).toBe(1);
    expect(result.invoiced.unpaidBillsCount).toBe(1);
    expect(result.invoiced.voidedBillsCount).toBe(1);

    // Monetary amounts exclude VOIDED
    expect(result.invoiced.grossInvoicedSales).toBe(1800000); // 1000000 + 500000 + 300000
    expect(result.invoiced.totalDiscounts).toBe(100000);
    expect(result.invoiced.invoicedNetSales).toBe(1700000); // 900000 + 500000 + 300000
    expect(result.invoiced.settledInvoicedSales).toBe(900000);
    expect(result.invoiced.partiallyPaidInvoicedSales).toBe(500000);
    expect(result.invoiced.outstandingUnpaidSales).toBe(300000);

    // Average Bill Value = 1700000 / 3
    expect(result.invoiced.averageBillValue).toBe(566666.67);
  });

  it('2. aggregates payments using Decimal net amount (amountPaid - changeAmount) and deducts period refunds', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany
      .mockResolvedValueOnce([
        // Current period payments
        {
          status: PaymentStatus.SUCCESS,
          amountPaid: new Prisma.Decimal('500000.00'),
          changeAmount: new Prisma.Decimal('20000.00'),
        }, // net 480000
        {
          status: PaymentStatus.REFUNDED,
          amountPaid: new Prisma.Decimal('300000.00'),
          changeAmount: new Prisma.Decimal('0.00'),
        }, // net 300000
        {
          status: PaymentStatus.PENDING,
          amountPaid: new Prisma.Decimal('200000.00'),
          changeAmount: new Prisma.Decimal('0.00'),
        },
        {
          status: PaymentStatus.FAILED,
          amountPaid: new Prisma.Decimal('100000.00'),
          changeAmount: new Prisma.Decimal('0.00'),
        },
      ])
      .mockResolvedValueOnce([]); // Previous period payments
    prismaMock.refund.findMany
      .mockResolvedValueOnce([
        // Current period refunds
        { amount: new Prisma.Decimal('300000.00') },
        { amount: new Prisma.Decimal('50000.00') },
      ])
      .mockResolvedValueOnce([]); // Previous period refunds
    prismaMock.order.findMany.mockResolvedValue([]);

    const result = await service.getRevenueOverview(query);

    // Payments partition
    expect(result.collected.totalPaymentsCount).toBe(4);
    expect(result.collected.successPaymentsCount).toBe(1);
    expect(result.collected.refundedPaymentsCount).toBe(1);
    expect(result.collected.pendingPaymentsCount).toBe(1);
    expect(result.collected.failedPaymentsCount).toBe(1);

    // Amount collected = 480000 + 300000 = 780000
    expect(result.collected.amountCollected).toBe(780000);
    // Period refunds issued = 350000
    expect(result.collected.periodRefundsIssued).toBe(350000);
    // Net collected = 780000 - 350000 = 430000
    expect(result.collected.netCollectedRevenue).toBe(430000);
  });

  it('3. calculates realized operations sales strictly from SERVED items in eligible orders using Decimal arithmetic', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany
      .mockResolvedValueOnce([
        // Order 1: COMPLETED with 2 SERVED items
        {
          id: 'ord-1',
          status: OrderStatus.COMPLETED,
          orderItems: [
            {
              quantity: 2,
              unitPrice: new Prisma.Decimal('100000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('50000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
          ],
        },
        // Order 2: SERVED with 1 SERVED and 1 REJECTED item
        {
          id: 'ord-2',
          status: OrderStatus.SERVED,
          orderItems: [
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('80000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('40000.00'),
              itemStatus: OrderItemStatus.REJECTED,
            },
          ],
        },
        // Order 3: IN_PROGRESS (not served or completed) - should be excluded from realized sales
        {
          id: 'ord-3',
          status: OrderStatus.IN_PROGRESS,
          orderItems: [
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('90000.00'),
              itemStatus: OrderItemStatus.COOKING,
            },
          ],
        },
      ])
      .mockResolvedValueOnce([]); // Previous period

    const result = await service.getRevenueOverview(query);

    // Eligible orders with served items: ord-1 and ord-2
    expect(result.operations.validServedOrdersCount).toBe(2);
    // Realized Gross Sales = (2*100000 + 1*50000) + (1*80000) = 250000 + 80000 = 330000
    expect(result.operations.realizedGrossSales).toBe(330000);
    // AOV = 330000 / 2 = 165000
    expect(result.operations.averageOrderValue).toBe(165000);
  });

  it('4. strictly partitions cancelled orders and rejected items losses without double counting', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany
      .mockResolvedValueOnce([
        // Cancelled order (contains both a served and a rejected item before cancellation)
        {
          id: 'ord-cancel',
          status: OrderStatus.CANCELLED,
          orderItems: [
            {
              quantity: 2,
              unitPrice: new Prisma.Decimal('100000.00'),
              itemStatus: OrderItemStatus.REJECTED,
            },
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('50000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
          ],
        },
        // Non-cancelled order with a rejected item
        {
          id: 'ord-active',
          status: OrderStatus.SERVED,
          orderItems: [
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('70000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
            {
              quantity: 3,
              unitPrice: new Prisma.Decimal('30000.00'),
              itemStatus: OrderItemStatus.REJECTED,
            },
          ],
        },
      ])
      .mockResolvedValueOnce([]); // Previous period

    const result = await service.getRevenueOverview(query);

    // Cancelled order loss = 2*100000 + 1*50000 = 250000
    expect(result.operations.cancelledOrdersCount).toBe(1);
    expect(result.operations.lostRevenueFromCancelledOrders).toBe(250000);

    // Rejected item loss strictly from NON-cancelled order = 3 * 30000 = 90000
    expect(result.operations.rejectedItemRowsCount).toBe(1);
    expect(result.operations.rejectedItemQuantity).toBe(3);
    expect(result.operations.lostRevenueFromRejectedItems).toBe(90000);

    // Total operational loss = 250000 + 90000 = 340000 (0 overlap)
    expect(result.operations.totalOperationalLoss).toBe(340000);
  });

  it('5. dynamically calculates period-over-period comparison and handles zero prior period safely', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany
      .mockResolvedValueOnce([
        {
          status: PaymentStatus.SUCCESS,
          amountPaid: new Prisma.Decimal('1000000.00'),
          changeAmount: new Prisma.Decimal('0.00'),
        },
      ])
      .mockResolvedValueOnce([]); // 0 prior payments
    prismaMock.refund.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]); // 0 prior refunds
    prismaMock.order.findMany
      .mockResolvedValueOnce([
        {
          id: 'ord-curr',
          status: OrderStatus.COMPLETED,
          orderItems: [
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('1000000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
          ],
        },
      ])
      .mockResolvedValueOnce([]); // 0 prior orders

    const result = await service.getRevenueOverview(query);

    expect(result.comparison.previousNetCollectedRevenue).toBe(0);
    expect(result.comparison.revenueGrowthRatePct).toBeNull();
    expect(result.comparison.revenueComparisonStatus).toBe('NO_PREVIOUS_DATA');

    expect(result.comparison.previousValidServedOrdersCount).toBe(0);
    expect(result.comparison.ordersGrowthRatePct).toBeNull();
    expect(result.comparison.ordersComparisonStatus).toBe('NO_PREVIOUS_DATA');
  });

  it('6. calculates positive growth rate correctly when prior period has data', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany
      .mockResolvedValueOnce([
        {
          status: PaymentStatus.SUCCESS,
          amountPaid: new Prisma.Decimal('1500000.00'),
          changeAmount: new Prisma.Decimal('0.00'),
        },
      ])
      .mockResolvedValueOnce([
        {
          status: PaymentStatus.SUCCESS,
          amountPaid: new Prisma.Decimal('1000000.00'),
          changeAmount: new Prisma.Decimal('0.00'),
        },
      ]);
    prismaMock.refund.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    prismaMock.order.findMany
      .mockResolvedValueOnce([
        {
          id: 'ord-curr-1',
          status: OrderStatus.COMPLETED,
          orderItems: [
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('750000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
          ],
        },
        {
          id: 'ord-curr-2',
          status: OrderStatus.COMPLETED,
          orderItems: [
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('750000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
          ],
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 'ord-prev-1',
          status: OrderStatus.COMPLETED,
          orderItems: [
            {
              quantity: 1,
              unitPrice: new Prisma.Decimal('1000000.00'),
              itemStatus: OrderItemStatus.SERVED,
            },
          ],
        },
      ]);

    const result = await service.getRevenueOverview(query);

    // Revenue growth: (1500000 - 1000000) / 1000000 * 100 = 50%
    expect(result.comparison.previousNetCollectedRevenue).toBe(1000000);
    expect(result.comparison.revenueGrowthRatePct).toBe(50);
    expect(result.comparison.revenueComparisonStatus).toBe('GROWTH');

    // Orders growth: (2 - 1) / 1 * 100 = 100%
    expect(result.comparison.previousValidServedOrdersCount).toBe(1);
    expect(result.comparison.ordersGrowthRatePct).toBe(100);
    expect(result.comparison.ordersComparisonStatus).toBe('GROWTH');
  });

  it('7. safely handles empty date range and zero values without divide-by-zero errors', async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);
    prismaMock.payment.findMany.mockResolvedValue([]);
    prismaMock.refund.findMany.mockResolvedValue([]);
    prismaMock.order.findMany.mockResolvedValue([]);

    const result = await service.getRevenueOverview(query);

    expect(result.invoiced.grossInvoicedSales).toBe(0);
    expect(result.invoiced.averageBillValue).toBe(0);
    expect(result.collected.netCollectedRevenue).toBe(0);
    expect(result.operations.realizedGrossSales).toBe(0);
    expect(result.operations.averageOrderValue).toBe(0);
    expect(result.reconciliation.invoicedVsRealizedVariance).toBe(0);
  });
});
