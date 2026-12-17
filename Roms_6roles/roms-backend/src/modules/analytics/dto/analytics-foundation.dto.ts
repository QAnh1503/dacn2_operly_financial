import { ApiProperty } from '@nestjs/swagger';

export class AnalyticsFoundationResponseDto {
  @ApiProperty({ example: 'ok' })
  status!: string;

  @ApiProperty({ example: 'Analytics foundation and date-range parsing initialized successfully' })
  message!: string;

  @ApiProperty({
    example: {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
      startUtc: '2026-09-30T17:00:00.000Z',
      endExclusiveUtc: '2026-10-31T17:00:00.000Z',
      durationDays: 31,
      prevStartDate: '2026-08-31',
      prevEndDate: '2026-09-30',
      prevStartUtc: '2026-08-30T17:00:00.000Z',
      prevEndExclusiveUtc: '2026-09-30T17:00:00.000Z',
    },
  })
  parsedRange!: {
    startDate: string;
    endDate: string;
    timezone: string;
    startUtc: string;
    endExclusiveUtc: string;
    durationDays: number;
    prevStartDate: string;
    prevEndDate: string;
    prevStartUtc: string;
    prevEndExclusiveUtc: string;
  };
}
