import { and, desc, eq, inArray, lt, or, sql, type SQL } from 'drizzle-orm';
import { film, journalEntry, user, type Database } from '@judge/db';
import type { FeedPage, JournalEntry } from '@judge/shared';
import { decodeCursor, encodeCursor } from '../common/cursor.js';
import { spoilerHidden } from '../common/spoiler.js';

/** SQL fragment: has `viewerId` logged the film referenced by `filmColumn`? */
export function viewerHasSeen(
  viewerId: string | null,
  filmColumn: SQL | typeof journalEntry.filmId,
) {
  if (!viewerId) return sql<boolean>`false`;
  return sql<boolean>`exists (select 1 from user_film_state s where s.user_id = ${viewerId} and s.film_id = ${filmColumn} and s.watch_count > 0)`;
}

/**
 * Lists journal entries as `viewerId` is allowed to see them (anti-spoiler
 * applied), newest first, with keyset pagination.
 */
export async function listEntries(
  db: Database,
  viewerId: string | null,
  filter: SQL | undefined,
  opts: { cursor?: string; limit?: number; onlyReviews?: boolean } = {},
): Promise<FeedPage> {
  const limit = Math.min(opts.limit ?? 20, 50);
  const cursor = decodeCursor(opts.cursor);
  const where = and(
    filter,
    opts.onlyReviews ? sql`${journalEntry.review} is not null` : undefined,
    cursor
      ? or(
          lt(journalEntry.createdAt, cursor.createdAt),
          and(eq(journalEntry.createdAt, cursor.createdAt), lt(journalEntry.id, cursor.id)),
        )
      : undefined,
  );

  const rows = await db
    .select({
      entry: journalEntry,
      user: { id: user.id, handle: user.handle, name: user.name, image: user.image },
      film: {
        id: film.id,
        title: film.title,
        releaseDate: film.releaseDate,
        posterUrl: film.posterUrl,
        genres: film.genres,
      },
      seen: viewerHasSeen(viewerId, journalEntry.filmId),
    })
    .from(journalEntry)
    .innerJoin(user, eq(user.id, journalEntry.userId))
    .innerJoin(film, eq(film.id, journalEntry.filmId))
    .where(where)
    .orderBy(desc(journalEntry.createdAt), desc(journalEntry.id))
    .limit(limit + 1);

  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    items: page.map((r) => toEntry(r, viewerId)),
    nextCursor:
      rows.length > limit && last ? encodeCursor(last.entry.createdAt, last.entry.id) : null,
  };
}

function toEntry(
  r: {
    entry: typeof journalEntry.$inferSelect;
    user: JournalEntry['user'];
    film: JournalEntry['film'];
    seen: boolean;
  },
  viewerId: string | null,
): JournalEntry {
  const hidden = spoilerHidden({
    containsSpoilers: r.entry.containsSpoilers,
    isAuthor: r.entry.userId === viewerId,
    viewerHasSeen: r.seen,
  });
  return {
    id: r.entry.id,
    user: r.user,
    film: r.film,
    watchedOn: r.entry.watchedOn,
    rating: r.entry.rating,
    liked: r.entry.liked,
    rewatch: r.entry.rewatch,
    review: hidden ? null : r.entry.review,
    containsSpoilers: r.entry.containsSpoilers,
    hidden,
    createdAt: r.entry.createdAt.toISOString(),
  };
}

/** Feed (pull model): entries of the people I follow, plus mine. */
export function feedFilter(viewerId: string): SQL {
  return or(
    eq(journalEntry.userId, viewerId),
    inArray(
      journalEntry.userId,
      sql`(select followee_id from follow where follower_id = ${viewerId})`,
    ),
  )!;
}
