import { Injectable, BadRequestException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { OrderItemStatus, OrderStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DishProfitabilityQueryDto } from './dto/dish-profitability-query.dto.js';
import {
  DishCostingStatus,
  DishProfitItemDto,
  DishProfitabilityResponseDto,
} from './dto/dish-profitability.dto.js';
import { parseDateRange, rangeWithLatestActivity } from './utils/date-range.util.js';

function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class DishProfitabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async getDishProfitability(
    query: DishProfitabilityQueryDto,
  ): Promise<DishProfitabilityResponseDto> {
    let range = parseDateRange(query.startDate, query.endDate, query.timezone);
    const servedItem = {
      itemStatus: OrderItemStatus.SERVED,
      ...(query.categoryId ? { menuItem: { categoryId: query.categoryId } } : {}),
    };
    const eligibleStatus = { in: [OrderStatus.SERVED, OrderStatus.COMPLETED] };
    if (query.dateMode === 'latest') {
      const latest = await this.prisma.order.findFirst({
        where: {
          createdAt: { lt: range.endExclusiveUtc },
          status: eligibleStatus,
          orderItems: { some: servedItem },
        },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });
      range = rangeWithLatestActivity(range, latest?.createdAt);
    }
    const zero = new Prisma.Decimal(0);

    // -------------------------------------------------------------------------
    // 1. Retrieve Latest Purchase Price (LPP) for all inventory items
    // Deterministic selection: ORDER BY inventory_item_id, created_at DESC, id DESC
    // -------------------------------------------------------------------------
    const rawLppRecords = await this.prisma.$queryRaw<
      Array<{
        inventory_item_id: string;
        unit_price: string | number | Prisma.Decimal;
      }>
    >`
      SELECT DISTINCT ON (srd.inventory_item_id)
        srd.inventory_item_id,
        srd.unit_price
      FROM stock_receipt_details srd
      JOIN stock_receipts sr ON srd.stock_receipt_id = sr.id
      ORDER BY srd.inventory_item_id, sr.created_at DESC, srd.id DESC;
    `;

    const lppMap = new Map<string, Prisma.Decimal>();
    for (const record of rawLppRecords) {
      lppMap.set(record.inventory_item_id, new Prisma.Decimal(record.unit_price));
    }

    // -------------------------------------------------------------------------
    // 2. Fetch Menu Items, Categories, and Recipe BOM specifications
    // -------------------------------------------------------------------------
    const menuItems = await this.prisma.menuItem.findMany({
      where: query.categoryId ? { categoryId: query.categoryId } : {},
      include: {
        category: true,
        recipes: {
          include: {
            inventoryItem: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    // -------------------------------------------------------------------------
    // 3. Query eligible Order Items for the reporting period [startUtc, endExclusiveUtc)
    // Prevents join fan-out by aggregating separately from orders
    // -------------------------------------------------------------------------
    const eligibleOrders = await this.prisma.order.findMany({
      where: {
        createdAt: {
          gte: range.startUtc,
          lt: range.endExclusiveUtc,
        },
        status: eligibleStatus,
        ...(query.categoryId ? { orderItems: { some: servedItem } } : {}),
      },
      select: {
        orderItems: {
          where: servedItem,
          select: {
            menuItemId: true,
            quantity: true,
            unitPrice: true,
          },
        },
      },
    });

    // Aggregate sales volume and gross revenue by menuItemId
    const salesMap = new Map<string, { unitsSold: number; dishRevenue: Prisma.Decimal }>();
    for (const order of eligibleOrders) {
      for (const item of order.orderItems) {
        const existing = salesMap.get(item.menuItemId) || {
          unitsSold: 0,
          dishRevenue: zero,
        };
        const itemRevenue = new Prisma.Decimal(item.unitPrice).mul(item.quantity);
        salesMap.set(item.menuItemId, {
          unitsSold: existing.unitsSold + item.quantity,
          dishRevenue: existing.dishRevenue.add(itemRevenue),
        });
      }
    }

    // -------------------------------------------------------------------------
    // 4. Compute Dish-Level BOM Costing, Revenue, and Gross Profit
    // -------------------------------------------------------------------------
    const dishItems: DishProfitItemDto[] = [];
    let summaryUnitsSold = 0;
    let summaryRevenue = zero;
    let summaryBomCogs = zero;
    let summaryGrossProfit = zero;
    let dishesIncluded = 0;
    let dishesExcluded = 0;

    for (const dish of menuItems) {
      const sales = salesMap.get(dish.id) || {
        unitsSold: 0,
        dishRevenue: zero,
      };

      const unitsSold = sales.unitsSold;
      const dishRevenueDecimal = sales.dishRevenue;
      const sellingPriceDecimal = new Prisma.Decimal(dish.price);

      let costingStatus: DishCostingStatus = 'COMPLETE';
      const missingIngredients: string[] = [];
      let unitBomCogsDecimal = zero;

      if (!dish.recipes || dish.recipes.length === 0) {
        costingStatus = 'MISSING_BOM';
      } else {
        let pricedIngredientsCount = 0;
        for (const recipe of dish.recipes) {
          const lpp = lppMap.get(recipe.inventoryItemId);
          if (lpp === undefined) {
            missingIngredients.push(recipe.inventoryItem?.itemName || recipe.inventoryItemId);
          } else {
            pricedIngredientsCount++;
            const lineCost = new Prisma.Decimal(recipe.quantityRequired).mul(lpp);
            unitBomCogsDecimal = unitBomCogsDecimal.add(lineCost);
          }
        }

        if (missingIngredients.length > 0) {
          costingStatus =
            pricedIngredientsCount === 0 ? 'MISSING_LPP' : 'PARTIAL_PRICING';
          // Never expose partial ingredient sums as complete unit BOM COGS
          unitBomCogsDecimal = zero;
        }
      }

      // Compute theoretical unit economics separately from realized period performance
      const theoreticalUnitMarginPct =
        costingStatus === 'COMPLETE' && sellingPriceDecimal.gt(zero)
          ? round2(
              sellingPriceDecimal
                .sub(unitBomCogsDecimal)
                .div(sellingPriceDecimal)
                .mul(100)
                .toNumber(),
            )
          : null;

      // Calculate realized total COGS, gross profit, and margin %
      let totalBomCogsDecimal = zero;
      let grossProfitDecimal = zero;
      let marginPct = 0;
      let realizedGrossProfitMargin: number | null = null;

      if (costingStatus === 'COMPLETE') {
        dishesIncluded++;
        totalBomCogsDecimal = unitBomCogsDecimal.mul(unitsSold);
        grossProfitDecimal = dishRevenueDecimal.sub(totalBomCogsDecimal);

        if (dishRevenueDecimal.gt(zero)) {
          realizedGrossProfitMargin = round2(
            grossProfitDecimal
              .div(dishRevenueDecimal)
              .mul(100)
              .toNumber(),
          );
          marginPct = realizedGrossProfitMargin;
        }

        // Aggregate into overall portfolio summary
        summaryUnitsSold += unitsSold;
        summaryRevenue = summaryRevenue.add(dishRevenueDecimal);
        summaryBomCogs = summaryBomCogs.add(totalBomCogsDecimal);
        summaryGrossProfit = summaryGrossProfit.add(grossProfitDecimal);
      } else {
        dishesExcluded++;
      }

      dishItems.push({
        menuItemId: dish.id,
        dishName: dish.name,
        categoryId: dish.categoryId ?? null,
        categoryName: dish.category?.name ?? null,
        sellingPrice: sellingPriceDecimal.toNumber(),
        unitsSold,
        dishRevenue: dishRevenueDecimal.toNumber(),
        estimatedUnitBomCogs: unitBomCogsDecimal.toNumber(),
        estimatedTotalBomCogs: totalBomCogsDecimal.toNumber(),
        estimatedGrossProfit: grossProfitDecimal.toNumber(),
        estimatedGrossProfitMargin: marginPct,
        realizedGrossProfitMargin,
        theoreticalUnitMarginPct,
        costingStatus,
        ingredientCount: dish.recipes ? dish.recipes.length : 0,
        missingIngredients,
      });
    }

    // -------------------------------------------------------------------------
    // 5. Sort Dish Items
    // -------------------------------------------------------------------------
    const sortBy = query.sortBy || 'grossProfit';
    const sortOrder = query.sortOrder || 'desc';
    const sortMult = sortOrder === 'asc' ? 1 : -1;

    dishItems.sort((a, b) => {
      if (sortBy === 'name') {
        return a.dishName.localeCompare(b.dishName) * sortMult;
      }
      if (sortBy === 'unitsSold') {
        return (a.unitsSold - b.unitsSold) * sortMult;
      }
      if (sortBy === 'dishRevenue') {
        return (a.dishRevenue - b.dishRevenue) * sortMult;
      }
      if (sortBy === 'marginPct') {
        const aHasRealized = a.realizedGrossProfitMargin !== null;
        const bHasRealized = b.realizedGrossProfitMargin !== null;
        if (aHasRealized !== bHasRealized) {
          // Realized sales margins always rank ahead of unavailable/unsold margins
          return aHasRealized ? -1 : 1;
        }
        if (aHasRealized && bHasRealized) {
          return (
            ((a.realizedGrossProfitMargin ?? 0) - (b.realizedGrossProfitMargin ?? 0)) *
            sortMult
          );
        }
        return (
          ((a.theoreticalUnitMarginPct ?? -Infinity) -
            (b.theoreticalUnitMarginPct ?? -Infinity)) *
          sortMult
        );
      }
      // default: grossProfit
      return (a.estimatedGrossProfit - b.estimatedGrossProfit) * sortMult;
    });

    const offset = query.offset ?? 0;
    const limit = query.limit ?? 50;
    const limitedDishes = dishItems.slice(offset, offset + limit);

    // -------------------------------------------------------------------------
    // 6. Overall Portfolio Summary
    // -------------------------------------------------------------------------
    const overallMarginPct = summaryRevenue.gt(zero)
      ? round2(
          summaryGrossProfit
            .div(summaryRevenue)
            .mul(100)
            .toNumber(),
        )
      : 0;

    return {
      metadata: {
        costingMethod: 'BOM_BASED',
        ingredientPricingMethod: 'LATEST_PURCHASE_PRICE',
        calculatedAt: new Date().toISOString(),
        calculationNote:
          'COGS is estimated using the latest available ingredient purchase prices. It does not represent historical purchase costs at the time of sale. Item gross revenue is pre-discount as promotional discounts apply at the bill/dining-session level.',
        period: {
          startDate: range.startDate,
          endDate: range.endDate,
          timezone: range.timezone,
        },
      },
      summary: {
        totalValidServedQuantity: summaryUnitsSold,
        totalDishRevenue: summaryRevenue.toNumber(),
        estimatedTotalBomCogs: summaryBomCogs.toNumber(),
        estimatedGrossProfit: summaryGrossProfit.toNumber(),
        estimatedGrossProfitMargin: overallMarginPct,
        dishesIncludedCount: dishesIncluded,
        dishesExcludedCount: dishesExcluded,
      },
      dishes: limitedDishes,
    };
  }
}
