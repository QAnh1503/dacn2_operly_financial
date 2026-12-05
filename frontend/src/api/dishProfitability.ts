/**
 * Operly Prototype – Dish Profitability API Service & Types
 *
 * Implements client requests for the Dish Profitability endpoint:
 *   GET /api/v1/analytics/dish-profitability
 *
 * All types strictly align with the Backend DTO contracts defined in:
 *   backend/src/modules/analytics/dto/dish-profitability.dto.ts
 *   backend/src/modules/analytics/dto/dish-profitability-query.dto.ts
 *
 * Costing method: BOM-based using Latest Purchase Price (LPP).
 * All cost figures are ESTIMATES — not historical purchase costs at time of sale.
 *
 * Access: ADMIN and MANAGER roles only (HTTP 403 for CASHIER / WAITER).
 */

import { apiFetch } from './client';

// ---------------------------------------------------------------------------
// 1. Query Parameters
// ---------------------------------------------------------------------------

export interface DishProfitabilityQueryParams {
  startDate: string;
  endDate: string;
  timezone?: string;
  categoryId?: string;
  limit?: number;
  offset?: number;
  sortBy?: 'grossProfit' | 'dishRevenue' | 'marginPct' | 'unitsSold' | 'name';
  sortOrder?: 'asc' | 'desc';
}

// ---------------------------------------------------------------------------
// 2. Response DTOs (mirror backend contract exactly)
// ---------------------------------------------------------------------------

export interface DishProfitabilityPeriodDto {
  startDate: string;
  endDate: string;
  timezone: string;
}

export interface DishProfitabilityMetadataDto {
  costingMethod: 'BOM_BASED';
  ingredientPricingMethod: 'LATEST_PURCHASE_PRICE';
  calculatedAt: string;
  calculationNote: string;
  period: DishProfitabilityPeriodDto;
}

export interface DishProfitabilitySummaryDto {
  totalValidServedQuantity: number;
  totalDishRevenue: number;
  estimatedTotalBomCogs: number;
  estimatedGrossProfit: number;
  estimatedGrossProfitMargin: number;
  dishesIncludedCount: number;
  dishesExcludedCount: number;
}

export type DishCostingStatus =
  | 'COMPLETE'
  | 'MISSING_BOM'
  | 'MISSING_LPP'
  | 'PARTIAL_PRICING';

export interface DishProfitItemDto {
  menuItemId: string;
  dishName: string;
  categoryId: string | null;
  categoryName: string | null;
  sellingPrice: number;
  unitsSold: number;
  dishRevenue: number;
  estimatedUnitBomCogs: number;
  estimatedTotalBomCogs: number;
  estimatedGrossProfit: number;
  estimatedGrossProfitMargin: number;
  realizedGrossProfitMargin: number | null;
  theoreticalUnitMarginPct: number | null;
  costingStatus: DishCostingStatus;
  ingredientCount: number;
  missingIngredients: string[];
}

export interface DishProfitabilityResponseDto {
  metadata: DishProfitabilityMetadataDto;
  summary: DishProfitabilitySummaryDto;
  dishes: DishProfitItemDto[];
}

// ---------------------------------------------------------------------------
// 3. API Service Function
// ---------------------------------------------------------------------------

export async function fetchDishProfitability(
  params: DishProfitabilityQueryParams
): Promise<DishProfitabilityResponseDto> {
  const searchParams = new URLSearchParams({
    startDate: params.startDate,
    endDate: params.endDate,
    timezone: params.timezone || 'Asia/Ho_Chi_Minh',
  });

  if (params.categoryId) searchParams.set('categoryId', params.categoryId);
  if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
  if (params.offset !== undefined) searchParams.set('offset', String(params.offset));
  if (params.sortBy) searchParams.set('sortBy', params.sortBy);
  if (params.sortOrder) searchParams.set('sortOrder', params.sortOrder);

  return apiFetch<DishProfitabilityResponseDto>(
    `/api/v1/analytics/dish-profitability?${searchParams.toString()}`
  );
}
