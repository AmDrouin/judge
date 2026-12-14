import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { toNodeHandler } from 'better-auth/node';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.js';
import { AUTH } from './identity/auth.guard.js';
import type { Auth } from './identity/auth.js';
import { httpMetrics } from './observability/metrics.js';

/** Builds the HTTP app. Shared by `main` and the e2e tests. */
export async function createApp() {
  // Better Auth reads the raw body itself: Nest's JSON parser is added after it.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();

  const express = app.getHttpAdapter().getInstance();
  express.use(httpMetrics);
  express.all('/auth/{*splat}', toNodeHandler(app.get<Auth>(AUTH)));
  app.useBodyParser('json', { limit: '100kb' });

  //Swagger to see all API route on /api
  const configSwagger = new DocumentBuilder()
    .setTitle('API Judge')
    .setDescription(
      'Here you can find all API routes available around Judge. Auth routes live under /auth (Better Auth).',
    )
    .setVersion('1.0')
    .addCookieAuth('better-auth.session_token')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, configSwagger);
  SwaggerModule.setup('api', app, documentFactory);
  return app;
}

async function bootstrap() {
  const app = await createApp();
  const port = app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true });
  await app.listen(port);
}

if (process.env.NODE_ENV !== 'test') await bootstrap();
