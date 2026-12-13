# RunWise Platform Agent Rules

- Read `SPEC.md` before editing product code or copy.
- **Keep docs in sync on every change:** Whenever code, schemas, routes, env vars, or screens change, update `SPEC.md`, `docs/screens/*.md`, `docs/design-tokens.md`, `api/routes.md`, `api/schemas/*.json`, `tests/*/README.md`, and `CHANGELOG.md` in the same session.
- **Prune executed plans and TODOs:** Remove completed items from `docs/expansion-plan.md`, `PLAN.md`, `mobile/TODO.md`, and `watch/TODO.md` once executed—keep roadmaps focused strictly on remaining work (history belongs in `CHANGELOG.md`).
- **Commit at checkpoints:** Run unit tests (`node --test tests/api/*.test.ts`) and mobile typecheck (`npx tsc --noEmit`) before committing and pushing each verified milestone.
