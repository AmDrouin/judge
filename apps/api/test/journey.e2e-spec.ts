import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { catalogEntity, createDb, film, outboxEvent } from '@judge/db';
import { eq, sql } from 'drizzle-orm';
import { createApp } from '../src/main.js';

const ORIGIN = 'http://localhost:3001';

describe('Member journey (e2e)', () => {
  let app: INestApplication<App>;
  const { db, client } = createDb(
    process.env.DATABASE_URL ?? 'postgres://judge:judge@localhost:5432/judge',
    { max: 2 },
  );
  const suffix = randomUUID().slice(0, 8);
  let filmId: string;

  async function signUp(name: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/auth/sign-up/email')
      .set('Origin', ORIGIN)
      .send({
        name,
        email: `${name}-${suffix}@test.local`,
        password: 'password-123',
        handle: `${name}-${suffix}`,
      })
      .expect(200);
    const cookies = res.get('Set-Cookie') ?? [];
    return cookies.map((c) => c.split(';')[0]).join('; ');
  }

  beforeAll(async () => {
    app = (await createApp()) as unknown as INestApplication<App>;
    await app.init();
    const [entity] = await db.insert(catalogEntity).values({ kind: 'film' }).returning();
    filmId = entity!.id;
    await db.insert(film).values({ id: filmId, title: `Test film ${suffix}`, genres: ['Drame'] });
  });

  afterAll(async () => {
    await db.delete(catalogEntity).where(eq(catalogEntity.id, filmId));
    await app.close();
    await client.end();
  });

  it('hides a spoiler review until the viewer has logged the film', async () => {
    const bob = await signUp('bob');
    const alice = await signUp('alice');
    const http = () => request(app.getHttpServer());

    await http()
      .post('/v1/journal')
      .set('Cookie', bob)
      .send({
        filmId,
        watchedOn: '2026-12-01',
        rating: 8,
        review: 'The butler did it.',
        containsSpoilers: true,
      })
      .expect(201);

    // Anonymous and alice (who has not seen it): the text never leaves the API.
    const anon = await http().get(`/v1/films/${filmId}/reviews`).expect(200);
    expect(anon.body.items[0]).toMatchObject({ hidden: 'spoiler', review: null });
    const before = await http().get(`/v1/films/${filmId}/reviews`).set('Cookie', alice).expect(200);
    expect(before.body.items[0].review).toBeNull();

    // Alice logs the film: the projection flips and the review shows.
    await http()
      .post('/v1/journal')
      .set('Cookie', alice)
      .send({ filmId, watchedOn: '2026-12-02' })
      .expect(201);
    const after = await http().get(`/v1/films/${filmId}/reviews`).set('Cookie', alice).expect(200);
    expect(after.body.items[0]).toMatchObject({ hidden: null, review: 'The butler did it.' });

    const detail = await http().get(`/v1/films/${filmId}`).set('Cookie', alice).expect(200);
    expect(detail.body.viewer).toMatchObject({ watchCount: 1 });
    expect(detail.body.stats.entries).toBe(2);
  });

  it('builds the feed from follows and writes an outbox event in the same transaction', async () => {
    const carol = await signUp('carol');
    const dan = await signUp('dan');
    const http = () => request(app.getHttpServer());

    await http()
      .post('/v1/journal')
      .set('Cookie', dan)
      .send({ filmId, watchedOn: '2026-12-03', rating: 6 })
      .expect(201);
    const empty = await http().get('/v1/feed').set('Cookie', carol).expect(200);
    expect(empty.body.items).toHaveLength(0);

    await http().put(`/v1/users/dan-${suffix}/follow`).set('Cookie', carol).expect(204);
    const feed = await http().get('/v1/feed').set('Cookie', carol).expect(200);
    expect(feed.body.items[0].user.handle).toBe(`dan-${suffix}`);

    const events = await db
      .select()
      .from(outboxEvent)
      .where(
        sql`${outboxEvent.type} = 'social.followed' and ${outboxEvent.payload}->>'followeeId' = ${feed.body.items[0].user.id}`,
      );
    expect(events).toHaveLength(1);
  });

  it('rejects anonymous writes and gates Judge+ features', async () => {
    const http = () => request(app.getHttpServer());
    await http().post('/v1/journal').send({ filmId, watchedOn: '2026-12-01' }).expect(401);
    const erin = await signUp('erin');
    await http().post('/v1/ai/ask').set('Cookie', erin).send({ question: 'un drame' }).expect(402);
    await http().post('/v1/billing/dev-checkout').set('Cookie', erin).expect(204);
    const answer = await http()
      .post('/v1/ai/ask')
      .set('Cookie', erin)
      .send({ question: 'un drame' })
      .expect(201);
    expect(answer.body.engine).toBe('local');
  });
});
