# syntax=docker/dockerfile:1
# One Dockerfile, one target per deployable: api, worker, gateway, web, migrate.
#   docker build --target api -t judge-api .

ARG NODE_IMAGE=node:24.13.0-alpine

FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /repo

# ---- Install and build the whole monorepo once ----
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/gateway/package.json apps/gateway/
COPY apps/web/package.json apps/web/
COPY packages/db/package.json packages/db/
COPY packages/shared/package.json packages/shared/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm turbo run build
# Self-contained production folders (node_modules included) per Node service.
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm --filter @judge/api deploy --prod --legacy /out/api && \
    pnpm --filter @judge/gateway deploy --prod --legacy /out/gateway && \
    pnpm --filter @judge/db deploy --prod --legacy /out/db

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
WORKDIR /app
USER node

FROM runtime AS api
COPY --from=build --chown=node /out/api ./
EXPOSE 3000
CMD ["node", "dist/main.js"]

FROM runtime AS worker
COPY --from=build --chown=node /out/api ./
EXPOSE 9464
CMD ["node", "dist/worker.js"]

FROM runtime AS gateway
COPY --from=build --chown=node /out/gateway ./
EXPOSE 3002
CMD ["node", "dist/main.js"]

# Runs the SQL migrations, then exits (a Kubernetes Job / Argo CD PreSync hook).
FROM runtime AS migrate
COPY --from=build --chown=node /out/db ./
CMD ["node", "dist/scripts/migrate.js"]

FROM runtime AS web
COPY --from=build --chown=node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node /repo/apps/web/public ./apps/web/public
ENV PORT=3001 HOSTNAME=0.0.0.0
EXPOSE 3001
CMD ["node", "apps/web/server.js"]
