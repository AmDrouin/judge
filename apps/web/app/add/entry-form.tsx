'use client';

import { useActionState, useState } from 'react';
import { logEntry } from '../actions';
import { buttonClass, inputClass } from '@/components/ui';

/** Rating out of 10 shown as 5 stars: tap the left half of a star for a half point. */
function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Note">
      {[1, 2, 3, 4, 5].map((star) => {
        const full = value >= star * 2;
        const half = value === star * 2 - 1;
        return (
          <span key={star} className="relative text-4xl leading-none select-none">
            <span className={full || half ? 'text-accent' : 'text-surface'}>
              {half ? '⯪' : '★'}
            </span>
            <button
              type="button"
              aria-label={`${star * 2 - 1} sur 10`}
              className="absolute inset-y-0 left-0 w-1/2"
              onClick={() => onChange(value === star * 2 - 1 ? 0 : star * 2 - 1)}
            />
            <button
              type="button"
              aria-label={`${star * 2} sur 10`}
              className="absolute inset-y-0 right-0 w-1/2"
              onClick={() => onChange(value === star * 2 ? 0 : star * 2)}
            />
          </span>
        );
      })}
      <span className="ml-3 text-sm text-muted">{value ? `${value / 2} / 5` : 'pas de note'}</span>
    </div>
  );
}

export function EntryForm({ filmId, today }: { filmId: string; today: string }) {
  const [state, action, pending] = useActionState(logEntry, null);
  const [rating, setRating] = useState(0);

  return (
    <form action={action} className="max-w-xl space-y-6">
      <input type="hidden" name="filmId" value={filmId} />
      <input type="hidden" name="rating" value={rating} />
      <label className="block">
        <span className="mb-2 block text-sm text-muted">Vu le</span>
        <input
          type="date"
          name="watchedOn"
          defaultValue={today}
          max={today}
          required
          className={inputClass}
        />
      </label>
      <StarPicker value={rating} onChange={setRating} />
      <label className="flex items-center gap-3">
        <input type="checkbox" name="liked" className="size-5 accent-accent" />
        <span>J’ai aimé ♥</span>
      </label>
      <textarea
        name="review"
        rows={5}
        placeholder="Ta critique (optionnelle)"
        className={inputClass}
        maxLength={5000}
      />
      <label className="flex items-center gap-3">
        <input type="checkbox" name="containsSpoilers" className="size-5 accent-accent" />
        <span>Ma critique dévoile l’intrigue</span>
      </label>
      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
      <button className={`${buttonClass} w-full`} disabled={pending}>
        {pending ? 'Enregistrement…' : 'Enregistrer'}
      </button>
      <p className="text-xs text-muted">
        Hors connexion, l’envoi repart tout seul dès que le réseau revient.
      </p>
    </form>
  );
}
