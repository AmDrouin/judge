import Link from 'next/link';
import { Suspense } from 'react';
import {
  conversationSchema,
  feedPageSchema,
  notificationSchema,
  recommendationSchema,
} from '@judge/shared';
import { z } from 'zod';
import { EntryCard } from '@/components/entry-card';
import { FilmRow } from '@/components/film-row';
import { Avatar, Empty, Loading, PillLink, Section } from '@/components/ui';
import { api, getViewer } from '@/lib/api';
import { formatDateTime } from '@/lib/format';

export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const viewer = await getViewer();
  if (!viewer) return <Welcome />;

  const [feed, rooms, recos, notifications] = await Promise.all([
    api('/v1/feed', feedPageSchema),
    api('/v1/me/rooms', z.array(conversationSchema)),
    api('/v1/me/recommendations', z.array(recommendationSchema)),
    api('/v1/notifications', z.array(notificationSchema)),
  ]);
  const unread = notifications.filter((n) => !n.readAt).length;
  const openRooms = rooms.filter((r) => r.state === 'open');

  return (
    <>
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted">Bonsoir</p>
          <h1 className="font-display text-3xl font-semibold">{viewer.name.split(' ')[0]}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/notifications"
            className="relative rounded-full bg-surface px-3 py-2 text-sm"
            aria-label="Notifications"
          >
            🔔
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-accent-ink">
                {unread}
              </span>
            )}
          </Link>
          <Link href={`/u/${viewer.handle}`} aria-label="Mon profil">
            <Avatar user={viewer} />
          </Link>
        </div>
      </header>

      {openRooms.length > 0 && (
        <Section title="Salons ouverts">
          <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
            {openRooms.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/discussions/${r.id}`}
                  className="flex items-center justify-between rounded-2xl bg-surface px-5 py-4"
                >
                  <span>
                    <span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-accent" />
                    {r.title}
                  </span>
                  <span className="text-xs text-muted">ferme {formatDateTime(r.closesAt!)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {recos.length > 0 && (
        <Section
          title="Pour toi"
          action={
            <Link href="/ask" className="text-sm text-accent">
              Demander à Judge
            </Link>
          }
        >
          <FilmRow films={recos.slice(0, 6)} />
        </Section>
      )}

      <Section title="Ton fil">
        {feed.items.length ? (
          <div className="space-y-8 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:gap-y-10 lg:space-y-0">
            {feed.items.map((e) => (
              <EntryCard key={e.id} entry={e} />
            ))}
          </div>
        ) : (
          <Empty>
            Ton fil est vide. Suis des membres depuis la recherche, ou ajoute ton premier film.
          </Empty>
        )}
      </Section>
    </>
  );
}

async function Welcome() {
  const latest = await api('/v1/reviews/latest', feedPageSchema);
  return (
    <>
      <h1 className="font-display text-5xl leading-none font-semibold tracking-tight">Judge</h1>
      <p className="mt-4 max-w-sm text-lg text-muted">
        Ton journal de films, les critiques de tes amis, et des ciné-clubs pour en parler. Sans
        spoiler.
      </p>
      <div className="mt-8 flex gap-3">
        <PillLink href="/login" primary>
          Se connecter
        </PillLink>
        <PillLink href="/login?mode=signup">Créer un compte</PillLink>
      </div>
      <p className="mt-4 text-xs text-muted">Démo : demo@judge.local / judge-demo</p>
      <Section title="Dernières critiques">
        <div className="space-y-8 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:gap-y-10 lg:space-y-0">
          {latest.items.map((e) => (
            <EntryCard key={e.id} entry={e} />
          ))}
        </div>
      </Section>
    </>
  );
}
