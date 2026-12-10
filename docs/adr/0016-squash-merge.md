# 0016 — Squash merge only, through pull requests

- Status: accepted
- Date: 2026-12-08

## Context

EN:
Every change reaches `main` through a pull request (ruleset `protect-main`). On a branch, I make many small commits ("wip", "fix typo"). I must choose how a pull request is merged, which decides what the history of `main` looks like.

FR:
Chaque changement arrive sur `main` par une pull request (ruleset `protect-main`). Sur une branche, je fais beaucoup de petits commits (« wip », « fix typo »). Je dois choisir comment une pull request est fusionnée, ce qui détermine l'allure de l'historique de `main`.

## Options considered

EN:

- Merge commit: keeps every branch commit plus a merge commit; complete but noisy history.
- Rebase: replays every branch commit on `main`; linear, but all the small commits land on `main`.
- Squash: combines all branch commits into one commit on `main`, titled after the pull request; one commit per pull request.

FR:

- Merge commit : garde tous les commits de la branche plus un commit de fusion ; historique complet mais chargé.
- Rebase : rejoue chaque commit de la branche sur `main` ; linéaire, mais tous les petits commits arrivent sur `main`.
- Squash : regroupe tous les commits de la branche en un seul commit sur `main`, nommé d'après la pull request ; un commit par pull request.

## Decision

EN:
I allow only squash merging (Settings → Pull Requests), and head branches are deleted automatically after merge.

FR:
J'autorise uniquement le squash merge (Settings → Pull Requests), et les branches sont supprimées automatiquement après la fusion.

## Consequences

EN:

- Easier: `main` reads as a list of pull requests; undoing a change means reverting a single commit.
- Harder: the detailed branch commits disappear from `main`; they stay visible in the closed pull request on GitHub.
- Rule: since the pull request title becomes the commit message, it follows Conventional Commits (`feat:`, `fix:`, `docs:`…).

FR:

- Avantages : `main` se lit comme une liste de pull requests ; annuler un changement revient à annuler un seul commit.
- Inconvénients : le détail des commits de la branche disparaît de `main` ; il reste visible dans la pull request fermée sur GitHub.
- Règle : comme le titre de la pull request devient le message du commit, il suit Conventional Commits (`feat:`, `fix:`, `docs:`…).
