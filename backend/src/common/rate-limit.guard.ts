import { CanActivate, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';

const MAX_TRACKED_KEYS = 1000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

// Fixed window limit per client IP, kept in memory
export abstract class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, RateLimitBucket>();

  protected constructor(
    private readonly maxAttempts: number,
    private readonly windowMs: number,
    private readonly message: string,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const key = request.ip || request.socket?.remoteAddress || 'unknown';
    const now = Date.now();

    if (this.buckets.size >= MAX_TRACKED_KEYS) {
      this.pruneExpired(now);
    }

    const existing = this.buckets.get(key);
    const bucket: RateLimitBucket =
      !existing || existing.resetAt <= now
        ? { count: 0, resetAt: now + this.windowMs }
        : existing;

    bucket.count += 1;
    this.buckets.set(key, bucket);

    const remaining = Math.max(0, this.maxAttempts - bucket.count);
    response.setHeader('X-RateLimit-Limit', String(this.maxAttempts));
    response.setHeader('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > this.maxAttempts) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      response.setHeader('Retry-After', String(retryAfterSeconds));
      throw new HttpException(this.message, HttpStatus.TOO_MANY_REQUESTS);
    }

    return true;
  }

  reset(): void {
    this.buckets.clear();
  }

  private pruneExpired(now: number): void {
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
