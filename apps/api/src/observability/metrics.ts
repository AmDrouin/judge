import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from 'prom-client';
import type { NextFunction, Request, Response } from 'express';

/** One Prometheus registry per process, scraped on GET /metrics. */
export const registry = new Registry();
collectDefaultMetrics({ register: registry, prefix: 'judge_' });

export const httpDuration = new Histogram({
  name: 'judge_http_request_duration_seconds',
  help: 'HTTP request duration',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  registers: [registry],
});

export const outboxProcessed = new Counter({
  name: 'judge_outbox_events_processed_total',
  help: 'Outbox events processed by the worker',
  labelNames: ['type', 'result'],
  registers: [registry],
});

export const outboxLag = new Gauge({
  name: 'judge_outbox_lag_seconds',
  help: 'Age of the oldest unprocessed outbox event',
  registers: [registry],
});

/** Express middleware: times every request, labelled by route pattern (not raw URL, to keep cardinality low). */
export function httpMetrics(req: Request, res: Response, next: NextFunction) {
  const end = httpDuration.startTimer();
  res.on('finish', () => {
    const route =
      (req.route as { path?: string } | undefined)?.path ??
      (res.statusCode === 404 ? 'not_found' : 'other');
    end({ method: req.method, route: `${req.baseUrl}${route}`, status: String(res.statusCode) });
  });
  next();
}
