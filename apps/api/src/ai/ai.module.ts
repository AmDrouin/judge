import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { AgentService } from './agent.service.js';
import { AiController } from './ai.controller.js';
import { EmbeddingsModule } from './embeddings.module.js';
import { RecommendationsService } from './recommendations.service.js';

@Module({
  imports: [CatalogModule, EmbeddingsModule],
  controllers: [AiController],
  providers: [RecommendationsService, AgentService],
})
export class AiModule {}
