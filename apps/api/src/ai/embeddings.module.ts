import { Module } from '@nestjs/common';
import { EmbeddingsService } from './embeddings.service.js';

/** Embeddings only, without HTTP controllers: shared by the AI module and the outbox worker. */
@Module({ providers: [EmbeddingsService], exports: [EmbeddingsService] })
export class EmbeddingsModule {}
