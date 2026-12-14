import type { Message, WsServerEvent } from '@judge/shared';

export type Client = {
  userId: string;
  send: (event: WsServerEvent) => void;
  /** conversationId → has this member seen the room's film? */
  rooms: Map<string, boolean>;
};

/**
 * In-memory registry of who listens to what, for ONE gateway replica. Every
 * replica LISTENs to PostgreSQL, so scaling out needs no sticky routing.
 */
export class RoomRegistry {
  private readonly byRoom = new Map<string, Set<Client>>();
  private readonly byUser = new Map<string, Set<Client>>();

  connect(client: Client) {
    let set = this.byUser.get(client.userId);
    if (!set) this.byUser.set(client.userId, (set = new Set()));
    set.add(client);
  }

  disconnect(client: Client) {
    for (const id of Array.from(client.rooms.keys())) this.leave(client, id);
    this.byUser.get(client.userId)?.delete(client);
    if (this.byUser.get(client.userId)?.size === 0) this.byUser.delete(client.userId);
  }

  join(client: Client, conversationId: string, viewerHasSeen: boolean) {
    client.rooms.set(conversationId, viewerHasSeen);
    let set = this.byRoom.get(conversationId);
    if (!set) this.byRoom.set(conversationId, (set = new Set()));
    set.add(client);
    this.presence(conversationId);
  }

  leave(client: Client, conversationId: string) {
    client.rooms.delete(conversationId);
    const set = this.byRoom.get(conversationId);
    set?.delete(client);
    if (set?.size === 0) this.byRoom.delete(conversationId);
    this.presence(conversationId);
  }

  count(conversationId: string) {
    return this.byRoom.get(conversationId)?.size ?? 0;
  }

  private presence(conversationId: string) {
    const count = this.count(conversationId);
    for (const c of this.byRoom.get(conversationId) ?? [])
      c.send({ type: 'presence', conversationId, count });
  }

  /** Delivers a new message, masking spoilers for members who have not seen the film. */
  broadcastMessage(message: Message) {
    for (const c of this.byRoom.get(message.conversationId) ?? []) {
      const seen = c.rooms.get(message.conversationId) ?? false;
      const hide = message.containsSpoilers && !seen && message.author.id !== c.userId;
      c.send({
        type: 'message.created',
        message: hide ? { ...message, body: null, hidden: 'spoiler' } : message,
      });
    }
  }

  sendToUser(userId: string, event: WsServerEvent) {
    for (const c of this.byUser.get(userId) ?? []) c.send(event);
  }
}
