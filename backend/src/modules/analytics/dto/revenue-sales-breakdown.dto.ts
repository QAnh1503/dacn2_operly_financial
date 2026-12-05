import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ----------------------------------------------------------------
// A. Dish Sales Performance DTOs
// ----------------------------------------------------------------

export class DishSalesItemDto {
  @ApiProperty({ description: 'Menu item UUID', example: '550e8400-e29b-41d4-a716-446655440000' })
  menuItemId!: string;

  @ApiProperty({ description: 'Menu item name', example: 'Nem Ran' })
  dishName!: string;

  @ApiPropertyOptional({ description: 'Category UUID', example: '550e8400-e29b-41d4-a716-446655440001', nullable: true })
  categoryId!: string | null;

  @ApiPropertyOptional({ description: 'Category name', example: 'Khai vi', nullable: true })
  categoryName!: string | null;

  @ApiProperty({ description: 'Total units sold (served quantity from SERVED items in eligible orders)', example: 24 })
  quantitySold!: number;

  @ApiProperty({
    description:
      'Gross revenue from this dish: sum(quantity * unitPrice) for SERVED items in SERVED/COMPLETED orders. This is the gross menu price before any bill-level discount allocation.',
    example: 1200000,
  })
  grossRevenue!: number;

  @ApiProperty({
    description:
      'Revenue contribution as a percentage of total eligible dish gross revenue (0.00–100.00). ' +
      'Denominator: sum of grossRevenue across all dishes in this response.',
    example: 15.42,
  })
  revenueSharePct!: number;

  @ApiProperty({ description: 'Rank by quantitySold descending. 1 = best seller.', example: 1 })
  rank!: number;
}

export class DishSalesPerformanceDto {
  @ApiProperty({ description: 'Top N dishes ranked by quantity sold (highest first)', type: [DishSalesItemDto] })
  topSellers!: DishSalesItemDto[];

  @ApiProperty({ description: 'Bottom N dishes ranked by quantity sold (lowest first)', type: [DishSalesItemDto] })
  bottomSellers!: DishSalesItemDto[];

  @ApiProperty({ description: 'Total gross revenue across all eligible dishes in the period', example: 47130000 })
  totalEligibleGrossRevenue!: number;

  @ApiProperty({ description: 'Total units sold across all eligible dishes', example: 320 })
  totalUnitsSold!: number;

  @ApiProperty({ description: 'Count of distinct eligible menu items with at least one SERVED item in this period', example: 11 })
  distinctDishCount!: number;

  @ApiProperty({
    description:
      'NOTE: Gross revenue figures represent pre-discount item prices (quantity × unitPrice at order time). ' +
      'Bill-level discount allocation to individual dishes is not supported by the current schema topology ' +
      'because bills reference dining sessions, not individual orders or items. ' +
      'Revenue share percentages are computed against the eligible item gross revenue population only.',
  })
  calculationNote!: string;
}

// ----------------------------------------------------------------
// B. Category Revenue Distribution DTOs
// ----------------------------------------------------------------

export class CategoryRevenueItemDto {
  @ApiPropertyOptional({ description: 'Category UUID. null for items whose menuItem.categoryId is not found.', nullable: true })
  categoryId!: string | null;

  @ApiProperty({ description: 'Category name. "Uncategorized" when categoryId cannot be resolved.', example: 'Mon chinh' })
  categoryName!: string;

  @ApiProperty({ description: 'Total units sold across all dishes in this category', example: 80 })
  quantitySold!: number;

  @ApiProperty({ description: 'Gross revenue from all dishes in this category', example: 18000000 })
  grossRevenue!: number;

  @ApiProperty({
    description: 'Revenue contribution as a percentage of total eligible dish gross revenue (same denominator as dish-level). 0.00–100.00.',
    example: 38.19,
  })
  revenueSharePct!: number;
}

export class CategoryRevenueBreakdownDto {
  @ApiProperty({ type: [CategoryRevenueItemDto] })
  categories!: CategoryRevenueItemDto[];

  @ApiProperty({ description: 'Total gross revenue used as the denominator for all revenueSharePct calculations', example: 47130000 })
  totalEligibleGrossRevenue!: number;
}

// ----------------------------------------------------------------
// C. Payment Method Distribution DTOs
// ----------------------------------------------------------------

export class PaymentMethodItemDto {
  @ApiProperty({
    description: 'Payment method enum value as stored in the database',
    enum: ['CASH', 'BANK_TRANSFER', 'VNPAY', 'MOMO'],
    example: 'CASH',
  })
  paymentMethod!: string;

  @ApiProperty({ description: 'Count of SUCCESS + REFUNDED payment transactions for this method', example: 50 })
  transactionCount!: number;

  @ApiProperty({
    description:
      'Gross amount collected via this method: sum(amountPaid - changeAmount) across SUCCESS + REFUNDED payments.',
    example: 20000000,
  })
  amountCollected!: number;

  @ApiProperty({
    description: 'Total change amount returned to customers via this method',
    example: 300000,
  })
  changeAmountTotal!: number;

  @ApiProperty({
    description:
      'Total refunds issued against payments using this method (from refunds linked to these payments via refund.paymentId).',
    example: 500000,
  })
  refundAmount!: number;

  @ApiProperty({
    description: 'Net collected revenue for this method: amountCollected - refundAmount.',
    example: 19500000,
  })
  netCollected!: number;

  @ApiProperty({
    description:
      'Percentage of this method\'s netCollected vs total netCollected across all methods. ' +
      'Returns 0 when total net collected revenue is zero.',
    example: 42.17,
  })
  netCollectedSharePct!: number;
}

export class PaymentMethodBreakdownDto {
  @ApiProperty({ type: [PaymentMethodItemDto] })
  methods!: PaymentMethodItemDto[];

  @ApiProperty({ description: 'Total gross collected across all methods (amountPaid - changeAmount)', example: 45702000 })
  totalAmountCollected!: number;

  @ApiProperty({ description: 'Total refunds issued in period', example: 1115000 })
  totalRefundsIssued!: number;

  @ApiProperty({ description: 'Total net collected revenue (totalAmountCollected - totalRefundsIssued)', example: 44587000 })
  totalNetCollected!: number;
}

// ----------------------------------------------------------------
// D. Top-level Sales Breakdown Response DTO
// ----------------------------------------------------------------

export class SalesBreakdownPeriodDto {
  @ApiProperty({ example: '2026-10-01' })
  startDate!: string;

  @ApiProperty({ example: '2026-10-31' })
  endDate!: string;

  @ApiProperty({ example: 'Asia/Ho_Chi_Minh' })
  timezone!: string;
}

export class RevenueSalesBreakdownResponseDto {
  @ApiProperty({ type: SalesBreakdownPeriodDto })
  period!: SalesBreakdownPeriodDto;

  @ApiProperty({ type: DishSalesPerformanceDto })
  dishSales!: DishSalesPerformanceDto;

  @ApiProperty({ type: CategoryRevenueBreakdownDto })
  categoryBreakdown!: CategoryRevenueBreakdownDto;

  @ApiProperty({ type: PaymentMethodBreakdownDto })
  paymentMethods!: PaymentMethodBreakdownDto;
}
