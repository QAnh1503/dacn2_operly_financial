import { apiClient } from '../api.client'

const FORECAST_TIMEOUT_MS = 30_000

export interface OverviewStats {
  kpi: {
    revenue: { value: number; growth: number }
    guests: { value: number; capacity: number }
    pendingOrders: { value: number; avgTime: string }
    inventory: { lowStock: number }
  }
  chart: { labels: string[]; data: number[] }
  liveOrders: Array<{
    id: string
    code: string
    table: string
    time: string
    items: string[]
    status: string
  }>
}

export interface DailyRevenuePoint {
  date: string
  daily_revenue: number
}

export interface RevenueForecastPoint {
  date: string
  predicted_revenue: number
}

export interface RevenueForecastResult {
  success: boolean
  model: string
  forecast_type: string
  data: RevenueForecastPoint[]
}

export interface DemandForecastItem {
  menuItemId: string
  name: string
  category: string
  price: number
  history30: number[]
  totalPredictedDemand: number
  expectedRevenue: number
  ingredients?: Array<{
    ingredientId: string
    name: string
    unit: string
    qtyPerServing: number
    totalRequired: number
  }>
  daily: Array<{
    date: string
    menu_item: string
    predicted_demand: number
  }>
}

export interface DemandForecastResult {
  success: boolean
  model: string
  forecast_type: string
  start_date: string
  horizon: number
  items: DemandForecastItem[]
}

export interface IngredientForecastItem {
  ingredientId: string
  ingredient: string
  unit: string
  current_stock: number
  min_alert_threshold: number
  total_required: number
  projected_stock: number
  alert: boolean
  daily: Array<{ date: string; required_quantity: number }>
  periods: Array<{ period: string; required_quantity: number }>
}

export interface IngredientForecastResult {
  success: boolean
  model: string
  forecast_type: string
  start_date: string
  horizon: number
  period: 'daily' | 'weekly' | 'monthly'
  unit: string
  total_ingredients: number
  ingredients: IngredientForecastItem[]
}

export const analyticsService = {
  getOverview: async (): Promise<OverviewStats> => {
    const response = await apiClient.get<OverviewStats>('/analytics/overview')
    return response.data
  },

  getRevenueHistory: async (startDate: string, endDate: string): Promise<DailyRevenuePoint[]> => {
    const response = await apiClient.get<DailyRevenuePoint[]>('/ai/revenue-history', {
      params: { startDate, endDate },
    })
    if (!Array.isArray(response.data)) throw new Error('Invalid revenue history response.')
    return response.data
  },

  getRevenueForecast: async (startDate: string, horizon: number): Promise<RevenueForecastPoint[]> => {
    const response = await apiClient.get<RevenueForecastPoint[] | RevenueForecastResult>('/ai/revenue-forecast', {
      params: { startDate, horizon },
      timeout: FORECAST_TIMEOUT_MS,
    })
    // The shared interceptor unwraps the ML service's { success, data } response.
    const points = Array.isArray(response.data) ? response.data : response.data?.data
    if (!Array.isArray(points) || points.length !== horizon) throw new Error('Incomplete revenue forecast.')
    return points
  },

  getDemandForecast: async (startDate: string, horizon: number): Promise<DemandForecastResult> => {
    const response = await apiClient.get<DemandForecastResult>('/ai/demand-forecast', {
      params: { startDate, horizon },
      timeout: FORECAST_TIMEOUT_MS,
    })
    return response.data
  },

  getIngredientForecast: async (
    startDate: string,
    horizon: number,
    period: 'daily' | 'weekly' | 'monthly' = 'daily',
  ): Promise<IngredientForecastResult> => {
    const response = await apiClient.get<IngredientForecastResult>('/ai/ingredient-forecast', {
      params: { startDate, horizon, period },
      timeout: FORECAST_TIMEOUT_MS,
    })
    return response.data
  },
}
