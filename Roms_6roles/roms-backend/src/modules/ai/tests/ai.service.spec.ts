import { ServiceUnavailableException } from '@nestjs/common';
import type { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { AiService } from '../ai.service.js';

function createAiServiceWithPostMock(
  postImpl: ReturnType<typeof vi.fn>,
): AiService {
  const prisma = {} as unknown as PrismaService;

  const httpService = {
    post: postImpl,
  } as unknown as HttpService;

  const service = new AiService(prisma, httpService);
  const history = Array.from({ length: 30 }, (_, idx) => ({
    date: `2025-12-${String(idx + 1).padStart(2, '0')}`,
    daily_revenue: idx === 29 ? 200 : 0,
  }));
  vi.spyOn(service, 'getDailyRevenueHistory').mockResolvedValue(history);
  return service;
}

describe('AiService ML proxy error diagnostics', () => {
  const originalMlUrl = process.env.ML_SERVICE_URL;

  beforeEach(() => {
    process.env.ML_SERVICE_URL = 'http://127.0.0.1:8000';
  });

  afterEach(() => {
    if (originalMlUrl === undefined) {
      delete process.env.ML_SERVICE_URL;
    } else {
      process.env.ML_SERVICE_URL = originalMlUrl;
    }
  });

  it('returns forecast data when ML service succeeds', async () => {
    const postMock = vi.fn().mockReturnValue(
      of({
        data: {
          success: true,
          model: 'xgboost',
          forecast_type: 'revenue',
          data: [{ date: '2026-01-01', predicted_revenue: 2000 }],
        },
      }),
    );
    const service = createAiServiceWithPostMock(postMock);

    const result = await service.forecastRevenue('2026-01-01', 1);
    expect(result.data).toEqual([
      { date: '2026-01-01', predicted_revenue: 2000 },
    ]);
  });

  it('reports ECONNREFUSED specifically instead of opaque message', async () => {
    const postMock = vi.fn().mockReturnValue(
      throwError(() =>
        Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:8000'), {
          code: 'ECONNREFUSED',
        }),
      ),
    );
    const service = createAiServiceWithPostMock(postMock);

    await expect(service.forecastRevenue('2026-01-01', 7)).rejects.toThrowError(
      new ServiceUnavailableException(
        'Unable to connect to Revenue Forecasting ML Service (ECONNREFUSED: ML service is unreachable).',
      ),
    );
  });

  it('reports timeout specifically when ML request aborts', async () => {
    const postMock = vi.fn().mockReturnValue(
      throwError(() =>
        Object.assign(new Error('timeout of 15000ms exceeded'), {
          code: 'ECONNABORTED',
        }),
      ),
    );
    const service = createAiServiceWithPostMock(postMock);

    await expect(service.forecastRevenue('2026-01-01', 7)).rejects.toThrowError(
      new ServiceUnavailableException(
        'Unable to connect to Revenue Forecasting ML Service (request to ML service timed out).',
      ),
    );
  });

  it('surfaces upstream ML HTTP status and detail message', async () => {
    const postMock = vi.fn().mockReturnValue(
      throwError(() => ({
        response: {
          status: 400,
          data: { detail: 'Unknown menu_item: California Rollllll' },
        },
      })),
    );
    const service = createAiServiceWithPostMock(postMock);

    await expect(service.forecastRevenue('2026-01-01', 7)).rejects.toThrowError(
      new ServiceUnavailableException(
        'Unable to connect to Revenue Forecasting ML Service (ML HTTP 400: Unknown menu_item: California Rollllll).',
      ),
    );
  });
});
