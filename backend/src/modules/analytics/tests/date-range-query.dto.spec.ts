import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { DateRangeQueryDto } from '../dto/date-range-query.dto.js';
import { RevenueTrendsQueryDto } from '../dto/revenue-trends-query.dto.js';

describe('DateRangeQueryDto Validation', () => {
  it('should pass validation for valid calendar date range with default timezone', async () => {
    const dto = new DateRangeQueryDto();
    dto.startDate = '2026-10-01';
    dto.endDate = '2026-10-31';

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
    expect(dto.timezone).toBe('Asia/Ho_Chi_Minh');
  });

  it('should pass validation when timezone is explicitly set to Asia/Ho_Chi_Minh', async () => {
    const dto = new DateRangeQueryDto();
    dto.startDate = '2026-10-01';
    dto.endDate = '2026-10-31';
    dto.timezone = 'Asia/Ho_Chi_Minh';

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should reject unsupported timezone values with validation error', async () => {
    const dto = new DateRangeQueryDto();
    dto.startDate = '2026-10-01';
    dto.endDate = '2026-10-31';
    dto.timezone = 'America/New_York';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    const messages = errors.flatMap((e) => Object.values(e.constraints || {}));
    expect(
      messages.some((m) => m.includes('Only timezone "Asia/Ho_Chi_Minh" is supported')),
    ).toBe(true);
  });

  it('should fail validation when startDate is after endDate', async () => {
    const dto = new DateRangeQueryDto();
    dto.startDate = '2026-11-01';
    dto.endDate = '2026-10-31';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    const messages = errors.flatMap((e) => Object.values(e.constraints || {}));
    expect(messages.some((m) => m.includes('cannot be after endDate'))).toBe(true);
  });

  it('should fail validation when startDate is an impossible calendar date', async () => {
    const dto = new DateRangeQueryDto();
    dto.startDate = '2026-02-30';
    dto.endDate = '2026-03-10';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should fail validation when date format does not match YYYY-MM-DD', async () => {
    const dto = new DateRangeQueryDto();
    dto.startDate = '01-10-2026';
    dto.endDate = '31-10-2026';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should fail validation when required fields are missing', async () => {
    const dto = new DateRangeQueryDto();

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });

  it('should reject RevenueTrendsQueryDto when compareStartDate is after compareEndDate', async () => {
    const dto = new RevenueTrendsQueryDto();
    dto.startDate = '2026-10-01';
    dto.endDate = '2026-10-31';
    dto.compareStartDate = '2026-09-30';
    dto.compareEndDate = '2026-09-01';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    const messages = errors.flatMap((e) => Object.values(e.constraints || {}));
    expect(messages.some((m) => m.includes('compareStartDate cannot be after compareEndDate'))).toBe(true);
  });

  it('should accept RevenueTrendsQueryDto with valid chronological comparison range', async () => {
    const dto = new RevenueTrendsQueryDto();
    dto.startDate = '2026-10-01';
    dto.endDate = '2026-10-31';
    dto.compareStartDate = '2026-09-01';
    dto.compareEndDate = '2026-09-30';

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });
});
