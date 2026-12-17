import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type DishCostingStatus = 'COMPLETE' | 'MISSING_BOM' | 'MISSING_LPP' | 'PARTIAL_PRICING';

export class DishProfitPeriodDto {
  @ApiProperty({ example: '2026-10-01' })
  startDate!: string;

  @ApiProperty({ example: '2026-10-31' })
  endDate!: string;

  @ApiProperty({ example: 'Asia/Ho_Chi_Minh' })
  timezone!: string;
}

export class DishProfitItemDto {
  @ApiProperty({ description: 'Menu item UUID', example: '550e8400-e29b-41d4-a716-446655440000' })
  menuItemId!: string;

  @ApiProperty({ description: 'Dish name', example: 'Special Traditional Beef Pho (Pho Bo Dac Biet)' })
  dishName!: string;

  @ApiPropertyOptional({ description: 'Category UUID', example: '550e8400-e29b-41d4-a716-446655440001', nullable: true })
  categoryId!: string | null;

  @ApiPropertyOptional({ description: 'Category name', example: 'Main Courses', nullable: true })
  categoryName!: string | null;

  @ApiProperty({ description: 'Active menu selling price in VND', example: 110000 })
  sellingPrice!: number;

  @ApiProperty({ description: 'Total valid served units sold in period', example: 115 })
  unitsSold!: number;

  @ApiProperty({ description: 'Gross dish revenue (unitsSold × unitPrice) in VND', example: 12650000 })
  dishRevenue!: number;

  @ApiProperty({
    description:
      'Estimated unit BOM cost of goods sold based on latest purchase prices (LPP) in VND. ' +
      'Set to 0 when costingStatus is not COMPLETE so partial/missing costs are never mixed with complete costing.',
    example: 38300,
  })
  estimatedUnitBomCogs!: number;

  @ApiProperty({
    description: 'Estimated total BOM cost of goods sold for all units sold in period (unitsSold × unitBomCogs) in VND',
    example: 4404500,
  })
  estimatedTotalBomCogs!: number;

  @ApiProperty({
    description: 'Estimated gross profit (dishRevenue - estimatedTotalBomCogs) in VND',
    example: 8245500,
  })
  estimatedGrossProfit!: number;

  @ApiProperty({
    description:
      'Realized gross profit margin percentage for sold complete-cost dishes (0 when unsold or incomplete costing).',
    example: 65.18,
  })
  estimatedGrossProfitMargin!: number;

  @ApiPropertyOptional({
    description:
      'Realized period gross profit margin percentage when costingStatus is COMPLETE and dishRevenue > 0; null when unsold or incomplete costing.',
    example: 65.18,
    nullable: true,
  })
  realizedGrossProfitMargin!: number | null;

  @ApiPropertyOptional({
    description:
      'Theoretical unit margin percentage ((sellingPrice - estimatedUnitBomCogs) / sellingPrice × 100) when costingStatus is COMPLETE and sellingPrice > 0; null otherwise.',
    example: 65.18,
    nullable: true,
  })
  theoreticalUnitMarginPct!: number | null;

  @ApiProperty({
    description: 'Costing status indicator based on recipe BOM and ingredient LPP availability',
    enum: ['COMPLETE', 'MISSING_BOM', 'MISSING_LPP', 'PARTIAL_PRICING'],
    example: 'COMPLETE',
  })
  costingStatus!: DishCostingStatus;

  @ApiProperty({ description: 'Number of active ingredients in the recipe BOM', example: 3 })
  ingredientCount!: number;

  @ApiProperty({
    description: 'List of ingredient names lacking purchase receipt prices, if any',
    example: [],
    type: [String],
  })
  missingIngredients!: string[];
}

export class DishProfitabilitySummaryDto {
  @ApiProperty({ description: 'Total valid served items across all included dishes in period', example: 661 })
  totalValidServedQuantity!: number;

  @ApiProperty({ description: 'Total dish sales revenue across all included dishes in VND', example: 47130000 })
  totalDishRevenue!: number;

  @ApiProperty({ description: 'Estimated total BOM food cost across all included dishes in VND', example: 13795080 })
  estimatedTotalBomCogs!: number;

  @ApiProperty({ description: 'Estimated total gross profit across all included dishes in VND', example: 33334920 })
  estimatedGrossProfit!: number;

  @ApiProperty({ description: 'Estimated overall portfolio gross profit margin percentage', example: 70.73 })
  estimatedGrossProfitMargin!: number;

  @ApiProperty({ description: 'Count of dishes with complete BOM and purchase pricing included in summary', example: 11 })
  dishesIncludedCount!: number;

  @ApiProperty({ description: 'Count of dishes excluded from summary due to missing BOM or missing ingredient LPP', example: 0 })
  dishesExcludedCount!: number;
}

export class DishProfitabilityMetadataDto {
  @ApiProperty({ description: 'Costing methodology employed', example: 'BOM_BASED' })
  costingMethod!: string;

  @ApiProperty({ description: 'Inventory pricing valuation rule', example: 'LATEST_PURCHASE_PRICE' })
  ingredientPricingMethod!: string;

  @ApiProperty({ description: 'Calculation execution timestamp in ISO 8601', example: '2026-11-28T23:45:00.000Z' })
  calculatedAt!: string;

  @ApiProperty({
    description: 'Explicit statement of estimation boundary and discount non-allocation',
    example:
      'COGS is estimated using the latest available ingredient purchase prices. It does not represent historical purchase costs at the time of sale. Item gross revenue is pre-discount as promotional discounts apply at the bill/dining-session level.',
  })
  calculationNote!: string;

  @ApiProperty({ type: DishProfitPeriodDto })
  period!: DishProfitPeriodDto;
}

export class DishProfitabilityResponseDto {
  @ApiProperty({ type: DishProfitabilityMetadataDto })
  metadata!: DishProfitabilityMetadataDto;

  @ApiProperty({ type: DishProfitabilitySummaryDto })
  summary!: DishProfitabilitySummaryDto;

  @ApiProperty({ type: [DishProfitItemDto] })
  dishes!: DishProfitItemDto[];
}
