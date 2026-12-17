import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { HistoricalReportQueryDto } from './date-range-query.dto.js';

export type DishProfitSortBy = 'grossProfit' | 'dishRevenue' | 'marginPct' | 'unitsSold' | 'name';
export type SortOrder = 'asc' | 'desc';

export class DishProfitabilityQueryDto extends HistoricalReportQueryDto {
  @ApiPropertyOptional({
    description: 'Filter dishes to a specific category UUID. When omitted, all categories are included.',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4', { message: 'categoryId must be a valid UUID v4' })
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Maximum number of dishes to return. Must be between 1 and 100. Defaults to 50.',
    example: 50,
    minimum: 1,
    maximum: 100,
    default: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer' })
  @Min(1, { message: 'limit must be at least 1' })
  @Max(100, { message: 'limit must not exceed 100' })
  limit?: number = 50;

  @ApiPropertyOptional({
    description: 'Zero-based pagination offset for returned dishes. Defaults to 0.',
    example: 0,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'offset must be an integer' })
  @Min(0, { message: 'offset must be at least 0' })
  offset?: number = 0;

  @ApiPropertyOptional({
    description: 'Sort field for the returned dish profitability list.',
    enum: ['grossProfit', 'dishRevenue', 'marginPct', 'unitsSold', 'name'],
    default: 'grossProfit',
    example: 'grossProfit',
  })
  @IsOptional()
  @IsEnum(['grossProfit', 'dishRevenue', 'marginPct', 'unitsSold', 'name'], {
    message: 'sortBy must be one of: grossProfit, dishRevenue, marginPct, unitsSold, name',
  })
  sortBy?: DishProfitSortBy = 'grossProfit';

  @ApiPropertyOptional({
    description: 'Sort direction.',
    enum: ['asc', 'desc'],
    default: 'desc',
    example: 'desc',
  })
  @IsOptional()
  @IsEnum(['asc', 'desc'], {
    message: 'sortOrder must be either asc or desc',
  })
  sortOrder?: SortOrder = 'desc';
}
