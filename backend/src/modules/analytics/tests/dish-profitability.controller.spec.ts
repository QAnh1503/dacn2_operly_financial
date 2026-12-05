import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it, vi } from 'vitest';
import { DishProfitabilityController } from '../dish-profitability.controller.js';
import { DishProfitabilityService } from '../dish-profitability.service.js';
import { DishProfitabilityQueryDto } from '../dto/dish-profitability-query.dto.js';

// ---------------------------------------------------------------------------
// NOTE: DishCostingStatus is a TypeScript type alias, not a runtime enum.
// Use string literals 'COMPLETE' | 'MISSING_BOM' | 'MISSING_LPP' | 'PARTIAL_PRICING'.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// NOTE ON DTO FIELD NAMES (actual service return contract):
//
// summary: { dishesIncludedCount, dishesExcludedCount, totalValidServedQuantity,
//            totalDishRevenue, estimatedTotalBomCogs, estimatedGrossProfit,
//            estimatedGrossProfitMargin }
//
// dishes[]: { menuItemId, dishName, categoryId, categoryName, sellingPrice,
//             unitsSold, dishRevenue, estimatedUnitBomCogs, estimatedTotalBomCogs,
//             estimatedGrossProfit, estimatedGrossProfitMargin, costingStatus,
//             ingredientCount, missingIngredients[] }
//
// metadata: { costingMethod, ingredientPricingMethod, calculatedAt,
//             calculationNote, period: { startDate, endDate, timezone } }
// ---------------------------------------------------------------------------

describe('DishProfitabilityController', () => {
  /**
   * A mock response that uses the actual DTO field names returned by the service.
   */
  const mockResponse = {
    metadata: {
      costingMethod: 'BOM_BASED',
      ingredientPricingMethod: 'LATEST_PURCHASE_PRICE',
      calculatedAt: '2026-10-31T17:00:00.000Z',
      calculationNote:
        'COGS is estimated using the latest available ingredient purchase prices. It does not represent historical purchase costs at the time of sale. Item gross revenue is pre-discount as promotional discounts apply at the bill/dining-session level.',
      period: {
        startDate: '2026-10-01',
        endDate: '2026-10-31',
        timezone: 'Asia/Ho_Chi_Minh',
      },
    },
    summary: {
      dishesIncludedCount: 1,
      dishesExcludedCount: 0,
      totalValidServedQuantity: 10,
      totalDishRevenue: 650000,
      estimatedTotalBomCogs: 265000,
      estimatedGrossProfit: 385000,
      estimatedGrossProfitMargin: 59.23,
    },
    dishes: [
      {
        menuItemId: 'dish-1',
        dishName: 'Pho Bo',
        categoryId: 'cat-1',
        categoryName: 'Main',
        sellingPrice: 65000,
        unitsSold: 10,
        dishRevenue: 650000,
        estimatedUnitBomCogs: 26500,
        estimatedTotalBomCogs: 265000,
        estimatedGrossProfit: 385000,
        estimatedGrossProfitMargin: 59.23,
        realizedGrossProfitMargin: 59.23,
        theoreticalUnitMarginPct: 59.23,
        costingStatus: 'COMPLETE' as const,
        ingredientCount: 2,
        missingIngredients: [],
      },
    ],
  };

  it('should delegate query to DishProfitabilityService and return its result', async () => {
    const mockService = {
      getDishProfitability: vi.fn().mockResolvedValue(mockResponse),
    } as unknown as DishProfitabilityService;

    const controller = new DishProfitabilityController(mockService);

    const query: DishProfitabilityQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
      sortBy: 'grossProfit',
      sortOrder: 'desc',
    };

    const result = await controller.getDishProfitability(query);

    expect(mockService.getDishProfitability).toHaveBeenCalledOnce();
    expect(mockService.getDishProfitability).toHaveBeenCalledWith(query);
    expect(result).toStrictEqual(mockResponse);
  });

  it('should return metadata with correct costing method and disclosure note', async () => {
    const mockService = {
      getDishProfitability: vi.fn().mockResolvedValue(mockResponse),
    } as unknown as DishProfitabilityService;

    const controller = new DishProfitabilityController(mockService);

    const query: DishProfitabilityQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
    };

    const result = await controller.getDishProfitability(query);

    expect(result.metadata.costingMethod).toBe('BOM_BASED');
    expect(result.metadata.ingredientPricingMethod).toBe('LATEST_PURCHASE_PRICE');
    expect(result.metadata.calculationNote).toContain('latest available ingredient purchase prices');
    expect(result.metadata.calculationNote).toContain('pre-discount');
  });

  it('should expose the correct summary field names matching the DTO contract', async () => {
    const mockService = {
      getDishProfitability: vi.fn().mockResolvedValue(mockResponse),
    } as unknown as DishProfitabilityService;

    const controller = new DishProfitabilityController(mockService);

    const result = await controller.getDishProfitability({
      startDate: '2026-10-01',
      endDate: '2026-10-31',
    });

    // Verify summary DTO field names (not aliases invented in tests)
    expect(result.summary).toHaveProperty('dishesIncludedCount');
    expect(result.summary).toHaveProperty('dishesExcludedCount');
    expect(result.summary).toHaveProperty('totalValidServedQuantity');
    expect(result.summary).toHaveProperty('totalDishRevenue');
    expect(result.summary).toHaveProperty('estimatedTotalBomCogs');
    expect(result.summary).toHaveProperty('estimatedGrossProfit');
    expect(result.summary).toHaveProperty('estimatedGrossProfitMargin');

    // Verify dish DTO field names
    const dish = result.dishes[0];
    expect(dish).toHaveProperty('menuItemId');
    expect(dish).toHaveProperty('dishName');
    expect(dish).toHaveProperty('sellingPrice');
    expect(dish).toHaveProperty('unitsSold');
    expect(dish).toHaveProperty('dishRevenue');
    expect(dish).toHaveProperty('estimatedUnitBomCogs');
    expect(dish).toHaveProperty('estimatedTotalBomCogs');
    expect(dish).toHaveProperty('estimatedGrossProfit');
    expect(dish).toHaveProperty('estimatedGrossProfitMargin');
    expect(dish).toHaveProperty('realizedGrossProfitMargin');
    expect(dish).toHaveProperty('theoreticalUnitMarginPct');
    expect(dish).toHaveProperty('costingStatus');
    expect(dish).toHaveProperty('ingredientCount');
    expect(dish).toHaveProperty('missingIngredients');
  });

  it('validates pagination offset/limit and categoryId UUID in DishProfitabilityQueryDto', async () => {
    const validDto = plainToInstance(DishProfitabilityQueryDto, {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      limit: '50',
      offset: '0',
      categoryId: '550e8400-e29b-41d4-a716-446655440001',
    });
    expect(await validate(validDto)).toHaveLength(0);

    const invalidDto = plainToInstance(DishProfitabilityQueryDto, {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      offset: '-1',
      limit: '200',
      categoryId: 'not-a-uuid',
    });
    const errors = await validate(invalidDto);
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
});
