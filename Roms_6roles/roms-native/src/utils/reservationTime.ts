export interface OperatingHoursBounds {
  openMinutes: number
  closeMinutes: number
  stepMinutes: number
}

export const DEFAULT_OPERATING_HOURS: OperatingHoursBounds = {
  openMinutes: 8 * 60,
  closeMinutes: 22 * 60,
  stepMinutes: 15,
}

export type TimeValidationCode =
  | 'VALID'
  | 'INVALID_FORMAT'
  | 'OUTSIDE_HOURS'
  | 'INVALID_STEP'
  | 'PAST_TIME'
  | 'NO_SLOTS_TODAY'

export interface TimeValidationResult {
  isValid: boolean
  code: TimeValidationCode
  minutes: number | null
  normalizedTime: string | null
  minMinutes: number
  maxMinutes: number
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

export function timeToMinutes(timeStr: string): number {
  const [hours, mins] = timeStr.split(':').map(Number)
  return (hours || 0) * 60 + (mins || 0)
}

export function isValidTimeFormat(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim())
}

export function getEffectiveTimeBounds(
  selectedDate: { year: number; monthIndex: number; day: number },
  now: Date = new Date(),
  hours: OperatingHoursBounds = DEFAULT_OPERATING_HOURS,
): { minMinutes: number; maxMinutes: number; isToday: boolean; hasSlots: boolean } {
  const isToday =
    selectedDate.year === now.getFullYear() &&
    selectedDate.monthIndex === now.getMonth() &&
    selectedDate.day === now.getDate()

  const step = Math.max(1, hours.stepMinutes)
  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  const nextFutureSlot = Math.floor(currentMinutes / step) * step + step
  const minMinutes = isToday ? Math.max(hours.openMinutes, nextFutureSlot) : hours.openMinutes
  const maxMinutes = hours.closeMinutes

  return {
    minMinutes,
    maxMinutes,
    isToday,
    hasSlots: minMinutes <= maxMinutes,
  }
}

export function validateReservationTimeInput(
  input: string,
  selectedDate: { year: number; monthIndex: number; day: number },
  now: Date = new Date(),
  hours: OperatingHoursBounds = DEFAULT_OPERATING_HOURS,
): TimeValidationResult {
  const bounds = getEffectiveTimeBounds(selectedDate, now, hours)

  if (!bounds.hasSlots) {
    return {
      isValid: false,
      code: 'NO_SLOTS_TODAY',
      minutes: null,
      normalizedTime: null,
      minMinutes: bounds.minMinutes,
      maxMinutes: bounds.maxMinutes,
    }
  }

  const trimmed = input.trim()
  if (!isValidTimeFormat(trimmed)) {
    return {
      isValid: false,
      code: 'INVALID_FORMAT',
      minutes: null,
      normalizedTime: null,
      minMinutes: bounds.minMinutes,
      maxMinutes: bounds.maxMinutes,
    }
  }

  const mins = timeToMinutes(trimmed)
  if (mins < hours.openMinutes || mins > hours.closeMinutes) {
    return {
      isValid: false,
      code: 'OUTSIDE_HOURS',
      minutes: null,
      normalizedTime: null,
      minMinutes: bounds.minMinutes,
      maxMinutes: bounds.maxMinutes,
    }
  }

  if (mins % Math.max(1, hours.stepMinutes) !== 0) {
    return {
      isValid: false,
      code: 'INVALID_STEP',
      minutes: null,
      normalizedTime: null,
      minMinutes: bounds.minMinutes,
      maxMinutes: bounds.maxMinutes,
    }
  }

  if (bounds.isToday && mins < bounds.minMinutes) {
    return {
      isValid: false,
      code: 'PAST_TIME',
      minutes: null,
      normalizedTime: null,
      minMinutes: bounds.minMinutes,
      maxMinutes: bounds.maxMinutes,
    }
  }

  return {
    isValid: true,
    code: 'VALID',
    minutes: mins,
    normalizedTime: minutesToTime(mins),
    minMinutes: bounds.minMinutes,
    maxMinutes: bounds.maxMinutes,
  }
}

export function getDefaultReservationTime(
  selectedDate: { year: number; monthIndex: number; day: number },
  preferredTime?: string,
  now: Date = new Date(),
  hours: OperatingHoursBounds = DEFAULT_OPERATING_HOURS,
): string {
  if (preferredTime) {
    const checked = validateReservationTimeInput(preferredTime, selectedDate, now, hours)
    if (checked.isValid && checked.normalizedTime) {
      return checked.normalizedTime
    }
  }

  const bounds = getEffectiveTimeBounds(selectedDate, now, hours)
  if (!bounds.hasSlots) {
    return minutesToTime(hours.openMinutes)
  }

  const noon = 12 * 60
  if (noon >= bounds.minMinutes && noon <= bounds.maxMinutes) {
    return minutesToTime(noon)
  }
  return minutesToTime(bounds.minMinutes)
}
