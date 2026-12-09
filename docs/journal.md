# Journal d'apprentissage

## Phase 0 — Étape 1 : monorepo et conventions (19/11 → 09/12/2026)

### ADR
- 0001 à 0016

### Fait
- Monorepo crée avec pnpm et Turborepo
- Depot GitHub protégé par un ruleset
- Roadmap GitHub avec jalons, issues et Project

### Bloqué / erreurs
- Mauvaise configuration de GitHub 
- Tentative de commits directement sur le main
- `pnpm add -w` refusé : `pnpm-workspace.yaml` n'existait pas encore → créer le fichier d'abord

### Appris
- Ce qu'est Turborepo (un orchestrateur en Rust), en quoi il optimise le build - **Fiche sur Notion**
    - met en cache les résultats selon une empreinte
- Ce qu'est pnpm et comment il fonctionne. - **Fiche sur Notion**
    - pnpm-workspace.yaml` déclare les paquets du monorepo. Sans lui, pnpm et Turborepo ne voient que la racine
    - `^build` : construire d'abord les paquets dont on dépend 
- Squash merge : une PR = un commit sur `main`, nommé d'après le titre de la PR
