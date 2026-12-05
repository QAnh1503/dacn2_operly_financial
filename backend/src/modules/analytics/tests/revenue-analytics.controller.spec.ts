import { describe, expect, it, vi } from 'vitest';
import { RoleName } from '../../../generated/prisma/enums.js';
import { DateRangeQueryDto } from '../dto/date-range-query.dto.js';
import { RevenueTrendsQueryDto } from '../dto/revenue-trends-query.dto.js';
import { SalesBreakdownQueryDto } from '../dto/sales-breakdown-query.dto.js';
import { RevenueAnalyticsController } from '../revenue-analytics.controller.js';
import { RevenueAnalyticsService } from '../revenue-analytics.service.js';

describe('RevenueAnalyticsController', () => {
  const query: DateRangeQueryDto = {
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    timezone: 'Asia/Ho_Chi_Minh',
  };

  it('foundationCheck should return foundation response with parsed UTC intervals', () => {
    const prismaServiceMock = {} as any;
    const service = new RevenueAnalyticsService(prismaServiceMock);
    const controller = new RevenueAnalyticsController(service);

    const result = controller.foundationCheck(query);

    expect(result.status).toBe('ok');
    expect(result.parsedRange.startDate).toBe('2026-10-01');
    expect(result.parsedRange.endDate).toBe('2026-10-31');
    expect(result.parsedRange.startUtc).toBe('2026-10-01T00:00:00.000Z');
    expect(result.parsedRange.endExclusiveUtc).toBe('2026-11-01T00:00:00.000Z');
    expect(result.parsedRange.durationDays).toBe(31);
    expect(result.parsedRange.prevStartDate).toBe('2026-08-31');
    expect(result.parsedRange.prevEndDate).toBe('2026-09-30');
  });

  it('getRevenueOverview should delegate to service.getRevenueOverview', async () => {
    const mockOverview = {
      period: { startDate: '2026-10-01', endDate: '2026-10-31', timezone: 'Asia/Ho_Chi_Minh' },
      invoiced: {} as any,
      collected: {} as any,
      operations: {} as any,
      reconciliation: {} as any,
      comparison: {} as any,
    };
    const serviceMock = {
      getRevenueOverview: vi.fn().mockResolvedValue(mockOverview),
    } as unknown as RevenueAnalyticsService;

    const controller = new RevenueAnalyticsController(serviceMock);
    const result = await controller.getRevenueOverview(query);

    expect(result).toBe(mockOverview);
    expect(serviceMock.getRevenueOverview).toHaveBeenCalledWith(query);
  });

  it('getRevenueTrends should delegate to service.getRevenueTrends', async () => {
    const mockTrends = { period: {}, data: [], summary: {} } as any;
    const trendsQuery: RevenueTrendsQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
      interval: 'day',
    };
    const serviceMock = {
      getRevenueTrends: vi.fn().mockResolvedValue(mockTrends),
    } as unknown as RevenueAnalyticsService;

    const controller = new RevenueAnalyticsController(serviceMock);
    const result = await controller.getRevenueTrends(trendsQuery);

    expect(result).toBe(mockTrends);
    expect(serviceMock.getRevenueTrends).toHaveBeenCalledWith(trendsQuery);
  });

  it('getRevenueSalesBreakdown should delegate to service.getRevenueSalesBreakdown', async () => {
    const mockBreakdown = { period: {}, dishSales: {}, categoryBreakdown: {}, paymentMethods: {} } as any;
    const breakdownQuery: SalesBreakdownQueryDto = {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      timezone: 'Asia/Ho_Chi_Minh',
      limit: 10,
    };
    const serviceMock = {
      getRevenueSalesBreakdown: vi.fn().mockResolvedValue(mockBreakdown),
    } as unknown as RevenueAnalyticsService;

    const controller = new RevenueAnalyticsController(serviceMock);
    const result = await controller.getRevenueSalesBreakdown(breakdownQuery);

    expect(result).toBe(mockBreakdown);
    expect(serviceMock.getRevenueSalesBreakdown).toHaveBeenCalledWith(breakdownQuery);
  });

  it('should have Admin and Manager roles metadata defined on all endpoints', () => {
    const foundationRoles = Reflect.getMetadata('roles', RevenueAnalyticsController.prototype.foundationCheck);
    expect(foundationRoles).toEqual([RoleName.ADMIN, RoleName.MANAGER]);

    const overviewRoles = Reflect.getMetadata('roles', RevenueAnalyticsController.prototype.getRevenueOverview);
    expect(overviewRoles).toEqual([RoleName.ADMIN, RoleName.MANAGER]);

    const trendsRoles = Reflect.getMetadata('roles', RevenueAnalyticsController.prototype.getRevenueTrends);
    expect(trendsRoles).toEqual([RoleName.ADMIN, RoleName.MANAGER]);

    const breakdownRoles = Reflect.getMetadata('roles', RevenueAnalyticsController.prototype.getRevenueSalesBreakdown);
    expect(breakdownRoles).toEqual([RoleName.ADMIN, RoleName.MANAGER]);
  });
});
