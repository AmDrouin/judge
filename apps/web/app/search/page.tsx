import Link from 'next/link';
import { Suspense } from 'react';
import { filmSummarySchema, userSummarySchema } from '@judge/shared';
import { z } from 'zod';
import { FilmList } from '@/components/film-row';
import { Avatar, Empty, inputClass, Loading, PageTitle, Section } from '@/components/ui';
import { api } from '@/lib/api';

export default function SearchPage({ searchParams }: PageProps<'/search'>) {
  return (
    <>
      <PageTitle>Recherche</PageTitle>
      <form action="/search" className="sticky top-4 z-10 max-w-2xl">
        <Suspense
          fallback={
            <input
              name="q"
              placeholder="Un film, une personne, un membre…"
              className={inputClass}
            />
          }
        >
          <SearchInput searchParams={searchParams} />
        </Suspense>
      </form>
      <Suspense fallback={<Loading />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SearchInput({ searchParams }: Pick<PageProps<'/search'>, 'searchParams'>) {
  const q = (await searchParams).q;
  return (
    <input
      name="q"
      defaultValue={typeof q === 'string' ? q : ''}
      placeholder="Un film, une personne, un membre…"
      className={`${inputClass} shadow-lg`}
      autoFocus
    />
  );
}

async function Results({ searchParams }: Pick<PageProps<'/search'>, 'searchParams'>) {
  const raw = (await searchParams).q;
  const q = typeof raw === 'string' ? raw : '';
  const [films, members] = await Promise.all([
    api(`/v1/films?q=${encodeURIComponent(q)}`, z.array(filmSummarySchema)),
    q.length >= 2
      ? api(`/v1/people-search?q=${encodeURIComponent(q)}`, z.array(userSummarySchema))
      : Promise.resolve([]),
  ]);
  return (
    <>
      {members.length > 0 && (
        <Section title="Membres">
          <ul className="space-y-3">
            {members.map((m) => (
              <li key={m.id}>
                <Link href={`/u/${m.handle}`} className="flex items-center gap-3">
                  <Avatar user={m} />
                  <span>
                    {m.name} <span className="text-muted">@{m.handle}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title={q ? 'Films' : 'Derniers films du catalogue'}>
        {films.length ? (
          <FilmList films={films} />
        ) : (
          <Empty>Aucun film ne correspond à « {q} ».</Empty>
        )}
      </Section>
    </>
  );
}
