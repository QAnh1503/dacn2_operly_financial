
import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

import { PrismaService } from '../../prisma/prisma.service.js';

import {
  OrderStatus,
  OrderItemStatus,
} from '../../generated/prisma/client.js';

export interface RevenueForecastResponse {
  success: boolean;
  model: string;
  forecast_type: string;
  data: {
    date: string;
    predicted_revenue: number;
  }[];
}

@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly httpService: HttpService,
  ) {}

  /**
   * Kiểm tra định dạng ngày YYYY-MM-DD.
   */
  private validateDate(date: string): void {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(`${date}T00:00:00.000Z`)) ||
      new Date(`${date}T00:00:00.000Z`)
        .toISOString()
        .slice(0, 10) !== date
    ) {
      throw new BadRequestException(
        'Invalid date format. Expected YYYY-MM-DD.',
      );
    }
  }

  private requireSalesHistory(hasSales: boolean, startDate: string): void {
    if (!hasSales) {
      throw new UnprocessableEntityException(
        `No served sales in the 30 days before ${startDate}. Choose a forecast date with sales history.`,
      );
    }
  }

  /**
   * Lấy doanh thu theo ngày từ PostgreSQL.
   * Chỉ tính món SERVED thuộc đơn SERVED hoặc COMPLETED,
   * với quantity > 0.
   */
  async getDailyRevenueHistory(
    startDate: string,
    endDate: string,
  ): Promise<{ date: string; daily_revenue: number }[]> {
    this.validateDate(startDate);
    this.validateDate(endDate);

    if (startDate > endDate) {
      throw new BadRequestException(
        'startDate cannot be after endDate.',
      );
    }

    const start = new Date(
      `${startDate}T00:00:00.000Z`,
    );

    const end = new Date(
      `${endDate}T00:00:00.000Z`,
    );

    end.setUTCDate(end.getUTCDate() + 1);

    try {
      const orderItems = await this.prisma.orderItem.findMany({
        where: {
          quantity: {
            gt: 0,
          },
          itemStatus: OrderItemStatus.SERVED,
          order: {
            status: {
              in: [
                OrderStatus.SERVED,
                OrderStatus.COMPLETED,
              ],
            },
            createdAt: {
              gte: start,
              lt: end,
            },
          },
        },
        select: {
          quantity: true,
          unitPrice: true,
          order: {
            select: {
              createdAt: true,
            },
          },
        },
      });

      const revenueByDate = new Map<string, number>();

      // Khởi tạo tất cả ngày với doanh thu bằng 0.
      const current = new Date(start);

      while (current < end) {
        const date = current.toISOString().slice(0, 10);

        revenueByDate.set(date, 0);

        current.setUTCDate(current.getUTCDate() + 1);
      }

      // Tổng hợp doanh thu từng ngày.
      for (const item of orderItems) {
        const date = item.order.createdAt
          .toISOString()
          .slice(0, 10);

        const revenue =
          Number(item.unitPrice) * item.quantity;

        revenueByDate.set(
          date,
          (revenueByDate.get(date) ?? 0) + revenue,
        );
      }

      return Array.from(
        revenueByDate,
        ([date, daily_revenue]) => ({
          date,
          daily_revenue: Number(daily_revenue.toFixed(2)),
        }),
      );
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Unable to retrieve daily revenue history.',
      );
    }
  }

  /**
   * Lấy đúng 30 ngày doanh thu trước ngày bắt đầu dự báo.
   */
  async getRevenueHistoryForForecast(
    startDate: string,
  ): Promise<number[]> {
    this.validateDate(startDate);

    const forecastStart = new Date(
      `${startDate}T00:00:00.000Z`,
    );

    // Ngày cuối cùng của dữ liệu lịch sử.
    const historyEnd = new Date(forecastStart);

    historyEnd.setUTCDate(
      historyEnd.getUTCDate() - 1,
    );

    // Lấy ngược lại 29 ngày để có tổng cộng 30 ngày.
    const historyStart = new Date(historyEnd);

    historyStart.setUTCDate(
      historyStart.getUTCDate() - 29,
    );

    const history = await this.getDailyRevenueHistory(
      historyStart.toISOString().slice(0, 10),
      historyEnd.toISOString().slice(0, 10),
    );

    if (history.length !== 30) {
      throw new InternalServerErrorException(
        'Revenue history must contain exactly 30 days.',
      );
    }

    return history.map(
      (item) => item.daily_revenue,
    );
  }

  /**
   * Gửi dữ liệu sang Python ML Service
   * để thực hiện dự báo doanh thu bằng XGBoost.
   */
  async forecastRevenue(
    startDate: string,
    horizon: number,
  ): Promise<RevenueForecastResponse> {
    this.validateDate(startDate);

    if (
      !Number.isInteger(horizon) ||
      horizon < 1 ||
      horizon > 365
    ) {
      throw new BadRequestException(
        'Horizon must be an integer between 1 and 365.',
      );
    }

    const mlServiceUrl = process.env.ML_SERVICE_URL;

    if (!mlServiceUrl) {
      throw new ServiceUnavailableException(
        'ML_SERVICE_URL is not configured.',
      );
    }

    // Bước 1: Lấy 30 ngày doanh thu lịch sử.
    const history =
      await this.getRevenueHistoryForForecast(startDate);
    this.requireSalesHistory(history.some((amount) => amount > 0), startDate);

    try {
      // Bước 2: Gửi dữ liệu sang Python ML Service.
      const response = await firstValueFrom(
        this.httpService.post<RevenueForecastResponse>(
          `${mlServiceUrl.replace(/\/+$/, '')}/forecast/revenue`,
          {
            history,
            start_date: startDate,
            horizon,
          },
        ),
      );

      const daily = response.data?.data;
      if (
        !response.data?.success ||
        !Array.isArray(daily) ||
        daily.length !== horizon ||
        daily.some((point) =>
          !Number.isFinite(point.predicted_revenue) || point.predicted_revenue < 0,
        )
      ) {
        throw new ServiceUnavailableException('Incomplete revenue forecast from ML service.');
      }
      return response.data;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException(
        this.formatMlServiceError(
          error,
          'Unable to connect to Revenue Forecasting ML Service',
        ),
      );
    }
  }

  private formatMlServiceError(error: unknown, prefix: string): string {
    if (error && typeof error === 'object') {
      const errObj = error as {
        code?: string;
        message?: string;
        name?: string;
        response?: { status?: number; data?: { detail?: unknown; message?: unknown } };
      };
      const status = errObj.response?.status;
      const detail =
        typeof errObj.response?.data?.detail === 'string'
          ? errObj.response.data.detail
          : typeof errObj.response?.data?.message === 'string'
            ? errObj.response.data.message
            : undefined;
      if (status) {
        return detail
          ? `${prefix} (ML HTTP ${status}: ${detail}).`
          : `${prefix} (ML HTTP ${status}).`;
      }
      if (errObj.code === 'ECONNREFUSED' || errObj.code === 'ENOTFOUND') {
        return `${prefix} (${errObj.code}: ML service is unreachable).`;
      }
      if (
        errObj.code === 'ECONNABORTED' ||
        errObj.code === 'ETIMEDOUT' ||
        errObj.name === 'TimeoutError'
      ) {
        return `${prefix} (request to ML service timed out).`;
      }
      if (typeof errObj.message === 'string' && errObj.message.trim().length > 0) {
        return `${prefix} (${errObj.message.trim()}).`;
      }
    }
    return `${prefix}.`;
  }

  /**
   * Dự báo nhu cầu từng món ăn bằng XGBoost.
   */
  async forecastDemand(startDate: string, horizon: number) {
    this.validateDate(startDate);

    if (!Number.isInteger(horizon) || horizon < 1 || horizon > 365) {
      throw new BadRequestException('Horizon must be an integer between 1 and 365.');
    }

    const mlServiceUrl = process.env.ML_SERVICE_URL;
    if (!mlServiceUrl) {
      throw new ServiceUnavailableException('ML_SERVICE_URL is not configured.');
    }

    const forecastStart = new Date(`${startDate}T00:00:00.000Z`);
    const historyEnd = new Date(forecastStart);
    const historyStart = new Date(forecastStart);
    historyStart.setUTCDate(historyStart.getUTCDate() - 30);

    const dateKeys: string[] = [];
    const cursor = new Date(historyStart);
    while (cursor < historyEnd) {
      dateKeys.push(cursor.toISOString().slice(0, 10));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    const [menuItems, orderItems] = await Promise.all([
      this.prisma.menuItem.findMany({
        where: { isAvailable: true },
        orderBy: [{ category: { displayOrder: 'asc' } }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          price: true,
          category: { select: { name: true } },
          recipes: {
            select: {
              quantityRequired: true,
              inventoryItem: { select: { id: true, itemName: true, unit: true } },
            },
          },
        },
      }),
      this.prisma.orderItem.findMany({
        where: {
          quantity: { gt: 0 },
          itemStatus: OrderItemStatus.SERVED,
          order: {
            status: { in: [OrderStatus.SERVED, OrderStatus.COMPLETED] },
            createdAt: { gte: historyStart, lt: historyEnd },
          },
        },
        select: {
          menuItemId: true,
          quantity: true,
          order: { select: { createdAt: true } },
        },
      }),
    ]);

    const demandMap = new Map<string, Map<string, number>>();
    for (const oi of orderItems) {
      const dateStr = oi.order.createdAt.toISOString().slice(0, 10);
      if (!demandMap.has(oi.menuItemId)) demandMap.set(oi.menuItemId, new Map());
      const byDate = demandMap.get(oi.menuItemId)!;
      byDate.set(dateStr, (byDate.get(dateStr) ?? 0) + oi.quantity);
    }

    this.requireSalesHistory(menuItems.some((item) => demandMap.has(item.id)), startDate);
    const baseUrl = mlServiceUrl.replace(/\/+$/, '');
    const items = await Promise.all(
      menuItems.map(async (item) => {
        const byDate = demandMap.get(item.id);
        const history = dateKeys.map((d) => byDate?.get(d) ?? 0);
        try {
          const res = await firstValueFrom(
            this.httpService.post<{
              success: boolean;
              model: string;
              data: { date: string; menu_item: string; predicted_demand: number }[];
            }>(`${baseUrl}/forecast/demand`, {
              history,
              start_date: startDate,
              horizon,
              menu_item: item.name,
            }),
          );
          const daily = res.data?.data;
          if (
            !res.data?.success ||
            !Array.isArray(daily) ||
            daily.length !== horizon ||
            daily.some((point) =>
              point.menu_item !== item.name ||
              !Number.isFinite(point.predicted_demand) ||
              point.predicted_demand < 0,
            )
          ) {
            throw new ServiceUnavailableException(`Incomplete demand forecast for ${item.name}.`);
          }
          const totalPredictedDemand = Number(
            daily.reduce((s, d) => s + d.predicted_demand, 0).toFixed(2),
          );
          const price = Number(item.price || 0);
          const ingredients = (item.recipes ?? []).map((r) => ({
            ingredientId: r.inventoryItem.id,
            name: r.inventoryItem.itemName,
            unit: r.inventoryItem.unit,
            qtyPerServing: Number(r.quantityRequired),
            totalRequired: Number((totalPredictedDemand * Number(r.quantityRequired)).toFixed(3)),
          }));
          return {
            menuItemId: item.id,
            name: item.name,
            category: item.category?.name ?? 'Menu',
            price,
            history30: history,
            totalPredictedDemand,
            expectedRevenue: Number((totalPredictedDemand * price).toFixed(2)),
            ingredients,
            daily,
          };
        } catch (error) {
          if (error instanceof ServiceUnavailableException) throw error;
          throw new ServiceUnavailableException(
            this.formatMlServiceError(
              error,
              `Demand forecast unavailable for ${item.name}`,
            ),
          );
        }
      }),
    );

    return {
      success: true,
      model: 'XGBoost',
      forecast_type: 'demand',
      start_date: startDate,
      horizon,
      items,
    };
  }


  /**
   * Dự báo nhu cầu nguyên liệu dựa trên kết quả
   * Demand Forecasting và định lượng trong recipes.
   */
  async forecastIngredientDemand(
    startDate: string,
    horizon: number,
    period: 'daily' | 'weekly' | 'monthly' = 'daily',
  ) {
    this.validateDate(startDate);

    if (!Number.isInteger(horizon) || horizon < 1 || horizon > 365) {
      throw new BadRequestException(
        'Horizon must be an integer between 1 and 365.',
      );
    }

    if (!['daily', 'weekly', 'monthly'].includes(period)) {
      throw new BadRequestException(
        'Period must be daily, weekly, or monthly.',
      );
    }

    // 1. Lấy toàn bộ món ăn đang được kinh doanh.
    const menuItems = await this.prisma.menuItem.findMany({
      where: { isAvailable: true },
      select: { id: true, name: true },
    });

    if (!menuItems.length) {
      throw new InternalServerErrorException(
        'No available menu items found.',
      );
    }

    // 2. Kiểm tra tất cả món ăn đều có công thức.
    const recipes = await this.prisma.recipe.findMany({
      where: {
        menuItemId: { in: menuItems.map((item) => item.id) },
      },
      select: {
        menuItemId: true,
        quantityRequired: true,
        inventoryItem: {
          select: {
            id: true,
            itemName: true,
            unit: true,
            currentStock: true,
            minAlertThreshold: true,
          },
        },
      },
    });

    const menuItemsWithRecipes = new Set(
      recipes.map((recipe) => recipe.menuItemId),
    );

    const missingRecipes = menuItems.filter(
      (item) => !menuItemsWithRecipes.has(item.id),
    );

    if (missingRecipes.length) {
      throw new InternalServerErrorException(
        `Missing recipes for: ${missingRecipes.map((item) => item.name).join(', ')}`,
      );
    }

    // 3. Kiểm tra đơn vị nguyên liệu.
    const invalidUnits = recipes
      .filter((recipe) => recipe.inventoryItem.unit !== 'kg')
      .map((recipe) => recipe.inventoryItem.itemName);

    if (invalidUnits.length) {
      throw new InternalServerErrorException(
        `Ingredients must use kg: ${[...new Set(invalidUnits)].join(', ')}`,
      );
    }

    // 4. Gọi Demand Forecasting hiện có.
    const demandForecast = await this.forecastDemand(
      startDate,
      horizon,
    );

    if (demandForecast.items.length !== menuItems.length) {
      throw new ServiceUnavailableException(
        'Incomplete menu demand forecast. Ingredient forecast was cancelled.',
      );
    }

    // 5. Tạo ánh xạ dự báo món ăn theo ID.
    const forecastByMenuItem = new Map(
      demandForecast.items.map((item) => [
        item.menuItemId,
        item.daily,
      ]),
    );

    const missingForecast = menuItems.filter(
      (item) => !forecastByMenuItem.has(item.id),
    );

    if (missingForecast.length) {
      throw new ServiceUnavailableException(
        `Missing demand forecast for: ${missingForecast.map((item) => item.name).join(', ')}`,
      );
    }

    // 6. Tính nhu cầu nguyên liệu theo từng ngày.
    const ingredientMap = new Map<
      string,
      {
        ingredientId: string;
        ingredient: string;
        unit: string;
        currentStock: number;
        minAlertThreshold: number;
        dailyDemand: Map<string, number>;
      }
    >();

    for (const recipe of recipes) {
      const ingredient = recipe.inventoryItem;

      if (!ingredientMap.has(ingredient.id)) {
        ingredientMap.set(ingredient.id, {
          ingredientId: ingredient.id,
          ingredient: ingredient.itemName,
          unit: ingredient.unit,
          currentStock: Number(ingredient.currentStock),
          minAlertThreshold: Number(ingredient.minAlertThreshold),
          dailyDemand: new Map(),
        });
      }

      const target = ingredientMap.get(ingredient.id)!;
      const recipeQuantity = Number(recipe.quantityRequired);
      const dailyForecast = forecastByMenuItem.get(recipe.menuItemId)!;

      for (const forecast of dailyForecast) {
        const date = forecast.date;
        const predictedQuantity = Number(forecast.predicted_demand);

        if (
          !Number.isFinite(predictedQuantity) ||
          predictedQuantity < 0
        ) {
          throw new InternalServerErrorException(
            `Invalid predicted demand for ${date}.`,
          );
        }

        const requiredQuantity =
          predictedQuantity * recipeQuantity;

        target.dailyDemand.set(
          date,
          (target.dailyDemand.get(date) ?? 0) + requiredQuantity,
        );
      }
    }

    // 7. Tổng hợp nhu cầu theo ngày, tuần hoặc tháng.
    const getPeriodKey = (dateString: string): string => {
      const date = new Date(`${dateString}T00:00:00.000Z`);

      if (period === 'daily') {
        return dateString;
      }

      if (period === 'monthly') {
        return dateString.slice(0, 7);
      }

      // Tuần bắt đầu vào thứ Hai.
      const day = date.getUTCDay();
      const daysSinceMonday = (day + 6) % 7;

      date.setUTCDate(date.getUTCDate() - daysSinceMonday);

      return date.toISOString().slice(0, 10);
    };

    const ingredients = Array.from(ingredientMap.values()).map(
      (ingredient) => {
        const daily = Array.from(
          ingredient.dailyDemand.entries(),
        )
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, quantity]) => ({
            date,
            required_quantity: Number(quantity.toFixed(3)),
          }));

        const periodMap = new Map<string, number>();

        for (const item of daily) {
          const key = getPeriodKey(item.date);

          periodMap.set(
            key,
            (periodMap.get(key) ?? 0) + item.required_quantity,
          );
        }

        const forecastPeriods = Array.from(
          periodMap.entries(),
        )
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, quantity]) => ({
            period: key,
            required_quantity: Number(quantity.toFixed(3)),
          }));

        const totalRequired = Number(
          daily.reduce(
            (sum, item) => sum + item.required_quantity,
            0,
          ).toFixed(3),
        );

        const projectedStock = Number(
          (ingredient.currentStock - totalRequired).toFixed(3),
        );

        return {
          ingredientId: ingredient.ingredientId,
          ingredient: ingredient.ingredient,
          unit: ingredient.unit,
          current_stock: ingredient.currentStock,
          min_alert_threshold: ingredient.minAlertThreshold,
          total_required: totalRequired,
          projected_stock: projectedStock,
          alert: projectedStock <= ingredient.minAlertThreshold,
          daily,
          periods: forecastPeriods,
        };
      },
    );

    return {
      success: true,
      model: 'XGBoost + Recipe-based Calculation',
      forecast_type: 'ingredient_demand',
      start_date: startDate,
      horizon,
      period,
      unit: 'kg',
      total_ingredients: ingredients.length,
      ingredients,
    };
  }

}


