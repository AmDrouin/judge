import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { journalEntry } from '@judge/db';
import { createJournalEntrySchema, watchlistToggleSchema, type FeedPage } from '@judge/shared';
import type { z } from 'zod';
import { ZodPipe } from '../common/zod.pipe.js';
import { InjectDb, type Database } from '../database/database.module.js';
import { Authenticated, CurrentViewer, type Viewer } from '../identity/auth.guard.js';
import { feedFilter, listEntries } from './entries.query.js';
import { JournalService } from './journal.service.js';

@Controller('v1')
export class JournalController {
  constructor(
    private readonly journal: JournalService,
    @InjectDb() private readonly db: Database,
  ) {}

  /** Home feed (pull model): my entries and those of the people I follow. */
  @Get('feed')
  @Authenticated()
  feed(@CurrentViewer() viewer: Viewer, @Query('cursor') cursor?: string): Promise<FeedPage> {
    return listEntries(this.db, viewer.id, feedFilter(viewer.id), { cursor });
  }

  /** Public "latest reviews" for anonymous visitors. */
  @Get('reviews/latest')
  latest(
    @CurrentViewer() viewer: Viewer | null,
    @Query('cursor') cursor?: string,
  ): Promise<FeedPage> {
    return listEntries(this.db, viewer?.id ?? null, undefined, { cursor, onlyReviews: true });
  }

  @Get('films/:id/reviews')
  filmReviews(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentViewer() viewer: Viewer | null,
    @Query('cursor') cursor?: string,
  ): Promise<FeedPage> {
    return listEntries(this.db, viewer?.id ?? null, eq(journalEntry.filmId, id), {
      cursor,
      onlyReviews: true,
    });
  }

  @Post('journal')
  @Authenticated()
  async log(
    @CurrentViewer() viewer: Viewer,
    @Body(new ZodPipe(createJournalEntrySchema)) body: z.output<typeof createJournalEntrySchema>,
  ) {
    const entry = await this.journal.log(viewer.id, body);
    return { id: entry.id };
  }

  @Delete('journal/:id')
  @Authenticated()
  @HttpCode(204)
  remove(@CurrentViewer() viewer: Viewer, @Param('id', ParseUUIDPipe) id: string) {
    return this.journal.remove(viewer.id, id);
  }

  @Put('films/:id/watchlist')
  @Authenticated()
  @HttpCode(204)
  watchlist(
    @CurrentViewer() viewer: Viewer,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(watchlistToggleSchema)) body: z.output<typeof watchlistToggleSchema>,
  ) {
    return this.journal.setWatchlist(viewer.id, id, body.inWatchlist);
  }
}
