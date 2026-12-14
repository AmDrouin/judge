import { randomUUID } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { eq, like } from 'drizzle-orm';
import { account, session, user, verification, type Database } from '@judge/db';
import type { Env } from '../config/env.js';

/** Turns "Alice Martin" or "alice@x.io" into a free handle such as "alice-martin" or "alice-2". */
export async function uniqueHandle(db: Database, seed: string): Promise<string> {
  const base =
    seed
      .split('@')[0]!
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 20) || 'member';
  const taken = new Set(
    (
      await db
        .select({ handle: user.handle })
        .from(user)
        .where(like(user.handle, `${base}%`))
    ).map((r) => r.handle),
  );
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

export function createAuth(db: Database, env: Env) {
  const socialProviders: Parameters<typeof betterAuth>[0]['socialProviders'] = {};
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    socialProviders.github = {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    };
  }
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }

  return betterAuth({
    appName: 'Judge',
    basePath: '/auth',
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.WEB_ORIGIN],
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: { user, session, account, verification },
    }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    socialProviders,
    telemetry: { enabled: false },
    user: {
      additionalFields: {
        handle: { type: 'string', required: false, input: true },
        bio: { type: 'string', required: false, input: false },
        role: { type: 'string', required: false, input: false, defaultValue: 'member' },
      },
    },
    advanced: { database: { generateId: () => randomUUID() } },
    databaseHooks: {
      user: {
        create: {
          // OAuth sign-ups carry no handle: derive one from the name or email.
          before: async (data) => {
            const wanted =
              typeof data.handle === 'string' && data.handle
                ? data.handle
                : data.name || data.email;
            const handle = await uniqueHandle(db, wanted);
            return { data: { ...data, handle } };
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

export async function findUserByHandle(db: Database, handle: string) {
  const [row] = await db.select().from(user).where(eq(user.handle, handle));
  return row ?? null;
}
