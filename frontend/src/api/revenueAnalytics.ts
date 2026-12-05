/**
 * Operly Prototype - Revenue Analytics API Service & Types
 *
 * Implements client requests for the three verified Revenue Analytics endpoints:
 * 1. GET /api/v1/analytics/revenue/overview
 * 2. GET /api/v1/analytics/revenue/trends
 * 3. GET /api/v1/analytics/revenue/sales-breakdown
 *
 * All types strictly align with Backend DTO contracts.
 */

import { apiFetch } from './client';

// -------------------------------------------------------------------------
// 1. Overview DTOs
// -------------------------------------------------------------------------

export interface PeriodDto {
  startDate: string;
  endDate: string;
  timezone: string;
}

export interface InvoicedDto {
  grossInvoicedSales: number;
  totalDiscounts: number;
  invoicedNetSales: number;
  settledInvoicedSales: number;
  partiallyPaidInvoicedSales: number;
  outstandingUnpaidSales: number;
  totalBills: number;
  nonVoidedBillsCount: number;
  paidBillsCount: number;
  partiallyPaidBillsCount: number;
  unpaidBillsCount: number;
  voidedBillsCount: number;
  averageBillValue: number;
}

export interface CollectedDto {
  amountCollected: number;
  periodRefundsIssued: number;
  netCollectedRevenue: number;
  totalPaymentsCount: number;
  successPaymentsCount: number;
  refundedPaymentsCount: number;
  pendingPaymentsCount: number;
  failedPaymentsCount: number;
}

export interface OperationsDto {
  realizedGrossSales: number;
  validServedOrdersCount: number;
  averageOrderValue: number;
  cancelledOrdersCount: number;
  lostRevenueFromCancelledOrders: number;
  rejectedItemRowsCount: number;
  rejectedItemQuantity: number;
  lostRevenueFromRejectedItems: number;
  totalOperationalLoss: number;
}

export interface ReconciliationDto {
  grossInvoicedSales: number;
  realizedGrossSales: number;
  invoicedVsRealizedVariance: number;
}

export type ComparisonStatus = 'GROWTH' | 'DECLINE' | 'FLAT' | 'NO_PREVIOUS_DATA';

export interface ComparisonDto {
  previousPeriodStartDate: string;
  previousPeriodEndDate: string;
  previousNetCollectedRevenue: number;
  revenueGrowthRatePct: number | null;
  revenueComparisonStatus: ComparisonStatus;
  previousValidServedOrdersCount: number;
  ordersGrowthRatePct: number | null;
  ordersComparisonStatus: ComparisonStatus;
}

export interface RevenueOverviewResponseDto {
  period: PeriodDto;
  invoiced: InvoicedDto;
  collected: CollectedDto;
  operations: OperationsDto;
  reconciliation: ReconciliationDto;
  comparison: ComparisonDto;
}

export interface RevenueOverviewQuery {
  startDate: string;
  endDate: string;
  timezone?: string;
}

// -------------------------------------------------------------------------
// 2. Trends DTOs
// -------------------------------------------------------------------------

export type TrendInterval = 'day' | 'week' | 'month';

export interface TrendsBucketDto {
  bucket: string;
  bucketStartDate: string;
  bucketEndDate: string;
  grossInvoicedSales: number;
  totalDiscounts: number;
  invoicedNetSales: number;
  collectedRevenue: number;
  refundsIssued: number;
  netCollectedRevenue: number;
  billCount: number;
  orderCount: number;
}

export interface TrendsSummaryDto {
  totalGrossInvoicedSales: number;
  totalDiscounts: number;
  totalInvoicedNetSales: number;
  totalCollectedRevenue: number;
  totalRefundsIssued: number;
  totalNetCollectedRevenue: number;
  totalBillCount: number;
  totalOrderCount: number;
}

export interface TrendsComparisonSummaryDto {
  compareStartDate: string;
  compareEndDate: string;
  compareNetCollectedRevenue: number;
  compareOrderCount: number;
  revenueGrowthRatePct: number | null;
  revenueComparisonStatus: ComparisonStatus;
  ordersGrowthRatePct: number | null;
  ordersComparisonStatus: ComparisonStatus;
}

export interface RevenueTrendsPeriodDto {
  startDate: string;
  endDate: string;
  timezone: string;
  interval: string;
  bucketCount: number;
}

export interface RevenueTrendsResponseDto {
  period: RevenueTrendsPeriodDto;
  data: TrendsBucketDto[];
  summary: TrendsSummaryDto;
  comparison?: TrendsComparisonSummaryDto;
}

export interface RevenueTrendsQuery {
  startDate: string;
  endDate: string;
  interval?: TrendInterval;
  timezone?: string;
  compareStartDate?: string;
  compareEndDate?: string;
}

// -------------------------------------------------------------------------
// 3. Sales Breakdown DTOs
// -------------------------------------------------------------------------

export interface DishSalesItemDto {
  menuItemId: string;
  dishName: string;
  categoryId: string | null;
  categoryName: string | null;
  quantitySold: number;
  grossRevenue: number;
  revenueSharePct: number;
  rank: number;
}

export interface DishSalesPerformanceDto {
  topSellers: DishSalesItemDto[];
  bottomSellers: DishSalesItemDto[];
  totalEligibleGrossRevenue: number;
  totalUnitsSold: number;
  distinctDishCount: number;
  calculationNote: string;
}

export interface CategoryRevenueItemDto {
  categoryId: string | null;
  categoryName: string;
  quantitySold: number;
  grossRevenue: number;
  revenueSharePct: number;
}

export interface CategoryRevenueBreakdownDto {
  categories: CategoryRevenueItemDto[];
  totalEligibleGrossRevenue: number;
}

export interface PaymentMethodItemDto {
  paymentMethod: string;
  transactionCount: number;
  amountCollected: number;
  changeAmountTotal: number;
  refundAmount: number;
  netCollected: number;
  netCollectedSharePct: number;
}

export interface PaymentMethodBreakdownDto {
  methods: PaymentMethodItemDto[];
  totalAmountCollected: number;
  totalRefundsIssued: number;
  totalNetCollected: number;
}

export interface SalesBreakdownPeriodDto {
  startDate: string;
  endDate: string;
  timezone: string;
}

export interface RevenueSalesBreakdownResponseDto {
  period: SalesBreakdownPeriodDto;
  dishSales: DishSalesPerformanceDto;
  categoryBreakdown: CategoryRevenueBreakdownDto;
  paymentMethods: PaymentMethodBreakdownDto;
}

export interface RevenueSalesBreakdownQuery {
  startDate: string;
  endDate: string;
  limit?: number;
  categoryId?: string;
  timezone?: string;
}

// -------------------------------------------------------------------------
// 4. API Service Functions
// -------------------------------------------------------------------------

export async function fetchRevenueOverview(
  query: RevenueOverviewQuery
): Promise<RevenueOverviewResponseDto> {
  const params = new URLSearchParams({
    startDate: query.startDate,
    endDate: query.endDate,
    timezone: query.timezone || 'Asia/Ho_Chi_Minh',
  });

  return apiFetch<RevenueOverviewResponseDto>(
    `/api/v1/analytics/revenue/overview?${params.toString()}`
  );
}

export async function fetchRevenueTrends(
  query: RevenueTrendsQuery
): Promise<RevenueTrendsResponseDto> {
  const params = new URLSearchParams({
    startDate: query.startDate,
    endDate: query.endDate,
    interval: query.interval || 'day',
    timezone: query.timezone || 'Asia/Ho_Chi_Minh',
  });

  if (query.compareStartDate) params.set('compareStartDate', query.compareStartDate);
  if (query.compareEndDate) params.set('compareEndDate', query.compareEndDate);

  return apiFetch<RevenueTrendsResponseDto>(
    `/api/v1/analytics/revenue/trends?${params.toString()}`
  );
}

export async function fetchRevenueSalesBreakdown(
  query: RevenueSalesBreakdownQuery
): Promise<RevenueSalesBreakdownResponseDto> {
  const params = new URLSearchParams({
    startDate: query.startDate,
    endDate: query.endDate,
    timezone: query.timezone || 'Asia/Ho_Chi_Minh',
  });

  if (query.limit !== undefined) params.set('limit', String(query.limit));
  if (query.categoryId) params.set('categoryId', query.categoryId);

  return apiFetch<RevenueSalesBreakdownResponseDto>(
    `/api/v1/analytics/revenue/sales-breakdown?${params.toString()}`
  );
}
