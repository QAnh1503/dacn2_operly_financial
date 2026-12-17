
import {
  Controller,
  Get,
  Query,
  ParseIntPipe,
} from '@nestjs/common';

import { AiService } from './ai.service.js';

@Controller('api/v1/ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
  ) {}

  /**
   * Lấy doanh thu thực tế theo ngày.
   */
  @Get('revenue-history')
  async getRevenueHistory(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.aiService.getDailyRevenueHistory(
      startDate,
      endDate,
    );
  }

  /**
   * Dự báo doanh thu bằng XGBoost.
   */
  @Get('revenue-forecast')
  async forecastRevenue(
    @Query('startDate') startDate: string,
    @Query('horizon', ParseIntPipe) horizon: number,
  ) {
    return this.aiService.forecastRevenue(
      startDate,
      horizon,
    );
  }

  /**
   * Dự báo nhu cầu món ăn bằng XGBoost.
   */
  @Get('demand-forecast')
  async forecastDemand(
    @Query('startDate') startDate: string,
    @Query('horizon', ParseIntPipe) horizon: number,
  ) {
    return this.aiService.forecastDemand(
      startDate,
      horizon,
    );
  }

    /**
   * Dự báo nhu cầu nguyên liệu theo ngày, tuần hoặc tháng.
   */
  @Get('ingredient-forecast')
  async forecastIngredientDemand(
    @Query('startDate') startDate: string,
    @Query('horizon', ParseIntPipe) horizon: number,
    @Query('period') period: 'daily' | 'weekly' | 'monthly' = 'daily',
  ) {
    return this.aiService.forecastIngredientDemand(
      startDate,
      horizon,
      period,
    );
  }
}
