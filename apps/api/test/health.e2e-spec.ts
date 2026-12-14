import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createApp } from '../src/main.js';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = (await createApp()) as unknown as INestApplication<App>;
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns 200 {status: ok}', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
  });

  it('GET /ready returns 200 once PostgreSQL answers', () => {
    return request(app.getHttpServer()).get('/ready').expect(200).expect({ status: 'ok' });
  });

  it('GET /metrics exposes Prometheus metrics', async () => {
    const res = await request(app.getHttpServer()).get('/metrics').expect(200);
    expect(res.text).toContain('judge_http_request_duration_seconds');
  });
});
