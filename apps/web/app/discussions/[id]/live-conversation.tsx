'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import type { Message, WsServerEvent } from '@judge/shared';
import { postMessage } from '../../actions';
import { Avatar, buttonClass, inputClass } from '@/components/ui';

/**
 * A conversation. In an open club room it connects to the WebSocket gateway:
 * new messages arrive live, already masked by the server when they spoil a
 * film the member has not seen.
 */
export function LiveConversation({
  conversationId,
  initialMessages,
  viewerId,
  canPost,
  live,
  gatewayUrl,
}: {
  conversationId: string;
  initialMessages: Message[];
  viewerId: string | null;
  canPost: boolean;
  live: boolean;
  gatewayUrl: string | null;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [presence, setPresence] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [state, action, pending] = useActionState(postMessage, null);
  const formRef = useRef<HTMLFormElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Server re-renders (after posting) bring the authoritative list.
  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  useEffect(() => {
    // Braces matter: recent browsers return a Promise from scrollIntoView, and an
    // effect must return nothing or a cleanup function.
    void bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!live) return;
    const url =
      gatewayUrl ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    let socket: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout>;
    let closed = false;

    const connect = () => {
      socket = new WebSocket(url);
      socket.onopen = () => {
        setConnected(true);
        socket?.send(JSON.stringify({ type: 'join', conversationId }));
      };
      socket.onmessage = (e) => {
        const event = JSON.parse(String(e.data)) as WsServerEvent;
        if (event.type === 'presence' && event.conversationId === conversationId)
          setPresence(event.count);
        if (event.type === 'message.created' && event.message.conversationId === conversationId) {
          setMessages((list) =>
            list.some((m) => m.id === event.message.id) ? list : [...list, event.message],
          );
        }
      };
      socket.onclose = () => {
        setConnected(false);
        if (!closed) retry = setTimeout(connect, 2000);
      };
    };
    connect();
    return () => {
      closed = true;
      clearTimeout(retry);
      socket?.close();
    };
  }, [live, gatewayUrl, conversationId]);

  return (
    <div className="max-w-3xl">
      {live && (
        <p className="mb-6 flex items-center gap-2 text-xs text-muted">
          <span
            className={`size-2 rounded-full ${connected ? 'animate-pulse bg-accent' : 'bg-muted'}`}
          />
          {connected
            ? `En direct${presence ? ` · ${presence} présent${presence > 1 ? 's' : ''}` : ''}`
            : 'Connexion…'}
        </p>
      )}
      <ol className="space-y-6">
        {messages.map((m) => (
          <li
            key={m.id}
            className={`flex gap-3 ${m.author.id === viewerId ? 'flex-row-reverse text-right' : ''}`}
          >
            <Avatar user={m.author} size="sm" />
            <div className="min-w-0">
              <p className="text-xs text-muted">{m.author.name}</p>
              {m.hidden === 'spoiler' ? (
                <p className="mt-1 rounded-2xl bg-surface px-4 py-2 text-sm text-muted italic">
                  Message masqué : spoiler d’un film que tu n’as pas noté.
                </p>
              ) : m.containsSpoilers && !revealed.has(m.id) && m.author.id !== viewerId ? (
                <button
                  type="button"
                  onClick={() => setRevealed((s) => new Set(s).add(m.id))}
                  className="mt-1 rounded-2xl bg-surface px-4 py-2 text-sm text-accent"
                >
                  Spoiler : toucher pour lire
                </button>
              ) : (
                <p className="mt-1 inline-block rounded-2xl bg-surface px-4 py-2 text-left text-sm whitespace-pre-wrap">
                  {m.body}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div ref={bottomRef} />
      {canPost && (
        <form
          ref={formRef}
          action={action}
          className="sticky bottom-28 mt-8 lg:bottom-6 space-y-2 rounded-3xl bg-bg/90 py-2 backdrop-blur"
        >
          <input type="hidden" name="conversationId" value={conversationId} />
          <div className="flex gap-2">
            <input
              name="body"
              required
              maxLength={1000}
              placeholder="Écrire un message…"
              className={inputClass}
              autoComplete="off"
            />
            <button className={buttonClass} disabled={pending} aria-label="Envoyer">
              ↑
            </button>
          </div>
          <label className="flex items-center gap-2 px-2 text-xs text-muted">
            <input type="checkbox" name="containsSpoilers" className="accent-accent" /> spoiler
          </label>
          {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
        </form>
      )}
    </div>
  );
}
