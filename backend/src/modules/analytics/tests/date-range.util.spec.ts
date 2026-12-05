import { describe, expect, it } from 'vitest';
import {
  getVietnamCalendarDateString,
  isValidCalendarDate,
  parseDateRange,
  toVietnamWallClockDate,
  VIETNAM_TIMEZONE,
} from '../utils/date-range.util.js';

describe('Date Range Utility (Asia/Ho_Chi_Minh Operational Half-Open Intervals)', () => {
  describe('isValidCalendarDate', () => {
    it('should accept valid calendar dates', () => {
      expect(isValidCalendarDate('2026-10-01')).toBe(true);
      expect(isValidCalendarDate('2026-02-28')).toBe(true);
      expect(isValidCalendarDate('2024-02-29')).toBe(true); // Leap year
      expect(isValidCalendarDate('2026-12-31')).toBe(true);
    });

    it('should reject invalid calendar dates', () => {
      expect(isValidCalendarDate('2026-02-29')).toBe(false); // Non-leap year
      expect(isValidCalendarDate('2026-02-30')).toBe(false);
      expect(isValidCalendarDate('2026-04-31')).toBe(false);
      expect(isValidCalendarDate('2026-13-01')).toBe(false);
      expect(isValidCalendarDate('2026-00-10')).toBe(false);
      expect(isValidCalendarDate('not-a-date')).toBe(false);
      expect(isValidCalendarDate('2026/10/01')).toBe(false);
    });
  });

  describe('parseDateRange', () => {
    it('should parse October 2026 (31 days) matching local operational timestamp boundaries', () => {
      const range = parseDateRange('2026-10-01', '2026-10-31');

      expect(range.startDate).toBe('2026-10-01');
      expect(range.endDate).toBe('2026-10-31');
      expect(range.timezone).toBe('Asia/Ho_Chi_Minh');

      // created_at >= '2026-10-01 00:00:00.000' (no -7 hours subtraction)
      expect(range.startUtc.toISOString()).toBe('2026-10-01T00:00:00.000Z');

      // created_at < '2026-11-01 00:00:00.000' (includes full late-evening Oct 31 transactions up to 23:59:59)
      expect(range.endExclusiveUtc.toISOString()).toBe('2026-11-01T00:00:00.000Z');

      // Duration: 31 days
      expect(range.durationDays).toBe(31);

      // Preceding period is exactly 31 days back: 2026-08-31 to 2026-09-30
      expect(range.prevStartDate).toBe('2026-08-31');
      expect(range.prevEndDate).toBe('2026-09-30');
      expect(range.prevStartUtc.toISOString()).toBe('2026-08-31T00:00:00.000Z');
      expect(range.prevEndExclusiveUtc.toISOString()).toBe('2026-10-01T00:00:00.000Z');
    });

    it('should handle single-day range correctly (1 day)', () => {
      const range = parseDateRange('2026-10-15', '2026-10-15');

      expect(range.durationDays).toBe(1);
      expect(range.startUtc.toISOString()).toBe('2026-10-15T00:00:00.000Z');
      expect(range.endExclusiveUtc.toISOString()).toBe('2026-10-16T00:00:00.000Z');

      expect(range.prevStartDate).toBe('2026-10-14');
      expect(range.prevEndDate).toBe('2026-10-14');
      expect(range.prevStartUtc.toISOString()).toBe('2026-10-14T00:00:00.000Z');
      expect(range.prevEndExclusiveUtc.toISOString()).toBe('2026-10-15T00:00:00.000Z');
    });

    it('should reject unsupported timezone values', () => {
      expect(() =>
        parseDateRange('2026-10-01', '2026-10-31', 'UTC'),
      ).toThrow(/Unsupported timezone: "UTC"/);
      expect(() =>
        parseDateRange('2026-10-01', '2026-10-31', 'America/New_York'),
      ).toThrow(/Unsupported timezone: "America\/New_York"/);
    });

    it('should reject inverted dates (startDate > endDate)', () => {
      expect(() => parseDateRange('2026-11-01', '2026-10-31')).toThrow(
        /cannot be after endDate/,
      );
    });

    it('should reject invalid calendar dates', () => {
      expect(() => parseDateRange('2026-02-30', '2026-03-05')).toThrow(
        /Invalid startDate/,
      );
      expect(() => parseDateRange('2026-03-01', '2026-04-31')).toThrow(
        /Invalid endDate/,
      );
    });

    it('should reject date ranges exceeding maximum allowed span', () => {
      expect(() =>
        parseDateRange('2025-01-01', '2026-05-01', 'Asia/Ho_Chi_Minh', 366),
      ).toThrow(/exceeds maximum allowed limit of 366 days/);
    });
  });

  describe('Vietnam Wall-Clock Helpers (toVietnamWallClockDate / getVietnamCalendarDateString)', () => {
    it('exports canonical Asia/Ho_Chi_Minh timezone identifier', () => {
      expect(VIETNAM_TIMEZONE).toBe('Asia/Ho_Chi_Minh');
    });

    it('converts UTC instant across Vietnam midnight (17:00 UTC = 00:00 next day in VN)', () => {
      const beforeVnMidnight = new Date('2026-10-01T16:59:59.999Z');
      const atVnMidnight = new Date('2026-10-01T17:00:00.000Z');

      expect(getVietnamCalendarDateString(beforeVnMidnight)).toBe('2026-10-01');
      expect(getVietnamCalendarDateString(atVnMidnight)).toBe('2026-10-02');
      expect(toVietnamWallClockDate(atVnMidnight).toISOString()).toBe('2026-10-02T00:00:00.000Z');
    });

    it('treats UTC midnight transition deterministically for Vietnam day assignment', () => {
      const justBeforeUtcMidnight = new Date('2026-10-01T23:59:59.000Z');
      // 23:59:59Z is 06:59:59+07:00 on 2026-10-02 in Asia/Ho_Chi_Minh
      expect(getVietnamCalendarDateString(justBeforeUtcMidnight)).toBe('2026-10-02');
      expect(toVietnamWallClockDate(justBeforeUtcMidnight).toISOString()).toBe(
        '2026-10-02T06:59:59.000Z',
      );
    });
  });
});
