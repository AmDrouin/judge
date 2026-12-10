import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { validateEnv } from './config/env.js';
import { LoggerModule } from 'nestjs-pino';
import { Env } from './config/env.js';
import { HealthController } from './config/health/health.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isProd =
          config.get<ConfigService<Env, true>>('NODE_ENV', { infer: true }) === 'production';
        return {
          pinoHttp: {
            genReqId: (req) => {
              return req.headers['x-request-id'] ?? randomUUID();
            },
            transport: !isProd ? { target: 'pino-pretty' } : undefined,
          },
        };
      },
    }),
  ],

  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
