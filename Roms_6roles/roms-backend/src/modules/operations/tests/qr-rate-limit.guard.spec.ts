import type { ExecutionContext } from '@nestjs/common';
import { performance } from 'node:perf_hooks';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QrRateLimitGuard } from '../guards/qr-rate-limit.guard.js';

function context(userId: string | undefined = 'customer', ip = 'direct-peer') {
  const headers = new Map<string, string>();
  return {
    headers,
    ctx: { switchToHttp: () => ({
      getRequest: () => ({ user: userId ? { userId } : undefined, socket: { remoteAddress: ip }, headers: { 'x-forwarded-for': Math.random().toString() } }),
      getResponse: () => ({ setHeader: (key: string, value: string) => headers.set(key, value) }),
    }) } as unknown as ExecutionContext,
  };
}

afterEach(() => vi.restoreAllMocks());

describe('QR per-process rate limiting', () => {
  it('requires authentication without allocating a bucket', () => {
    const guard = new QrRateLimitGuard();
    const { ctx } = context('');
    expect(() => guard.canActivate(ctx)).toThrow('Authentication is required');
  });
  it('limits each user to 30 requests and supplies safe retry headers', () => {
    const guard = new QrRateLimitGuard();
    const { ctx, headers } = context();
    for (let i = 0; i < 30; i++) expect(guard.canActivate(ctx)).toBe(true);
    expect(() => guard.canActivate(ctx)).toThrow('Too many QR resolution requests');
    expect(Number(headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(headers.get('Cache-Control')).toBe('no-store');
  });
  it('limits the direct peer across accounts despite spoofed forwarding headers', () => {
    const guard = new QrRateLimitGuard();
    for (let i = 0; i < 120; i++) guard.canActivate(context(`user-${i}`).ctx);
    expect(() => guard.canActivate(context('another-account').ctx)).toThrow('Too many QR resolution requests');
    expect(guard.canActivate(context('another-account', 'other-peer').ctx)).toBe(true);
  });
  it('expires buckets and permits a fresh window', () => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1_000);
    const guard = new QrRateLimitGuard();
    for (let i = 0; i < 30; i++) guard.canActivate(context().ctx);
    clock.mockReturnValue(61_000);
    expect(guard.canActivate(context().ctx)).toBe(true);
  });
  it('fails closed at bounded capacity without evicting active user limits', () => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1_000);
    const guard = new QrRateLimitGuard();
    for (let i = 0; i < 5_000; i++) guard.canActivate(context(`user-${i}`, `peer-${i}`).ctx);
    expect(() => guard.canActivate(context('overflow', 'overflow-peer').ctx)).toThrow('Too many QR resolution requests');
    expect(guard.canActivate(context('user-0', 'peer-0').ctx)).toBe(true);
    clock.mockReturnValue(61_000);
    expect(guard.canActivate(context('overflow', 'overflow-peer').ctx)).toBe(true);
  });
});
