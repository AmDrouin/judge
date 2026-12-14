import 'server-only';
import { cookies } from 'next/headers';
import { healthResponseSchema, meSchema, type HealthResponse, type Me } from '@judge/shared';
import type { z } from 'zod';
import { env } from './env';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Typed call to the Judge API from the Next.js server. The member's cookie is
 * forwarded so the API sees the same session as the browser; the response
 * body is validated with a shared zod schema.
 */
export async function api<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
): Promise<T> {
  const res = await apiRaw(path, init);
  return schema.parse(await res.json());
}

export async function apiRaw(path: string, init: RequestInit = {}): Promise<Response> {
  const cookieHeader = (await cookies()).toString();
  const res = await fetch(new URL(path, env.API_URL), {
    cache: 'no-store',
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    let message = `${init.method ?? 'GET'} ${path} failed with status ${res.status}`;
    try {
      const body = (await res.json()) as { message?: string };
      if (typeof body.message === 'string') message = body.message;
    } catch {}
    throw new ApiError(res.status, message);
  }
  return res;
}

/** The signed-in member, or null. */
export async function getViewer(): Promise<Me | null> {
  const jar = await cookies();
  if (!jar.getAll().some((c) => c.name.includes('session_token'))) return null;
  try {
    return await api('/v1/me', meSchema);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch(new URL('/health', env.API_URL), { cache: 'no-store' });
  if (!res.ok) throw new Error(`GET /health failed with status ${res.status}`);
  return healthResponseSchema.parse(await res.json());
}
