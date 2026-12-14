'use client';

import { useEffect } from 'react';
import { useOffline } from 'next/offline';

/** Registers the service worker (production only: it would cache dev bundles) and shows an offline banner. */
export function Pwa() {
  const offline = useOffline();
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      void navigator.serviceWorker.register('/sw.js');
    }
  }, []);
  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed top-3 left-1/2 z-50 -translate-x-1/2 rounded-full bg-surface px-4 py-2 text-xs text-muted shadow-lg"
    >
      Hors connexion · tes actions repartiront au retour du réseau
    </div>
  );
}
