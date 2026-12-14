import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq, sql } from 'drizzle-orm';
import { message, notification, outboxEvent, REALTIME_CHANNEL, user } from '@judge/db';
import type { Message, Notification, WsServerEvent } from '@judge/shared';
import { EmbeddingsService } from '../ai/embeddings.service.js';
import type { Env } from '../config/env.js';
import { InjectDb, type Database } from '../database/database.module.js';
import { outboxLag, outboxProcessed } from '../observability/metrics.js';
import type { OutboxEvents } from './outbox.js';

const BATCH = 20;
const MAX_ATTEMPTS = 5;

/** A realtime event addressed to a room or to one member, sent through NOTIFY. */
export type RealtimeEnvelope =
  | {
      to: { conversationId: string; filmId: string | null };
      event: Extract<WsServerEvent, { type: 'message.created' }>;
    }
  | { to: { userId: string }; event: Extract<WsServerEvent, { type: 'notification' }> };

/**
 * Outbox worker: polls `outbox_event` with FOR UPDATE SKIP LOCKED, so several
 * workers can run side by side without handling the same event twice.
 */
@Injectable()
export class OutboxWorker implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(OutboxWorker.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private stopped = false;
  /** Forced on by the standalone worker entry point. */
  static forceStart = false;

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly embeddings: EmbeddingsService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onApplicationBootstrap() {
    if (OutboxWorker.forceStart || this.config.get('RUN_WORKER', { infer: true })) {
      this.logger.log('Outbox worker started');
      this.schedule(0);
    }
  }

  onApplicationShutdown() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
  }

  private schedule(ms: number) {
    if (this.stopped) return;
    this.timer = setTimeout(() => void this.tick(), ms);
  }

  private async tick() {
    if (this.running) return;
    this.running = true;
    let handled = 0;
    try {
      handled = await this.processBatch();
      const [lag] = await this.db.execute<{ s: number | null }>(
        sql`select extract(epoch from now() - min(created_at))::float as s from outbox_event where processed_at is null`,
      );
      outboxLag.set(lag?.s ?? 0);
    } catch (error) {
      this.logger.error(error);
    } finally {
      this.running = false;
      // Drain quickly while there is work, then poll every 300 ms.
      this.schedule(handled === BATCH ? 0 : 300);
    }
  }

  /** Exposed for tests: handles up to BATCH pending events and returns how many. */
  async processBatch(): Promise<number> {
    return this.db.transaction(async (tx) => {
      const events = await tx
        .select()
        .from(outboxEvent)
        .where(
          sql`${outboxEvent.processedAt} is null and ${outboxEvent.attempts} < ${MAX_ATTEMPTS}`,
        )
        .orderBy(outboxEvent.id)
        .limit(BATCH)
        .for('update', { skipLocked: true });

      for (const e of events) {
        try {
          await this.handle(e.type as keyof OutboxEvents, e.payload as never);
          await tx
            .update(outboxEvent)
            .set({ processedAt: new Date() })
            .where(eq(outboxEvent.id, e.id));
          outboxProcessed.inc({ type: e.type, result: 'ok' });
        } catch (error) {
          this.logger.warn(`Event ${e.id} (${e.type}) failed: ${String(error)}`);
          await tx
            .update(outboxEvent)
            .set({ attempts: e.attempts + 1, lastError: String(error) })
            .where(eq(outboxEvent.id, e.id));
          outboxProcessed.inc({ type: e.type, result: 'error' });
        }
      }
      return events.length;
    });
  }

  private async handle<K extends keyof OutboxEvents>(type: K, payload: OutboxEvents[K]) {
    switch (type) {
      case 'catalog.film_upserted':
        return this.embeddings.embedFilm((payload as OutboxEvents['catalog.film_upserted']).filmId);
      case 'social.followed':
        return this.onFollowed(payload as OutboxEvents['social.followed']);
      case 'community.message_created':
        return this.onMessage(payload as OutboxEvents['community.message_created']);
      case 'journal.entry_created':
        // The feed is pulled on read (ADR 0008): nothing to fan out.
        return;
    }
  }

  private async onFollowed({ followerId, followeeId }: OutboxEvents['social.followed']) {
    const [follower] = await this.db
      .select({ handle: user.handle, name: user.name })
      .from(user)
      .where(eq(user.id, followerId));
    if (!follower) return;
    const [n] = await this.db
      .insert(notification)
      .values({
        userId: followeeId,
        type: 'follow',
        payload: { handle: follower.handle, name: follower.name },
      })
      .returning();
    const dto: Notification = {
      id: n!.id,
      type: n!.type,
      payload: n!.payload as Record<string, unknown>,
      readAt: null,
      createdAt: n!.createdAt.toISOString(),
    };
    await this.notify({
      to: { userId: followeeId },
      event: { type: 'notification', notification: dto },
    });
  }

  private async onMessage({ messageId }: OutboxEvents['community.message_created']) {
    const [row] = await this.db.execute<{
      id: string;
      conversation_id: string;
      body: string;
      contains_spoilers: boolean;
      created_at: string;
      film_id: string | null;
      author_id: string;
      handle: string;
      name: string;
      image: string | null;
    }>(sql`
      select m.id, m.conversation_id, m.body, m.contains_spoilers, m.created_at, c.film_id,
             u.id as author_id, u.handle, u.name, u.image
      from ${message} m
      join conversation c on c.id = m.conversation_id
      join "user" u on u.id = m.author_id
      where m.id = ${messageId}`);
    if (!row) return;
    const dto: Message = {
      id: row.id,
      conversationId: row.conversation_id,
      author: { id: row.author_id, handle: row.handle, name: row.name, image: row.image },
      body: row.body,
      containsSpoilers: row.contains_spoilers,
      hidden: null,
      createdAt: new Date(row.created_at).toISOString(),
    };
    // The gateway masks spoilers per socket before sending.
    await this.notify({
      to: { conversationId: row.conversation_id, filmId: row.film_id },
      event: { type: 'message.created', message: dto },
    });
  }

  private async notify(envelope: RealtimeEnvelope) {
    await this.db.execute(sql`select pg_notify(${REALTIME_CHANNEL}, ${JSON.stringify(envelope)})`);
  }
}
