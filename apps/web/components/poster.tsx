/* eslint-disable @next/next/no-img-element */
import type { FilmSummary } from '@judge/shared';

const palettes = [
  ['#3b2a1a', '#f0a43c'],
  ['#1d2a3a', '#6ea8fe'],
  ['#2a1d33', '#c084fc'],
  ['#1d3328', '#4ade80'],
  ['#3a1d1d', '#f87171'],
  ['#2b2b1d', '#facc15'],
] as const;

function hash(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

/**
 * Film poster. Seeded films have no image, so we draw a generated poster
 * (two colours picked from the title) rather than an empty box.
 */
export function Poster({
  film,
  size = 'md',
  className = '',
}: {
  film: Pick<FilmSummary, 'title' | 'posterUrl' | 'releaseDate'>;
  size?: 'sm' | 'md' | 'lg';
  /** Extra classes, e.g. `lg:w-full` to fill a grid cell. */
  className?: string;
}) {
  const width = `${{ sm: 'w-16', md: 'w-28', lg: 'w-44' }[size]} ${className}`;
  if (film.posterUrl) {
    return (
      <img
        src={film.posterUrl}
        alt={`Affiche de ${film.title}`}
        className={`${width} aspect-[2/3] shrink-0 rounded-xl object-cover shadow-lg`}
        loading="lazy"
      />
    );
  }
  const [bg, fg] = palettes[hash(film.title) % palettes.length]!;
  return (
    <div
      role="img"
      aria-label={`Affiche de ${film.title}`}
      className={`${width} relative flex aspect-[2/3] shrink-0 flex-col justify-end overflow-hidden rounded-xl p-2 shadow-lg`}
      style={{ background: `linear-gradient(160deg, ${bg} 0%, #121318 85%)` }}
    >
      <span
        className="absolute -top-4 -right-4 size-20 rounded-full opacity-40 blur-xl"
        style={{ background: fg }}
      />
      <span
        className={`relative font-display leading-tight font-semibold ${size === 'sm' ? 'text-[9px]' : size === 'md' ? 'text-xs' : 'text-lg'}`}
        style={{ color: fg }}
      >
        {film.title}
      </span>
    </div>
  );
}
