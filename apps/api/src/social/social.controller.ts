import {
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Put,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { and, count, eq, sql } from 'drizzle-orm';
import { follow, journalEntry, user, userFilmState, film } from '@judge/db';
import type { FeedPage, Profile } from '@judge/shared';
import { InjectDb, type Database } from '../database/database.module.js';
import { findUserByHandle } from '../identity/auth.js';
import { Authenticated, CurrentViewer, type Viewer } from '../identity/auth.guard.js';
import { listEntries } from '../journal/entries.query.js';
import { enqueue } from '../outbox/outbox.js';

@Controller('v1/users')
export class SocialController {
  constructor(@InjectDb() private readonly db: Database) {}

  @Get(':handle')
  async profile(
    @Param('handle') handle: string,
    @CurrentViewer() viewer: Viewer | null,
  ): Promise<Profile> {
    const u = await this.findOr404(handle);
    const [[films], [reviews], [followers], [following], [viewerFollow]] = await Promise.all([
      this.db
        .select({ n: count() })
        .from(userFilmState)
        .where(and(eq(userFilmState.userId, u.id), sql`${userFilmState.watchCount} > 0`)),
      this.db
        .select({ n: count() })
        .from(journalEntry)
        .where(and(eq(journalEntry.userId, u.id), sql`${journalEntry.review} is not null`)),
      this.db.select({ n: count() }).from(follow).where(eq(follow.followeeId, u.id)),
      this.db.select({ n: count() }).from(follow).where(eq(follow.followerId, u.id)),
      viewer
        ? this.db
            .select({ n: count() })
            .from(follow)
            .where(and(eq(follow.followerId, viewer.id), eq(follow.followeeId, u.id)))
        : Promise.resolve([{ n: 0 }]),
    ]);
    return {
      id: u.id,
      handle: u.handle,
      name: u.name,
      image: u.image,
      bio: u.bio,
      stats: {
        films: films!.n,
        reviews: reviews!.n,
        followers: followers!.n,
        following: following!.n,
      },
      viewerFollows: (viewerFollow?.n ?? 0) > 0,
      isViewer: viewer?.id === u.id,
    };
  }

  @Get(':handle/entries')
  async entries(
    @Param('handle') handle: string,
    @CurrentViewer() viewer: Viewer | null,
    @Query('cursor') cursor?: string,
  ): Promise<FeedPage> {
    const u = await this.findOr404(handle);
    return listEntries(this.db, viewer?.id ?? null, eq(journalEntry.userId, u.id), { cursor });
  }

  @Get(':handle/watchlist')
  async watchlist(@Param('handle') handle: string) {
    const u = await this.findOr404(handle);
    return this.db
      .select({
        id: film.id,
        title: film.title,
        releaseDate: film.releaseDate,
        posterUrl: film.posterUrl,
        genres: film.genres,
      })
      .from(userFilmState)
      .innerJoin(film, eq(film.id, userFilmState.filmId))
      .where(and(eq(userFilmState.userId, u.id), eq(userFilmState.inWatchlist, true)))
      .orderBy(film.releaseDate);
  }

  @Put(':handle/follow')
  @Authenticated()
  @HttpCode(204)
  async follow(@Param('handle') handle: string, @CurrentViewer() viewer: Viewer) {
    const u = await this.findOr404(handle);
    if (u.id === viewer.id) throw new BadRequestException('You cannot follow yourself');
    await this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(follow)
        .values({ followerId: viewer.id, followeeId: u.id })
        .onConflictDoNothing()
        .returning();
      if (inserted.length)
        await enqueue(tx, 'social.followed', { followerId: viewer.id, followeeId: u.id });
    });
  }

  @Delete(':handle/follow')
  @Authenticated()
  @HttpCode(204)
  async unfollow(@Param('handle') handle: string, @CurrentViewer() viewer: Viewer) {
    const u = await this.findOr404(handle);
    await this.db
      .delete(follow)
      .where(and(eq(follow.followerId, viewer.id), eq(follow.followeeId, u.id)));
  }

  private async findOr404(handle: string) {
    const u = await findUserByHandle(this.db, handle);
    if (!u) throw new NotFoundException('Unknown member');
    return u;
  }
}

/** Members search, used by the search page. */
@Controller('v1/people-search')
export class MemberSearchController {
  constructor(@InjectDb() private readonly db: Database) {}

  @Get()
  search(@Query('q') q = '') {
    const term = `%${q.trim()}%`;
    if (q.trim().length < 2) return [];
    return this.db
      .select({ id: user.id, handle: user.handle, name: user.name, image: user.image })
      .from(user)
      .where(sql`${user.handle} ilike ${term} or ${user.name} ilike ${term}`)
      .limit(10);
  }
}
