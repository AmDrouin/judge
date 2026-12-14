import { Controller, Delete, ForbiddenException, HttpCode, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { Authenticated, CurrentViewer, type Viewer } from '../identity/auth.guard.js';
import { BillingService } from './billing.service.js';

@Controller('v1/billing')
@Authenticated()
export class BillingController {
  constructor(
    private readonly billing: BillingService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Stub checkout: grants 30 days of Judge+ without payment, outside production only. */
  @Post('dev-checkout')
  @HttpCode(204)
  async devCheckout(@CurrentViewer() viewer: Viewer) {
    if (
      this.config.get('NODE_ENV', { infer: true }) === 'production' &&
      !this.config.get('ALLOW_DEV_CHECKOUT', { infer: true })
    ) {
      throw new ForbiddenException('Payments are not wired yet');
    }
    await this.billing.grant(viewer.id, 'dev-checkout');
  }

  @Delete('subscription')
  @HttpCode(204)
  async cancel(@CurrentViewer() viewer: Viewer) {
    await this.billing.revoke(viewer.id);
  }
}
