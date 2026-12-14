'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { cancelPlus, devCheckout } from '../../actions';
import { buttonClass } from '@/components/ui';

export function PlusCard({ plus }: { plus: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="rounded-3xl bg-surface px-6 py-5">
      <p className="font-display text-lg font-semibold">
        Judge<span className="text-accent">+</span>{' '}
        {plus && <span className="text-sm text-accent">actif</span>}
      </p>
      <p className="mt-1 text-sm text-muted">
        L’agent « Demander à Judge » et la création de ciné-clubs.
      </p>
      {plus ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => start(() => cancelPlus())}
          className="mt-4 text-sm text-muted underline"
        >
          Résilier
        </button>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => start(() => devCheckout())}
          className={`${buttonClass} mt-4`}
        >
          Activer (démo, sans paiement)
        </button>
      )}
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="ml-auto text-sm text-muted"
      onClick={async () => {
        await fetch('/auth/sign-out', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        router.push('/');
        router.refresh();
      }}
    >
      Se déconnecter
    </button>
  );
}
