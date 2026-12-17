import { apiClient } from '../api.client'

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
    return Array.isArray(response.data) ? response.data : []
  },

  getRevenueForecast: async (startDate: string, horizon: number): Promise<RevenueForecastResult> => {
    const response = await apiClient.get<RevenueForecastResult>('/ai/revenue-forecast', {
      params: { startDate, horizon },
    })
    return response.data
  },

  getDemandForecast: async (startDate: string, horizon: number): Promise<DemandForecastResult> => {
    const response = await apiClient.get<DemandForecastResult>('/ai/demand-forecast', {
      params: { startDate, horizon },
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
    })
    return response.data
  },
}
