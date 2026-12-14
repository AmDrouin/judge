import { createServer } from 'node:http';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { loggerModule } from './app.module.js';
import { validateEnv } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { registry } from './observability/metrics.js';
import { OutboxModule } from './outbox/outbox.module.js';
import { OutboxWorker } from './outbox/outbox.worker.js';

/** Standalone outbox worker (its own Kubernetes Deployment): no HTTP API, only /metrics. */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    loggerModule,
    DatabaseModule,
    OutboxModule,
  ],
})
class WorkerModule {}

OutboxWorker.forceStart = true;
const app = await NestFactory.createApplicationContext(WorkerModule, { bufferLogs: true });
app.useLogger(app.get(Logger));
app.enableShutdownHooks();

const port = Number(process.env.METRICS_PORT ?? 9464);
createServer((req, res) => {
  if (req.url === '/metrics') {
    void registry
      .metrics()
      .then((body) => res.writeHead(200, { 'Content-Type': registry.contentType }).end(body));
  } else if (req.url === '/health') {
    res.writeHead(200).end('ok');
  } else {
    res.writeHead(404).end();
  }
}).listen(port);
