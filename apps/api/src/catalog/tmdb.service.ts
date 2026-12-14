import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { catalogEntity, credit, film, person } from '@judge/db';
import type { Env } from '../config/env.js';
import { InjectDb, type Database } from '../database/database.module.js';
import { enqueue, type Tx } from '../outbox/outbox.js';

const TMDB = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

const movieSchema = z.object({
  id: z.number(),
  title: z.string(),
  original_title: z.string().nullish(),
  overview: z.string().nullish(),
  release_date: z.string().nullish(),
  runtime: z.number().nullish(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  genres: z.array(z.object({ name: z.string() })).default([]),
  credits: z
    .object({
      cast: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          character: z.string().nullish(),
          order: z.number(),
          profile_path: z.string().nullish(),
        }),
      ),
      crew: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          job: z.string(),
          profile_path: z.string().nullish(),
        }),
      ),
    })
    .optional(),
});
const listSchema = z.object({ results: z.array(z.object({ id: z.number() })) });

const crewRoles: Record<string, typeof credit.$inferInsert.role> = {
  Director: 'director',
  Screenplay: 'writer',
  Writer: 'writer',
  'Original Music Composer': 'composer',
  'Director of Photography': 'cinematographer',
  Producer: 'producer',
};

/**
 * Imports films from TMDB into the local catalog (upsert on `tmdb_id`).
 * Needs TMDB_API_TOKEN; without it every call answers 503 and the app keeps
 * running on the seeded catalog.
 */
@Injectable()
export class TmdbService {
  private readonly logger = new Logger(TmdbService.name);

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly config: ConfigService<Env, true>,
  ) {}

  get enabled() {
    return !!this.config.get('TMDB_API_TOKEN', { infer: true });
  }

  private async get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    const token = this.config.get('TMDB_API_TOKEN', { infer: true });
    if (!token) throw new ServiceUnavailableException('TMDB_API_TOKEN is not configured');
    const res = await fetch(`${TMDB}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    if (!res.ok) throw new ServiceUnavailableException(`TMDB answered ${res.status}`);
    return schema.parse(await res.json());
  }

  async importUpcoming(pages = 1): Promise<number> {
    let n = 0;
    for (let page = 1; page <= pages; page++) {
      const list = await this.get(
        `/movie/upcoming?language=fr-FR&region=FR&page=${page}`,
        listSchema,
      );
      for (const m of list.results) {
        await this.importMovie(m.id);
        n++;
      }
    }
    return n;
  }

  async importPopular(pages = 1): Promise<number> {
    let n = 0;
    for (let page = 1; page <= pages; page++) {
      const list = await this.get(`/movie/popular?language=fr-FR&page=${page}`, listSchema);
      for (const m of list.results) {
        await this.importMovie(m.id);
        n++;
      }
    }
    return n;
  }

  async importMovie(tmdbId: number): Promise<string> {
    const m = await this.get(
      `/movie/${tmdbId}?language=fr-FR&append_to_response=credits`,
      movieSchema,
    );
    return this.db.transaction(async (tx) => {
      const filmId = await this.upsertFilm(tx, m);
      const people = [
        ...(m.credits?.cast.slice(0, 12).map((c) => ({ ...c, role: 'cast' as const })) ?? []),
        ...(m.credits?.crew.flatMap((c) =>
          crewRoles[c.job] ? [{ ...c, role: crewRoles[c.job]!, character: null, order: 0 }] : [],
        ) ?? []),
      ];
      for (const p of people) {
        const personId = await this.upsertPerson(tx, p.id, p.name, p.profile_path);
        await tx
          .insert(credit)
          .values({
            filmId,
            personId,
            role: p.role,
            character: p.character ?? null,
            billingOrder: p.order,
          })
          .onConflictDoNothing();
      }
      await enqueue(tx, 'catalog.film_upserted', { filmId });
      this.logger.log(`Imported "${m.title}" (tmdb ${m.id})`);
      return filmId;
    });
  }

  private async upsertFilm(tx: Tx, m: z.infer<typeof movieSchema>): Promise<string> {
    const values = {
      tmdbId: m.id,
      title: m.title,
      originalTitle: m.original_title ?? null,
      overview: m.overview || null,
      releaseDate: m.release_date || null,
      runtimeMinutes: m.runtime ?? null,
      posterUrl: m.poster_path ? `${IMG}/w500${m.poster_path}` : null,
      backdropUrl: m.backdrop_path ? `${IMG}/w1280${m.backdrop_path}` : null,
      genres: m.genres.map((g) => g.name),
      updatedAt: new Date(),
    };
    const [existing] = await tx.select({ id: film.id }).from(film).where(eq(film.tmdbId, m.id));
    if (existing) {
      await tx.update(film).set(values).where(eq(film.id, existing.id));
      return existing.id;
    }
    const [entity] = await tx.insert(catalogEntity).values({ kind: 'film' }).returning();
    await tx.insert(film).values({ id: entity!.id, ...values });
    return entity!.id;
  }

  private async upsertPerson(
    tx: Tx,
    tmdbId: number,
    name: string,
    profilePath?: string | null,
  ): Promise<string> {
    const [existing] = await tx
      .select({ id: person.id })
      .from(person)
      .where(eq(person.tmdbId, tmdbId));
    if (existing) return existing.id;
    const [entity] = await tx.insert(catalogEntity).values({ kind: 'person' }).returning();
    await tx.insert(person).values({
      id: entity!.id,
      tmdbId,
      name,
      profileUrl: profilePath ? `${IMG}/w185${profilePath}` : null,
    });
    return entity!.id;
  }
}
