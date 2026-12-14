import Link from 'next/link';
import { Suspense } from 'react';
import { notificationSchema } from '@judge/shared';
import { z } from 'zod';
import { Empty, Loading, PageTitle } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { MarkRead } from './mark-read';

export default function NotificationsPage() {
  return (
    <>
      <PageTitle>Notifications</PageTitle>
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const items = await api('/v1/notifications', z.array(notificationSchema));
  if (!items.length) return <Empty>Rien de neuf.</Empty>;
  return (
    <>
      <ul className="max-w-2xl space-y-3">
        {items.map((n) => (
          <li
            key={n.id}
            className={`rounded-2xl px-5 py-4 ${n.readAt ? 'bg-surface/50' : 'bg-surface'}`}
          >
            {n.type === 'follow' ? (
              <Link href={`/u/${String(n.payload.handle)}`}>
                <span className="font-medium">{String(n.payload.name)}</span> te suit désormais.
              </Link>
            ) : (
              n.type
            )}
            <p className="text-xs text-muted">{formatDateTime(n.createdAt)}</p>
          </li>
        ))}
      </ul>
      {items.some((n) => !n.readAt) && <MarkRead />}
    </>
  );
}
