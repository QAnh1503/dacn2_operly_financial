import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { AnomalyStatus, RecommendationStatus, RoleName } from '../../generated/prisma/enums.js';
import { AnalyticsService } from './analytics.service.js';

function forecastDays(value?: string): number {
  if (value === undefined) return 7;
  const days = Number(value);
  if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(days) || days < 1) {
    throw new BadRequestException('days must be a positive integer');
  }
  return days;
}

@ApiTags('AI Analytics & Insights')
@Controller('api/v1/analytics')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@RequirePermissions('ANALYTICS_VIEW')
@Roles(RoleName.MANAGER)
@ApiBearerAuth('JWT-auth')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Manager Executive & Financial Intelligence Dashboard' })
  getDashboard() {
    return this.analyticsService.getDashboardSummary();
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Module 01: Revenue Analytics (Daily / Weekly / Monthly)' })
  getRevenue(@Query('period') period?: 'daily' | 'weekly' | 'monthly') {
    if (period !== undefined && !['daily', 'weekly', 'monthly'].includes(period)) {
      throw new BadRequestException('Unknown revenue period');
    }
    return this.analyticsService.getRevenueAnalytics(period ?? 'daily');
  }

  @Get('revenue-forecast')
  @ApiOperation({ summary: 'Module 02: ML Revenue Forecasting (XGBoost / LightGBM)' })
  getRevenueForecast(@Query('horizon') horizon?: '7d' | '4w' | '3m') {
    if (horizon !== undefined && !['7d', '4w', '3m'].includes(horizon)) {
      throw new BadRequestException('Unknown forecast horizon');
    }
    return this.analyticsService.getRevenueForecast(horizon ?? '7d');
  }

  @Get('demand-forecast')
  @ApiOperation({ summary: 'Module 03: ML Menu Demand Forecasting' })
  getDemandForecast(@Query('days') days?: string) {
    return this.analyticsService.getDemandForecast(forecastDays(days));
  }

  @Get('profitability')
  @ApiOperation({ summary: 'Module 04: Menu Profitability & BCG Matrix Analysis' })
  getProfitability() {
    return this.analyticsService.getProfitabilityAnalysis();
  }

  @Get('inventory-intelligence')
  @ApiOperation({ summary: 'Module 05: Inventory Intelligence (BOM + ROP + Safety Stock)' })
  getInventoryIntelligence(@Query('days') days?: string) {
    return this.analyticsService.getInventoryIntelligence(forecastDays(days));
  }

  @Get('anomalies')
  @ApiOperation({ summary: 'Module 06: Loss & Anomaly Detection (Isolation Forest)' })
  getAnomalies() {
    return this.analyticsService.getAnomalies();
  }

  @Post('anomalies/scan')
  @ApiOperation({ summary: 'Run heuristic/anomaly scan on live DB records' })
  runAnomalyScan() {
    return this.analyticsService.runAnomalyScan();
  }

  @Patch('anomalies/:id')
  @ApiOperation({ summary: 'Update anomaly investigation status' })
  updateAnomalyStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status', new ParseEnumPipe(AnomalyStatus)) status: AnomalyStatus,
  ) {
    return this.analyticsService.updateAnomalyStatus(id, status);
  }

  @Get('recommendations')
  @ApiOperation({ summary: 'Rule-based Recommendation Engine' })
  getRecommendations() {
    return this.analyticsService.getRecommendations();
  }

  @Patch('recommendations/:id')
  @ApiOperation({ summary: 'Update recommendation status (PENDING/ACCEPTED/REJECTED/COMPLETED)' })
  updateRecommendationStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status', new ParseEnumPipe(RecommendationStatus)) status: RecommendationStatus,
  ) {
    return this.analyticsService.updateRecommendationStatus(id, status);
  }
}

@ApiTags('Menu recommendations')
@Controller('api/v1/customer')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@RequirePermissions('MENU_VIEW')
@Roles(RoleName.CUSTOMER)
@ApiBearerAuth('JWT-auth')
export class CustomerMenuController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('recommendations')
  recommendations() {
    return this.analytics.customerRecommendations();
  }
}
