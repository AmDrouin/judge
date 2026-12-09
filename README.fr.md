# Judge

[English](README.md)

Un réseau social pour les passionnés de cinéma : écrire des critiques, tenir le journal des films vus et en discuter avec ses amis et ses ciné-clubs. Judge suit aussi les sorties à venir, en affichant l'étape de production de chaque film (annoncé, tournage, post-production, sortie, streaming) et en envoyant des alertes quand quelque chose change.

> **Statut :** Phase 0 — Fondations. Le monorepo et les décisions d'architecture sont en place ; rien n'est encore exécutable.

## Architecture

Un monolithe modulaire dans un monorepo TypeScript, géré avec pnpm et Turborepo : une API NestJS et une application web Next.js, adossées à PostgreSQL, déployées sur Kubernetes.

```
apps/              API (NestJS) et application web (Next.js) — à venir en phase 0
packages/shared/   Code partagé entre les applications : types et schémas de validation
docs/adr/          Décisions d'architecture (ADR)
docs/journal.md    Journal d'apprentissage
```

Les décisions d'architecture sont consignées dans [`docs/adr`](docs/adr).

## Démarrer

**Prérequis :** Node.js 24 (version dans [`.nvmrc`](.nvmrc)) et pnpm 12.

```bash
git clone https://github.com/AmDrouin/judge.git
cd judge
pnpm install
pnpm build
```

## Contribuer

`main` est protégée : chaque changement passe par une pull request, fusionnée en squash ([ADR 0016](docs/adr/0016-squash-merge.md)).

## Feuille de route

L'avancement est suivi sur le [GitHub Project](https://github.com/users/AmDrouin/projects/NUMBER).

- [ ] Phase 0 — Fondations
- [ ] Phase 1 — MVP social
- [ ] Phase 2 — Communauté et temps réel
- [ ] Phase 3 — IA
- [ ] Phase 4 — Plateforme