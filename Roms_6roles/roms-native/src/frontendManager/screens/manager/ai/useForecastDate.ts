import { useState } from 'react'
import { isAxiosError } from 'axios'
import { translate, type Locale } from '../../../i18n/translations'

export const DATASET_DATE = '2026-01-01'

export function useForecastDate(locale: Locale) {
  const [startDate, setStartDate] = useState(DATASET_DATE)
  const [draftDate, setDraft] = useState(DATASET_DATE)
  const [invalid, setInvalid] = useState(false)
  // Vietnam is UTC+7 year-round, even when the device uses another time zone.
  const [todayIso] = useState(() => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10))

  function setDraftDate(value: string) {
    setInvalid(false)
    setDraft(value)
  }

  function applyDate(value: string, refresh: () => void) {
    const date = value.trim()
    const parsed = new Date(`${date}T00:00:00.000Z`)
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      setInvalid(true)
      return
    }
    setDraftDate(date)
    if (date === startDate) refresh()
    else setStartDate(date)
  }

  const dateError = invalid
    ? translate(locale, 'Enter a valid date (YYYY-MM-DD).', 'Nhập ngày hợp lệ theo định dạng YYYY-MM-DD.')
    : null
  return { startDate, draftDate, setDraftDate, todayIso, applyDate, dateError }
}

export function forecastErrorMessage(error: unknown, locale: Locale) {
  if (isAxiosError(error) && error.response?.status === 422) {
    return translate(
      locale,
      'No sales in the previous 30 days. Choose a start date with sales history.',
      'Không có doanh số trong 30 ngày trước ngày đã chọn. Hãy chọn ngày bắt đầu có lịch sử bán hàng.',
    )
  }
  if (isAxiosError<{ message?: string }>(error)) {
    if (typeof error.response?.data?.message === 'string') {
      return error.response.data.message
    }
    const friendlyMessage = (error as { friendlyMessage?: string }).friendlyMessage
    if (typeof friendlyMessage === 'string' && friendlyMessage.trim().length > 0) {
      return friendlyMessage
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return translate(
        locale,
        'Forecast request to backend timed out. Please try again.',
        'Yêu cầu dự báo tới máy chủ bị quá thời gian chờ. Vui lòng thử lại.',
      )
    }
  }
  return error instanceof Error ? error.message : undefined
}
