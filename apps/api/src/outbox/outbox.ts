import { outboxEvent, type Database } from '@judge/db';

/** A transaction handle or the database itself: both can insert. */
export type Tx = Parameters<Parameters<Database['transaction']>[0]>[0] | Database;

/** Event types written to the outbox, with their payload. */
export type OutboxEvents = {
  'catalog.film_upserted': { filmId: string };
  'journal.entry_created': { entryId: string; userId: string; filmId: string };
  'social.followed': { followerId: string; followeeId: string };
  'community.message_created': { messageId: string; conversationId: string };
};

/** Call it inside the same transaction as the business write. */
export async function enqueue<K extends keyof OutboxEvents>(
  tx: Tx,
  type: K,
  payload: OutboxEvents[K],
) {
  await tx.insert(outboxEvent).values({ type, payload });
}
