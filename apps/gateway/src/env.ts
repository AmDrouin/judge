import { z } from 'zod';

export const env = z
  .object({
    PORT: z.coerce.number().int().positive().default(3002),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    DATABASE_URL: z.url().default('postgres://judge:judge@localhost:5432/judge'),
    /** The gateway asks the API who the socket is and whether it may join a room. */
    API_URL: z.url().default('http://localhost:3000'),
  })
  .parse(process.env);
