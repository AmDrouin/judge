import { Global, Module } from '@nestjs/common';
import { BillingController } from './billing.controller.js';
import { BillingService } from './billing.service.js';
import { PlusGuard } from './plus.guard.js';

@Global()
@Module({
  controllers: [BillingController],
  providers: [BillingService, PlusGuard],
  exports: [BillingService, PlusGuard],
})
export class BillingModule {}
