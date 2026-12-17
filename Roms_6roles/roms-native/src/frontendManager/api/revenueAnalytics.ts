// @ts-nocheck
import { apiFetch } from './client'

export type DishSalesItemDto = any
export type RevenueOverviewResponseDto = any
export type RevenueSalesBreakdownResponseDto = any
export type RevenueTrendsResponseDto = any

export function fetchRevenueOverview(query: any): Promise<any> {
  const params = new URLSearchParams({ startDate: query.startDate, endDate: query.endDate, timezone: query.timezone || 'Asia/Ho_Chi_Minh' })
  if (query.dateMode) params.set('dateMode', query.dateMode)
  return apiFetch(`/api/v1/analytics/revenue/overview?${params}`)
}

export function fetchRevenueTrends(query: any): Promise<any> {
  const params = new URLSearchParams({ startDate: query.startDate, endDate: query.endDate, interval: query.interval || 'day', timezone: query.timezone || 'Asia/Ho_Chi_Minh' })
  if (query.compareStartDate) params.set('compareStartDate', query.compareStartDate)
  if (query.compareEndDate) params.set('compareEndDate', query.compareEndDate)
  return apiFetch(`/api/v1/analytics/revenue/trends?${params}`)
}

export function fetchRevenueSalesBreakdown(query: any): Promise<any> {
  const params = new URLSearchParams({ startDate: query.startDate, endDate: query.endDate, timezone: query.timezone || 'Asia/Ho_Chi_Minh' })
  if (query.limit !== undefined) params.set('limit', String(query.limit))
  if (query.categoryId) params.set('categoryId', query.categoryId)
  return apiFetch(`/api/v1/analytics/revenue/sales-breakdown?${params}`)
}
