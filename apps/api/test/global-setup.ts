import { runMigrations } from '@judge/db';

/** e2e tests run against a real PostgreSQL (docker compose locally, a service container in CI). */
export default async function setup() {
  await runMigrations(process.env.DATABASE_URL ?? 'postgres://judge:judge@localhost:5432/judge');
}
