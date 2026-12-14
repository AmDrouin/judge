import { type CanActivate, type ExecutionContext, HttpException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type { Viewer } from '../identity/auth.guard.js';
import { BillingService } from './billing.service.js';

/** Paid feature gate: 402 Payment Required without the Judge+ entitlement. */
@Injectable()
export class PlusGuard implements CanActivate {
  constructor(private readonly billing: BillingService) {}

  async canActivate(ctx: ExecutionContext) {
    const viewer = ctx.switchToHttp().getRequest<Request & { viewer?: Viewer | null }>().viewer;
    if (viewer && (await this.billing.has(viewer.id))) return true;
    throw new HttpException('Judge+ required', 402);
  }
}
