import { z } from 'zod';

/** Response body of `GET /health` and `GET /ready` on the API. */
export const healthResponseSchema = z.object({
  status: z.literal('ok'),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
