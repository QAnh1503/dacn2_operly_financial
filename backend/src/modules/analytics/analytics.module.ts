import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';

import { AnalyticsController } from './analytics.controller.js';
import { AnalyticsService } from './analytics.service.js';

import { RevenueAnalyticsController } from './revenue-analytics.controller.js';
import { RevenueAnalyticsService } from './revenue-analytics.service.js';

import { DishProfitabilityController } from './dish-profitability.controller.js';
import { DishProfitabilityService } from './dish-profitability.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [
    AnalyticsController,
    RevenueAnalyticsController,
    DishProfitabilityController,
  ],
  providers: [
    AnalyticsService,
    RevenueAnalyticsService,
    DishProfitabilityService,
  ],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
