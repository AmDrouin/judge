'use client';

import { useOptimistic, useTransition } from 'react';
import { setFollow } from '../../actions';
import { buttonClass, ghostButtonClass } from '@/components/ui';

export function FollowButton({ handle, following }: { handle: string; following: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(following);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      className={optimistic ? ghostButtonClass : buttonClass}
      onClick={() =>
        start(async () => {
          setOptimistic(!optimistic);
          await setFollow(handle, !optimistic);
        })
      }
    >
      {optimistic ? 'Abonné·e ✓' : 'Suivre'}
    </button>
  );
}
