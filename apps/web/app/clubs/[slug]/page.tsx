import Link from 'next/link';
import { Suspense } from 'react';
import { clubDetailSchema, filmSummarySchema } from '@judge/shared';
import { z } from 'zod';
import { Avatar, Empty, Loading, PageTitle, Section } from '@/components/ui';
import { api, getViewer } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { MembershipButton } from './membership-button';
import { RoomForm } from './room-form';

const stateLabel = {
  open: 'Ouvert',
  scheduled: 'Programmé',
  closed: 'Fermé',
  always_open: '',
} as const;

export default function ClubPage({ params }: PageProps<'/clubs/[slug]'>) {
  return (
    <Suspense fallback={<Loading />}>
      <Club params={params} />
    </Suspense>
  );
}

async function Club({ params }: Pick<PageProps<'/clubs/[slug]'>, 'params'>) {
  const { slug } = await params;
  const [club, viewer] = await Promise.all([
    api(`/v1/clubs/${slug}`, clubDetailSchema),
    getViewer(),
  ]);
  const canSchedule = club.viewerRole === 'owner' || club.viewerRole === 'host';
  const films = canSchedule ? await api('/v1/films', z.array(filmSummarySchema)) : [];

  return (
    <>
      <PageTitle sub={club.description}>{club.name}</PageTitle>
      {viewer && club.viewerRole !== 'owner' && (
        <MembershipButton slug={club.slug} member={!!club.viewerRole} />
      )}

      <Section title="Séances">
        {club.rooms.length ? (
          <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
            {club.rooms.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/discussions/${r.id}`}
                  className={`block rounded-2xl px-5 py-4 ${r.state === 'open' ? 'bg-accent/15' : 'bg-surface'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{r.title}</span>
                    <span
                      className={`text-xs ${r.state === 'open' ? 'text-accent' : 'text-muted'}`}
                    >
                      {stateLabel[r.state]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {formatDateTime(r.opensAt!)} → {formatDateTime(r.closesAt!)} · {r.messageCount}{' '}
                    messages
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucune séance programmée.</Empty>
        )}
        {!club.viewerRole && (
          <p className="mt-3 text-xs text-muted">Rejoins le club pour entrer dans les salons.</p>
        )}
      </Section>

      {canSchedule && (
        <Section title="Programmer une séance">
          <RoomForm slug={club.slug} films={films} />
        </Section>
      )}

      <Section title={`Membres (${club.memberCount})`}>
        <ul className="flex flex-wrap gap-4">
          {club.members.map((m) => (
            <li key={m.id}>
              <Link href={`/u/${m.handle}`} className="flex flex-col items-center gap-1 text-xs">
                <Avatar user={m} />
                {m.name.split(' ')[0]}
                {m.role !== 'member' && (
                  <span className="text-accent">{m.role === 'owner' ? 'fondateur' : 'hôte'}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
