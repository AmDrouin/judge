import Link from 'next/link';
import { Suspense } from 'react';
import { feedPageSchema, filmSummarySchema, profileSchema } from '@judge/shared';
import { z } from 'zod';
import { EntryCard } from '@/components/entry-card';
import { FilmRow } from '@/components/film-row';
import { Avatar, Empty, Loading, Section } from '@/components/ui';
import { api, getViewer } from '@/lib/api';
import { FollowButton } from './follow-button';
import { PlusCard, SignOutButton } from './account';

export default function ProfilePage({ params }: PageProps<'/u/[handle]'>) {
  return (
    <Suspense fallback={<Loading />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: Pick<PageProps<'/u/[handle]'>, 'params'>) {
  const { handle } = await params;
  const [profile, entries, watchlist, viewer] = await Promise.all([
    api(`/v1/users/${handle}`, profileSchema),
    api(`/v1/users/${handle}/entries`, feedPageSchema),
    api(`/v1/users/${handle}/watchlist`, z.array(filmSummarySchema)),
    getViewer(),
  ]);
  const stats = [
    ['films', profile.stats.films],
    ['critiques', profile.stats.reviews],
    ['abonnés', profile.stats.followers],
    ['abonnements', profile.stats.following],
  ] as const;

  return (
    <>
      <div className="flex flex-col items-center text-center">
        <Avatar user={profile} size="lg" />
        <h1 className="mt-4 font-display text-3xl font-semibold">{profile.name}</h1>
        <p className="text-sm text-muted">@{profile.handle}</p>
        {profile.bio && <p className="mt-3 max-w-xs text-sm">{profile.bio}</p>}
        <dl className="mt-6 grid grid-cols-4 gap-6">
          {stats.map(([label, n]) => (
            <div key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="font-display text-xl font-semibold">{n}</dd>
            </div>
          ))}
        </dl>
        {viewer && !profile.isViewer && (
          <div className="mt-6">
            <FollowButton handle={profile.handle} following={profile.viewerFollows} />
          </div>
        )}
      </div>

      {profile.isViewer && viewer && (
        <Section title="Mon compte">
          <PlusCard plus={viewer.plus} />
          <div className="mt-4 flex gap-3">
            <Link href="/ask" className="text-sm text-accent">
              Demander à Judge →
            </Link>
            <SignOutButton />
          </div>
        </Section>
      )}

      {watchlist.length > 0 && (
        <Section title="À voir">
          <FilmRow films={watchlist} />
        </Section>
      )}

      <Section title="Journal">
        {entries.items.length ? (
          <div className="space-y-8 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:gap-y-10 lg:space-y-0">
            {entries.items.map((e) => (
              <EntryCard key={e.id} entry={e} />
            ))}
          </div>
        ) : (
          <Empty>Journal vide pour l’instant.</Empty>
        )}
      </Section>
    </>
  );
}
