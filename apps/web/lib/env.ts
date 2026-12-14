import 'server-only';
import { z } from 'zod';

const envSchema = z.object({
  API_URL: z.url().default('http://localhost:3000'),
});

/** Server-side environment, validated once at import time. */
export const env = envSchema.parse(process.env);
