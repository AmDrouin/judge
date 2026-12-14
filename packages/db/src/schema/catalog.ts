import {
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/**
 * Catalog module. `catalog_entity` is the supertype: every film and every
 * person owns one row there, so other modules (discussions, reviews…) can
 * point at "something in the catalog" with a single foreign key.
 */
export const catalogKind = pgEnum('catalog_kind', ['film', 'person']);

export const catalogEntity = pgTable('catalog_entity', {
  id: uuid('id').primaryKey().defaultRandom(),
  kind: catalogKind('kind').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const film = pgTable(
  'film',
  {
    id: uuid('id')
      .primaryKey()
      .references(() => catalogEntity.id, { onDelete: 'cascade' }),
    tmdbId: integer('tmdb_id').unique(),
    title: text('title').notNull(),
    originalTitle: text('original_title'),
    overview: text('overview'),
    releaseDate: date('release_date'),
    runtimeMinutes: smallint('runtime_minutes'),
    posterUrl: text('poster_url'),
    backdropUrl: text('backdrop_url'),
    genres: text('genres').array().notNull().default([]),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('film_release_date_idx').on(t.releaseDate), index('film_title_idx').on(t.title)],
);

export const person = pgTable('person', {
  id: uuid('id')
    .primaryKey()
    .references(() => catalogEntity.id, { onDelete: 'cascade' }),
  tmdbId: integer('tmdb_id').unique(),
  name: text('name').notNull(),
  profileUrl: text('profile_url'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const creditRole = pgEnum('credit_role', [
  'director',
  'writer',
  'cast',
  'composer',
  'cinematographer',
  'producer',
]);

/** A person's contribution to a film. One person can hold several roles on the same film. */
export const credit = pgTable(
  'credit',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    filmId: uuid('film_id')
      .notNull()
      .references(() => film.id, { onDelete: 'cascade' }),
    personId: uuid('person_id')
      .notNull()
      .references(() => person.id, { onDelete: 'cascade' }),
    role: creditRole('role').notNull(),
    character: text('character'),
    billingOrder: smallint('billing_order').notNull().default(0),
  },
  (t) => [
    uniqueIndex('credit_film_person_role_uq').on(t.filmId, t.personId, t.role),
    index('credit_person_idx').on(t.personId),
  ],
);
