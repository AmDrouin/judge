import { sql } from 'drizzle-orm';
import {
  bigserial,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  vector,
} from 'drizzle-orm/pg-core';
import { film } from './catalog.js';
import { user } from './identity.js';

/**
 * Transactional outbox: a module writes its business row AND an event row in
 * the same transaction. A worker reads unprocessed events afterwards, so a
 * crash between "save" and "notify" can no longer lose the event.
 */
export const outboxEvent = pgTable(
  'outbox_event',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    type: text('type').notNull(),
    payload: jsonb('payload').notNull(),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (t) => [
    index('outbox_event_pending_idx')
      .on(t.id)
      .where(sql`processed_at is null`),
  ],
);

export const notification = pgTable(
  'notification',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    payload: jsonb('payload').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('notification_user_created_idx').on(t.userId, t.createdAt)],
);

/** AI module: one embedding per film, computed by the worker (pgvector). */
export const EMBEDDING_DIMENSIONS = 256;

export const filmEmbedding = pgTable(
  'film_embedding',
  {
    filmId: uuid('film_id')
      .primaryKey()
      .references(() => film.id, { onDelete: 'cascade' }),
    model: text('model').notNull(),
    embedding: vector('embedding', { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('film_embedding_hnsw_idx').using('hnsw', t.embedding.op('vector_cosine_ops'))],
);

/**
 * Billing module: entitlements are separate from roles (RBAC). A role says what
 * you may moderate; an entitlement says which paid features you unlocked.
 */
export const entitlement = pgTable(
  'entitlement',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    feature: text('feature').notNull(),
    source: text('source').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.feature] })],
);
