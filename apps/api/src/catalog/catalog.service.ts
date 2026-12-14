import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, avg, count, eq, gte, ilike, or, sql } from 'drizzle-orm';
import { credit, film, journalEntry, person, userFilmState } from '@judge/db';
import type { FilmDetail, FilmSummary, PersonDetail } from '@judge/shared';
import { InjectDb, type Database } from '../database/database.module.js';

export const filmSummaryColumns = {
  id: film.id,
  title: film.title,
  releaseDate: film.releaseDate,
  posterUrl: film.posterUrl,
  genres: film.genres,
};

@Injectable()
export class CatalogService {
  constructor(@InjectDb() private readonly db: Database) {}

  /** Title search, plus films of people whose name matches ("Marchetti" finds her films). */
  async search(q: string, limit = 20): Promise<FilmSummary[]> {
    const term = q.trim();
    if (!term) {
      return this.db
        .select(filmSummaryColumns)
        .from(film)
        .orderBy(sql`${film.releaseDate} desc nulls last`)
        .limit(limit);
    }
    const like = `%${term}%`;
    return this.db
      .selectDistinct(filmSummaryColumns)
      .from(film)
      .leftJoin(credit, eq(credit.filmId, film.id))
      .leftJoin(person, eq(person.id, credit.personId))
      .where(or(ilike(film.title, like), ilike(film.originalTitle, like), ilike(person.name, like)))
      .orderBy(film.title)
      .limit(limit);
  }

  async detail(id: string, viewerId: string | null): Promise<FilmDetail> {
    const [row] = await this.db.select().from(film).where(eq(film.id, id));
    if (!row) throw new NotFoundException('Unknown film');

    const [credits, [stats], viewerState] = await Promise.all([
      this.db
        .select({
          personId: person.id,
          name: person.name,
          role: credit.role,
          character: credit.character,
        })
        .from(credit)
        .innerJoin(person, eq(person.id, credit.personId))
        .where(eq(credit.filmId, id))
        .orderBy(credit.role, credit.billingOrder),
      this.db
        .select({ entries: count(), averageRating: avg(journalEntry.rating) })
        .from(journalEntry)
        .where(eq(journalEntry.filmId, id)),
      viewerId
        ? this.db
            .select()
            .from(userFilmState)
            .where(and(eq(userFilmState.userId, viewerId), eq(userFilmState.filmId, id)))
        : Promise.resolve([]),
    ]);
    const v = viewerState[0];
    return {
      id: row.id,
      title: row.title,
      originalTitle: row.originalTitle,
      overview: row.overview,
      releaseDate: row.releaseDate,
      runtimeMinutes: row.runtimeMinutes,
      posterUrl: row.posterUrl,
      backdropUrl: row.backdropUrl,
      genres: row.genres,
      credits,
      stats: {
        entries: stats!.entries,
        averageRating:
          stats!.averageRating === null ? null : Math.round(Number(stats!.averageRating) * 10) / 10,
      },
      viewer: viewerId
        ? {
            watchCount: v?.watchCount ?? 0,
            lastRating: v?.lastRating ?? null,
            liked: v?.liked ?? false,
            inWatchlist: v?.inWatchlist ?? false,
          }
        : null,
    };
  }

  async person(id: string): Promise<PersonDetail> {
    const [p] = await this.db.select().from(person).where(eq(person.id, id));
    if (!p) throw new NotFoundException('Unknown person');
    const films = await this.db
      .select({ ...filmSummaryColumns, role: credit.role, character: credit.character })
      .from(credit)
      .innerJoin(film, eq(film.id, credit.filmId))
      .where(eq(credit.personId, id))
      .orderBy(sql`${film.releaseDate} desc nulls last`);
    return { id: p.id, name: p.name, profileUrl: p.profileUrl, films };
  }

  /** Releases from today on, the viewer's watchlist first. */
  async upcoming(viewerId: string | null) {
    const today = new Date().toISOString().slice(0, 10);
    return this.db
      .select({
        ...filmSummaryColumns,
        overview: film.overview,
        inWatchlist: viewerId
          ? sql<boolean>`coalesce((select s.in_watchlist from user_film_state s where s.user_id = ${viewerId} and s.film_id = ${film.id}), false)`
          : sql<boolean>`false`,
      })
      .from(film)
      .where(gte(film.releaseDate, today))
      .orderBy(asc(film.releaseDate))
      .limit(50);
  }
}
