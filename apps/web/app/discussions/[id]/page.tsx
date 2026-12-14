import Link from 'next/link';
import { Suspense } from 'react';
import { conversationSchema, messageSchema } from '@judge/shared';
import { z } from 'zod';
import { Empty, Loading, PageTitle } from '@/components/ui';
import { ApiError, api, getViewer } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { LiveConversation } from './live-conversation';

export default function DiscussionPage({ params }: PageProps<'/discussions/[id]'>) {
  return (
    <Suspense fallback={<Loading />}>
      <Discussion params={params} />
    </Suspense>
  );
}

async function Discussion({ params }: Pick<PageProps<'/discussions/[id]'>, 'params'>) {
  const { id } = await params;
  const viewer = await getViewer();
  let conversation, messages;
  try {
    [conversation, messages] = await Promise.all([
      api(`/v1/conversations/${id}`, conversationSchema),
      api(`/v1/conversations/${id}/messages`, z.array(messageSchema)),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return <Empty>Ce salon est réservé aux membres du ciné-club.</Empty>;
    }
    throw error;
  }

  const stateLabel = {
    always_open: null,
    scheduled: `Ouvre ${formatDateTime(conversation.opensAt!)}`,
    open: `Ouvert jusqu’à ${formatDateTime(conversation.closesAt!)}`,
    closed: 'Salon fermé',
  }[conversation.state];

  return (
    <>
      {conversation.film && (
        <Link
          href={`/films/${conversation.film.id}?tab=discussions`}
          className="text-sm text-accent"
        >
          ← {conversation.film.title}
        </Link>
      )}
      <PageTitle sub={stateLabel}>{conversation.title}</PageTitle>
      <LiveConversation
        conversationId={conversation.id}
        initialMessages={messages}
        viewerId={viewer?.id ?? null}
        canPost={
          !!viewer && (conversation.state === 'open' || conversation.state === 'always_open')
        }
        live={conversation.kind === 'club_room' && conversation.state === 'open' && !!viewer}
        gatewayUrl={process.env.GATEWAY_PUBLIC_URL ?? null}
      />
    </>
  );
}
