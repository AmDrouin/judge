import { Suspense } from 'react';
import { Empty, Loading, PageTitle, PillLink } from '@/components/ui';
import { getViewer } from '@/lib/api';
import { AskForm } from './ask-form';

export default function AskPage() {
  return (
    <>
      <PageTitle sub="Décris ton envie, Judge cherche dans le catalogue et ton journal.">
        Demander à Judge
      </PageTitle>
      <Suspense fallback={<Loading />}>
        <Ask />
      </Suspense>
    </>
  );
}

async function Ask() {
  const viewer = await getViewer();
  if (!viewer) return <PillLink href="/login">Se connecter</PillLink>;
  if (!viewer.plus) {
    return (
      <Empty>
        L’agent fait partie de Judge+. Active-le depuis{' '}
        <a href={`/u/${viewer.handle}`} className="text-accent">
          ton profil
        </a>
        .
      </Empty>
    );
  }
  return <AskForm />;
}
