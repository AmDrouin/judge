import { Controller, Get, Param, ParseIntPipe, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import type { FilmDetail, FilmSummary, PersonDetail } from '@judge/shared';
import { CurrentViewer, Roles, type Viewer } from '../identity/auth.guard.js';
import { CatalogService } from './catalog.service.js';
import { TmdbService } from './tmdb.service.js';

@Controller('v1')
export class CatalogController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly tmdb: TmdbService,
  ) {}

  @Get('films')
  search(@Query('q') q = ''): Promise<FilmSummary[]> {
    return this.catalog.search(q);
  }

  @Get('films/upcoming')
  upcoming(@CurrentViewer() viewer: Viewer | null) {
    return this.catalog.upcoming(viewer?.id ?? null);
  }

  @Get('films/:id')
  film(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentViewer() viewer: Viewer | null,
  ): Promise<FilmDetail> {
    return this.catalog.detail(id, viewer?.id ?? null);
  }

  @Get('people/:id')
  person(@Param('id', ParseUUIDPipe) id: string): Promise<PersonDetail> {
    return this.catalog.person(id);
  }

  /** Admin only: pulls one film (and its credits) from TMDB. */
  @Post('admin/tmdb/movies/:tmdbId')
  @Roles('admin')
  async importMovie(@Param('tmdbId', ParseIntPipe) tmdbId: number) {
    return { filmId: await this.tmdb.importMovie(tmdbId) };
  }

  @Post('admin/tmdb/upcoming')
  @Roles('admin')
  async importUpcoming() {
    return { imported: await this.tmdb.importUpcoming() };
  }
}
