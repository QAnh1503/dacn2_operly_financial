import { CanActivate, ExecutionContext, HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { performance } from 'node:perf_hooks';

type Bucket = { count: number; resetAt: number };

/** Per-process limits. Multi-instance deployments need a shared limiter at the edge/store. */
@Injectable()
export class QrRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();
  private readonly windowMs = 60_000;
  private readonly capacity = 10_000;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: { userId: string }; socket?: { remoteAddress?: string } }>();
    const response = context.switchToHttp().getResponse<{ setHeader(name: string, value: string): void }>();
    if (!request.user?.userId) throw new UnauthorizedException('Authentication is required');
    const now = performance.now();
    // Fixed windows expire in insertion order. Incrementing a bucket never moves its deadline.
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt > now) break;
      this.buckets.delete(key);
    }
    // Use the direct peer address, never an untrusted X-Forwarded-For value.
    const limits = [[`user:${request.user.userId}`, 30], [`ip:${request.socket?.remoteAddress ?? 'unknown'}`, 120]] as const;
    let newKeys = 0;
    let retryAt = 0;
    for (const [key, limit] of limits) {
      const bucket = this.buckets.get(key);
      if (!bucket) newKeys++;
      else if (bucket.count >= limit) retryAt = Math.max(retryAt, bucket.resetAt);
    }
    const expirations = this.buckets.values();
    for (let excess = this.buckets.size + newKeys - this.capacity; excess > 0; excess--) {
      retryAt = Math.max(retryAt, expirations.next().value!.resetAt);
    }
    if (retryAt > now) {
      response.setHeader('Retry-After', String(Math.ceil((retryAt - now) / 1000)));
      response.setHeader('Cache-Control', 'no-store');
      throw new HttpException('Too many QR resolution requests; retry later', 429);
    }
    for (const [key] of limits) {
      const bucket = this.buckets.get(key) ?? { count: 0, resetAt: now + this.windowMs };
      bucket.count++;
      this.buckets.set(key, bucket);
    }
    return true;
  }
}
