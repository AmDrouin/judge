import Link from 'next/link';
import type { FilmSummary } from '@judge/shared';
import { year } from '@/lib/format';
import { Poster } from './poster';

/** Horizontal scroller of posters. */
export function FilmRow({ films }: { films: FilmSummary[] }) {
  return (
    <div className="-mx-6 flex gap-4 overflow-x-auto px-6 pb-2">
      {films.map((f) => (
        <Link key={f.id} href={`/films/${f.id}`} className="w-28 shrink-0">
          <Poster film={f} />
          <p className="mt-2 truncate text-sm">{f.title}</p>
          <p className="text-xs text-muted">{year(f.releaseDate)}</p>
        </Link>
      ))}
    </div>
  );
}

export function FilmList({ films }: { films: (FilmSummary & { extra?: string })[] }) {
  return (
    <ul className="space-y-5">
      {films.map((f) => (
        <li key={f.id}>
          <Link href={`/films/${f.id}`} className="flex items-center gap-4">
            <Poster film={f} size="sm" />
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight font-semibold">{f.title}</p>
              <p className="text-sm text-muted">
                {[year(f.releaseDate), f.genres.slice(0, 2).join(', '), f.extra]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
