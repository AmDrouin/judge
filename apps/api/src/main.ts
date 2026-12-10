import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { Env } from './config/env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true });

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
