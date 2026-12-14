import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, count, desc, eq, sql } from 'drizzle-orm';
import { club, clubMember, conversation, film, message, user } from '@judge/db';
import type {
  Club,
  ClubDetail,
  Conversation,
  Message,
  RealtimeTicket,
  RoomState,
} from '@judge/shared';
import type { z } from 'zod';
import type {
  createClubSchema,
  createMessageSchema,
  createRoomSchema,
  createThreadSchema,
} from '@judge/shared';
import { spoilerHidden } from '../common/spoiler.js';
import { InjectDb, type Database } from '../database/database.module.js';
import { viewerHasSeen } from '../journal/entries.query.js';
import { enqueue } from '../outbox/outbox.js';

type ConversationRow = typeof conversation.$inferSelect;

/** A room's state is computed, never stored: no cron job has to "open" or "close" it. */
export function roomState(
  c: Pick<ConversationRow, 'kind' | 'opensAt' | 'closesAt'>,
  now = new Date(),
): RoomState {
  if (c.kind === 'film_thread') return 'always_open';
  if (c.opensAt && now < c.opensAt) return 'scheduled';
  if (c.closesAt && now >= c.closesAt) return 'closed';
  return 'open';
}

@Injectable()
export class CommunityService {
  constructor(@InjectDb() private readonly db: Database) {}

  // ---------- Conversations ----------

  private conversationSelect() {
    return this.db
      .select({
        c: conversation,
        film: {
          id: film.id,
          title: film.title,
          releaseDate: film.releaseDate,
          posterUrl: film.posterUrl,
          genres: film.genres,
        },
        messageCount: sql<number>`(select count(*)::int from message m where m.conversation_id = ${conversation.id})`,
      })
      .from(conversation)
      .leftJoin(film, eq(film.id, conversation.filmId));
  }

  private toConversation(r: {
    c: ConversationRow;
    film: Conversation['film'];
    messageCount: number;
  }): Conversation {
    return {
      id: r.c.id,
      kind: r.c.kind,
      title: r.c.title,
      film: r.film,
      clubId: r.c.clubId,
      opensAt: r.c.opensAt?.toISOString() ?? null,
      closesAt: r.c.closesAt?.toISOString() ?? null,
      state: roomState(r.c),
      messageCount: r.messageCount,
      createdAt: r.c.createdAt.toISOString(),
    };
  }

  async filmThreads(filmId: string): Promise<Conversation[]> {
    const rows = await this.conversationSelect()
      .where(and(eq(conversation.filmId, filmId), eq(conversation.kind, 'film_thread')))
      .orderBy(desc(conversation.createdAt));
    return rows.map((r) => this.toConversation(r));
  }

  async createThread(userId: string, filmId: string, input: z.output<typeof createThreadSchema>) {
    return this.db.transaction(async (tx) => {
      const [c] = await tx
        .insert(conversation)
        .values({ kind: 'film_thread', title: input.title, filmId, createdBy: userId })
        .returning();
      const [m] = await tx
        .insert(message)
        .values({
          conversationId: c!.id,
          authorId: userId,
          body: input.body,
          containsSpoilers: input.containsSpoilers,
        })
        .returning();
      await enqueue(tx, 'community.message_created', { messageId: m!.id, conversationId: c!.id });
      return { id: c!.id };
    });
  }

  /** Loads a conversation and checks the viewer may read it (club rooms: members only). */
  async get(id: string, viewerId: string | null): Promise<Conversation> {
    const [r] = await this.conversationSelect().where(eq(conversation.id, id));
    if (!r) throw new NotFoundException('Unknown conversation');
    if (r.c.clubId) await this.assertMember(r.c.clubId, viewerId);
    return this.toConversation(r);
  }

  async messages(conversationId: string, viewerId: string | null): Promise<Message[]> {
    const conv = await this.get(conversationId, viewerId);
    const filmId = conv.film?.id ?? null;
    const rows = await this.db
      .select({
        m: message,
        author: { id: user.id, handle: user.handle, name: user.name, image: user.image },
        seen: filmId ? viewerHasSeen(viewerId, sql`${filmId}::uuid`) : sql<boolean>`true`,
      })
      .from(message)
      .innerJoin(user, eq(user.id, message.authorId))
      .where(eq(message.conversationId, conversationId))
      .orderBy(desc(message.createdAt))
      .limit(100);
    return rows.reverse().map((r) => {
      const hidden = spoilerHidden({
        containsSpoilers: r.m.containsSpoilers,
        isAuthor: r.m.authorId === viewerId,
        viewerHasSeen: r.seen,
      });
      return {
        id: r.m.id,
        conversationId: r.m.conversationId,
        author: r.author,
        body: hidden ? null : r.m.body,
        containsSpoilers: r.m.containsSpoilers,
        hidden,
        createdAt: r.m.createdAt.toISOString(),
      };
    });
  }

  async post(conversationId: string, userId: string, input: z.output<typeof createMessageSchema>) {
    const conv = await this.get(conversationId, userId);
    if (conv.state === 'scheduled') throw new BadRequestException('This room is not open yet');
    if (conv.state === 'closed') throw new BadRequestException('This room is closed');
    return this.db.transaction(async (tx) => {
      const [m] = await tx
        .insert(message)
        .values({
          conversationId,
          authorId: userId,
          body: input.body,
          containsSpoilers: input.containsSpoilers,
        })
        .returning();
      // The worker turns this event into a NOTIFY that the gateway pushes to sockets.
      await enqueue(tx, 'community.message_created', { messageId: m!.id, conversationId });
      return { id: m!.id };
    });
  }

  async realtimeTicket(conversationId: string, userId: string): Promise<RealtimeTicket> {
    const conv = await this.get(conversationId, userId);
    let seen = true;
    if (conv.film) {
      const [row] = await this.db.execute<{ seen: boolean }>(
        sql`select ${viewerHasSeen(userId, sql`${conv.film.id}::uuid`)} as seen`,
      );
      seen = !!row?.seen;
    }
    return { conversationId, userId, viewerHasSeen: seen };
  }

  // ---------- Clubs ----------

  private async assertMember(clubId: string, viewerId: string | null) {
    if (!viewerId) throw new ForbiddenException('Members only');
    const [m] = await this.db
      .select({ role: clubMember.role })
      .from(clubMember)
      .where(and(eq(clubMember.clubId, clubId), eq(clubMember.userId, viewerId)));
    if (!m) throw new ForbiddenException('Members only');
    return m.role;
  }

  async clubs(viewerId: string | null): Promise<Club[]> {
    const rows = await this.db
      .select({
        c: club,
        memberCount: sql<number>`(select count(*)::int from club_member cm where cm.club_id = ${club.id})`,
        viewerRole: viewerId
          ? sql<
              Club['viewerRole']
            >`(select cm.role from club_member cm where cm.club_id = ${club.id} and cm.user_id = ${viewerId})`
          : sql<null>`null`,
      })
      .from(club)
      .orderBy(asc(club.name));
    return rows.map((r) => ({
      id: r.c.id,
      slug: r.c.slug,
      name: r.c.name,
      description: r.c.description,
      memberCount: r.memberCount,
      viewerRole: r.viewerRole ?? null,
    }));
  }

  async club(slug: string, viewerId: string | null): Promise<ClubDetail> {
    const summary = (await this.clubs(viewerId)).find((c) => c.slug === slug);
    if (!summary) throw new NotFoundException('Unknown club');
    const members = await this.db
      .select({
        id: user.id,
        handle: user.handle,
        name: user.name,
        image: user.image,
        role: clubMember.role,
      })
      .from(clubMember)
      .innerJoin(user, eq(user.id, clubMember.userId))
      .where(eq(clubMember.clubId, summary.id))
      .orderBy(asc(clubMember.joinedAt));
    // Rooms are listed to everybody; their messages are for members only.
    const rooms = (
      await this.conversationSelect()
        .where(eq(conversation.clubId, summary.id))
        .orderBy(asc(conversation.opensAt))
    ).map((r) => this.toConversation(r));
    return { ...summary, members, rooms };
  }

  async createClub(userId: string, input: z.output<typeof createClubSchema>) {
    const base =
      input.name
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'club';
    const [{ n }] = (await this.db
      .select({ n: count() })
      .from(club)
      .where(sql`${club.slug} like ${base + '%'}`)) as [{ n: number }];
    const slug = n ? `${base}-${n + 1}` : base;
    return this.db.transaction(async (tx) => {
      const [c] = await tx
        .insert(club)
        .values({ slug, name: input.name, description: input.description, ownerId: userId })
        .returning();
      await tx.insert(clubMember).values({ clubId: c!.id, userId, role: 'owner' });
      return { slug };
    });
  }

  async join(slug: string, userId: string) {
    const [c] = await this.db.select().from(club).where(eq(club.slug, slug));
    if (!c) throw new NotFoundException('Unknown club');
    await this.db.insert(clubMember).values({ clubId: c.id, userId }).onConflictDoNothing();
  }

  async leave(slug: string, userId: string) {
    const [c] = await this.db.select().from(club).where(eq(club.slug, slug));
    if (!c) throw new NotFoundException('Unknown club');
    if (c.ownerId === userId) throw new BadRequestException('The owner cannot leave the club');
    await this.db
      .delete(clubMember)
      .where(and(eq(clubMember.clubId, c.id), eq(clubMember.userId, userId)));
  }

  async createRoom(slug: string, userId: string, input: z.output<typeof createRoomSchema>) {
    const [c] = await this.db.select().from(club).where(eq(club.slug, slug));
    if (!c) throw new NotFoundException('Unknown club');
    const role = await this.assertMember(c.id, userId);
    if (role === 'member') throw new ForbiddenException('Only owners and hosts schedule rooms');
    const opensAt = new Date(input.opensAt);
    const closesAt = new Date(input.closesAt);
    if (closesAt <= opensAt) throw new BadRequestException('closesAt must be after opensAt');
    const [room] = await this.db
      .insert(conversation)
      .values({
        kind: 'club_room',
        title: input.title,
        filmId: input.filmId,
        clubId: c.id,
        createdBy: userId,
        opensAt,
        closesAt,
      })
      .returning();
    return { id: room!.id };
  }

  /** Open or upcoming rooms of the clubs I belong to (home page and "À venir"). */
  async myRooms(userId: string): Promise<Conversation[]> {
    const rows = await this.conversationSelect()
      .innerJoin(
        clubMember,
        and(eq(clubMember.clubId, conversation.clubId), eq(clubMember.userId, userId)),
      )
      .where(sql`${conversation.closesAt} > now()`)
      .orderBy(asc(conversation.opensAt));
    return rows.map((r) => this.toConversation(r));
  }
}
