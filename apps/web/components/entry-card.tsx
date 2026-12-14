import Link from 'next/link';
import type { JournalEntry } from '@judge/shared';
import { formatShort, stars } from '@/lib/format';
import { Poster } from './poster';
import { Avatar } from './ui';

/** One journal entry in a feed: who, which film, rating, and the review (or the spoiler notice). */
export function EntryCard({ entry, showFilm = true }: { entry: JournalEntry; showFilm?: boolean }) {
  return (
    <article className="flex gap-4">
      {showFilm && (
        <Link href={`/films/${entry.film.id}`} className="shrink-0">
          <Poster film={entry.film} size="sm" />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-sm">
          <Link href={`/u/${entry.user.handle}`} className="flex items-center gap-2 font-medium">
            <Avatar user={entry.user} size="sm" />
            {entry.user.name}
          </Link>
          <span className="text-muted">· {formatShort(entry.watchedOn)}</span>
        </div>
        {showFilm && (
          <Link
            href={`/films/${entry.film.id}`}
            className="mt-2 block font-display text-lg leading-tight font-semibold"
          >
            {entry.film.title}
          </Link>
        )}
        <p className="mt-1 text-sm">
          <span className="text-accent">{stars(entry.rating)}</span>
          {entry.liked && <span className="ml-2 text-accent">♥</span>}
          {entry.rewatch && <span className="ml-2 text-muted">revu</span>}
        </p>
        {entry.hidden === 'spoiler' ? (
          <p className="mt-2 rounded-xl bg-surface px-4 py-3 text-sm text-muted">
            Critique masquée : elle dévoile l’intrigue. Note le film dans ton journal pour la lire.
          </p>
        ) : (
          entry.review && (
            <p className="mt-2 text-sm leading-relaxed text-text/90">
              {entry.containsSpoilers && <span className="mr-2 text-xs text-accent">spoiler</span>}
              {entry.review}
            </p>
          )
        )}
      </div>
    </article>
  );
}
