// @ts-nocheck
import { apiFetch } from './client'

export type DishCostingStatus = string
export type DishProfitabilityResponseDto = any

export function fetchDishProfitability(params: any): Promise<any> {
  const search = new URLSearchParams({
    startDate: params.startDate,
    endDate: params.endDate,
    timezone: params.timezone || 'Asia/Ho_Chi_Minh',
  })
  if (params.dateMode) search.set('dateMode', params.dateMode)
  if (params.categoryId) search.set('categoryId', params.categoryId)
  if (params.limit !== undefined) search.set('limit', String(params.limit))
  if (params.offset !== undefined) search.set('offset', String(params.offset))
  if (params.sortBy) search.set('sortBy', params.sortBy)
  if (params.sortOrder) search.set('sortOrder', params.sortOrder)
  return apiFetch(`/api/v1/analytics/dish-profitability?${search}`)
}
