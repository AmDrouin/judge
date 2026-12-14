import Link from 'next/link';
import { Suspense } from 'react';
import { clubSchema } from '@judge/shared';
import { z } from 'zod';
import { Loading, PageTitle, Section } from '@/components/ui';
import { api, getViewer } from '@/lib/api';
import { CreateClubForm } from './create-club-form';

export default function ClubsPage() {
  return (
    <>
      <PageTitle sub="Un film, une date, une conversation.">Ciné-clubs</PageTitle>
      <Suspense fallback={<Loading />}>
        <Clubs />
      </Suspense>
    </>
  );
}

async function Clubs() {
  const [clubs, viewer] = await Promise.all([api('/v1/clubs', z.array(clubSchema)), getViewer()]);
  return (
    <>
      <ul className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        {clubs.map((c) => (
          <li key={c.id}>
            <Link href={`/clubs/${c.slug}`} className="block rounded-3xl bg-surface px-6 py-5">
              <div className="flex items-baseline justify-between">
                <p className="font-display text-xl font-semibold">{c.name}</p>
                {c.viewerRole && <span className="text-xs text-accent">membre</span>}
              </div>
              <p className="mt-1 text-sm text-muted">{c.description}</p>
              <p className="mt-3 text-xs text-muted">{c.memberCount} membres</p>
            </Link>
          </li>
        ))}
      </ul>
      {viewer && (
        <Section title="Créer un ciné-club">
          {viewer.plus ? (
            <CreateClubForm />
          ) : (
            <p className="text-sm text-muted">
              La création de clubs fait partie de Judge+.{' '}
              <Link href={`/u/${viewer.handle}`} className="text-accent">
                Voir l’offre
              </Link>
            </p>
          )}
        </Section>
      )}
    </>
  );
}
