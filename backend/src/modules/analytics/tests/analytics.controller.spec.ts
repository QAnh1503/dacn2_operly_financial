import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AnalyticsController } from '../analytics.controller.js';
import type { AnalyticsService } from '../analytics.service.js';

describe('Manager analytics input validation', () => {
  const service = {
    getDemandForecast: vi.fn(), getInventoryIntelligence: vi.fn(),
    getRevenueAnalytics: vi.fn(), getRevenueForecast: vi.fn(),
  };
  const controller = new AnalyticsController(service as unknown as AnalyticsService);

  it.each(['NaN', 'Infinity', '-1', '1.5', '0', ''])('rejects invalid days %s', days => {
    expect(() => controller.getDemandForecast(days)).toThrow(BadRequestException);
    expect(() => controller.getInventoryIntelligence(days)).toThrow(BadRequestException);
  });

  it('keeps the existing default and accepts integer days', () => {
    controller.getDemandForecast();
    controller.getInventoryIntelligence('14');
    expect(service.getDemandForecast).toHaveBeenCalledWith(7);
    expect(service.getInventoryIntelligence).toHaveBeenCalledWith(14);
  });

  it('rejects unknown periods and horizons', () => {
    expect(() => controller.getRevenue('invalid' as never)).toThrow(BadRequestException);
    expect(() => controller.getRevenueForecast('invalid' as never)).toThrow(BadRequestException);
  });
});
