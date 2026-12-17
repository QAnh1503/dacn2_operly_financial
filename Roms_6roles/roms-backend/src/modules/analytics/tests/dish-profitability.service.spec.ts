import { describe, expect, it, vi, beforeEach } from 'vitest';
import { DishProfitabilityService } from '../dish-profitability.service.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { DishProfitabilityQueryDto } from '../dto/dish-profitability-query.dto.js';

// ---------------------------------------------------------------------------
// NOTE: DishCostingStatus is exported as a TypeScript type alias, not a
// runtime enum. Use string literals directly in assertions.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// NOTE ON MOCK FIELD NAMES:
// The service reads dish.price (Prisma model field mapped to menu_items.price)
// and returns it as sellingPrice in the DTO. Mocks must supply `price`.
// ---------------------------------------------------------------------------

describe('DishProfitabilityService', () => {
  let service: DishProfitabilityService;
  let mockPrismaService: any;

  beforeEach(() => {
    mockPrismaService = {
      $queryRaw: vi.fn(),
      menuItem: {
        findMany: vi.fn(),
      },
      order: {
        findMany: vi.fn(),
      },
    };

    service = new DishProfitabilityService(
      mockPrismaService as unknown as PrismaService,
    );
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDishProfitability – complete BOM and LPP', () => {
    const baseQuery: DishProfitabilityQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
    };

    it('calculates unit BOM cost, total COGS, gross profit, and margin accurately', async () => {
      // Mock 1: LPP via $queryRaw
      // beef:   0.15 kg × 150,000 VND/kg = 22,500 VND
      // noodle: 0.20 kg ×  20,000 VND/kg =  4,000 VND
      // unitBomCogs = 26,500 VND
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { inventory_item_id: 'inv-beef',   unit_price: '150000' },
        { inventory_item_id: 'inv-noodle', unit_price: '20000'  },
      ]);

      // Mock 2: menuItem.findMany – field is `price` (Prisma model field)
      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-pho',
          name: 'Pho Bo',
          price: '65000',          // <-- Prisma model field, not sellingPrice
          categoryId: 'cat-main',
          category: { id: 'cat-main', name: 'Main Course' },
          recipes: [
            {
              id: 'rec-1',
              inventoryItemId: 'inv-beef',
              quantityRequired: '0.15',
              inventoryItem: { id: 'inv-beef', itemName: 'Beef' },
            },
            {
              id: 'rec-2',
              inventoryItemId: 'inv-noodle',
              quantityRequired: '0.20',
              inventoryItem: { id: 'inv-noodle', itemName: 'Rice Noodle' },
            },
          ],
        },
      ]);

      // Mock 3: order.findMany – returns eligible orders with served order items
      // 10 units × 65,000 = 650,000 VND gross revenue
      mockPrismaService.order.findMany.mockResolvedValueOnce([
        {
          orderItems: [
            {
              menuItemId: 'dish-pho',
              quantity: 10,
              unitPrice: '65000',
            },
          ],
        },
      ]);

      const result = await service.getDishProfitability(baseQuery);

      // ---- Metadata --------------------------------------------------------
      expect(result.metadata.costingMethod).toBe('BOM_BASED');
      expect(result.metadata.ingredientPricingMethod).toBe('LATEST_PURCHASE_PRICE');
      expect(result.metadata.calculationNote).toContain('COGS is estimated');
      expect(result.metadata.calculationNote).toContain('pre-discount');
      expect(result.metadata.period.startDate).toBe('2026-10-01');
      expect(result.metadata.period.endDate).toBe('2026-10-31');
      expect(result.metadata.period.timezone).toBe('Asia/Ho_Chi_Minh');

      // ---- Summary ---------------------------------------------------------
      // 1 dish with complete costing; 0 excluded
      expect(result.summary.dishesIncludedCount).toBe(1);
      expect(result.summary.dishesExcludedCount).toBe(0);
      // Total dishes = included + excluded
      expect(result.summary.dishesIncludedCount + result.summary.dishesExcludedCount).toBe(1);
      expect(result.summary.totalValidServedQuantity).toBe(10);
      expect(result.summary.totalDishRevenue).toBe(650000);
      // 26,500 × 10 = 265,000
      expect(result.summary.estimatedTotalBomCogs).toBe(265000);
      // 650,000 − 265,000 = 385,000
      expect(result.summary.estimatedGrossProfit).toBe(385000);
      // (385,000 / 650,000) × 100 = 59.23%
      expect(result.summary.estimatedGrossProfitMargin).toBe(59.23);

      // ---- Dish-level ------------------------------------------------------
      expect(result.dishes).toHaveLength(1);
      const dish = result.dishes[0];

      expect(dish.menuItemId).toBe('dish-pho');
      expect(dish.dishName).toBe('Pho Bo');
      expect(dish.categoryName).toBe('Main Course');
      expect(dish.sellingPrice).toBe(65000);
      expect(dish.costingStatus).toBe('COMPLETE');
      expect(dish.ingredientCount).toBe(2);
      expect(dish.missingIngredients).toHaveLength(0);

      expect(dish.unitsSold).toBe(10);
      expect(dish.dishRevenue).toBe(650000);
      // unit BOM cost: 22,500 + 4,000 = 26,500
      expect(dish.estimatedUnitBomCogs).toBe(26500);
      expect(dish.estimatedTotalBomCogs).toBe(265000);
      expect(dish.estimatedGrossProfit).toBe(385000);
      expect(dish.estimatedGrossProfitMargin).toBe(59.23);
    });
  });

  describe('getDishProfitability – MISSING_BOM', () => {
    const baseQuery: DishProfitabilityQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
    };

    it('flags dish as MISSING_BOM when recipes array is empty; excludes it from summary COGS', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([]);

      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-no-bom',
          name: 'Item without recipe',
          price: '50000',
          categoryId: 'cat-misc',
          category: { id: 'cat-misc', name: 'Misc' },
          recipes: [],
        },
      ]);

      mockPrismaService.order.findMany.mockResolvedValueOnce([
        {
          orderItems: [
            { menuItemId: 'dish-no-bom', quantity: 5, unitPrice: '50000' },
          ],
        },
      ]);

      const result = await service.getDishProfitability(baseQuery);

      // Summary: dish is excluded from COGS
      expect(result.summary.dishesIncludedCount).toBe(0);
      expect(result.summary.dishesExcludedCount).toBe(1);
      // Revenue is not counted in summary when costing is incomplete
      expect(result.summary.estimatedTotalBomCogs).toBe(0);
      expect(result.summary.estimatedGrossProfit).toBe(0);
      expect(result.summary.estimatedGrossProfitMargin).toBe(0);

      // Dish record is still returned with MISSING_BOM status
      expect(result.dishes).toHaveLength(1);
      const dish = result.dishes[0];
      expect(dish.costingStatus).toBe('MISSING_BOM');
      expect(dish.ingredientCount).toBe(0);
      // No BOM → these are zero (service sets estimatedUnitBomCogs = 0 for excluded)
      expect(dish.estimatedUnitBomCogs).toBe(0);
      expect(dish.estimatedTotalBomCogs).toBe(0);
      expect(dish.estimatedGrossProfit).toBe(0);
    });
  });

  describe('getDishProfitability – MISSING_LPP / PARTIAL_PRICING', () => {
    const baseQuery: DishProfitabilityQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
    };

    it('flags dish as MISSING_LPP when no ingredients have receipts; names missing ingredients', async () => {
      // All ingredients missing LPP
      mockPrismaService.$queryRaw.mockResolvedValueOnce([]);

      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-no-lpp',
          name: 'No LPP Dish',
          price: '80000',
          categoryId: 'cat-special',
          category: { id: 'cat-special', name: 'Special' },
          recipes: [
            {
              id: 'r1',
              inventoryItemId: 'inv-special',
              quantityRequired: '0.5',
              inventoryItem: { id: 'inv-special', itemName: 'Unknown Price Item' },
            },
          ],
        },
      ]);

      mockPrismaService.order.findMany.mockResolvedValueOnce([
        {
          orderItems: [
            { menuItemId: 'dish-no-lpp', quantity: 2, unitPrice: '80000' },
          ],
        },
      ]);

      const result = await service.getDishProfitability(baseQuery);

      expect(result.summary.dishesExcludedCount).toBe(1);
      expect(result.summary.estimatedTotalBomCogs).toBe(0);

      const dish = result.dishes[0];
      // All 1 ingredient has missing LPP → MISSING_LPP
      expect(dish.costingStatus).toBe('MISSING_LPP');
      expect(dish.missingIngredients).toHaveLength(1);
      expect(dish.missingIngredients[0]).toBe('Unknown Price Item');
      expect(dish.estimatedUnitBomCogs).toBe(0);
    });

    it('flags dish as PARTIAL_PRICING when only some ingredients lack LPP', async () => {
      // Only inv-known has LPP; inv-special does not
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { inventory_item_id: 'inv-known', unit_price: '10000' },
      ]);

      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-partial',
          name: 'Partial Dish',
          price: '80000',
          categoryId: 'cat-special',
          category: { id: 'cat-special', name: 'Special' },
          recipes: [
            {
              id: 'r1',
              inventoryItemId: 'inv-known',
              quantityRequired: '1.0',
              inventoryItem: { id: 'inv-known', itemName: 'Known Item' },
            },
            {
              id: 'r2',
              inventoryItemId: 'inv-special',
              quantityRequired: '0.5',
              inventoryItem: { id: 'inv-special', itemName: 'Unknown Price Item' },
            },
          ],
        },
      ]);

      mockPrismaService.order.findMany.mockResolvedValueOnce([
        {
          orderItems: [
            { menuItemId: 'dish-partial', quantity: 2, unitPrice: '80000' },
          ],
        },
      ]);

      const result = await service.getDishProfitability(baseQuery);

      expect(result.summary.dishesExcludedCount).toBe(1);

      const dish = result.dishes[0];
      // 1 of 2 ingredients priced → PARTIAL_PRICING
      expect(dish.costingStatus).toBe('PARTIAL_PRICING');
      expect(dish.ingredientCount).toBe(2);
      expect(dish.missingIngredients).toHaveLength(1);
      expect(dish.missingIngredients[0]).toBe('Unknown Price Item');
      // Dish is excluded from portfolio summary COGS/profit and never exposes partial unit COGS
      expect(dish.estimatedUnitBomCogs).toBe(0);
      expect(dish.estimatedTotalBomCogs).toBe(0);
      expect(dish.estimatedGrossProfit).toBe(0);
      expect(dish.estimatedGrossProfitMargin).toBe(0);
      expect(dish.realizedGrossProfitMargin).toBeNull();
      expect(dish.theoreticalUnitMarginPct).toBeNull();
      expect(result.summary.totalDishRevenue).toBe(0);
      expect(result.summary.estimatedTotalBomCogs).toBe(0);
    });
  });

  describe('getDishProfitability – zero sales', () => {
    const baseQuery: DishProfitabilityQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
    };

    it('handles dishes with zero sales: includes in summary with zero revenue/COGS/profit, retains unit BOM cost', async () => {
      // 0.05 kg × 5,000 VND/kg = 250 VND unit BOM cost
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { inventory_item_id: 'inv-tea', unit_price: '5000' },
      ]);

      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-unsold',
          name: 'Unsold Tea',
          price: '20000',
          categoryId: 'cat-drinks',
          category: { id: 'cat-drinks', name: 'Beverages' },
          recipes: [
            {
              id: 'r-tea',
              inventoryItemId: 'inv-tea',
              quantityRequired: '0.05',
              inventoryItem: { id: 'inv-tea', itemName: 'Tea Leaves' },
            },
          ],
        },
      ]);

      // No orders → empty array
      mockPrismaService.order.findMany.mockResolvedValueOnce([]);

      const result = await service.getDishProfitability(baseQuery);

      expect(result.summary.totalValidServedQuantity).toBe(0);
      expect(result.summary.totalDishRevenue).toBe(0);
      expect(result.summary.estimatedTotalBomCogs).toBe(0);
      expect(result.summary.estimatedGrossProfit).toBe(0);
      // Dish included in summary (has complete BOM) but zero revenue
      expect(result.summary.dishesIncludedCount).toBe(1);
      expect(result.summary.dishesExcludedCount).toBe(0);

      const dish = result.dishes[0];
      expect(dish.costingStatus).toBe('COMPLETE');
      expect(dish.unitsSold).toBe(0);
      expect(dish.dishRevenue).toBe(0);
      // Unit BOM cost is calculated regardless of sales: 0.05 × 5,000 = 250
      expect(dish.estimatedUnitBomCogs).toBe(250);
      expect(dish.estimatedTotalBomCogs).toBe(0);
      expect(dish.estimatedGrossProfit).toBe(0);
      // Realized margin is explicitly null; theoretical margin is isolated
      expect(dish.estimatedGrossProfitMargin).toBe(0);
      expect(dish.realizedGrossProfitMargin).toBeNull();
      expect(dish.theoreticalUnitMarginPct).toBe(98.75);
    });
  });

  describe('getDishProfitability – sorting', () => {
    const baseQuery: DishProfitabilityQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
    };

    it('sorts dishes by unitsSold ascending', async () => {
      // Both dishes have MISSING_BOM so costing is excluded, but unitsSold is
      // still populated and can be used for sorting.
      mockPrismaService.$queryRaw.mockResolvedValueOnce([]);

      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-high',
          name: 'High Volume',
          price: '30000',
          categoryId: 'cat-1',
          category: { id: 'cat-1', name: 'Cat 1' },
          recipes: [],
        },
        {
          id: 'dish-low',
          name: 'Low Volume',
          price: '50000',
          categoryId: 'cat-1',
          category: { id: 'cat-1', name: 'Cat 1' },
          recipes: [],
        },
      ]);

      mockPrismaService.order.findMany.mockResolvedValueOnce([
        {
          orderItems: [
            { menuItemId: 'dish-high', quantity: 10, unitPrice: '30000' },
            { menuItemId: 'dish-low',  quantity: 2,  unitPrice: '50000' },
          ],
        },
      ]);

      const result = await service.getDishProfitability({
        ...baseQuery,
        sortBy: 'unitsSold',
        sortOrder: 'asc',
      });

      expect(result.dishes[0].menuItemId).toBe('dish-low');  // 2 units
      expect(result.dishes[1].menuItemId).toBe('dish-high'); // 10 units
    });

    it('sorts dishes by unitsSold descending', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([]);

      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-high',
          name: 'High Volume',
          price: '30000',
          categoryId: 'cat-1',
          category: { id: 'cat-1', name: 'Cat 1' },
          recipes: [],
        },
        {
          id: 'dish-low',
          name: 'Low Volume',
          price: '50000',
          categoryId: 'cat-1',
          category: { id: 'cat-1', name: 'Cat 1' },
          recipes: [],
        },
      ]);

      mockPrismaService.order.findMany.mockResolvedValueOnce([
        {
          orderItems: [
            { menuItemId: 'dish-high', quantity: 10, unitPrice: '30000' },
            { menuItemId: 'dish-low',  quantity: 2,  unitPrice: '50000' },
          ],
        },
      ]);

      const result = await service.getDishProfitability({
        ...baseQuery,
        sortBy: 'unitsSold',
        sortOrder: 'desc',
      });

      expect(result.dishes[0].menuItemId).toBe('dish-high'); // 10 units
      expect(result.dishes[1].menuItemId).toBe('dish-low');  // 2 units
    });
  });

  describe('getDishProfitability – Batch 2 edge cases (nullable category, pagination, margin sorting, categoryId)', () => {
    const baseQuery: DishProfitabilityQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
    };

    it('handles nullable categoryId and missing category relation safely', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { inventory_item_id: 'inv-1', unit_price: '10000' },
      ]);
      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-uncat',
          name: 'Seasonal Special',
          price: '50000',
          categoryId: null,
          category: null,
          recipes: [
            {
              id: 'r1',
              inventoryItemId: 'inv-1',
              quantityRequired: '1',
              inventoryItem: { id: 'inv-1', itemName: 'Base Mix' },
            },
          ],
        },
      ]);
      mockPrismaService.order.findMany.mockResolvedValueOnce([
        { orderItems: [{ menuItemId: 'dish-uncat', quantity: 4, unitPrice: '50000' }] },
      ]);

      const result = await service.getDishProfitability(baseQuery);
      expect(result.dishes[0].categoryId).toBeNull();
      expect(result.dishes[0].categoryName).toBeNull();
      expect(result.dishes[0].realizedGrossProfitMargin).toBe(80);
      expect(result.dishes[0].theoreticalUnitMarginPct).toBe(80);
    });

    it('computes portfolio summary totals across all dishes while paginating returned dishes with limit and offset', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { inventory_item_id: 'inv-1', unit_price: '10000' },
      ]);
      const makeDish = (id: string, name: string) => ({
        id,
        name,
        price: '50000',
        categoryId: 'cat-1',
        category: { id: 'cat-1', name: 'Main' },
        recipes: [
          {
            id: `r-${id}`,
            inventoryItemId: 'inv-1',
            quantityRequired: '1',
            inventoryItem: { id: 'inv-1', itemName: 'Base' },
          },
        ],
      });
      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        makeDish('d1', 'Dish 1'),
        makeDish('d2', 'Dish 2'),
        makeDish('d3', 'Dish 3'),
      ]);
      mockPrismaService.order.findMany.mockResolvedValueOnce([
        {
          orderItems: [
            { menuItemId: 'd1', quantity: 10, unitPrice: '50000' }, // profit 400k
            { menuItemId: 'd2', quantity: 5, unitPrice: '50000' },  // profit 200k
            { menuItemId: 'd3', quantity: 1, unitPrice: '50000' },  // profit 40k
          ],
        },
      ]);

      const result = await service.getDishProfitability({
        ...baseQuery,
        limit: 1,
        offset: 1,
        sortBy: 'grossProfit',
        sortOrder: 'desc',
      });

      // Summary reflects ALL 3 dishes (total 16 units, 800k rev, 160k COGS, 640k profit)
      expect(result.summary.dishesIncludedCount).toBe(3);
      expect(result.summary.dishesExcludedCount).toBe(0);
      expect(result.summary.totalValidServedQuantity).toBe(16);
      expect(result.summary.totalDishRevenue).toBe(800000);
      expect(result.summary.estimatedTotalBomCogs).toBe(160000);
      expect(result.summary.estimatedGrossProfit).toBe(640000);

      // Dishes array contains only offset 1, limit 1 -> Dish 2
      expect(result.dishes).toHaveLength(1);
      expect(result.dishes[0].menuItemId).toBe('d2');
    });

    it('ranks realized sold dish margins ahead of unsold theoretical margins when sorting by marginPct', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { inventory_item_id: 'inv-1', unit_price: '10000' },
      ]);
      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([
        {
          id: 'dish-unsold',
          name: 'High Theo Margin Unsold',
          price: '100000',
          categoryId: 'cat-1',
          category: { id: 'cat-1', name: 'Main' },
          recipes: [
            {
              id: 'r1',
              inventoryItemId: 'inv-1',
              quantityRequired: '1',
              inventoryItem: { id: 'inv-1', itemName: 'Base' },
            },
          ],
        },
        {
          id: 'dish-sold',
          name: 'Sold Dish',
          price: '25000',
          categoryId: 'cat-1',
          category: { id: 'cat-1', name: 'Main' },
          recipes: [
            {
              id: 'r2',
              inventoryItemId: 'inv-1',
              quantityRequired: '1',
              inventoryItem: { id: 'inv-1', itemName: 'Base' },
            },
          ],
        },
      ]);
      mockPrismaService.order.findMany.mockResolvedValueOnce([
        { orderItems: [{ menuItemId: 'dish-sold', quantity: 2, unitPrice: '25000' }] },
      ]);

      const result = await service.getDishProfitability({
        ...baseQuery,
        sortBy: 'marginPct',
        sortOrder: 'desc',
      });

      expect(result.dishes[0].menuItemId).toBe('dish-sold');
      expect(result.dishes[0].realizedGrossProfitMargin).toBe(60);
      expect(result.dishes[1].menuItemId).toBe('dish-unsold');
      expect(result.dishes[1].realizedGrossProfitMargin).toBeNull();
      expect(result.dishes[1].theoreticalUnitMarginPct).toBe(90);
    });

    it('passes categoryId and Vietnam half-open UTC boundaries into Prisma queries', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([]);
      mockPrismaService.menuItem.findMany.mockResolvedValueOnce([]);
      mockPrismaService.order.findMany.mockResolvedValueOnce([]);

      await service.getDishProfitability({
        ...baseQuery,
        categoryId: 'cat-main',
      });

      expect(mockPrismaService.menuItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { categoryId: 'cat-main' },
        }),
      );
      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            createdAt: {
              gte: new Date('2026-10-01T00:00:00.000Z'),
              lt: new Date('2026-11-01T00:00:00.000Z'),
            },
          }),
          select: expect.objectContaining({
            orderItems: expect.objectContaining({
              where: expect.objectContaining({
                menuItem: { categoryId: 'cat-main' },
              }),
            }),
          }),
        }),
      );
    });
  });
});
