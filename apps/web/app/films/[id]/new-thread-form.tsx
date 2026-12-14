'use client';

import { useActionState } from 'react';
import { createThread } from '../../actions';
import { buttonClass, inputClass } from '@/components/ui';

export function NewThreadForm({ filmId }: { filmId: string }) {
  const [state, action, pending] = useActionState(createThread, null);
  return (
    <form action={action} className="max-w-xl space-y-3">
      <input type="hidden" name="filmId" value={filmId} />
      <input
        name="title"
        required
        minLength={3}
        maxLength={120}
        placeholder="Sujet"
        className={inputClass}
      />
      <textarea
        name="body"
        required
        maxLength={1000}
        rows={3}
        placeholder="Premier message"
        className={inputClass}
      />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="containsSpoilers" className="size-4 accent-accent" /> Contient
        des spoilers
      </label>
      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
      <button className={buttonClass} disabled={pending}>
        Publier
      </button>
    </form>
  );
}
