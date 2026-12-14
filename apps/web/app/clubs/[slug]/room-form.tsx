'use client';

import { useActionState, useState } from 'react';
import type { FilmSummary } from '@judge/shared';
import { createRoom } from '../../actions';
import { buttonClass, inputClass } from '@/components/ui';

function browserOffset() {
  const m = -new Date().getTimezoneOffset();
  const sign = m >= 0 ? '+' : '-';
  const abs = Math.abs(m);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

export function RoomForm({ slug, films }: { slug: string; films: FilmSummary[] }) {
  const [state, action, pending] = useActionState(createRoom, null);
  const [tz] = useState(browserOffset);
  return (
    <form action={action} className="max-w-xl space-y-3">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="tz" value={tz} />
      <select name="filmId" required className={inputClass}>
        {films.map((f) => (
          <option key={f.id} value={f.id}>
            {f.title}
          </option>
        ))}
      </select>
      <input
        name="title"
        required
        minLength={3}
        placeholder="Titre de la séance"
        className={inputClass}
      />
      <label className="block text-sm text-muted">
        Ouverture
        <input type="datetime-local" name="opensAt" required className={`${inputClass} mt-1`} />
      </label>
      <label className="block text-sm text-muted">
        Fermeture
        <input type="datetime-local" name="closesAt" required className={`${inputClass} mt-1`} />
      </label>
      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
      {state?.ok && <p className="text-sm text-accent">Séance programmée ✓</p>}
      <button className={buttonClass} disabled={pending}>
        Programmer
      </button>
    </form>
  );
}
