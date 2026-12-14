import {
  boolean,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { film } from './catalog.js';
import { user } from './identity.js';

/** Ciné-clubs: groups of members who watch and discuss films together. */
export const club = pgTable('club', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  ownerId: text('owner_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
});

export const clubRole = pgEnum('club_role', ['owner', 'host', 'member']);

export const clubMember = pgTable(
  'club_member',
  {
    clubId: uuid('club_id')
      .notNull()
      .references(() => club.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: clubRole('role').notNull().default('member'),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.clubId, t.userId] }),
    index('club_member_user_idx').on(t.userId),
  ],
);

/**
 * One model for every conversation: a film discussion thread, or an ephemeral
 * club room. A room's state (scheduled / open / closed) is never stored: it is
 * computed from `opens_at` and `closes_at`.
 */
export const conversationKind = pgEnum('conversation_kind', ['film_thread', 'club_room']);

export const conversation = pgTable(
  'conversation',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: conversationKind('kind').notNull(),
    title: text('title').notNull(),
    filmId: uuid('film_id').references(() => film.id, { onDelete: 'cascade' }),
    clubId: uuid('club_id').references(() => club.id, { onDelete: 'cascade' }),
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    opensAt: timestamp('opens_at', { withTimezone: true }),
    closesAt: timestamp('closes_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index('conversation_film_idx').on(t.filmId), index('conversation_club_idx').on(t.clubId)],
);

export const message = pgTable(
  'message',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversation.id, { onDelete: 'cascade' }),
    authorId: text('author_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    containsSpoilers: boolean('contains_spoilers').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index('message_conversation_created_idx').on(t.conversationId, t.createdAt)],
);
