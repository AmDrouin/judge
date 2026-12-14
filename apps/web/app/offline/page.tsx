import { PageTitle } from '@/components/ui';

/** Served by the service worker when a page is not in cache and the network is down. */
export default function OfflinePage() {
  return (
    <>
      <PageTitle sub="Les pages déjà visitées restent lisibles. Tes ajouts au journal partiront au retour du réseau.">
        Hors connexion
      </PageTitle>
    </>
  );
}
