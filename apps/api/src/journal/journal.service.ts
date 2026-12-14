import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { and, count, desc, eq, max, sql } from 'drizzle-orm';
import { film, journalEntry, userFilmState } from '@judge/db';
import type { z } from 'zod';
import type { createJournalEntrySchema } from '@judge/shared';
import { InjectDb, type Database } from '../database/database.module.js';
import { enqueue, type Tx } from '../outbox/outbox.js';

@Injectable()
export class JournalService {
  constructor(@InjectDb() private readonly db: Database) {}

  /**
   * Logs a viewing. The entry, the `user_film_state` projection and the
   * outbox event are written in ONE transaction: all three or none.
   */
  async log(userId: string, input: z.output<typeof createJournalEntrySchema>) {
    const [f] = await this.db.select({ id: film.id }).from(film).where(eq(film.id, input.filmId));
    if (!f) throw new NotFoundException('Unknown film');

    return this.db.transaction(async (tx) => {
      const [previous] = await tx
        .select({ watchCount: userFilmState.watchCount })
        .from(userFilmState)
        .where(and(eq(userFilmState.userId, userId), eq(userFilmState.filmId, input.filmId)));
      const [entry] = await tx
        .insert(journalEntry)
        .values({
          userId,
          ...input,
          review: input.review || null,
          rewatch: (previous?.watchCount ?? 0) > 0,
        })
        .returning();
      await this.refreshState(tx, userId, input.filmId);
      await enqueue(tx, 'journal.entry_created', {
        entryId: entry!.id,
        userId,
        filmId: input.filmId,
      });
      return entry!;
    });
  }

  async remove(userId: string, entryId: string) {
    const [entry] = await this.db.select().from(journalEntry).where(eq(journalEntry.id, entryId));
    if (!entry) throw new NotFoundException();
    if (entry.userId !== userId) throw new ForbiddenException();
    await this.db.transaction(async (tx) => {
      await tx.delete(journalEntry).where(eq(journalEntry.id, entryId));
      await this.refreshState(tx, userId, entry.filmId);
    });
  }

  async setWatchlist(userId: string, filmId: string, inWatchlist: boolean) {
    await this.db
      .insert(userFilmState)
      .values({ userId, filmId, inWatchlist })
      .onConflictDoUpdate({
        target: [userFilmState.userId, userFilmState.filmId],
        set: { inWatchlist, updatedAt: new Date() },
      });
  }

  /** Rebuilds the projection row from the journal (source of truth). */
  private async refreshState(tx: Tx, userId: string, filmId: string) {
    const where = and(eq(journalEntry.userId, userId), eq(journalEntry.filmId, filmId));
    const [agg] = await tx
      .select({ n: count(), lastWatchedOn: max(journalEntry.watchedOn) })
      .from(journalEntry)
      .where(where);
    const [latest] = await tx
      .select({ rating: journalEntry.rating, liked: journalEntry.liked })
      .from(journalEntry)
      .where(where)
      .orderBy(desc(journalEntry.watchedOn), desc(journalEntry.createdAt))
      .limit(1);
    const values = {
      watchCount: agg!.n,
      lastWatchedOn: agg!.lastWatchedOn,
      lastRating: latest?.rating ?? null,
      liked: latest?.liked ?? false,
      updatedAt: new Date(),
    };
    await tx
      .insert(userFilmState)
      .values({ userId, filmId, ...values })
      .onConflictDoUpdate({
        target: [userFilmState.userId, userFilmState.filmId],
        // Watching a film takes it off the watchlist.
        set: { ...values, inWatchlist: agg!.n > 0 ? false : sql`${userFilmState.inWatchlist}` },
      });
  }
}
