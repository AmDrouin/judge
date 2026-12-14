import { Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { Recommendation } from '@judge/shared';
import { InjectDb, type Database } from '../database/database.module.js';

type Row = {
  id: string;
  title: string;
  release_date: string | null;
  poster_url: string | null;
  genres: string[];
  score: number;
};
const toRec = (r: Row): Recommendation => ({
  id: r.id,
  title: r.title,
  releaseDate: r.release_date,
  posterUrl: r.poster_url,
  genres: r.genres,
  score: Math.round(Number(r.score) * 100) / 100,
});

const notSeenBy = (userId: string | null) =>
  userId
    ? sql`and not exists (select 1 from user_film_state s where s.user_id = ${userId} and s.film_id = f.id and s.watch_count > 0)`
    : sql``;

/** Vector search with pgvector: `<=>` is the cosine distance operator. */
@Injectable()
export class RecommendationsService {
  constructor(@InjectDb() private readonly db: Database) {}

  async similar(filmId: string, limit = 6): Promise<Recommendation[]> {
    const rows = await this.db.execute<Row>(sql`
      select f.id, f.title, f.release_date, f.poster_url, f.genres, 1 - (e.embedding <=> target.embedding) as score
      from film_embedding target
      join film_embedding e on e.film_id <> target.film_id
      join film f on f.id = e.film_id
      where target.film_id = ${filmId}
      order by e.embedding <=> target.embedding
      limit ${limit}`);
    return rows.map(toRec);
  }

  /** "For you": the centroid of the films I liked or rated 7+, minus what I have seen. */
  async forUser(userId: string, limit = 8): Promise<Recommendation[]> {
    const rows = await this.db.execute<Row>(sql`
      with taste as (
        select avg(e.embedding) as v
        from film_embedding e
        join user_film_state s on s.film_id = e.film_id
        where s.user_id = ${userId} and s.watch_count > 0 and (s.liked or s.last_rating >= 7)
      )
      select f.id, f.title, f.release_date, f.poster_url, f.genres, 1 - (e.embedding <=> taste.v) as score
      from taste
      join film_embedding e on true
      join film f on f.id = e.film_id
      where taste.v is not null ${notSeenBy(userId)}
      order by e.embedding <=> taste.v
      limit ${limit}`);
    return rows.map(toRec);
  }

  async nearest(vector: number[], userId: string | null, limit = 5): Promise<Recommendation[]> {
    const literal = `[${vector.join(',')}]`;
    const rows = await this.db.execute<Row>(sql`
      select f.id, f.title, f.release_date, f.poster_url, f.genres, 1 - (e.embedding <=> ${literal}::vector) as score
      from film_embedding e
      join film f on f.id = e.film_id
      where true ${notSeenBy(userId)}
      order by e.embedding <=> ${literal}::vector
      limit ${limit}`);
    return rows.map(toRec);
  }
}
