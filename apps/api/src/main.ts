import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import type { Env } from './config/env.js';


async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  const port = app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true });

  await app.listen(port);
}
await bootstrap();
