'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { buttonClass, ghostButtonClass, inputClass } from '@/components/ui';

type Mode = 'signin' | 'signup';

/**
 * Talks to Better Auth through the web origin (/auth/* is proxied to the API
 * by next.config.ts), so the session cookie is set on this site.
 */
export function LoginForm({
  initialMode,
  providers,
}: {
  initialMode: Mode;
  providers: { github: boolean; google: boolean };
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(form: FormData) {
    setPending(true);
    setError(null);
    const body =
      mode === 'signin'
        ? { email: form.get('email'), password: form.get('password') }
        : {
            name: form.get('name'),
            handle: form.get('handle') || undefined,
            email: form.get('email'),
            password: form.get('password'),
          };
    const res = await fetch(mode === 'signin' ? '/auth/sign-in/email' : '/auth/sign-up/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null);
    setPending(false);
    if (!res?.ok) {
      const data = (await res?.json().catch(() => null)) as { message?: string } | null;
      setError(data?.message ?? 'Impossible de se connecter.');
      return;
    }
    router.push('/');
    router.refresh();
  }

  async function social(provider: 'github' | 'google') {
    const res = await fetch('/auth/sign-in/social', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, callbackURL: '/' }),
    });
    const data = (await res.json()) as { url?: string };
    if (data.url) window.location.href = data.url;
  }

  return (
    <div className="max-w-xl space-y-6">
      <div className="flex gap-2">
        {(['signin', 'signup'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-full px-4 py-2 text-sm ${mode === m ? 'bg-accent text-accent-ink' : 'bg-surface text-muted'}`}
          >
            {m === 'signin' ? 'Connexion' : 'Inscription'}
          </button>
        ))}
      </div>

      <form action={submit} className="space-y-3">
        {mode === 'signup' && (
          <>
            <input
              name="name"
              required
              placeholder="Ton nom"
              className={inputClass}
              autoComplete="name"
            />
            <input
              name="handle"
              placeholder="Pseudo (optionnel)"
              pattern="[a-z0-9-]{3,20}"
              className={inputClass}
            />
          </>
        )}
        <input
          name="email"
          type="email"
          required
          placeholder="E-mail"
          className={inputClass}
          autoComplete="email"
        />
        <input
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="Mot de passe"
          className={inputClass}
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className={`${buttonClass} w-full`} disabled={pending}>
          {pending ? '…' : mode === 'signin' ? 'Se connecter' : 'Créer mon compte'}
        </button>
      </form>

      {(providers.github || providers.google) && (
        <div className="space-y-2">
          <p className="text-center text-xs text-muted">ou</p>
          {providers.github && (
            <button
              type="button"
              onClick={() => void social('github')}
              className={`${ghostButtonClass} w-full`}
            >
              Continuer avec GitHub
            </button>
          )}
          {providers.google && (
            <button
              type="button"
              onClick={() => void social('google')}
              className={`${ghostButtonClass} w-full`}
            >
              Continuer avec Google
            </button>
          )}
        </div>
      )}
      <p className="text-xs text-muted">Compte de démo : demo@judge.local / judge-demo</p>
    </div>
  );
}
