import { BadRequestException } from '@nestjs/common';

export const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh';
export const VIETNAM_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface ParsedDateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  timezone: string; // 'Asia/Ho_Chi_Minh'
  startUtc: Date; // Inclusive start boundary [startDate 00:00:00)
  endExclusiveUtc: Date; // Exclusive end boundary [(endDate + 1 day) 00:00:00)
  durationDays: number; // Inclusive calendar duration in days
  prevStartDate: string; // Preceding comparison period start (YYYY-MM-DD)
  prevEndDate: string; // Preceding comparison period end (YYYY-MM-DD)
  prevStartUtc: Date; // Preceding period start boundary
  prevEndExclusiveUtc: Date; // Preceding period exclusive end boundary
}

/**
 * Converts a real UTC instant into a wall-clock Date whose UTC fields (getUTC*)
 * represent local Asia/Ho_Chi_Minh (UTC+7) calendar date and time.
 *
 * Canonical ROMS Operational Timestamp Convention:
 * - Existing PostgreSQL operational/analytics columns are `TIMESTAMP WITHOUT TIME ZONE`.
 * - `@prisma/adapter-pg` reads and writes `TIMESTAMP WITHOUT TIME ZONE` using UTC Date components
 *   without shifting by the host OS timezone.
 * - Historical seeded records encode Asia/Ho_Chi_Minh local wall-clock time directly in those columns.
 * - Therefore, new operational timestamps written via Prisma and analytics boundaries in this module
 *   share the Asia/Ho_Chi_Minh wall-clock-in-UTC-fields convention so historical records are preserved
 *   without shifting or destructive migration.
 */
export function toVietnamWallClockDate(instant: Date = new Date()): Date {
  return new Date(instant.getTime() + VIETNAM_UTC_OFFSET_MS);
}

/**
 * Formats a real UTC instant as a YYYY-MM-DD calendar date string in Asia/Ho_Chi_Minh (UTC+7),
 * independent of the host OS timezone.
 */
export function getVietnamCalendarDateString(instant: Date = new Date()): string {
  return formatDateIso(toVietnamWallClockDate(instant));
}

/**
 * Validates that a string is a real calendar date in YYYY-MM-DD format.
 * Rejects invalid dates such as '2026-02-30' or '2026-04-31'.
 */
export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  // Use UTC to verify round-trip integrity
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

/**
 * Parses and converts calendar date inputs into half-open query boundaries [startUtc, endExclusiveUtc)
 * for PostgreSQL `timestamp without time zone` columns representing local Vietnam operational time (Asia/Ho_Chi_Minh).
 *
 * Rules:
 * - Timezone must be 'Asia/Ho_Chi_Minh'. Any other timezone throws BadRequestException.
 * - Operational timestamps in PostgreSQL are stored as timestamp without time zone in local Vietnam time (00:00:00 to 23:59:59).
 * - Therefore, the database comparison boundaries are created at local midnight without subtracting 7 hours:
 *   startDate at 00:00:00.000 (inclusive) -> created_at >= 'YYYY-MM-DD 00:00:00'
 *   endDate extends to (endDate + 1 day) at 00:00:00.000 (exclusive) -> created_at < '(endDate + 1 day) 00:00:00'
 * - Computes preceding comparison period with identical calendar day duration.
 */
export function parseDateRange(
  startDate: string,
  endDate: string,
  timezone: string = VIETNAM_TIMEZONE,
  maxSpanDays: number = 366,
): ParsedDateRange {
  if (timezone !== VIETNAM_TIMEZONE) {
    throw new BadRequestException(
      `Unsupported timezone: "${timezone}". Only "${VIETNAM_TIMEZONE}" is supported.`,
    );
  }

  if (!isValidCalendarDate(startDate)) {
    throw new BadRequestException(
      `Invalid startDate: "${startDate}". Must be a valid calendar date in YYYY-MM-DD format.`,
    );
  }

  if (!isValidCalendarDate(endDate)) {
    throw new BadRequestException(
      `Invalid endDate: "${endDate}". Must be a valid calendar date in YYYY-MM-DD format.`,
    );
  }

  if (startDate > endDate) {
    throw new BadRequestException(
      `startDate "${startDate}" cannot be after endDate "${endDate}".`,
    );
  }

  const [startY, startM, startD] = startDate.split('-').map(Number);
  const [endY, endM, endD] = endDate.split('-').map(Number);

  // Inclusive start boundary at 00:00:00.000 matching PostgreSQL timestamp without time zone
  const startUtc = new Date(Date.UTC(startY, startM - 1, startD, 0, 0, 0, 0));

  // Compute (endDate + 1 day) at 00:00:00.000
  const nextDay = new Date(Date.UTC(endY, endM - 1, endD + 1, 0, 0, 0, 0));
  const endExclusiveUtc = nextDay;

  // Calculate duration in calendar days (inclusive of startDate and endDate)
  const durationMs = endExclusiveUtc.getTime() - startUtc.getTime();
  const durationDays = Math.round(durationMs / (24 * 60 * 60 * 1000));

  if (durationDays > maxSpanDays) {
    throw new BadRequestException(
      `Date range span of ${durationDays} days exceeds maximum allowed limit of ${maxSpanDays} days.`,
    );
  }

  // Preceding comparison period has identical duration (durationDays), ending right where startUtc begins
  const prevEndExclusiveUtc = new Date(startUtc.getTime());
  const prevStartUtc = new Date(startUtc.getTime() - durationDays * 24 * 60 * 60 * 1000);

  // Derive calendar date strings for previous period
  const prevStartDateObj = prevStartUtc;
  const prevEndDateObj = new Date(startUtc.getTime() - 24 * 60 * 60 * 1000);

  const prevStartDate = formatDateIso(prevStartDateObj);
  const prevEndDate = formatDateIso(prevEndDateObj);

  return {
    startDate,
    endDate,
    timezone,
    startUtc,
    endExclusiveUtc,
    durationDays,
    prevStartDate,
    prevEndDate,
    prevStartUtc,
    prevEndExclusiveUtc,
  };
}

export function rangeWithLatestActivity(
  range: ParsedDateRange,
  latest: Date | undefined,
): ParsedDateRange {
  if (!latest || latest >= range.startUtc) return range;

  // Operational timestamps already encode the Vietnam calendar in their UTC fields.
  const start = new Date(latest);
  start.setUTCDate(start.getUTCDate() - range.durationDays + 1);
  return parseDateRange(formatDateIso(start), formatDateIso(latest), range.timezone);
}

function formatDateIso(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
