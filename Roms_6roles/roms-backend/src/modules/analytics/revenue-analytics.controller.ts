import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { RoleName } from '../../generated/prisma/enums.js';
import { AnalyticsFoundationResponseDto } from './dto/analytics-foundation.dto.js';
import { DateRangeQueryDto, HistoricalReportQueryDto } from './dto/date-range-query.dto.js';
import { RevenueOverviewResponseDto } from './dto/revenue-overview.dto.js';
import { RevenueTrendsQueryDto } from './dto/revenue-trends-query.dto.js';
import { RevenueTrendsResponseDto } from './dto/revenue-trends.dto.js';
import { SalesBreakdownQueryDto } from './dto/sales-breakdown-query.dto.js';
import { RevenueSalesBreakdownResponseDto } from './dto/revenue-sales-breakdown.dto.js';
import { RevenueAnalyticsService } from './revenue-analytics.service.js';

@ApiTags('AI Analytics & Insights')
@Controller('api/v1/analytics/revenue')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@RequirePermissions('REPORT_VIEW')
@ApiBearerAuth('JWT-auth')
export class RevenueAnalyticsController {
  constructor(
    private readonly revenueAnalyticsService: RevenueAnalyticsService,
  ) {}

  @Get('foundation-check')
  @Roles(RoleName.MANAGER)
  @ApiOperation({
    summary: 'Validate date-range parsing and analytics foundation access',
    description:
      'Parses consumer calendar date boundaries into Asia/Ho_Chi_Minh UTC half-open intervals [startUtc, endExclusiveUtc) and verifies Manager authorization.',
  })
  @ApiResponse({
    status: 200,
    description: 'Date range validated and parsed successfully',
    type: AnalyticsFoundationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid calendar date format or inverted date range',
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - requires MANAGER role',
  })
  foundationCheck(
    @Query() query: DateRangeQueryDto,
  ): AnalyticsFoundationResponseDto {
    const parsed = this.revenueAnalyticsService.validateDateRange(query);
    return {
      status: 'ok',
      message:
        'Analytics foundation and date-range parsing initialized successfully',
      parsedRange: {
        startDate: parsed.startDate,
        endDate: parsed.endDate,
        timezone: parsed.timezone,
        startUtc: parsed.startUtc.toISOString(),
        endExclusiveUtc: parsed.endExclusiveUtc.toISOString(),
        durationDays: parsed.durationDays,
        prevStartDate: parsed.prevStartDate,
        prevEndDate: parsed.prevEndDate,
        prevStartUtc: parsed.prevStartUtc.toISOString(),
        prevEndExclusiveUtc: parsed.prevEndExclusiveUtc.toISOString(),
      },
    };
  }

  @Get('overview')
  @Roles(RoleName.MANAGER)
  @ApiOperation({
    summary: 'Get consolidated Revenue Overview metrics',
    description:
      'Returns invoiced billing sales, collected revenue net of refunds, realized kitchen operations, independent variance reconciliation, and dynamically queried period-over-period comparison.',
  })
  @ApiResponse({
    status: 200,
    description: 'Revenue overview metrics calculated successfully',
    type: RevenueOverviewResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid calendar date format or inverted date range',
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - requires MANAGER role',
  })
  getRevenueOverview(
    @Query() query: HistoricalReportQueryDto,
  ): Promise<RevenueOverviewResponseDto> {
    return this.revenueAnalyticsService.getRevenueOverview(query);
  }

  @Get('trends')
  @Roles(RoleName.MANAGER)
  @ApiOperation({
    summary: 'Get time-series Revenue Trends',
    description:
      'Returns daily, weekly, or monthly revenue trend buckets for the requested period. ' +
      'All buckets are zero-filled (no gaps). ' +
      'Optionally compares against a custom comparison date range to compute growth/decline. ' +
      'Uses Asia/Ho_Chi_Minh operational boundaries and Decimal-safe monetary arithmetic.',
  })
  @ApiResponse({
    status: 200,
    description: 'Revenue trends calculated successfully',
    type: RevenueTrendsResponseDto,
  })
  @ApiResponse({
    status: 400,
    description:
      'Invalid date format, inverted date range, or incomplete comparison date pair',
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - requires MANAGER role',
  })
  getRevenueTrends(
    @Query() query: RevenueTrendsQueryDto,
  ): Promise<RevenueTrendsResponseDto> {
    return this.revenueAnalyticsService.getRevenueTrends(query);
  }

  @Get('sales-breakdown')
  @Roles(RoleName.MANAGER)
  @ApiOperation({
    summary: 'Get Revenue Sales Breakdown by dish, category, and payment method',
    description:
      'Returns: (A) Top and bottom selling dishes ranked by quantity sold with gross revenue contribution; ' +
      '(B) Revenue distribution across menu categories; ' +
      '(C) Payment method breakdown (CASH, BANK_TRANSFER, VNPAY, MOMO) with net collected revenue per method. ' +
      'Cancelled orders and REJECTED order items are excluded from dish and category metrics. ' +
      'Only SUCCESS and REFUNDED payments are included in payment method metrics. ' +
      'All monetary calculations use Decimal-safe arithmetic.',
  })
  @ApiResponse({
    status: 200,
    description: 'Sales breakdown calculated successfully',
    type: RevenueSalesBreakdownResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid date format or inverted date range',
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - requires MANAGER role',
  })
  getRevenueSalesBreakdown(
    @Query() query: SalesBreakdownQueryDto,
  ): Promise<RevenueSalesBreakdownResponseDto> {
    return this.revenueAnalyticsService.getRevenueSalesBreakdown(query);
  }
}
