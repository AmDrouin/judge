# Journal d'apprentissage

## Phase 0 — Étape 1 : monorepo et conventions (19/11 → 09/12/2026)

### ADR

- 0001 à 0016

### Fait

- Monorepo crée avec pnpm et Turborepo
- Depot GitHub protégé par un ruleset
- Roadmap GitHub avec jalons, issues et Project

### Appris

- Ce qu'est Turborepo (un orchestrateur en Rust), en quoi il optimise le build - **Fiche sur Notion**
  - met en cache les résultats selon une empreinte
- Ce qu'est pnpm et comment il fonctionne. - **Fiche sur Notion**
  - pnpm-workspace.yaml` déclare les paquets du monorepo. Sans lui, pnpm et Turborepo ne voient que la racine
  - `^build` : construire d'abord les paquets dont on dépend
- Squash merge : une PR = un commit sur `main`, nommé d'après le titre de la PR

---

## Phase 0 — Étape 2 : squelette de l'API NestJS (09/12 → 11/12/2026)

### Fait

- Changement de TS 7 vers 6 pour compatibilité avec NestJS (https://docs.nestjs.com/cli/usages)
- Connexion du monorepo à l'API
- Configuration avec les variables d'env qui sont validées par Zod au démarrage (#28)
- Logs ave Pino en Json et un id par requete
- Routes `GET /health` et `GET /ready` (#28, #29)
- API Documentation disponible en localhost/api (#30)
- Tests : unitaires sur la config, API sur `/health` et `/ready` (#31)

### Appris

- Comment fonctionne NestJS, les decorateurs, les modules, controleurs et providers. **Fiche sur Notion**
- Difference entre /health et /ready
- Comment faire des tests unitaires avec Vitest et des test d'API

---
