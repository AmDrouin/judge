'use client';

import { useActionState } from 'react';
import { ask } from '../actions';
import { FilmList } from '@/components/film-row';
import { buttonClass, inputClass } from '@/components/ui';

export function AskForm() {
  const [state, action, pending] = useActionState(ask, null);
  return (
    <>
      <form action={action} className="max-w-xl space-y-3">
        <textarea
          name="question"
          required
          minLength={3}
          rows={3}
          placeholder="Un film de science-fiction contemplatif, pas trop long…"
          className={inputClass}
        />
        <button className={buttonClass} disabled={pending}>
          {pending ? 'Judge réfléchit…' : 'Demander'}
        </button>
      </form>
      {state?.error && <p className="mt-4 text-sm text-red-400">{state.error}</p>}
      {state?.answer && (
        <div className="mt-10 space-y-6">
          <p className="leading-relaxed">{state.answer.answer}</p>
          <FilmList films={state.answer.films} />
          <p className="text-xs text-muted">
            Moteur : {state.answer.engine === 'llm' ? 'modèle de langage' : 'recherche locale'}
          </p>
        </div>
      )}
    </>
  );
}
