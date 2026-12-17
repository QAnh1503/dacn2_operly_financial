import { periodReturns } from './period-returns.js';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import {
  BillStatus,
  OrderItemStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DateRangeQueryDto, HistoricalReportQueryDto } from './dto/date-range-query.dto.js';
import {
  CategoryRevenueItemDto,
  DishSalesItemDto,
  RevenueSalesBreakdownResponseDto,
} from './dto/revenue-sales-breakdown.dto.js';
import {
  ComparisonStatus,
  RevenueOverviewResponseDto,
} from './dto/revenue-overview.dto.js';
import {
  TrendsBucketDto,
  RevenueTrendsResponseDto,
  TrendsComparisonSummaryDto,
} from './dto/revenue-trends.dto.js';
import { RevenueTrendsQueryDto, TrendInterval } from './dto/revenue-trends-query.dto.js';
import { SalesBreakdownQueryDto } from './dto/sales-breakdown-query.dto.js';
import { ParsedDateRange, parseDateRange, isValidCalendarDate, rangeWithLatestActivity } from './utils/date-range.util.js';
import { BadRequestException } from '@nestjs/common';

// ---------------------------------------------------------------------------
// Module-level helpers
// ---------------------------------------------------------------------------

function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function computeGrowth(
  current: number,
  previous: number,
): {
  growthRatePct: number | null;
  comparisonStatus: ComparisonStatus;
} {
  if (previous <= 0) {
    return {
      growthRatePct: null,
      comparisonStatus: 'NO_PREVIOUS_DATA',
    };
  }

  const growth = round2(((current - previous) / previous) * 100);
  let status: ComparisonStatus = 'FLAT';
  if (growth > 0) {
    status = 'GROWTH';
  } else if (growth < 0) {
    status = 'DECLINE';
  }

  return {
    growthRatePct: growth,
    comparisonStatus: status,
  };
}

// ---------------------------------------------------------------------------
// Bucket generation helpers for Revenue Trends
// ---------------------------------------------------------------------------

/**
 * Returns the ISO week label for a given UTC Date (e.g. "2026-W41").
 * Uses ISO 8601 week convention: week starts on Monday.
 * Since our timestamps are stored as local Vietnam time (UTC+7) but compared
 * without offset, we treat the UTC Date as a local calendar date.
 */
function isoWeekLabel(d: Date): string {
  // Clone to avoid mutation; treat as local calendar date (UTC fields = local fields in our convention)
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  // ISO 8601: week starts Monday. Find Thursday of the same week (Thursday defines the year).
  const dayOfWeek = target.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const thursdayOffset = dayOfWeek === 0 ? -3 : 4 - dayOfWeek;
  const thursday = new Date(target.getTime() + thursdayOffset * 86400000);
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${thursday.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

function monthLabel(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function dayLabel(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns the bucket label for a date according to the interval.
 * Input date is treated as representing a local Vietnam calendar date
 * (stored as UTC in our Date objects, but values match local midnight).
 */
function getBucketLabel(d: Date, interval: TrendInterval): string {
  switch (interval) {
    case 'day':
      return dayLabel(d);
    case 'week':
      return isoWeekLabel(d);
    case 'month':
      return monthLabel(d);
  }
}

/** Returns the Monday of the ISO week containing d (calendar date as UTC). */
function isoWeekMonday(d: Date): Date {
  const dayOfWeek = d.getUTCDay(); // 0=Sun
  const offset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  return new Date(d.getTime() + offset * 86400000);
}

/** Returns the first day of the month of d (calendar date as UTC). */
function monthStart(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

/** Returns the last day of the month of d (calendar date as UTC). */
function monthEnd(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
}

/** Returns the Sunday of the ISO week containing d (calendar date as UTC). */
function isoWeekSunday(d: Date): Date {
  const dayOfWeek = d.getUTCDay(); // 0=Sun
  const offset = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  return new Date(d.getTime() + offset * 86400000);
}

/**
 * Generates an ordered array of bucket definitions spanning [startUtc, endExclusiveUtc).
 * Each bucket contains its label, inclusive start date, and inclusive end date (calendar dates as UTC Date objects).
 * Zero-fills: every bucket in the range is present even if no transactions fall in it.
 */
function generateBuckets(
  startUtc: Date,
  endExclusiveUtc: Date,
  interval: TrendInterval,
): Array<{ label: string; bucketStart: Date; bucketEnd: Date }> {
  const buckets: Array<{ label: string; bucketStart: Date; bucketEnd: Date }> = [];
  const rangeEndInclusive = new Date(endExclusiveUtc.getTime() - 86400000); // last calendar day

  if (interval === 'day') {
    let cur = new Date(startUtc.getTime());
    while (cur < endExclusiveUtc) {
      buckets.push({ label: dayLabel(cur), bucketStart: new Date(cur), bucketEnd: new Date(cur) });
      cur = new Date(cur.getTime() + 86400000);
    }
  } else if (interval === 'week') {
    // Start from Monday of the week containing startUtc
    let weekMonday = isoWeekMonday(startUtc);
    const seen = new Set<string>();
    while (weekMonday < endExclusiveUtc) {
      const label = isoWeekLabel(weekMonday);
      if (!seen.has(label)) {
        seen.add(label);
        const weekSunday = isoWeekSunday(weekMonday);
        // Clamp to the actual reporting range
        const bucketStart = weekMonday < startUtc ? startUtc : weekMonday;
        const bucketEnd = weekSunday > rangeEndInclusive ? rangeEndInclusive : weekSunday;
        buckets.push({ label, bucketStart: new Date(bucketStart), bucketEnd: new Date(bucketEnd) });
      }
      // Advance to next Monday
      weekMonday = new Date(weekMonday.getTime() + 7 * 86400000);
    }
  } else {
    // month
    let cur = monthStart(startUtc);
    const seen = new Set<string>();
    while (cur < endExclusiveUtc) {
      const label = monthLabel(cur);
      if (!seen.has(label)) {
        seen.add(label);
        const mEnd = monthEnd(cur);
        const bucketStart = cur < startUtc ? startUtc : cur;
        const bucketEnd = mEnd > rangeEndInclusive ? rangeEndInclusive : mEnd;
        buckets.push({ label, bucketStart: new Date(bucketStart), bucketEnd: new Date(bucketEnd) });
      }
      // Advance to first day of next month
      cur = new Date(Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth() + 1, 1));
    }
  }

  return buckets;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class RevenueAnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Parses and validates consumer date range according to the project's
   * Asia/Ho_Chi_Minh timezone and half-open operational interval convention [startUtc, endExclusiveUtc).
   */
  validateDateRange(query: DateRangeQueryDto): ParsedDateRange {
    return parseDateRange(query.startDate, query.endDate, query.timezone);
  }

  // =========================================================================
  // 1. Revenue Overview (unchanged from Checkpoint 2)
  // =========================================================================

  /**
   * Computes the complete Revenue Overview metrics for the reporting window.
   *
   * Architectural Guarantees:
   * - Queries bills, payments, refunds, and orders independently to completely prevent join fan-out.
   * - All monetary sums are accumulated using Decimal-safe arithmetic (Prisma.Decimal.add/sub/mul).
   * - Invoiced metrics include non-voided bills (PAID, PARTIALLY_PAID, UNPAID).
   * - Collected metrics include SUCCESS and REFUNDED payments, deducting period refunds.
   * - Realized sales strictly require SERVED items in SERVED/COMPLETED orders.
   * - Cancelled-order and rejected-item losses are strictly partitioned and non-overlapping.
   * - Preceding comparison window is queried dynamically against PostgreSQL.
   */
  async getRevenueOverview(
    query: HistoricalReportQueryDto,
  ): Promise<RevenueOverviewResponseDto> {
    let range = this.validateDateRange(query);
    if (query.dateMode === 'latest') {
      const beforeEnd = { lt: range.endExclusiveUtc };
      const [payment, refund, executed] = await Promise.all([
        this.prisma.payment.findFirst({
          where: { createdAt: beforeEnd, status: { in: [PaymentStatus.SUCCESS, PaymentStatus.REFUNDED] } },
          orderBy: { createdAt: 'desc' },
          select: { createdAt: true },
        }),
        this.prisma.refund.findFirst({
          where: { createdAt: beforeEnd },
          orderBy: { createdAt: 'desc' },
          select: { createdAt: true },
        }),
        this.prisma.refundRequest.findFirst({
          where: { status: 'EXECUTED', executedAt: beforeEnd },
          orderBy: { executedAt: 'desc' },
          select: { executedAt: true },
        }),
      ]);
      const latest = [payment?.createdAt, refund?.createdAt, executed?.executedAt]
        .filter((date): date is Date => date != null)
        .sort((a, b) => b.getTime() - a.getTime())[0];
      range = rangeWithLatestActivity(range, latest);
    }
    const zero = new Prisma.Decimal(0);

    // 1. Fetch current-period bills independently
    const bills = await this.prisma.bill.findMany({
      where: {
        createdAt: {
          gte: range.startUtc,
          lt: range.endExclusiveUtc,
        },
      },
      select: {
        status: true,
        subtotalAmount: true,
        discountAmount: true,
        finalAmount: true,
      },
    });

    const totalBills = bills.length;
    const paidBillsCount = bills.filter((b) => b.status === BillStatus.PAID).length;
    const partiallyPaidBillsCount = bills.filter(
      (b) => b.status === BillStatus.PARTIALLY_PAID,
    ).length;
    const unpaidBillsCount = bills.filter(
      (b) => b.status === BillStatus.UNPAID,
    ).length;
    const voidedBillsCount = bills.filter(
      (b) => b.status === BillStatus.VOIDED,
    ).length;
    const nonVoidedBillsCount =
      paidBillsCount + partiallyPaidBillsCount + unpaidBillsCount;

    const nonVoidedBills = bills.filter((b) => b.status !== BillStatus.VOIDED);

    const grossInvoicedSalesDecimal = nonVoidedBills.reduce(
      (sum, b) => sum.add(b.subtotalAmount),
      zero,
    );
    const totalDiscountsDecimal = nonVoidedBills.reduce(
      (sum, b) => sum.add(b.discountAmount),
      zero,
    );
    const invoicedNetSalesDecimal = nonVoidedBills.reduce(
      (sum, b) => sum.add(b.finalAmount),
      zero,
    );

    const settledInvoicedSalesDecimal = bills
      .filter((b) => b.status === BillStatus.PAID)
      .reduce((sum, b) => sum.add(b.finalAmount), zero);

    const partiallyPaidInvoicedSalesDecimal = bills
      .filter((b) => b.status === BillStatus.PARTIALLY_PAID)
      .reduce((sum, b) => sum.add(b.finalAmount), zero);

    const outstandingUnpaidSalesDecimal = bills
      .filter((b) => b.status === BillStatus.UNPAID)
      .reduce((sum, b) => sum.add(b.finalAmount), zero);

    const averageBillValueDecimal =
      nonVoidedBillsCount > 0
        ? invoicedNetSalesDecimal.div(nonVoidedBillsCount)
        : zero;

    // 2. Fetch current-period payments and refunds independently
    const payments = await this.prisma.payment.findMany({
      where: {
        createdAt: {
          gte: range.startUtc,
          lt: range.endExclusiveUtc,
        },
      },
      select: {
        status: true,
        amountPaid: true,
        changeAmount: true,
      },
    });

    const refunds = await periodReturns(this.prisma, { gte: range.startUtc, lt: range.endExclusiveUtc });

    const totalPaymentsCount = payments.length;
    const successPaymentsCount = payments.filter(
      (p) => p.status === PaymentStatus.SUCCESS,
    ).length;
    const refundedPaymentsCount = payments.filter(
      (p) => p.status === PaymentStatus.REFUNDED,
    ).length;
    const pendingPaymentsCount = payments.filter(
      (p) => p.status === PaymentStatus.PENDING,
    ).length;
    const failedPaymentsCount = payments.filter(
      (p) => p.status === PaymentStatus.FAILED,
    ).length;

    const amountCollectedDecimal = payments
      .filter(
        (p) =>
          p.status === PaymentStatus.SUCCESS ||
          p.status === PaymentStatus.REFUNDED,
      )
      .reduce(
        (sum, p) => sum.add(p.amountPaid.sub(p.changeAmount)),
        zero,
      );

    const periodRefundsIssuedDecimal = refunds.reduce(
      (sum, r) => sum.add(r.amount),
      zero,
    );

    const netCollectedRevenueDecimal = amountCollectedDecimal.sub(
      periodRefundsIssuedDecimal,
    );

    // 3. Fetch current-period orders and items independently
    const orders = await this.prisma.order.findMany({
      where: {
        createdAt: {
          gte: range.startUtc,
          lt: range.endExclusiveUtc,
        },
      },
      select: {
        id: true,
        status: true,
        orderItems: {
          select: {
            quantity: true,
            unitPrice: true,
            itemStatus: true,
          },
        },
      },
    });

    // Cancelled orders metrics
    const cancelledOrders = orders.filter((o) => o.status === OrderStatus.CANCELLED);
    const cancelledOrdersCount = cancelledOrders.length;
    const lostRevenueFromCancelledOrdersDecimal = cancelledOrders.reduce(
      (sum, o) =>
        sum.add(
          o.orderItems.reduce(
            (iSum, i) => iSum.add(i.unitPrice.mul(i.quantity)),
            zero,
          ),
        ),
      zero,
    );

    // Non-cancelled orders: rejected item metrics
    const nonCancelledOrders = orders.filter(
      (o) => o.status !== OrderStatus.CANCELLED,
    );
    const rejectedItems = nonCancelledOrders.flatMap((o) =>
      o.orderItems.filter((i) => i.itemStatus === OrderItemStatus.REJECTED),
    );
    const rejectedItemRowsCount = rejectedItems.length;
    const rejectedItemQuantity = rejectedItems.reduce(
      (sum, i) => sum + i.quantity,
      0,
    );
    const lostRevenueFromRejectedItemsDecimal = rejectedItems.reduce(
      (sum, i) => sum.add(i.unitPrice.mul(i.quantity)),
      zero,
    );

    const totalOperationalLossDecimal = lostRevenueFromCancelledOrdersDecimal.add(
      lostRevenueFromRejectedItemsDecimal,
    );

    // Realized operations sales: SERVED items from SERVED/COMPLETED orders
    const eligibleOrders = orders.filter(
      (o) =>
        o.status === OrderStatus.SERVED || o.status === OrderStatus.COMPLETED,
    );
    const validServedOrders = eligibleOrders.filter((o) =>
      o.orderItems.some((i) => i.itemStatus === OrderItemStatus.SERVED),
    );
    const validServedOrdersCount = validServedOrders.length;

    const servedItems = eligibleOrders.flatMap((o) =>
      o.orderItems.filter((i) => i.itemStatus === OrderItemStatus.SERVED),
    );
    const realizedGrossSalesDecimal = servedItems.reduce(
      (sum, i) => sum.add(i.unitPrice.mul(i.quantity)),
      zero,
    );

    const averageOrderValueDecimal =
      validServedOrdersCount > 0
        ? realizedGrossSalesDecimal.div(validServedOrdersCount)
        : zero;

    // 4. Reconciliation
    const invoicedVsRealizedVarianceDecimal = grossInvoicedSalesDecimal.sub(
      realizedGrossSalesDecimal,
    );

    // 5. Preceding period metrics (dynamic database queries)
    const [prevPayments, prevRefunds, prevOrders] = await Promise.all([
      this.prisma.payment.findMany({
        where: {
          createdAt: {
            gte: range.prevStartUtc,
            lt: range.prevEndExclusiveUtc,
          },
          status: { in: [PaymentStatus.SUCCESS, PaymentStatus.REFUNDED] },
        },
        select: {
          amountPaid: true,
          changeAmount: true,
        },
      }),
      periodReturns(this.prisma, { gte: range.prevStartUtc, lt: range.prevEndExclusiveUtc }),
      this.prisma.order.findMany({
        where: {
          createdAt: {
            gte: range.prevStartUtc,
            lt: range.prevEndExclusiveUtc,
          },
          status: { in: [OrderStatus.SERVED, OrderStatus.COMPLETED] },
        },
        select: {
          orderItems: {
            select: { itemStatus: true },
          },
        },
      }),
    ]);

    const prevAmountCollectedDecimal = prevPayments.reduce(
      (sum, p) => sum.add(p.amountPaid.sub(p.changeAmount)),
      zero,
    );
    const prevRefundsIssuedDecimal = prevRefunds.reduce(
      (sum, r) => sum.add(r.amount),
      zero,
    );
    const previousNetCollectedRevenueDecimal = prevAmountCollectedDecimal.sub(
      prevRefundsIssuedDecimal,
    );

    const previousValidServedOrdersCount = prevOrders.filter((o) =>
      o.orderItems.some((i) => i.itemStatus === OrderItemStatus.SERVED),
    ).length;

    // Serialization: Convert to JavaScript numbers at the API response boundary
    const grossInvoicedSales = round2(grossInvoicedSalesDecimal.toNumber());
    const totalDiscounts = round2(totalDiscountsDecimal.toNumber());
    const invoicedNetSales = round2(invoicedNetSalesDecimal.toNumber());
    const settledInvoicedSales = round2(settledInvoicedSalesDecimal.toNumber());
    const partiallyPaidInvoicedSales = round2(
      partiallyPaidInvoicedSalesDecimal.toNumber(),
    );
    const outstandingUnpaidSales = round2(
      outstandingUnpaidSalesDecimal.toNumber(),
    );
    const averageBillValue = round2(averageBillValueDecimal.toNumber());

    const amountCollected = round2(amountCollectedDecimal.toNumber());
    const periodRefundsIssued = round2(periodRefundsIssuedDecimal.toNumber());
    const netCollectedRevenue = round2(netCollectedRevenueDecimal.toNumber());

    const lostRevenueFromCancelledOrders = round2(
      lostRevenueFromCancelledOrdersDecimal.toNumber(),
    );
    const lostRevenueFromRejectedItems = round2(
      lostRevenueFromRejectedItemsDecimal.toNumber(),
    );
    const totalOperationalLoss = round2(
      totalOperationalLossDecimal.toNumber(),
    );
    const realizedGrossSales = round2(realizedGrossSalesDecimal.toNumber());
    const averageOrderValue = round2(averageOrderValueDecimal.toNumber());

    const invoicedVsRealizedVariance = round2(
      invoicedVsRealizedVarianceDecimal.toNumber(),
    );
    const previousNetCollectedRevenue = round2(
      previousNetCollectedRevenueDecimal.toNumber(),
    );

    const revenueGrowth = computeGrowth(
      netCollectedRevenue,
      previousNetCollectedRevenue,
    );
    const ordersGrowth = computeGrowth(
      validServedOrdersCount,
      previousValidServedOrdersCount,
    );

    return {
      period: {
        startDate: range.startDate,
        endDate: range.endDate,
        timezone: range.timezone,
      },
      invoiced: {
        grossInvoicedSales,
        totalDiscounts,
        invoicedNetSales,
        settledInvoicedSales,
        partiallyPaidInvoicedSales,
        outstandingUnpaidSales,
        totalBills,
        nonVoidedBillsCount,
        paidBillsCount,
        partiallyPaidBillsCount,
        unpaidBillsCount,
        voidedBillsCount,
        averageBillValue,
      },
      collected: {
        amountCollected,
        periodRefundsIssued,
        netCollectedRevenue,
        totalPaymentsCount,
        successPaymentsCount,
        refundedPaymentsCount,
        pendingPaymentsCount,
        failedPaymentsCount,
      },
      operations: {
        realizedGrossSales,
        validServedOrdersCount,
        averageOrderValue,
        cancelledOrdersCount,
        lostRevenueFromCancelledOrders,
        rejectedItemRowsCount,
        rejectedItemQuantity,
        lostRevenueFromRejectedItems,
        totalOperationalLoss,
      },
      reconciliation: {
        grossInvoicedSales,
        realizedGrossSales,
        invoicedVsRealizedVariance,
      },
      comparison: {
        previousPeriodStartDate: range.prevStartDate,
        previousPeriodEndDate: range.prevEndDate,
        previousNetCollectedRevenue,
        revenueGrowthRatePct: revenueGrowth.growthRatePct,
        revenueComparisonStatus: revenueGrowth.comparisonStatus,
        previousValidServedOrdersCount,
        ordersGrowthRatePct: ordersGrowth.growthRatePct,
        ordersComparisonStatus: ordersGrowth.comparisonStatus,
      },
    };
  }

  // =========================================================================
  // 2. Revenue Trends (Checkpoint 3 – new)
  // =========================================================================

  /**
   * Returns time-series revenue data bucketed by day, week, or month.
   *
   * Architectural guarantees:
   * - Bills, payments, refunds, and orders are queried independently.
   * - All monetary accumulation uses Prisma.Decimal arithmetic.
   * - Every bucket in the reporting range is emitted (zero-filled when no transactions).
   * - Comparison period is queried independently when compareStartDate+compareEndDate are supplied.
   */
  async getRevenueTrends(query: RevenueTrendsQueryDto): Promise<RevenueTrendsResponseDto> {
    const range = this.validateDateRange(query);
    const interval: TrendInterval = query.interval ?? 'day';
    const zero = new Prisma.Decimal(0);

    // Validate optional comparison date pair
    const hasCompareStart = query.compareStartDate !== undefined && query.compareStartDate !== '';
    const hasCompareEnd = query.compareEndDate !== undefined && query.compareEndDate !== '';
    if (hasCompareStart !== hasCompareEnd) {
      throw new BadRequestException(
        'compareStartDate and compareEndDate must be supplied together. ' +
          'Provide both or omit both.',
      );
    }
    let cmpRange: ParsedDateRange | undefined;
    if (hasCompareStart && hasCompareEnd) {
      if (!isValidCalendarDate(query.compareStartDate!)) {
        throw new BadRequestException(
          `compareStartDate "${query.compareStartDate}" is not a valid calendar date.`,
        );
      }
      if (!isValidCalendarDate(query.compareEndDate!)) {
        throw new BadRequestException(
          `compareEndDate "${query.compareEndDate}" is not a valid calendar date.`,
        );
      }
      if (query.compareStartDate! > query.compareEndDate!) {
        throw new BadRequestException(
          `compareStartDate "${query.compareStartDate}" cannot be after compareEndDate "${query.compareEndDate}".`,
        );
      }
      cmpRange = parseDateRange(
        query.compareStartDate!,
        query.compareEndDate!,
        query.timezone ?? 'Asia/Ho_Chi_Minh',
      );
    }

    // --- Independent data queries for the reporting period ---
    const [bills, payments, refunds, orders] = await Promise.all([
      this.prisma.bill.findMany({
        where: { createdAt: { gte: range.startUtc, lt: range.endExclusiveUtc } },
        select: {
          createdAt: true,
          status: true,
          subtotalAmount: true,
          discountAmount: true,
          finalAmount: true,
        },
      }),
      this.prisma.payment.findMany({
        where: {
          createdAt: { gte: range.startUtc, lt: range.endExclusiveUtc },
          status: { in: [PaymentStatus.SUCCESS, PaymentStatus.REFUNDED] },
        },
        select: { createdAt: true, amountPaid: true, changeAmount: true },
      }),
      periodReturns(this.prisma, { gte: range.startUtc, lt: range.endExclusiveUtc }),
      this.prisma.order.findMany({
        where: {
          createdAt: { gte: range.startUtc, lt: range.endExclusiveUtc },
          status: { in: [OrderStatus.SERVED, OrderStatus.COMPLETED] },
        },
        select: {
          createdAt: true,
          orderItems: { select: { itemStatus: true } },
        },
      }),
    ]);

    // --- Build bucket skeleton (zero-filled) ---
    const bucketDefs = generateBuckets(range.startUtc, range.endExclusiveUtc, interval);

    // Index data into maps keyed by bucket label
    const billMap = new Map<string, { gross: Prisma.Decimal; discount: Prisma.Decimal; net: Prisma.Decimal; count: number }>();
    for (const b of bills) {
      if (b.status === BillStatus.VOIDED) continue;
      const label = getBucketLabel(b.createdAt, interval);
      const existing = billMap.get(label) ?? { gross: zero, discount: zero, net: zero, count: 0 };
      billMap.set(label, {
        gross: existing.gross.add(b.subtotalAmount),
        discount: existing.discount.add(b.discountAmount),
        net: existing.net.add(b.finalAmount),
        count: existing.count + 1,
      });
    }

    const paymentMap = new Map<string, Prisma.Decimal>();
    for (const p of payments) {
      const label = getBucketLabel(p.createdAt, interval);
      const existing = paymentMap.get(label) ?? zero;
      paymentMap.set(label, existing.add(p.amountPaid.sub(p.changeAmount)));
    }

    const refundMap = new Map<string, Prisma.Decimal>();
    for (const r of refunds) {
      const label = getBucketLabel(r.createdAt, interval);
      const existing = refundMap.get(label) ?? zero;
      refundMap.set(label, existing.add(r.amount));
    }

    const orderMap = new Map<string, number>();
    for (const o of orders) {
      const hasServed = o.orderItems.some((i) => i.itemStatus === OrderItemStatus.SERVED);
      if (!hasServed) continue;
      const label = getBucketLabel(o.createdAt, interval);
      orderMap.set(label, (orderMap.get(label) ?? 0) + 1);
    }

    // --- Assemble buckets ---
    const data: TrendsBucketDto[] = bucketDefs.map(({ label, bucketStart, bucketEnd }) => {
      const billEntry = billMap.get(label);
      const grossInvoicedSalesD = billEntry?.gross ?? zero;
      const totalDiscountsD = billEntry?.discount ?? zero;
      const invoicedNetSalesD = billEntry?.net ?? zero;
      const billCount = billEntry?.count ?? 0;

      const collectedRevenueD = paymentMap.get(label) ?? zero;
      const refundsIssuedD = refundMap.get(label) ?? zero;
      const netCollectedRevenueD = collectedRevenueD.sub(refundsIssuedD);

      const orderCount = orderMap.get(label) ?? 0;

      return {
        bucket: label,
        bucketStartDate: dayLabel(bucketStart),
        bucketEndDate: dayLabel(bucketEnd),
        grossInvoicedSales: round2(grossInvoicedSalesD.toNumber()),
        totalDiscounts: round2(totalDiscountsD.toNumber()),
        invoicedNetSales: round2(invoicedNetSalesD.toNumber()),
        collectedRevenue: round2(collectedRevenueD.toNumber()),
        refundsIssued: round2(refundsIssuedD.toNumber()),
        netCollectedRevenue: round2(netCollectedRevenueD.toNumber()),
        billCount,
        orderCount,
      };
    });

    // --- Compute period summary from buckets (Decimal-safe aggregate) ---
    let summaryGross = zero;
    let summaryDiscount = zero;
    let summaryNet = zero;
    let summaryCollected = zero;
    let summaryRefunds = zero;
    let summaryNetCollected = zero;
    let summaryBills = 0;
    let summaryOrders = 0;

    for (const { label } of bucketDefs) {
      const billEntry = billMap.get(label);
      summaryGross = summaryGross.add(billEntry?.gross ?? zero);
      summaryDiscount = summaryDiscount.add(billEntry?.discount ?? zero);
      summaryNet = summaryNet.add(billEntry?.net ?? zero);
      summaryBills += billEntry?.count ?? 0;

      const collected = paymentMap.get(label) ?? zero;
      const refund = refundMap.get(label) ?? zero;
      summaryCollected = summaryCollected.add(collected);
      summaryRefunds = summaryRefunds.add(refund);
      summaryNetCollected = summaryNetCollected.add(collected.sub(refund));

      summaryOrders += orderMap.get(label) ?? 0;
    }

    // --- Optional comparison period ---
    let comparison: TrendsComparisonSummaryDto | undefined;
    if (cmpRange) {
      const [cmpPayments, cmpRefunds, cmpOrders] = await Promise.all([
        this.prisma.payment.findMany({
          where: {
            createdAt: { gte: cmpRange.startUtc, lt: cmpRange.endExclusiveUtc },
            status: { in: [PaymentStatus.SUCCESS, PaymentStatus.REFUNDED] },
          },
          select: { amountPaid: true, changeAmount: true },
        }),
        periodReturns(this.prisma, { gte: cmpRange.startUtc, lt: cmpRange.endExclusiveUtc }),
        this.prisma.order.findMany({
          where: {
            createdAt: { gte: cmpRange.startUtc, lt: cmpRange.endExclusiveUtc },
            status: { in: [OrderStatus.SERVED, OrderStatus.COMPLETED] },
          },
          select: { orderItems: { select: { itemStatus: true } } },
        }),
      ]);

      const cmpCollected = cmpPayments.reduce(
        (s, p) => s.add(p.amountPaid.sub(p.changeAmount)),
        zero,
      );
      const cmpRefundTotal = cmpRefunds.reduce((s, r) => s.add(r.amount), zero);
      const cmpNetCollected = cmpCollected.sub(cmpRefundTotal);

      const cmpOrderCount = cmpOrders.filter((o) =>
        o.orderItems.some((i) => i.itemStatus === OrderItemStatus.SERVED),
      ).length;

      const currentNetCollected = round2(summaryNetCollected.toNumber());
      const compareNetCollected = round2(cmpNetCollected.toNumber());

      const revenueGrowth = computeGrowth(currentNetCollected, compareNetCollected);
      const ordersGrowth = computeGrowth(summaryOrders, cmpOrderCount);

      comparison = {
        compareStartDate: query.compareStartDate!,
        compareEndDate: query.compareEndDate!,
        compareNetCollectedRevenue: compareNetCollected,
        compareOrderCount: cmpOrderCount,
        revenueGrowthRatePct: revenueGrowth.growthRatePct,
        revenueComparisonStatus: revenueGrowth.comparisonStatus,
        ordersGrowthRatePct: ordersGrowth.growthRatePct,
        ordersComparisonStatus: ordersGrowth.comparisonStatus,
      };
    }

    return {
      period: {
        startDate: range.startDate,
        endDate: range.endDate,
        timezone: range.timezone,
        interval,
        bucketCount: data.length,
      },
      data,
      summary: {
        totalGrossInvoicedSales: round2(summaryGross.toNumber()),
        totalDiscounts: round2(summaryDiscount.toNumber()),
        totalInvoicedNetSales: round2(summaryNet.toNumber()),
        totalCollectedRevenue: round2(summaryCollected.toNumber()),
        totalRefundsIssued: round2(summaryRefunds.toNumber()),
        totalNetCollectedRevenue: round2(summaryNetCollected.toNumber()),
        totalBillCount: summaryBills,
        totalOrderCount: summaryOrders,
      },
      comparison,
    };
  }

  // =========================================================================
  // 3. Sales Breakdown (Checkpoint 3 – new)
  // =========================================================================

  /**
   * Returns dish-level sales performance, category revenue distribution, and payment method breakdown.
   *
   * Architectural guarantees:
   * - Orders (with items + menuItem + category) queried independently from payments and refunds.
   * - All monetary accumulation uses Prisma.Decimal arithmetic.
   * - Cancelled orders excluded from dish and category revenue.
   * - REJECTED items excluded from dish and category revenue.
   * - Payment method breakdown: SUCCESS + REFUNDED payments; refunds deducted per method via paymentId link.
   * - Dish gross revenue = sum(quantity * unitPrice at order time). Bill-level discount allocation is NOT
   *   performed because bills reference sessions, not individual order items; this limitation is documented
   *   in the response's calculationNote field.
   */
  async getRevenueSalesBreakdown(
    query: SalesBreakdownQueryDto,
  ): Promise<RevenueSalesBreakdownResponseDto> {
    const range = this.validateDateRange(query);
    const limit = query.limit ?? 10;
    const zero = new Prisma.Decimal(0);

    // ---- A. Dish & category sales: query eligible orders with items and menuItem ----
    const eligibleOrders = await this.prisma.order.findMany({
      where: {
        createdAt: { gte: range.startUtc, lt: range.endExclusiveUtc },
        status: { in: [OrderStatus.SERVED, OrderStatus.COMPLETED] },
        ...(query.categoryId
          ? {
              orderItems: {
                some: {
                  menuItem: { categoryId: query.categoryId },
                  itemStatus: OrderItemStatus.SERVED,
                },
              },
            }
          : {}),
      },
      select: {
        orderItems: {
          where: {
            itemStatus: OrderItemStatus.SERVED,
            ...(query.categoryId ? { menuItem: { categoryId: query.categoryId } } : {}),
          },
          select: {
            quantity: true,
            unitPrice: true,
            menuItemId: true,
            menuItem: {
              select: {
                id: true,
                name: true,
                categoryId: true,
                category: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    // Aggregate by menuItemId
    type DishAgg = {
      dishName: string;
      categoryId: string | null;
      categoryName: string | null;
      quantitySold: number;
      grossRevenueDecimal: Prisma.Decimal;
    };

    const dishMap = new Map<string, DishAgg>();
    for (const order of eligibleOrders) {
      for (const item of order.orderItems) {
        const existing = dishMap.get(item.menuItemId);
        if (existing) {
          existing.quantitySold += item.quantity;
          existing.grossRevenueDecimal = existing.grossRevenueDecimal.add(
            item.unitPrice.mul(item.quantity),
          );
        } else {
          dishMap.set(item.menuItemId, {
            dishName: item.menuItem.name,
            categoryId: item.menuItem.categoryId ?? null,
            categoryName: item.menuItem.category?.name ?? null,
            quantitySold: item.quantity,
            grossRevenueDecimal: item.unitPrice.mul(item.quantity),
          });
        }
      }
    }

    // Total eligible gross revenue (Decimal)
    let totalGrossDecimal = zero;
    for (const agg of dishMap.values()) {
      totalGrossDecimal = totalGrossDecimal.add(agg.grossRevenueDecimal);
    }
    const totalGross = round2(totalGrossDecimal.toNumber());

    // Build sorted dish array (by quantitySold desc)
    const allDishes: DishSalesItemDto[] = [];
    let globalRank = 1;
    const sortedEntries = [...dishMap.entries()].sort(
      (a, b) => b[1].quantitySold - a[1].quantitySold,
    );

    for (const [menuItemId, agg] of sortedEntries) {
      const grossRevenue = round2(agg.grossRevenueDecimal.toNumber());
      const revenueSharePct =
        totalGrossDecimal.gt(zero)
          ? round2(agg.grossRevenueDecimal.div(totalGrossDecimal).mul(100).toNumber())
          : 0;

      allDishes.push({
        menuItemId,
        dishName: agg.dishName,
        categoryId: agg.categoryId,
        categoryName: agg.categoryName,
        quantitySold: agg.quantitySold,
        grossRevenue,
        revenueSharePct,
        rank: globalRank++,
      });
    }

    const topSellers = allDishes.slice(0, limit);
    // Bottom sellers: last N items (sorted asc by quantitySold), re-ranked
    const bottomSellers = [...allDishes]
      .reverse()
      .slice(0, limit)
      .map((d, idx) => ({ ...d, rank: allDishes.length - idx }));

    const totalUnitsSold = [...dishMap.values()].reduce((s, a) => s + a.quantitySold, 0);

    // ---- B. Category breakdown ----
    type CatAgg = { categoryName: string; quantitySold: number; grossRevenueDecimal: Prisma.Decimal };
    const catMap = new Map<string | null, CatAgg>();

    for (const [, agg] of dishMap.entries()) {
      const key = agg.categoryId; // null = uncategorized
      const existing = catMap.get(key);
      if (existing) {
        existing.quantitySold += agg.quantitySold;
        existing.grossRevenueDecimal = existing.grossRevenueDecimal.add(agg.grossRevenueDecimal);
      } else {
        catMap.set(key, {
          categoryName: agg.categoryName ?? 'Uncategorized',
          quantitySold: agg.quantitySold,
          grossRevenueDecimal: new Prisma.Decimal(agg.grossRevenueDecimal.toString()),
        });
      }
    }

    const categories = [...catMap.entries()]
      .sort((a, b) => b[1].grossRevenueDecimal.sub(a[1].grossRevenueDecimal).toNumber())
      .map(([catId, agg]) => {
        const grossRevenue = round2(agg.grossRevenueDecimal.toNumber());
        const revenueSharePct =
          totalGrossDecimal.gt(zero)
            ? round2(agg.grossRevenueDecimal.div(totalGrossDecimal).mul(100).toNumber())
            : 0;
        return {
          categoryId: catId ?? null,
          categoryName: agg.categoryName,
          quantitySold: agg.quantitySold,
          grossRevenue,
          revenueSharePct,
        };
      });

    // ---- C. Payment method breakdown ----
    // Query payments and refunds independently by their respective createdAt in the period,
    // matching Overview and Trends refund date attribution.
    const [payments, periodRefunds] = await Promise.all([
      this.prisma.payment.findMany({
        where: {
          createdAt: { gte: range.startUtc, lt: range.endExclusiveUtc },
          status: { in: [PaymentStatus.SUCCESS, PaymentStatus.REFUNDED] },
        },
        select: {
          paymentMethod: true,
          amountPaid: true,
          changeAmount: true,
        },
      }),
      periodReturns(this.prisma, { gte: range.startUtc, lt: range.endExclusiveUtc }),
    ]);

    type MethodAgg = {
      transactionCount: number;
      amountCollectedDecimal: Prisma.Decimal;
      changeAmountDecimal: Prisma.Decimal;
      refundAmountDecimal: Prisma.Decimal;
    };

    const methodMap = new Map<PaymentMethod, MethodAgg>();
    // Initialize all known methods with zero values
    for (const m of [PaymentMethod.CASH, PaymentMethod.BANK_TRANSFER, PaymentMethod.VNPAY, PaymentMethod.MOMO]) {
      methodMap.set(m, {
        transactionCount: 0,
        amountCollectedDecimal: zero,
        changeAmountDecimal: zero,
        refundAmountDecimal: zero,
      });
    }

    const getOrCreateMethodAgg = (method: PaymentMethod): MethodAgg => {
      let agg = methodMap.get(method);
      if (!agg) {
        agg = {
          transactionCount: 0,
          amountCollectedDecimal: zero,
          changeAmountDecimal: zero,
          refundAmountDecimal: zero,
        };
        methodMap.set(method, agg);
      }
      return agg;
    };

    let totalAmountCollectedDecimal = zero;
    let totalRefundsIssuedDecimal = zero;

    for (const p of payments) {
      const agg = getOrCreateMethodAgg(p.paymentMethod);
      const net = p.amountPaid.sub(p.changeAmount);
      agg.transactionCount++;
      agg.amountCollectedDecimal = agg.amountCollectedDecimal.add(net);
      agg.changeAmountDecimal = agg.changeAmountDecimal.add(p.changeAmount);
      totalAmountCollectedDecimal = totalAmountCollectedDecimal.add(net);
    }

    for (const r of periodRefunds) {
      const agg = getOrCreateMethodAgg(r.payment.paymentMethod);
      agg.refundAmountDecimal = agg.refundAmountDecimal.add(r.amount);
      totalRefundsIssuedDecimal = totalRefundsIssuedDecimal.add(r.amount);
    }

    const totalNetCollectedDecimal = totalAmountCollectedDecimal.sub(totalRefundsIssuedDecimal);

    const methods = [...methodMap.entries()]
      .sort((a, b) => b[1].amountCollectedDecimal.sub(a[1].amountCollectedDecimal).toNumber())
      .map(([method, agg]) => {
        const amountCollected = round2(agg.amountCollectedDecimal.toNumber());
        const changeAmountTotal = round2(agg.changeAmountDecimal.toNumber());
        const refundAmount = round2(agg.refundAmountDecimal.toNumber());
        const netCollectedDecimal = agg.amountCollectedDecimal.sub(agg.refundAmountDecimal);
        const netCollected = round2(netCollectedDecimal.toNumber());
        const netCollectedSharePct = totalNetCollectedDecimal.gt(zero)
          ? round2(netCollectedDecimal.div(totalNetCollectedDecimal).mul(100).toNumber())
          : 0;

        return {
          paymentMethod: method as string,
          transactionCount: agg.transactionCount,
          amountCollected,
          changeAmountTotal,
          refundAmount,
          netCollected,
          netCollectedSharePct,
        };
      });

    return {
      period: {
        startDate: range.startDate,
        endDate: range.endDate,
        timezone: range.timezone,
      },
      dishSales: {
        topSellers,
        bottomSellers,
        totalEligibleGrossRevenue: totalGross,
        totalUnitsSold,
        distinctDishCount: dishMap.size,
        calculationNote:
          'grossRevenue = sum(quantity × unitPrice at order time) for SERVED items in SERVED/COMPLETED orders. ' +
          'Bill-level discounts are not allocated to individual dishes because bills reference dining sessions ' +
          'rather than individual orders or items; reliable per-dish net revenue allocation is therefore not supported ' +
          'in the current schema topology. revenueSharePct denominator = totalEligibleGrossRevenue (sum of all dish grossRevenue in this response).',
      },
      categoryBreakdown: {
        categories,
        totalEligibleGrossRevenue: totalGross,
      },
      paymentMethods: {
        methods,
        totalAmountCollected: round2(totalAmountCollectedDecimal.toNumber()),
        totalRefundsIssued: round2(totalRefundsIssuedDecimal.toNumber()),
        totalNetCollected: round2(totalNetCollectedDecimal.toNumber()),
      },
    };
  }
}
