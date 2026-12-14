import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { DB, type Database } from '../database/database.module.js';
import { createAuth } from './auth.js';
import { AUTH, SessionGuard } from './auth.guard.js';
import { MeController } from './me.controller.js';

@Global()
@Module({
  controllers: [MeController],
  providers: [
    {
      provide: AUTH,
      inject: [DB, ConfigService],
      useFactory: (db: Database, config: ConfigService<Env, true>) =>
        createAuth(db, {
          NODE_ENV: config.get('NODE_ENV', { infer: true }),
          BETTER_AUTH_SECRET: config.get('BETTER_AUTH_SECRET', { infer: true }),
          BETTER_AUTH_URL: config.get('BETTER_AUTH_URL', { infer: true }),
          WEB_ORIGIN: config.get('WEB_ORIGIN', { infer: true }),
          GITHUB_CLIENT_ID: config.get('GITHUB_CLIENT_ID', { infer: true }),
          GITHUB_CLIENT_SECRET: config.get('GITHUB_CLIENT_SECRET', { infer: true }),
          GOOGLE_CLIENT_ID: config.get('GOOGLE_CLIENT_ID', { infer: true }),
          GOOGLE_CLIENT_SECRET: config.get('GOOGLE_CLIENT_SECRET', { infer: true }),
        } as Env),
    },
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
  exports: [AUTH],
})
export class IdentityModule {}
