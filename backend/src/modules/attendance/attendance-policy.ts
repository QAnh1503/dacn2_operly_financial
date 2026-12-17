import { UnprocessableEntityException } from '@nestjs/common';

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function allowsOutOfShiftCheckIn(): boolean {
  return (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') &&
    process.env.ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN?.trim() === 'true';
}

/** assignedDate is a calendar date; shift HH:mm values use restaurant time (UTC+7). */
export function shiftWindow(assignedDate: Date, startTime: string, endTime: string) {
  const minutes = (value: string) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      throw new UnprocessableEntityException('Shift times must use valid HH:mm values');
    }
    const [hours, mins] = value.split(':').map(Number);
    return hours * 60 + mins;
  };
  if (!Number.isFinite(assignedDate.getTime())) throw new UnprocessableEntityException('Invalid shift date');
  const day = Date.UTC(assignedDate.getUTCFullYear(), assignedDate.getUTCMonth(), assignedDate.getUTCDate());
  const startMinutes = minutes(startTime);
  const endMinutes = minutes(endTime);
  if (startMinutes === endMinutes) throw new UnprocessableEntityException('Shift start and end must differ');
  const start = day + startMinutes * 60_000 - VIETNAM_OFFSET_MS;
  const end = day + endMinutes * 60_000 - VIETNAM_OFFSET_MS + (endMinutes < startMinutes ? DAY_MS : 0);
  return { start: new Date(start), end: new Date(end), earliestCheckIn: new Date(start - 30 * 60_000) };
}
