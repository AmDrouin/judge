import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { credit, EMBEDDING_DIMENSIONS, film, filmEmbedding, person } from '@judge/db';
import type { Env } from '../config/env.js';
import { InjectDb, type Database } from '../database/database.module.js';
import { localEmbedding } from './local-embedder.js';

const embeddingsResponse = z.object({
  data: z.array(z.object({ embedding: z.array(z.number()) })),
});

/**
 * Produces 256-dimension vectors. With EMBEDDINGS_BASE_URL set, it calls an
 * OpenAI-compatible `/embeddings` endpoint (self-hosted open model, ADR 0012);
 * otherwise it falls back to the local hashing embedder.
 */
@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly config: ConfigService<Env, true>,
  ) {}

  get model(): string {
    return this.config.get('EMBEDDINGS_BASE_URL', { infer: true })
      ? this.config.get('EMBEDDINGS_MODEL', { infer: true })
      : 'local-hash-v1';
  }

  async embed(weighted: [string, number][]): Promise<number[]> {
    const base = this.config.get('EMBEDDINGS_BASE_URL', { infer: true });
    if (!base) return localEmbedding(weighted);
    const input = weighted
      .map(([t, w]) => Array.from({ length: Math.max(1, Math.round(w)) }, () => t).join(' '))
      .join('\n');
    const res = await fetch(new URL('embeddings', base.endsWith('/') ? base : `${base}/`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.config.get('EMBEDDINGS_MODEL', { infer: true }),
        input,
        dimensions: EMBEDDING_DIMENSIONS,
      }),
    });
    if (!res.ok) throw new Error(`Embeddings server answered ${res.status}`);
    const vector = embeddingsResponse.parse(await res.json()).data[0]!.embedding;
    if (vector.length !== EMBEDDING_DIMENSIONS) {
      throw new Error(
        `Model returned ${vector.length} dimensions, the column expects ${EMBEDDING_DIMENSIONS}`,
      );
    }
    return vector;
  }

  /** Recomputes the embedding of one film from its title, genres, synopsis and credits. */
  async embedFilm(filmId: string): Promise<void> {
    const [f] = await this.db.select().from(film).where(eq(film.id, filmId));
    if (!f) return;
    const people = await this.db
      .select({ name: person.name, role: credit.role })
      .from(credit)
      .innerJoin(person, eq(person.id, credit.personId))
      .where(eq(credit.filmId, filmId));
    const embedding = await this.embed([
      [f.title, 2],
      [f.genres.join(' '), 3],
      [f.overview ?? '', 1],
      [
        people
          .filter((p) => p.role === 'director')
          .map((p) => p.name)
          .join(' '),
        2,
      ],
      [
        people
          .filter((p) => p.role === 'cast')
          .map((p) => p.name)
          .join(' '),
        1,
      ],
    ]);
    await this.db
      .insert(filmEmbedding)
      .values({ filmId, model: this.model, embedding })
      .onConflictDoUpdate({
        target: filmEmbedding.filmId,
        set: { embedding, model: this.model, updatedAt: new Date() },
      });
    this.logger.debug(`Embedded film ${f.title}`);
  }
}
