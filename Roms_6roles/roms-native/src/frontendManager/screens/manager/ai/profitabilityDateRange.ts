export type HistoricalPreset = 'today' | '7d' | '30d' | 'custom'

export const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh'
export const VIETNAM_UTC_OFFSET_MS = 7 * 60 * 60 * 1000
export const MAX_PROFITABILITY_RANGE_DAYS = 366
const DAY_MS = 86_400_000

/**
 * Parses a strict YYYY-MM-DD calendar date into a UTC-midnight Date without browser timezone shifts.
 */
export function parseCalendarDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}

export function formatCalendarDate(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(
    date.getUTCDate(),
  ).padStart(2, '0')}`
}

/**
 * Returns the current calendar date in Asia/Ho_Chi_Minh (UTC+7) deterministically across browser timezones.
 */
export function getVietnamTodayIso(now: Date = new Date()): string {
  const vnWallClock = new Date(now.getTime() + VIETNAM_UTC_OFFSET_MS)
  return formatCalendarDate(vnWallClock)
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const parsed = parseCalendarDate(isoDate)
  if (!parsed) return isoDate
  const shifted = new Date(parsed.getTime())
  shifted.setUTCDate(shifted.getUTCDate() + deltaDays)
  return formatCalendarDate(shifted)
}

export function getHistoricalPresetRange(
  preset: Exclude<HistoricalPreset, 'custom'>,
  now: Date = new Date(),
): { startDate: string; endDate: string } {
  const endDate = getVietnamTodayIso(now)
  const lookbackDays = preset === 'today' ? 0 : preset === '7d' ? 6 : 29
  return {
    startDate: shiftIsoDate(endDate, -lookbackDays),
    endDate,
  }
}

export function clampHistoricalDateRange(
  startRaw: string,
  endRaw: string,
  edited: 'start' | 'end',
  maxSpanDays: number = MAX_PROFITABILITY_RANGE_DAYS,
): {
  startDate: string
  endDate: string
  validStartDate: string
  validEndDate: string
  wasClamped: boolean
} {
  const fallbackEnd = getVietnamTodayIso()
  const fallbackStart = shiftIsoDate(fallbackEnd, -29)
  const parsedStart = parseCalendarDate(startRaw)
  const parsedEnd = parseCalendarDate(endRaw)

  if (edited === 'start' && !parsedStart) {
    const safeStart = fallbackStart
    const safeEnd = parsedEnd && parsedEnd >= parseCalendarDate(safeStart)! ? endRaw : safeStart
    return {
      startDate: startRaw,
      endDate: endRaw,
      validStartDate: safeStart,
      validEndDate: safeEnd,
      wasClamped: false,
    }
  }

  if (edited === 'end' && !parsedEnd) {
    const safeStart = parsedStart ? startRaw : fallbackStart
    return {
      startDate: startRaw,
      endDate: endRaw,
      validStartDate: safeStart,
      validEndDate: safeStart,
      wasClamped: false,
    }
  }

  const startDt = parsedStart ?? parseCalendarDate(fallbackStart)!
  const endDt = parsedEnd ?? startDt
  const maxSpanMs = (maxSpanDays - 1) * DAY_MS

  if (endDt < startDt) {
    const adjusted = formatCalendarDate(startDt)
    return {
      startDate: formatCalendarDate(startDt),
      endDate: adjusted,
      validStartDate: formatCalendarDate(startDt),
      validEndDate: adjusted,
      wasClamped: true,
    }
  }

  if (endDt.getTime() - startDt.getTime() > maxSpanMs) {
    const clampedEnd = new Date(startDt.getTime() + maxSpanMs)
    const clampedIso = formatCalendarDate(clampedEnd)
    return {
      startDate: formatCalendarDate(startDt),
      endDate: clampedIso,
      validStartDate: formatCalendarDate(startDt),
      validEndDate: clampedIso,
      wasClamped: true,
    }
  }

  const startIso = formatCalendarDate(startDt)
  const endIso = formatCalendarDate(endDt)
  return {
    startDate: startIso,
    endDate: endIso,
    validStartDate: startIso,
    validEndDate: endIso,
    wasClamped: false,
  }
}

export function getEffectiveQueryRange(startRaw: string, endRaw: string): {
  validStartDate: string
  validEndDate: string
} {
  const fallbackEnd = getVietnamTodayIso()
  const fallbackStart = shiftIsoDate(fallbackEnd, -29)
  const startDt = parseCalendarDate(startRaw) ?? parseCalendarDate(fallbackStart)!
  const rawEndDt = parseCalendarDate(endRaw) ?? startDt
  const maxSpanMs = (MAX_PROFITABILITY_RANGE_DAYS - 1) * DAY_MS
  const clampedEnd =
    rawEndDt < startDt
      ? startDt
      : rawEndDt.getTime() - startDt.getTime() > maxSpanMs
        ? new Date(startDt.getTime() + maxSpanMs)
        : rawEndDt
  return {
    validStartDate: formatCalendarDate(startDt),
    validEndDate: formatCalendarDate(clampedEnd),
  }
}
