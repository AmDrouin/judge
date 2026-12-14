# Judge

> **Experiment:** the branch `experiment/full-build` contains a complete build of the roadmap, to preview the finished app. See [docs/full-build.md](docs/full-build.md).

[Français](README.fr.md)

A social network for film lovers: write reviews, keep a diary of the films you've watched, and talk about them with friends and film clubs. Judge also follows upcoming releases, showing each film's production stage (announced, shooting, post-production, release, streaming) and sending alerts when something changes.

> **Status:** Phase 0 — Foundations. The monorepo and architecture decisions are in place; nothing is runnable yet.

## Architecture

A modular monolith in a TypeScript monorepo, managed with pnpm and Turborepo: a NestJS API and a Next.js web app, backed by PostgreSQL, deployed on Kubernetes.

```
apps/api/          API (NestJS)
apps/web/          Web app (Next.js, installable PWA)
packages/shared/   Code shared between apps: types and validation schemas
docs/adr/          Architecture decision records
docs/journal.md    Learning journal
```

Architecture decisions are recorded in [`docs/adr`](docs/adr).

## Getting started

**Requirements:** Node.js 24 (version in [`.nvmrc`](.nvmrc)) and pnpm 12.

```bash
git clone https://github.com/AmDrouin/judge.git
cd judge
pnpm install
pnpm build
```

Run the API and the web app together (API on port 3000, web app on http://localhost:3001):

```bash
pnpm dev
```

## Contributing

`main` is protected: every change goes through a pull request, merged by squash ([ADR 0016](docs/adr/0016-squash-merge.md)).

## Roadmap

Progress is tracked on the [GitHub Project](https://github.com/users/AmDrouin/projects/9).

- [ ] Phase 0 — Foundations
- [ ] Phase 1 — Social MVP
- [ ] Phase 2 — Community & real time
- [ ] Phase 3 — AI
- [ ] Phase 4 — Platform
