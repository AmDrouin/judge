import Link from 'next/link';
import { Suspense } from 'react';
import {
  conversationSchema,
  feedPageSchema,
  filmDetailSchema,
  recommendationSchema,
} from '@judge/shared';
import { z } from 'zod';
import { EntryCard } from '@/components/entry-card';
import { FilmRow } from '@/components/film-row';
import { Poster } from '@/components/poster';
import { Empty, Loading, PillLink, Section } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate, stars, year } from '@/lib/format';
import { NewThreadForm } from './new-thread-form';
import { WatchlistButton } from './watchlist-button';

const tabs = [
  { id: 'apercu', label: 'Aperçu' },
  { id: 'casting', label: 'Casting' },
  { id: 'discussions', label: 'Discussions' },
] as const;

const roleLabels: Record<string, string> = {
  director: 'Réalisation',
  writer: 'Scénario',
  composer: 'Musique',
  cinematographer: 'Image',
  producer: 'Production',
};

export default function FilmPage({ params, searchParams }: PageProps<'/films/[id]'>) {
  return (
    <Suspense fallback={<Loading />}>
      <Film params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Film({ params, searchParams }: PageProps<'/films/[id]'>) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const tab = tabs.find((t) => t.id === sp.tab)?.id ?? 'apercu';
  const film = await api(`/v1/films/${id}`, filmDetailSchema);
  const directors = film.credits.filter((c) => c.role === 'director');
  const upcoming = film.releaseDate && film.releaseDate > new Date().toISOString().slice(0, 10);

  return (
    <>
      <div className="-mx-6 -mt-12 mb-8 bg-gradient-to-b from-surface to-bg px-6 pt-12 pb-6 lg:mx-0 lg:mt-0 lg:rounded-3xl lg:p-10">
        <div className="flex flex-col items-center text-center lg:flex-row lg:items-end lg:gap-10 lg:text-left">
          <Poster film={film} size="lg" className="lg:w-56" />
          <div>
            <h1 className="mt-6 font-display text-3xl leading-tight font-semibold lg:mt-0 lg:text-5xl">
              {film.title}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {[
                year(film.releaseDate),
                film.runtimeMinutes && `${film.runtimeMinutes} min`,
                directors.map((d) => d.name).join(', '),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <p className="mt-2 text-sm">
              {film.stats.averageRating !== null && (
                <span className="text-accent">
                  {stars(Math.round(film.stats.averageRating))} {film.stats.averageRating}/10
                </span>
              )}
              <span className="ml-2 text-muted">{film.stats.entries} entrées au journal</span>
            </p>
            <div className="mt-6 flex justify-center gap-3 lg:justify-start">
              {film.viewer ? (
                <>
                  {!upcoming && (
                    <PillLink href={`/add?film=${film.id}`} primary>
                      {film.viewer.watchCount ? `Revu (${film.viewer.watchCount}×)` : 'J’ai vu'}
                    </PillLink>
                  )}
                  <WatchlistButton filmId={film.id} inWatchlist={film.viewer.inWatchlist} />
                </>
              ) : (
                <PillLink href="/login" primary>
                  Se connecter pour noter
                </PillLink>
              )}
            </div>
          </div>
        </div>
        {sp.logged && (
          <p className="mt-6 rounded-2xl bg-accent/15 px-4 py-3 text-center text-sm text-accent">
            Ajouté à ton journal ✓
          </p>
        )}
      </div>

      <nav className="mb-8 flex gap-2" aria-label="Onglets du film">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/films/${film.id}?tab=${t.id}`}
            replace
            className={`rounded-full px-4 py-2 text-sm ${tab === t.id ? 'bg-accent text-accent-ink' : 'bg-surface text-muted'}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === 'apercu' && (
        <>
          {upcoming && (
            <p className="mb-4 text-sm text-accent">Sortie le {formatDate(film.releaseDate!)}</p>
          )}
          <p className="max-w-3xl leading-relaxed text-text/90">{film.overview}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {film.genres.map((g) => (
              <span key={g} className="rounded-full bg-surface px-3 py-1 text-xs text-muted">
                {g}
              </span>
            ))}
          </div>
          <Suspense fallback={<Loading />}>
            <Reviews filmId={film.id} />
          </Suspense>
          <Suspense fallback={null}>
            <Similar filmId={film.id} />
          </Suspense>
        </>
      )}

      {tab === 'casting' && (
        <ul className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:space-y-0">
          {film.credits.map((c) => (
            <li key={`${c.personId}-${c.role}`}>
              <Link
                href={`/people/${c.personId}`}
                className="flex items-baseline justify-between gap-4"
              >
                <span className="font-medium">{c.name}</span>
                <span className="text-sm text-muted">
                  {c.role === 'cast' ? c.character : roleLabels[c.role]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {tab === 'discussions' && (
        <Suspense fallback={<Loading />}>
          <Threads filmId={film.id} canPost={!!film.viewer} />
        </Suspense>
      )}
    </>
  );
}

async function Reviews({ filmId }: { filmId: string }) {
  const reviews = await api(`/v1/films/${filmId}/reviews`, feedPageSchema);
  return (
    <Section title="Critiques">
      {reviews.items.length ? (
        <div className="space-y-8 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:gap-y-10 lg:space-y-0">
          {reviews.items.map((e) => (
            <EntryCard key={e.id} entry={e} showFilm={false} />
          ))}
        </div>
      ) : (
        <Empty>Pas encore de critique. Sois le premier ou la première.</Empty>
      )}
    </Section>
  );
}

async function Similar({ filmId }: { filmId: string }) {
  const films = await api(`/v1/films/${filmId}/similar`, z.array(recommendationSchema));
  if (!films.length) return null;
  return (
    <Section title="Dans le même esprit">
      <FilmRow films={films} />
    </Section>
  );
}

async function Threads({ filmId, canPost }: { filmId: string; canPost: boolean }) {
  const threads = await api(`/v1/films/${filmId}/threads`, z.array(conversationSchema));
  return (
    <>
      {threads.length ? (
        <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {threads.map((t) => (
            <li key={t.id}>
              <Link
                href={`/discussions/${t.id}`}
                className="flex items-center justify-between rounded-2xl bg-surface px-5 py-4"
              >
                <span>{t.title}</span>
                <span className="text-xs text-muted">{t.messageCount} messages</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Aucune discussion pour l’instant.</Empty>
      )}
      {canPost && (
        <Section title="Lancer une discussion">
          <NewThreadForm filmId={filmId} />
        </Section>
      )}
    </>
  );
}
