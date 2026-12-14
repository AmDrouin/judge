import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { film } from './catalog.js';
import { user } from './identity.js';

/**
 * Journal module. A user can log the same film several times (rewatches),
 * so `journal_entry` is append-only. A review is an entry with a body.
 */
export const journalEntry = pgTable(
  'journal_entry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    filmId: uuid('film_id')
      .notNull()
      .references(() => film.id, { onDelete: 'cascade' }),
    watchedOn: date('watched_on').notNull(),
    /** Rating out of 10 (5 stars with halves). */
    rating: smallint('rating'),
    liked: boolean('liked').notNull().default(false),
    rewatch: boolean('rewatch').notNull().default(false),
    review: text('review'),
    containsSpoilers: boolean('contains_spoilers').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    check('journal_entry_rating_range', sql`${t.rating} between 1 and 10`),
    index('journal_entry_user_created_idx').on(t.userId, t.createdAt),
    index('journal_entry_film_created_idx').on(t.filmId, t.createdAt),
  ],
);

/**
 * Projection: one row per (user, film), kept in sync with the journal in the
 * same transaction. Answers "has this user seen this film?" in one lookup,
 * which the anti-spoiler rules need on every read.
 */
export const userFilmState = pgTable(
  'user_film_state',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    filmId: uuid('film_id')
      .notNull()
      .references(() => film.id, { onDelete: 'cascade' }),
    watchCount: integer('watch_count').notNull().default(0),
    lastWatchedOn: date('last_watched_on'),
    lastRating: smallint('last_rating'),
    liked: boolean('liked').notNull().default(false),
    inWatchlist: boolean('in_watchlist').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.filmId] })],
);
