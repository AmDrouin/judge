import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.js';

export type Database = ReturnType<typeof createDb>['db'];

/** Opens a connection pool and returns a typed Drizzle client plus the raw driver (for LISTEN/NOTIFY). */
export function createDb(url: string, options: { max?: number } = {}) {
  const client = postgres(url, { max: options.max ?? 10, onnotice: () => {} });
  const db = drizzle(client, { schema, casing: 'snake_case' });
  return { db, client };
}

/** Channel used by `pg_notify` to push real-time events to the WebSocket gateway. */
export const REALTIME_CHANNEL = 'judge_realtime';
