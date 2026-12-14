import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { askSchema, type AskAnswer, type Recommendation } from '@judge/shared';
import type { z } from 'zod';
import { PlusGuard } from '../billing/plus.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { Authenticated, CurrentViewer, type Viewer } from '../identity/auth.guard.js';
import { AgentService } from './agent.service.js';
import { RecommendationsService } from './recommendations.service.js';

@Controller('v1')
export class AiController {
  constructor(
    private readonly recommendations: RecommendationsService,
    private readonly agent: AgentService,
  ) {}

  @Get('films/:id/similar')
  similar(@Param('id', ParseUUIDPipe) id: string): Promise<Recommendation[]> {
    return this.recommendations.similar(id);
  }

  @Get('me/recommendations')
  @Authenticated()
  forMe(@CurrentViewer() viewer: Viewer): Promise<Recommendation[]> {
    return this.recommendations.forUser(viewer.id);
  }

  /** The agent is a Judge+ feature. */
  @Post('ai/ask')
  @Authenticated()
  @UseGuards(PlusGuard)
  ask(
    @CurrentViewer() viewer: Viewer,
    @Body(new ZodPipe(askSchema)) body: z.output<typeof askSchema>,
  ): Promise<AskAnswer> {
    return this.agent.ask(viewer.id, body.question);
  }
}
