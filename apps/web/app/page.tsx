import { Suspense } from 'react';
import { ApiStatus } from './api-status';

export default function HomePage() {
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Judge</h1>
      <Suspense fallback={<p className="text-muted">Checking API…</p>}>
        <ApiStatus />
      </Suspense>
    </>
  );
}
