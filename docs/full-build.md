# Full build experiment

> Branch `experiment/full-build`. This is a "see the finished app" build of the
> whole roadmap (phases 0 to 4), written in one go. It is **not** meant to be
> merged: the learning path on `main` (one step, one issue, one PR) stays the
> reference. Use it as a map of where each step leads.

## Run it

Two ways, both start from a fresh clone.

### Everything in containers

```sh
cp .env.example .env
docker compose --profile app up -d --build --wait   # db, migrate, api, worker, gateway, web
pnpm install && pnpm db:seed                         # fictional catalog and members
```

Open http://localhost:3001 and sign in with **demo@judge.local / judge-demo**
(other members: alice, bruno, chloe, dimitri `@judge.local`, same password).

Add `--profile observability` for Prometheus (http://localhost:9090) and
Grafana (http://localhost:3003, dashboard "Judge — overview").

### Dev mode (hot reload)

```sh
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm install
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm dev                      # api :3000 (+ outbox worker), web :3001, gateway :3002
```

`GATEWAY_PUBLIC_URL` tells the browser where the gateway listens in dev; in
Kubernetes the ingress serves it on the same host under `/ws`.

Tests: `pnpm test` (unit), `pnpm test:e2e` (API against the real database).

## Screenshots

| Home                         | Film                         | Live room                    | Upcoming                         |
| ---------------------------- | ---------------------------- | ---------------------------- | -------------------------------- |
| ![](screenshots/02-home.png) | ![](screenshots/04-film.png) | ![](screenshots/10-room.png) | ![](screenshots/07-upcoming.png) |

Desktop (1024 px and up: sidebar, grids, two-column film page):

| Home                           | Film                           | Upcoming                           |
| ------------------------------ | ------------------------------ | ---------------------------------- |
| ![](screenshots/desk-home.png) | ![](screenshots/desk-film.png) | ![](screenshots/desk-upcoming.png) |

More in [`docs/screenshots`](screenshots).

## What is built

| Area            | Where                                                                                  | Notes                                                                                                                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database        | `packages/db`                                                                          | Drizzle 0.45 (strict), 20 tables, `catalog_entity` supertype, Person + Credit(role), pgvector. Migrations in `packages/db/drizzle` (custom `0000` enables the extension). Seed with 16 fictional films.                   |
| Identity        | `apps/api/src/identity`                                                                | Better Auth (email + password; GitHub and Google once their keys are set), mounted on `/auth`, session read by a global guard. RBAC roles (`member`, `moderator`, `admin`).                                               |
| Catalog         | `apps/api/src/catalog`                                                                 | Search (titles and people), film, person, upcoming. TMDB import service (admin endpoints).                                                                                                                                |
| Journal         | `apps/api/src/journal`                                                                 | Append-only `journal_entry` (rewatches) + `user_film_state` projection, both written in one transaction with the outbox event. Watchlist.                                                                                 |
| Social / feed   | `apps/api/src/social`, `journal/entries.query.ts`                                      | Follows, profiles, pull-based feed with keyset pagination.                                                                                                                                                                |
| Anti-spoiler    | `apps/api/src/common/spoiler.ts`                                                       | Server side: a spoiler review or message reaches only its author and members who logged the film. The gateway applies the same rule per socket.                                                                           |
| Community       | `apps/api/src/community`                                                               | One `conversation` model: film threads and ephemeral club rooms whose state is computed from `opens_at` / `closes_at`. Ciné-clubs with owner / host / member.                                                             |
| Outbox + worker | `apps/api/src/outbox`                                                                  | `FOR UPDATE SKIP LOCKED` polling, retries, lag metric. Runs in the API in dev, as its own Deployment in k8s (`dist/worker.js`).                                                                                           |
| Real time       | `apps/gateway`                                                                         | Separate WebSocket service. Asks the API who the socket is and whether it may join; receives events through PostgreSQL `LISTEN/NOTIFY`. Presence, live messages, notifications.                                           |
| AI              | `apps/api/src/ai`                                                                      | Film embeddings (pgvector, HNSW), "similar films", "for you" (taste centroid), and "Ask Judge": a tool-using agent over any OpenAI-compatible server (Ollama, vLLM).                                                      |
| Billing         | `apps/api/src/billing`                                                                 | Entitlements separate from roles. Judge+ unlocks the agent and club creation (HTTP 402 otherwise).                                                                                                                        |
| Observability   | `apps/api/src/observability`, `infra/observability`                                    | Request IDs and JSON logs (pino), Prometheus metrics on every service, Grafana dashboard.                                                                                                                                 |
| Web             | `apps/web`                                                                             | Next.js 16 with Cache Components: the 8 mockup screens plus login, person, discussion, notifications, profile, ask. Server Actions for writes, live rooms over WebSocket, PWA with service worker and `useOffline` retry. |
| Delivery        | `Dockerfile`, `compose.yaml`, `.github/workflows/ci.yml`, `infra/helm`, `infra/argocd` | One Dockerfile with 5 targets, CI (lint, types, unit, e2e on PostgreSQL, images to GHCR on `main`, Helm lint), Helm chart (k3d-ready, migrations as an Argo CD Sync hook), Argo CD Application.                           |

## What is stubbed

- **TMDB**: needs `TMDB_API_TOKEN`. Without it the import endpoints answer 503 and the app runs on the seed.
- **OAuth**: GitHub / Google buttons appear only once their client ID and secret are set (callback `http://localhost:3001/auth/callback/github`).
- **Models**: without `LLM_BASE_URL` / `EMBEDDINGS_BASE_URL` the AI uses a local hashing embedder and a template answer. Remote embedding models must return 256 dimensions.
- **Payments**: `POST /v1/billing/dev-checkout` grants Judge+ for free; refused in production unless `ALLOW_DEV_CHECKOUT=true` (set only in the local Compose file).
- **Cluster**: the chart renders and lints, but was not deployed to a real cluster here. Secrets come from an existing `judge-secrets` Secret.
- **Not done**: e-mail verification and password reset, moderation tools, a message broker (the outbox is the seam for it), OpenTelemetry traces, load tests.
