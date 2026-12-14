import { Suspense } from 'react';
import { z } from 'zod';
import { PageTitle, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { LoginForm } from './login-form';

const providersSchema = z.object({
  emailPassword: z.boolean(),
  github: z.boolean(),
  google: z.boolean(),
});

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <>
      <PageTitle sub="Ton journal te suit partout.">Bienvenue</PageTitle>
      <Suspense fallback={<Loading />}>
        <Providers searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Providers({ searchParams }: Pick<PageProps<'/login'>, 'searchParams'>) {
  const [providers, params] = await Promise.all([
    api('/v1/auth/providers', providersSchema),
    searchParams,
  ]);
  return (
    <LoginForm initialMode={params.mode === 'signup' ? 'signup' : 'signin'} providers={providers} />
  );
}
