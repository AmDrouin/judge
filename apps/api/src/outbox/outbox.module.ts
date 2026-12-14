import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { OutboxWorker } from './outbox.worker.js';

@Module({ imports: [AiModule], providers: [OutboxWorker], exports: [OutboxWorker] })
export class OutboxModule {}
