import { Suspense } from 'react';
import { personDetailSchema } from '@judge/shared';
import { FilmList } from '@/components/film-row';
import { Loading, PageTitle } from '@/components/ui';
import { api } from '@/lib/api';

const roleLabels: Record<string, string> = {
  director: 'réalisation',
  writer: 'scénario',
  composer: 'musique',
  cinematographer: 'image',
  producer: 'production',
};

export default function PersonPage({ params }: PageProps<'/people/[id]'>) {
  return (
    <Suspense fallback={<Loading />}>
      <Person params={params} />
    </Suspense>
  );
}

async function Person({ params }: Pick<PageProps<'/people/[id]'>, 'params'>) {
  const { id } = await params;
  const person = await api(`/v1/people/${id}`, personDetailSchema);
  return (
    <>
      <PageTitle sub={`${person.films.length} films`}>{person.name}</PageTitle>
      <FilmList
        films={person.films.map((f) => ({
          ...f,
          extra: f.role === 'cast' ? (f.character ?? 'rôle') : roleLabels[f.role],
        }))}
      />
    </>
  );
}
