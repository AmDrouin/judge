import Link from 'next/link';
import { Suspense } from 'react';
import { conversationSchema, filmSummarySchema } from '@judge/shared';
import { z } from 'zod';
import { Poster } from '@/components/poster';
import { Empty, Loading, PageTitle, Section } from '@/components/ui';
import { api, getViewer } from '@/lib/api';
import { daysUntil, formatDate, formatDateTime } from '@/lib/format';

const upcomingSchema = z.array(
  filmSummarySchema.extend({ overview: z.string().nullable(), inWatchlist: z.boolean() }),
);

export default function UpcomingPage() {
  return (
    <>
      <PageTitle sub="Sorties et séances à ne pas manquer.">À venir</PageTitle>
      <Suspense fallback={<Loading />}>
        <Upcoming />
      </Suspense>
    </>
  );
}

async function Upcoming() {
  const viewer = await getViewer();
  const [films, rooms] = await Promise.all([
    api('/v1/films/upcoming', upcomingSchema),
    viewer ? api('/v1/me/rooms', z.array(conversationSchema)) : Promise.resolve([]),
  ]);
  const scheduled = rooms.filter((r) => r.state === 'scheduled');
  return (
    <>
      {scheduled.length > 0 && (
        <Section title="Mes séances">
          <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
            {scheduled.map((r) => (
              <li key={r.id} className="rounded-2xl bg-surface px-5 py-4">
                <p className="font-medium">{r.title}</p>
                <p className="text-xs text-muted">{formatDateTime(r.opensAt!)}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title="Sorties">
        {films.length ? (
          <ul className="space-y-6 lg:grid lg:grid-cols-2 lg:gap-x-10 lg:gap-y-8 lg:space-y-0">
            {films.map((f) => {
              const days = daysUntil(f.releaseDate!);
              return (
                <li key={f.id}>
                  <Link href={`/films/${f.id}`} className="flex gap-4">
                    <Poster film={f} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs text-accent">
                        {days === 0 ? 'Aujourd’hui' : `Dans ${days} jour${days > 1 ? 's' : ''}`} ·{' '}
                        {formatDate(f.releaseDate!)}
                      </p>
                      <p className="font-display text-lg font-semibold">
                        {f.title}{' '}
                        {f.inWatchlist && <span className="text-xs text-accent">● à voir</span>}
                      </p>
                      <p className="line-clamp-2 text-sm text-muted">{f.overview}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>Aucune sortie prévue dans le catalogue.</Empty>
        )}
      </Section>
    </>
  );
}
