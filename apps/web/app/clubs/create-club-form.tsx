'use client';

import { useActionState } from 'react';
import { createClub } from '../actions';
import { buttonClass, inputClass } from '@/components/ui';

export function CreateClubForm() {
  const [state, action, pending] = useActionState(createClub, null);
  return (
    <form action={action} className="max-w-xl space-y-3">
      <input
        name="name"
        required
        minLength={3}
        maxLength={60}
        placeholder="Nom du club"
        className={inputClass}
      />
      <textarea
        name="description"
        maxLength={500}
        rows={2}
        placeholder="Description"
        className={inputClass}
      />
      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
      <button className={buttonClass} disabled={pending}>
        Créer
      </button>
    </form>
  );
}
