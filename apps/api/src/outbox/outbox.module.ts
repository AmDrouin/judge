import { Module } from '@nestjs/common';
import { EmbeddingsModule } from '../ai/embeddings.module.js';
import { OutboxWorker } from './outbox.worker.js';

@Module({ imports: [EmbeddingsModule], providers: [OutboxWorker], exports: [OutboxWorker] })
export class OutboxModule {}
