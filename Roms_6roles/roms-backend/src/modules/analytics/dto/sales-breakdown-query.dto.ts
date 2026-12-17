import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { DateRangeQueryDto } from './date-range-query.dto.js';

export class SalesBreakdownQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({
    description:
      'Maximum number of dishes to return in topSellers and bottomSellers lists. ' +
      'Must be between 1 and 100. Defaults to 10.',
    example: 10,
    minimum: 1,
    maximum: 100,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer' })
  @Min(1, { message: 'limit must be at least 1' })
  @Max(100, { message: 'limit must not exceed 100' })
  limit?: number = 10;

  @ApiPropertyOptional({
    description:
      'Filter dish sales to a specific category UUID. When omitted all categories are included.',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4', { message: 'categoryId must be a valid UUID v4' })
  categoryId?: string;
}
