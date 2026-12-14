import 'server-only';
import { healthResponseSchema, type HealthResponse } from '@judge/shared';
import type { z } from 'zod';
import { env } from './env';

/** Typed GET against the Judge API: the response body is validated with a shared schema. */
async function apiGet<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(new URL(path, env.API_URL), { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`GET ${path} failed with status ${res.status}`);
  }
  return schema.parse(await res.json());
}

export function getHealth(): Promise<HealthResponse> {
  return apiGet('/health', healthResponseSchema);
}
