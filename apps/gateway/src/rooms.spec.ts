import type { Message, WsServerEvent } from '@judge/shared';
import { RoomRegistry, type Client } from './rooms.js';

function client(userId: string): Client & { inbox: WsServerEvent[] } {
  const inbox: WsServerEvent[] = [];
  return { userId, rooms: new Map(), send: (e) => inbox.push(e), inbox };
}

const message = (authorId: string, containsSpoilers: boolean): Message => ({
  id: 'm1',
  conversationId: 'room',
  author: { id: authorId, handle: authorId, name: authorId, image: null },
  body: 'Ilse dies at the end',
  containsSpoilers,
  hidden: null,
  createdAt: new Date().toISOString(),
});

describe('RoomRegistry', () => {
  it('counts presence on join and leave', () => {
    const rooms = new RoomRegistry();
    const a = client('a');
    const b = client('b');
    rooms.join(a, 'room', true);
    rooms.join(b, 'room', true);
    expect(rooms.count('room')).toBe(2);
    rooms.disconnect(a);
    expect(rooms.count('room')).toBe(1);
    expect(b.inbox.at(-1)).toEqual({ type: 'presence', conversationId: 'room', count: 1 });
  });

  it('masks spoilers for members who have not seen the film', () => {
    const rooms = new RoomRegistry();
    const seen = client('seen');
    const notSeen = client('not-seen');
    const author = client('author');
    rooms.join(seen, 'room', true);
    rooms.join(notSeen, 'room', false);
    rooms.join(author, 'room', false);
    rooms.broadcastMessage(message('author', true));

    const last = (c: { inbox: WsServerEvent[] }) =>
      c.inbox.at(-1) as Extract<WsServerEvent, { type: 'message.created' }>;
    expect(last(seen).message.body).toBe('Ilse dies at the end');
    expect(last(notSeen).message).toMatchObject({ body: null, hidden: 'spoiler' });
    expect(last(author).message.body).toBe('Ilse dies at the end');
  });

  it('delivers user events to every socket of that user only', () => {
    const rooms = new RoomRegistry();
    const a1 = client('a');
    const a2 = client('a');
    const b = client('b');
    [a1, a2, b].forEach((c) => rooms.connect(c));
    rooms.sendToUser('a', { type: 'error', error: 'x' });
    expect(a1.inbox).toHaveLength(1);
    expect(a2.inbox).toHaveLength(1);
    expect(b.inbox).toHaveLength(0);
  });
});
