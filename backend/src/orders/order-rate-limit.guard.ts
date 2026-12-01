import { Injectable } from '@nestjs/common';
import { RateLimitGuard } from '../common/rate-limit.guard.js';

@Injectable()
export class OrderRateLimitGuard extends RateLimitGuard {
  constructor() {
    super(10, 60_000, 'Too many orders. Try again later.');
  }
}
