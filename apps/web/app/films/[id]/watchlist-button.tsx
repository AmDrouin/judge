'use client';

import { useOptimistic, useTransition } from 'react';
import { toggleWatchlist } from '../../actions';
import { ghostButtonClass } from '@/components/ui';

export function WatchlistButton({ filmId, inWatchlist }: { filmId: string; inWatchlist: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(inWatchlist);
  const [, startTransition] = useTransition();
  return (
    <button
      type="button"
      className={ghostButtonClass}
      onClick={() =>
        startTransition(async () => {
          setOptimistic(!optimistic);
          await toggleWatchlist(filmId, !optimistic);
        })
      }
    >
      {optimistic ? '✓ À voir' : '+ À voir'}
    </button>
  );
}
