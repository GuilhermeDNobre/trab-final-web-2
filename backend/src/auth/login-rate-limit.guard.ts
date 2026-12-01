import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RateLimitGuard } from '../common/rate-limit.guard.js';

const DEFAULT_MAX_ATTEMPTS = 10;
const DEFAULT_WINDOW_MS = 60_000;

function parsePositiveInt(raw: unknown, fallback: number): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

@Injectable()
export class LoginRateLimitGuard extends RateLimitGuard {
  constructor(config: ConfigService) {
    super(
      parsePositiveInt(config.get('LOGIN_RATE_LIMIT_MAX'), DEFAULT_MAX_ATTEMPTS),
      parsePositiveInt(config.get('LOGIN_RATE_LIMIT_WINDOW_MS'), DEFAULT_WINDOW_MS),
      'Too many login attempts. Try again later.',
    );
  }
}
