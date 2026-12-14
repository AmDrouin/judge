import { z } from 'zod';

const booleanString = z
  .enum(['true', 'false'])
  .default('false')
  .transform((v) => v === 'true');

/** Treats `KEY=` (empty, as in .env.example) as "not set". */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const envSchema = z
  .object({
    PORT: z.coerce.number().positive().int().max(65535).default(3000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

    DATABASE_URL: z.url().default('postgres://judge:judge@localhost:5432/judge'),

    // Identity (Better Auth). The public URL is the web app's: the browser only
    // ever talks to the web origin, which proxies /auth/* to this API.
    BETTER_AUTH_SECRET: z.string().min(32).default('dev-only-secret-change-me-0123456789abcdef'),
    BETTER_AUTH_URL: z.url().default('http://localhost:3001'),
    WEB_ORIGIN: z.url().default('http://localhost:3001'),
    GITHUB_CLIENT_ID: optional(z.string()),
    GITHUB_CLIENT_SECRET: optional(z.string()),
    GOOGLE_CLIENT_ID: optional(z.string()),
    GOOGLE_CLIENT_SECRET: optional(z.string()),

    // Catalog import (optional): TMDB "API Read Access Token" (v4 bearer).
    TMDB_API_TOKEN: optional(z.string()),

    // AI (optional): any OpenAI-compatible server (Ollama, vLLM, LM Studio…).
    // Without them, Judge uses a local hashing embedder and a template answer.
    LLM_BASE_URL: optional(z.url()),
    LLM_MODEL: z.string().default('llama3.2'),
    EMBEDDINGS_BASE_URL: optional(z.url()),
    EMBEDDINGS_MODEL: z.string().default('nomic-embed-text'),

    // Runs the outbox worker inside the API process (handy in dev). In
    // Kubernetes the worker runs as its own Deployment (`node dist/worker.js`).
    RUN_WORKER: booleanString,

    // Lets the stub checkout grant Judge+ for free even with NODE_ENV=production
    // (local Docker demo). Never set it on a real deployment.
    ALLOW_DEV_CHECKOUT: booleanString,
  })
  .refine(
    (env) => env.NODE_ENV !== 'production' || !env.BETTER_AUTH_SECRET.startsWith('dev-only'),
    { message: 'BETTER_AUTH_SECRET must be set in production', path: ['BETTER_AUTH_SECRET'] },
  );

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  return envSchema.parse(config);
}
