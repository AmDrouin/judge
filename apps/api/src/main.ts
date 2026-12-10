import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import type { Env } from './config/env.js';

import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.useLogger(app.get(Logger));

  //Swagger to see all API route on /api
  const configSwagger = new DocumentBuilder()
    .setTitle('API Judge')
    .setDescription("Here you can find all API routes available around Judge.")
    .setVersion('1.0')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, configSwagger);
  SwaggerModule.setup('api', app, documentFactory);

  const port = app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true });

  await app.listen(port);
}
await bootstrap();
