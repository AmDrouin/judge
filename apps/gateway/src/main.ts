import { createServer, type IncomingMessage } from 'node:http';
import { pino } from 'pino';
import { WebSocketServer, type WebSocket } from 'ws';
import { createDb, REALTIME_CHANNEL } from '@judge/db';
import {
  meSchema,
  realtimeTicketSchema,
  wsClientMessageSchema,
  type WsServerEvent,
} from '@judge/shared';
import { env } from './env.js';
import { RoomRegistry, type Client } from './rooms.js';

/**
 * Real-time gateway (ADR 0010), deployed apart from the API so thousands of
 * idle sockets never slow down HTTP requests. It holds no business logic:
 * the API decides who may join, the outbox worker NOTIFYs new events, the
 * gateway fans them out.
 */
const log = pino({ level: env.NODE_ENV === 'test' ? 'silent' : 'info' });
const rooms = new RoomRegistry();
let connections = 0;
let delivered = 0;

async function apiGet<T>(
  path: string,
  cookie: string,
  parse: (v: unknown) => T,
): Promise<T | null> {
  const res = await fetch(new URL(path, env.API_URL), { headers: { cookie } });
  if (!res.ok) return null;
  return parse(await res.json());
}

// ---- PostgreSQL LISTEN: events written by the outbox worker ----
const { client: pg } = createDb(env.DATABASE_URL, { max: 1 });
await pg.listen(REALTIME_CHANNEL, (payload) => {
  try {
    const envelope = JSON.parse(payload) as {
      to: { conversationId?: string; userId?: string };
      event: WsServerEvent;
    };
    if (envelope.event.type === 'message.created') rooms.broadcastMessage(envelope.event.message);
    else if (envelope.to.userId) rooms.sendToUser(envelope.to.userId, envelope.event);
    delivered++;
  } catch (error) {
    log.error({ error }, 'Bad realtime payload');
  }
});

// ---- HTTP: health and metrics ----
const server = createServer((req, res) => {
  if (req.url === '/health')
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"status":"ok"}');
  if (req.url === '/metrics') {
    return res
      .writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4' })
      .end(
        `# TYPE judge_gateway_connections gauge\njudge_gateway_connections ${connections}\n` +
          `# TYPE judge_gateway_events_delivered_total counter\njudge_gateway_events_delivered_total ${delivered}\n`,
      );
  }
  res.writeHead(404).end();
});

// ---- WebSocket ----
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (socket: WebSocket, req: IncomingMessage) => {
  const cookie = req.headers.cookie ?? '';

  // Authenticate first. Messages that arrive meanwhile wait on this promise.
  const ready: Promise<Client | null> = apiGet('/v1/me', cookie, (v) => meSchema.parse(v))
    .catch(() => null)
    .then((me) => {
      if (!me) {
        socket.close(4401, 'Sign in required');
        return null;
      }
      connections++;
      const client: Client = {
        userId: me.id,
        rooms: new Map(),
        send: (event) => socket.readyState === socket.OPEN && socket.send(JSON.stringify(event)),
      };
      rooms.connect(client);
      log.info({ user: me.handle }, 'socket connected');
      return client;
    });

  let alive = true;
  socket.on('pong', () => (alive = true));
  const heartbeat = setInterval(() => {
    if (!alive) return socket.terminate();
    alive = false;
    socket.ping();
  }, 30_000);

  socket.on('message', (raw) => {
    void (async () => {
      const client = await ready;
      if (!client) return;
      let data: unknown;
      try {
        data = JSON.parse(String(raw));
      } catch {
        return client.send({ type: 'error', error: 'Bad message' });
      }
      const parsed = wsClientMessageSchema.safeParse(data);
      if (!parsed.success) return client.send({ type: 'error', error: 'Bad message' });
      const msg = parsed.data;
      if (msg.type === 'leave') return rooms.leave(client, msg.conversationId);
      const ticket = await apiGet(
        `/v1/conversations/${msg.conversationId}/realtime-ticket`,
        cookie,
        (v) => realtimeTicketSchema.parse(v),
      ).catch(() => null);
      if (!ticket) return client.send({ type: 'error', error: 'Cannot join this room' });
      rooms.join(client, ticket.conversationId, ticket.viewerHasSeen);
    })();
  });

  socket.on('close', () => {
    clearInterval(heartbeat);
    void ready.then((client) => {
      if (!client) return;
      rooms.disconnect(client);
      connections--;
    });
  });
});

server.listen(env.PORT, () => log.info(`Gateway listening on :${env.PORT}`));

const shutdown = () => {
  wss.close();
  server.close();
  void pg.end({ timeout: 5 }).then(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
