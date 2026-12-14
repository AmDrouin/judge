import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { AgentService } from './agent.service.js';
import { AiController } from './ai.controller.js';
import { EmbeddingsService } from './embeddings.service.js';
import { RecommendationsService } from './recommendations.service.js';

@Module({
  imports: [CatalogModule],
  controllers: [AiController],
  providers: [EmbeddingsService, RecommendationsService, AgentService],
  exports: [EmbeddingsService],
})
export class AiModule {}
