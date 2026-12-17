import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';

import { AnalyticsController, CustomerMenuController } from './analytics.controller.js';
import { AnalyticsService } from './analytics.service.js';

import { RevenueAnalyticsController } from './revenue-analytics.controller.js';
import { RevenueAnalyticsService } from './revenue-analytics.service.js';

import { DishProfitabilityController } from './dish-profitability.controller.js';
import { DishProfitabilityService } from './dish-profitability.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [
    AnalyticsController,
    CustomerMenuController,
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
