import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { LoggerModule } from 'nestjs-pino';
import { AiModule } from './ai/ai.module.js';
import { BillingModule } from './billing/billing.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { CommunityModule } from './community/community.module.js';
import { validateEnv, type Env } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health/health.controller.js';
import { IdentityModule } from './identity/identity.module.js';
import { JournalModule } from './journal/journal.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { MetricsController } from './observability/metrics.controller.js';
import { OutboxModule } from './outbox/outbox.module.js';
import { SocialModule } from './social/social.module.js';

export const loggerModule = LoggerModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService<Env, true>) => {
    const isProd = config.get('NODE_ENV', { infer: true }) === 'production';
    const isTest = config.get('NODE_ENV', { infer: true }) === 'test';
    return {
      pinoHttp: {
        level: isTest ? 'silent' : 'info',
        genReqId: (req) => {
          return req.headers['x-request-id'] ?? randomUUID();
        },
        transport: !isProd && !isTest ? { target: 'pino-pretty' } : undefined,
        autoLogging: { ignore: (req) => req.url === '/metrics' || req.url === '/health' },
      },
    };
  },
});

/** Modular monolith: one Nest module per business module, each owning its tables. */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    loggerModule,
    DatabaseModule,
    IdentityModule,
    BillingModule,
    CatalogModule,
    JournalModule,
    SocialModule,
    CommunityModule,
    NotificationsModule,
    AiModule,
    OutboxModule,
  ],
  controllers: [HealthController, MetricsController],
})
export class AppModule {}
