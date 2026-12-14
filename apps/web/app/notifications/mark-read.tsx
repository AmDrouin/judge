'use client';

import { useTransition } from 'react';
import { markNotificationsRead } from '../actions';
import { ghostButtonClass } from '@/components/ui';

export function MarkRead() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={`${ghostButtonClass} mt-6`}
      onClick={() => start(() => markNotificationsRead())}
    >
      Tout marquer comme lu
    </button>
  );
}
