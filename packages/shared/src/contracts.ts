import { z } from 'zod';

/**
 * API contracts shared by the API (input validation) and the web app
 * (response validation). One source of truth for every payload shape.
 */

// ---------- Users ----------
export const userSummarySchema = z.object({
  id: z.string(),
  handle: z.string(),
  name: z.string(),
  image: z.string().nullable(),
});
export type UserSummary = z.infer<typeof userSummarySchema>;

export const entitlementFeature = z.enum(['judge_plus']);

export const meSchema = userSummarySchema.extend({
  email: z.string(),
  bio: z.string().nullable(),
  role: z.enum(['member', 'moderator', 'admin']),
  plus: z.boolean(),
});
export type Me = z.infer<typeof meSchema>;

export const profileSchema = userSummarySchema.extend({
  bio: z.string().nullable(),
  stats: z.object({
    films: z.number(),
    reviews: z.number(),
    followers: z.number(),
    following: z.number(),
  }),
  viewerFollows: z.boolean(),
  isViewer: z.boolean(),
});
export type Profile = z.infer<typeof profileSchema>;

// ---------- Catalog ----------
export const filmSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  releaseDate: z.string().nullable(),
  posterUrl: z.string().nullable(),
  genres: z.array(z.string()),
});
export type FilmSummary = z.infer<typeof filmSummarySchema>;

export const creditSchema = z.object({
  personId: z.string(),
  name: z.string(),
  role: z.string(),
  character: z.string().nullable(),
});

export const viewerFilmStateSchema = z.object({
  watchCount: z.number(),
  lastRating: z.number().nullable(),
  liked: z.boolean(),
  inWatchlist: z.boolean(),
});
export type ViewerFilmState = z.infer<typeof viewerFilmStateSchema>;

export const filmDetailSchema = filmSummarySchema.extend({
  originalTitle: z.string().nullable(),
  overview: z.string().nullable(),
  runtimeMinutes: z.number().nullable(),
  backdropUrl: z.string().nullable(),
  credits: z.array(creditSchema),
  stats: z.object({ entries: z.number(), averageRating: z.number().nullable() }),
  viewer: viewerFilmStateSchema.nullable(),
});
export type FilmDetail = z.infer<typeof filmDetailSchema>;

export const personDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  profileUrl: z.string().nullable(),
  films: z.array(filmSummarySchema.extend({ role: z.string(), character: z.string().nullable() })),
});
export type PersonDetail = z.infer<typeof personDetailSchema>;

// ---------- Journal & reviews ----------
export const createJournalEntrySchema = z.object({
  filmId: z.uuid(),
  watchedOn: z.iso.date(),
  rating: z.number().int().min(1).max(10).nullable().default(null),
  liked: z.boolean().default(false),
  review: z.string().trim().max(5000).nullable().default(null),
  containsSpoilers: z.boolean().default(false),
});
export type CreateJournalEntry = z.input<typeof createJournalEntrySchema>;

/**
 * A journal entry as a viewer sees it. When the entry contains spoilers and the
 * viewer has not seen the film, the server replaces `review` with null and sets
 * `hidden` to "spoiler": the text never leaves the API.
 */
export const journalEntrySchema = z.object({
  id: z.string(),
  user: userSummarySchema,
  film: filmSummarySchema,
  watchedOn: z.string(),
  rating: z.number().nullable(),
  liked: z.boolean(),
  rewatch: z.boolean(),
  review: z.string().nullable(),
  containsSpoilers: z.boolean(),
  hidden: z.enum(['spoiler']).nullable(),
  createdAt: z.string(),
});
export type JournalEntry = z.infer<typeof journalEntrySchema>;

export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({ items: z.array(item), nextCursor: z.string().nullable() });

export const feedPageSchema = pageSchema(journalEntrySchema);
export type FeedPage = z.infer<typeof feedPageSchema>;

export const watchlistToggleSchema = z.object({ inWatchlist: z.boolean() });

// ---------- Conversations ----------
export const roomStateSchema = z.enum(['always_open', 'scheduled', 'open', 'closed']);
export type RoomState = z.infer<typeof roomStateSchema>;

export const conversationSchema = z.object({
  id: z.string(),
  kind: z.enum(['film_thread', 'club_room']),
  title: z.string(),
  film: filmSummarySchema.nullable(),
  clubId: z.string().nullable(),
  opensAt: z.string().nullable(),
  closesAt: z.string().nullable(),
  state: roomStateSchema,
  messageCount: z.number(),
  createdAt: z.string(),
});
export type Conversation = z.infer<typeof conversationSchema>;

/** What the WebSocket gateway asks the API before letting a socket join a room. */
export const realtimeTicketSchema = z.object({
  conversationId: z.string(),
  userId: z.string(),
  viewerHasSeen: z.boolean(),
});
export type RealtimeTicket = z.infer<typeof realtimeTicketSchema>;

export const messageSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  author: userSummarySchema,
  body: z.string().nullable(),
  containsSpoilers: z.boolean(),
  hidden: z.enum(['spoiler']).nullable(),
  createdAt: z.string(),
});
export type Message = z.infer<typeof messageSchema>;

// 1000 characters keeps a message inside one Postgres NOTIFY payload (8 kB).
export const createMessageSchema = z.object({
  body: z.string().trim().min(1).max(1000),
  containsSpoilers: z.boolean().default(false),
});

export const createThreadSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(1).max(1000),
  containsSpoilers: z.boolean().default(false),
});

// ---------- Clubs ----------
export const clubSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  memberCount: z.number(),
  viewerRole: z.enum(['owner', 'host', 'member']).nullable(),
});
export type Club = z.infer<typeof clubSchema>;

export const clubDetailSchema = clubSchema.extend({
  members: z.array(userSummarySchema.extend({ role: z.string() })),
  rooms: z.array(conversationSchema),
});
export type ClubDetail = z.infer<typeof clubDetailSchema>;

export const createClubSchema = z.object({
  name: z.string().trim().min(3).max(60),
  description: z.string().trim().max(500).nullable().default(null),
});

export const createRoomSchema = z.object({
  filmId: z.uuid(),
  title: z.string().trim().min(3).max(120),
  opensAt: z.iso.datetime({ offset: true }),
  closesAt: z.iso.datetime({ offset: true }),
});

// ---------- Notifications ----------
export const notificationSchema = z.object({
  id: z.string(),
  type: z.string(),
  payload: z.record(z.string(), z.unknown()),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type Notification = z.infer<typeof notificationSchema>;

// ---------- AI ----------
export const recommendationSchema = filmSummarySchema.extend({ score: z.number() });
export type Recommendation = z.infer<typeof recommendationSchema>;

export const askSchema = z.object({ question: z.string().trim().min(3).max(500) });
export const askAnswerSchema = z.object({
  answer: z.string(),
  films: z.array(filmSummarySchema),
  engine: z.enum(['llm', 'local']),
});
export type AskAnswer = z.infer<typeof askAnswerSchema>;

// ---------- Real-time (WebSocket gateway) ----------
/** Messages the browser sends to the gateway. */
export const wsClientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('join'), conversationId: z.uuid() }),
  z.object({ type: z.literal('leave'), conversationId: z.uuid() }),
]);
export type WsClientMessage = z.infer<typeof wsClientMessageSchema>;

/** Events the gateway pushes to the browser. */
export type WsServerEvent =
  | { type: 'message.created'; message: Message }
  | { type: 'presence'; conversationId: string; count: number }
  | { type: 'notification'; notification: Notification }
  | { type: 'error'; error: string };
