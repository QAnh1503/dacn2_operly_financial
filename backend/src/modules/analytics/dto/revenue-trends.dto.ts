import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ComparisonStatus } from './revenue-overview.dto.js';

export class TrendsBucketDto {
  @ApiProperty({
    description: 'Bucket period label (YYYY-MM-DD for day; YYYY-Www for week; YYYY-MM for month)',
    example: '2026-10-01',
  })
  bucket!: string;

  @ApiProperty({
    description: 'Inclusive start date of this bucket in YYYY-MM-DD format',
    example: '2026-10-01',
  })
  bucketStartDate!: string;

  @ApiProperty({
    description: 'Inclusive end date of this bucket in YYYY-MM-DD format',
    example: '2026-10-01',
  })
  bucketEndDate!: string;

  @ApiProperty({
    description: 'Gross sales across all non-voided bills whose createdAt falls in this bucket',
    example: 1500000,
  })
  grossInvoicedSales!: number;

  @ApiProperty({
    description: 'Total promotional discounts applied within this bucket',
    example: 50000,
  })
  totalDiscounts!: number;

  @ApiProperty({
    description: 'Net invoiced sales (subtotal - discount) on non-voided bills in this bucket',
    example: 1450000,
  })
  invoicedNetSales!: number;

  @ApiProperty({
    description: 'Net cash/bank collected (amountPaid - changeAmount) from SUCCESS+REFUNDED payments in this bucket',
    example: 1450000,
  })
  collectedRevenue!: number;

  @ApiProperty({
    description: 'Total refunds issued within this bucket',
    example: 0,
  })
  refundsIssued!: number;

  @ApiProperty({
    description: 'Net collected revenue (collectedRevenue - refundsIssued)',
    example: 1450000,
  })
  netCollectedRevenue!: number;

  @ApiProperty({
    description: 'Count of non-voided bills in this bucket',
    example: 5,
  })
  billCount!: number;

  @ApiProperty({
    description: 'Count of valid served orders (SERVED/COMPLETED with at least one SERVED item) in this bucket',
    example: 5,
  })
  orderCount!: number;
}

export class TrendsSummaryDto {
  @ApiProperty({ description: 'Total gross invoiced sales across the reporting period', example: 46750000 })
  totalGrossInvoicedSales!: number;

  @ApiProperty({ description: 'Total discounts across the reporting period', example: 1048000 })
  totalDiscounts!: number;

  @ApiProperty({ description: 'Total invoiced net sales across the reporting period', example: 45702000 })
  totalInvoicedNetSales!: number;

  @ApiProperty({ description: 'Total collected revenue across the reporting period', example: 45702000 })
  totalCollectedRevenue!: number;

  @ApiProperty({ description: 'Total refunds issued across the reporting period', example: 1115000 })
  totalRefundsIssued!: number;

  @ApiProperty({ description: 'Total net collected revenue across the reporting period', example: 44587000 })
  totalNetCollectedRevenue!: number;

  @ApiProperty({ description: 'Total bill count across the reporting period', example: 87 })
  totalBillCount!: number;

  @ApiProperty({ description: 'Total valid served order count across the reporting period', example: 88 })
  totalOrderCount!: number;
}

export class TrendsComparisonSummaryDto {
  @ApiProperty({ example: '2026-09-01' })
  compareStartDate!: string;

  @ApiProperty({ example: '2026-09-30' })
  compareEndDate!: string;

  @ApiProperty({ description: 'Net collected revenue in comparison period', example: 7424000 })
  compareNetCollectedRevenue!: number;

  @ApiProperty({ description: 'Valid served order count in comparison period', example: 16 })
  compareOrderCount!: number;

  @ApiPropertyOptional({ description: 'Revenue growth percentage vs comparison period. null when comparison period is zero.', nullable: true, example: 500.58 })
  revenueGrowthRatePct!: number | null;

  @ApiProperty({ enum: ['GROWTH', 'DECLINE', 'FLAT', 'NO_PREVIOUS_DATA'], example: 'GROWTH' })
  revenueComparisonStatus!: ComparisonStatus;

  @ApiPropertyOptional({ description: 'Order count growth percentage vs comparison period. null when comparison period is zero.', nullable: true, example: 450.0 })
  ordersGrowthRatePct!: number | null;

  @ApiProperty({ enum: ['GROWTH', 'DECLINE', 'FLAT', 'NO_PREVIOUS_DATA'], example: 'GROWTH' })
  ordersComparisonStatus!: ComparisonStatus;
}

export class RevenueTrendsPeriodDto {
  @ApiProperty({ example: '2026-10-01' })
  startDate!: string;

  @ApiProperty({ example: '2026-10-31' })
  endDate!: string;

  @ApiProperty({ example: 'Asia/Ho_Chi_Minh' })
  timezone!: string;

  @ApiProperty({ enum: ['day', 'week', 'month'], example: 'day' })
  interval!: string;

  @ApiProperty({ description: 'Total number of buckets generated (including zero-filled)', example: 31 })
  bucketCount!: number;
}

export class RevenueTrendsResponseDto {
  @ApiProperty({ type: RevenueTrendsPeriodDto })
  period!: RevenueTrendsPeriodDto;

  @ApiProperty({ type: [TrendsBucketDto] })
  data!: TrendsBucketDto[];

  @ApiProperty({ type: TrendsSummaryDto })
  summary!: TrendsSummaryDto;

  @ApiPropertyOptional({
    type: TrendsComparisonSummaryDto,
    description: 'Present only when compareStartDate and compareEndDate are provided',
  })
  comparison?: TrendsComparisonSummaryDto;
}
