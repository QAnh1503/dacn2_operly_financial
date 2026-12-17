import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';
import { DateRangeQueryDto, IsChronologicalDateRange } from './date-range-query.dto.js';

export type TrendInterval = 'day' | 'week' | 'month';

export class RevenueTrendsQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({
    description:
      'Time-series bucketing interval. "day" produces one bucket per calendar day, "week" per ISO calendar week (Mon–Sun), "month" per calendar month.',
    enum: ['day', 'week', 'month'],
    default: 'day',
    example: 'day',
  })
  @IsOptional()
  @IsEnum(['day', 'week', 'month'], {
    message: 'interval must be one of: day, week, month',
  })
  interval?: TrendInterval = 'day';

  // --- Optional comparison period ---
  @ApiPropertyOptional({
    description:
      'Inclusive start date of the custom comparison period (YYYY-MM-DD). Must be supplied together with compareEndDate.',
    example: '2026-09-01',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'compareStartDate must be formatted as YYYY-MM-DD',
  })
  compareStartDate?: string;

  @ApiPropertyOptional({
    description:
      'Inclusive end date of the custom comparison period (YYYY-MM-DD). Must be supplied together with compareStartDate.',
    example: '2026-09-30',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'compareEndDate must be formatted as YYYY-MM-DD',
  })
  @ValidateIf((o) => o.compareStartDate !== undefined || o.compareEndDate !== undefined)
  @IsChronologicalDateRange(
    {
      message:
        'compareStartDate cannot be after compareEndDate, and both must be valid YYYY-MM-DD calendar dates',
    },
    'compareStartDate',
    'compareEndDate',
  )
  compareEndDate?: string;
}
