import { Suspense } from 'react';
import { filmDetailSchema, filmSummarySchema } from '@judge/shared';
import { z } from 'zod';
import { Poster } from '@/components/poster';
import { Empty, inputClass, Loading, PageTitle, PillLink } from '@/components/ui';
import { api, getViewer } from '@/lib/api';
import { year } from '@/lib/format';
import { EntryForm } from './entry-form';
import Link from 'next/link';

export default function AddPage({ searchParams }: PageProps<'/add'>) {
  return (
    <>
      <PageTitle sub="Qu’as-tu vu ?">Ajouter au journal</PageTitle>
      <Suspense fallback={<Loading />}>
        <Add searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Add({ searchParams }: Pick<PageProps<'/add'>, 'searchParams'>) {
  const [viewer, params] = await Promise.all([getViewer(), searchParams]);
  if (!viewer) {
    return (
      <Empty>
        Connecte-toi pour tenir ton journal. <PillLink href="/login">Se connecter</PillLink>
      </Empty>
    );
  }
  const filmId = typeof params.film === 'string' ? params.film : null;
  const q = typeof params.q === 'string' ? params.q : '';

  if (filmId) {
    const film = await api(`/v1/films/${filmId}`, filmDetailSchema);
    return (
      <>
        <div className="mb-8 flex items-center gap-4">
          <Poster film={film} size="sm" />
          <div>
            <p className="font-display text-xl font-semibold">{film.title}</p>
            <p className="text-sm text-muted">
              {year(film.releaseDate)}
              {film.viewer?.watchCount ? ` · déjà vu ${film.viewer.watchCount} fois` : ''}
            </p>
          </div>
        </div>
        <EntryForm filmId={film.id} today={new Date().toISOString().slice(0, 10)} />
      </>
    );
  }

  const films = await api(`/v1/films?q=${encodeURIComponent(q)}`, z.array(filmSummarySchema));
  return (
    <>
      <form action="/add" className="mb-8 max-w-xl">
        <input
          name="q"
          defaultValue={q}
          placeholder="Chercher le film…"
          className={inputClass}
          autoFocus
        />
      </form>
      <ul className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
        {films.map((f) => (
          <li key={f.id}>
            <Link href={`/add?film=${f.id}`} className="flex items-center gap-4">
              <Poster film={f} size="sm" />
              <span>
                <span className="block font-medium">{f.title}</span>
                <span className="text-sm text-muted">{year(f.releaseDate)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
