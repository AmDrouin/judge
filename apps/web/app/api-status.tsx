import { getHealth } from '@/lib/api';

/** Server component: asks the API for its health on every request. */
export async function ApiStatus() {
  try {
    await getHealth();
    return <p className="text-accent">API OK</p>;
  } catch {
    return <p className="text-muted">API KO</p>;
  }
}
