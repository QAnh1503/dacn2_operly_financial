import { ApiProperty } from '@nestjs/swagger';

export class PeriodDto {
  @ApiProperty({ example: '2026-10-01' })
  startDate!: string;

  @ApiProperty({ example: '2026-10-31' })
  endDate!: string;

  @ApiProperty({ example: 'Asia/Ho_Chi_Minh' })
  timezone!: string;
}

export class InvoicedDto {
  @ApiProperty({ description: 'Gross sales across all non-voided bills before discount', example: 46750000.0 })
  grossInvoicedSales!: number;

  @ApiProperty({ description: 'Total promotional discount applied on non-voided bills', example: 1048000.0 })
  totalDiscounts!: number;

  @ApiProperty({ description: 'Net customer receivables from non-voided bills', example: 45702000.0 })
  invoicedNetSales!: number;

  @ApiProperty({ description: 'Final amount on fully settled PAID bills', example: 43447000.0 })
  settledInvoicedSales!: number;

  @ApiProperty({ description: 'Final amount on PARTIALLY_PAID bills', example: 2255000.0 })
  partiallyPaidInvoicedSales!: number;

  @ApiProperty({ description: 'Final amount on outstanding UNPAID bills', example: 0.0 })
  outstandingUnpaidSales!: number;

  @ApiProperty({ description: 'Total count of all bills issued including VOIDED', example: 88 })
  totalBills!: number;

  @ApiProperty({ description: 'Count of active bills (PAID + PARTIALLY_PAID + UNPAID)', example: 87 })
  nonVoidedBillsCount!: number;

  @ApiProperty({ description: 'Count of fully settled PAID bills', example: 84 })
  paidBillsCount!: number;

  @ApiProperty({ description: 'Count of PARTIALLY_PAID bills', example: 3 })
  partiallyPaidBillsCount!: number;

  @ApiProperty({ description: 'Count of UNPAID bills', example: 0 })
  unpaidBillsCount!: number;

  @ApiProperty({ description: 'Count of VOIDED bills', example: 1 })
  voidedBillsCount!: number;

  @ApiProperty({ description: 'Average Net Invoiced Sales per active bill', example: 525310.34 })
  averageBillValue!: number;
}

export class CollectedDto {
  @ApiProperty({ description: 'Total cash/bank collected (net of cash change) across SUCCESS & REFUNDED payments', example: 45702000.0 })
  amountCollected!: number;

  @ApiProperty({ description: 'Total refunds issued within reporting window', example: 1115000.0 })
  periodRefundsIssued!: number;

  @ApiProperty({ description: 'Net collected revenue into drawer/bank (amountCollected - periodRefundsIssued)', example: 44587000.0 })
  netCollectedRevenue!: number;

  @ApiProperty({ description: 'Total count of all payment transactions', example: 87 })
  totalPaymentsCount!: number;

  @ApiProperty({ description: 'Count of successful payments', example: 86 })
  successPaymentsCount!: number;

  @ApiProperty({ description: 'Count of fully refunded payments', example: 1 })
  refundedPaymentsCount!: number;

  @ApiProperty({ description: 'Count of pending payments', example: 0 })
  pendingPaymentsCount!: number;

  @ApiProperty({ description: 'Count of failed payments', example: 0 })
  failedPaymentsCount!: number;
}

export class OperationsDto {
  @ApiProperty({ description: 'Total menu price of all physically SERVED items from SERVED/COMPLETED orders', example: 47130000.0 })
  realizedGrossSales!: number;

  @ApiProperty({ description: 'Count of distinct eligible orders containing at least one SERVED item', example: 88 })
  validServedOrdersCount!: number;

  @ApiProperty({ description: 'Average realized gross sales per valid served order', example: 535568.18 })
  averageOrderValue!: number;

  @ApiProperty({ description: 'Count of cancelled orders in period', example: 2 })
  cancelledOrdersCount!: number;

  @ApiProperty({ description: 'Lost revenue from all items belonging to cancelled orders', example: 1225000.0 })
  lostRevenueFromCancelledOrders!: number;

  @ApiProperty({ description: 'Row count of rejected items belonging strictly to non-cancelled orders', example: 4 })
  rejectedItemRowsCount!: number;

  @ApiProperty({ description: 'Portion quantity of rejected items belonging strictly to non-cancelled orders', example: 4 })
  rejectedItemQuantity!: number;

  @ApiProperty({ description: 'Lost revenue from rejected items belonging strictly to non-cancelled orders', example: 740000.0 })
  lostRevenueFromRejectedItems!: number;

  @ApiProperty({ description: 'Total operational loss (cancelled orders loss + rejected items loss)', example: 1965000.0 })
  totalOperationalLoss!: number;
}

export class ReconciliationDto {
  @ApiProperty({ example: 46750000.0 })
  grossInvoicedSales!: number;

  @ApiProperty({ example: 47130000.0 })
  realizedGrossSales!: number;

  @ApiProperty({ description: 'Variance: grossInvoicedSales - realizedGrossSales', example: -380000.0 })
  invoicedVsRealizedVariance!: number;
}

export type ComparisonStatus = 'GROWTH' | 'DECLINE' | 'FLAT' | 'NO_PREVIOUS_DATA';

export class ComparisonDto {
  @ApiProperty({ example: '2026-08-31' })
  previousPeriodStartDate!: string;

  @ApiProperty({ example: '2026-09-30' })
  previousPeriodEndDate!: string;

  @ApiProperty({ example: 7424000.0 })
  previousNetCollectedRevenue!: number;

  @ApiProperty({ nullable: true, example: 500.58 })
  revenueGrowthRatePct!: number | null;

  @ApiProperty({ enum: ['GROWTH', 'DECLINE', 'FLAT', 'NO_PREVIOUS_DATA'], example: 'GROWTH' })
  revenueComparisonStatus!: ComparisonStatus;

  @ApiProperty({ example: 16 })
  previousValidServedOrdersCount!: number;

  @ApiProperty({ nullable: true, example: 450.0 })
  ordersGrowthRatePct!: number | null;

  @ApiProperty({ enum: ['GROWTH', 'DECLINE', 'FLAT', 'NO_PREVIOUS_DATA'], example: 'GROWTH' })
  ordersComparisonStatus!: ComparisonStatus;
}

export class RevenueOverviewResponseDto {
  @ApiProperty({ type: PeriodDto })
  period!: PeriodDto;

  @ApiProperty({ type: InvoicedDto })
  invoiced!: InvoicedDto;

  @ApiProperty({ type: CollectedDto })
  collected!: CollectedDto;

  @ApiProperty({ type: OperationsDto })
  operations!: OperationsDto;

  @ApiProperty({ type: ReconciliationDto })
  reconciliation!: ReconciliationDto;

  @ApiProperty({ type: ComparisonDto })
  comparison!: ComparisonDto;
}
