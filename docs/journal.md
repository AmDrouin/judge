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

## Phase 0 — Étape 3 : squelette du front Next.js (11/12 → 14/12/2026)

### Fait

- Exercices dans le lab : app Next `watchlist-web` qui appelle le `/health` de la watchlist, bouton « Vu », tokens et barre de navigation
- Front de Judge (`apps/web`) écrit par Claude, relu par moi : choix de passer vite sur le front (#33)
- Accueil rendu côté serveur qui affiche « API OK » / « API KO »
- Tokens de la maquette (fond #121318, accent #F0A43C, Space Grotesk + Inter) et barre de navigation en pilule à 5 entrées
- Schéma `/health` partagé dans `@judge/shared`, utilisé par l'API et le front
- PWA : manifeste + icônes, app installée sur mon téléphone via un tunnel HTTPS

### Appris

- Composant serveur (par défaut) vs composant client (`"use client"`) : le serveur envoie du HTML déjà rempli, le client a besoin du JS pour réagir aux clics
- Mettre `"use client"` le plus bas possible : sinon plus de JS à télécharger et plus de `fetch` direct
- Un composant serveur peut contenir un composant client (layout → `Nav`, page → bouton)
- `useState` = la mémoire du composant (`[valeur, setValeur]`)
- Tokens Tailwind 4 dans `@theme` : la couleur est définie une seule fois, `--color-accent` crée `bg-accent`, `text-accent`…
- `next/font` héberge les polices avec l'app, pas d'appel à Google à chaque visite
- `usePathname` pour savoir sur quelle page on est (composant client)
- Une PWA ne s'installe qu'en HTTPS

### Bloqué / erreurs

- API et Next sur le même port 3000 → API lancée avec `PORT=3001`
- Tokens sans effet → le bloc `body { }` laissé par Next écrasait les classes Tailwind, supprimé
- Point actif sous tous les liens → condition `pathname &&` toujours vraie, remplacée par `pathname === l.href`
- Erreur « blocking-prerender-dynamic » → le `fetch` sans cache doit être dans un `<Suspense>`

---
