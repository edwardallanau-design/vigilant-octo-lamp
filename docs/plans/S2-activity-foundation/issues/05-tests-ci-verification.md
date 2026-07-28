# 05 — Integration tier, CI against Postgres, e2e, and full verification

**Status:** ready-for-agent

**What to build:** The third test tier and the CI that runs it, then the story's end-to-end verification.

Two defects in the existing wiring get fixed here. First, [`vitest.config.ts`](../../../../vitest.config.ts)'s `src/**/*.test.ts` include **matches `repo.int.test.ts`**, so without an exclude `pnpm test` would try to reach Postgres — contradicting `06b` §7's "runs only via `pnpm test:int`". Second, [`.github/workflows/ci.yml`](../../../../.github/workflows/ci.yml) triggers only on `main`; since ADR-005 made `dev` production, **merges to the deploying branch currently run no CI at all**.

The CI-trigger fix is outside S2's slice (P10) — give it its own line in BUILD_STATUS's off-epic ledger when it lands.

**Blocked by:** 03 (repo to integration-test), 04 (screen to e2e).

- [ ] `vitest.config.ts` excludes `**/*.int.test.ts` from the default project; `pnpm test:int` runs only those
- [ ] `src/features/activities/repo.int.test.ts`: a thin smoke test against real local Postgres — insert → findById → update → `list` excludes archived → ordering is by name (06b §7: thin, one per feature)
- [ ] `.github/workflows/ci.yml` adds a `postgres:17-alpine` service with a health check, runs `pnpm db:migrate`, then `pnpm test:int`
- [ ] The workflow's `pull_request` and `push` triggers include **`dev`** — the branch that actually deploys
- [ ] `tests/e2e/global-setup.ts` runs `db:reset` (migrate + seed) before signing in. **Do not weaken `db-reset.ts`'s localhost guard** — with resets now automatic, it is the only thing between a stray `DATABASE_URL` and Neon
- [ ] `tests/e2e/s2-activity-foundation.spec.ts`: create → appears in list → edit → updated name shows. Assertions are **name-scoped** — never on list length or row position, because `fullyParallel: true` means specs share one database even when it starts clean
- [ ] E2E is **not** added to CI (D15) — it stays a pre-merge local step
- [ ] Full local verification green: `docker compose up -d` → `pnpm db:reset` → `pnpm typecheck` → `pnpm lint` → `pnpm test` → `pnpm test:int` → `pnpm e2e` → `pnpm build`
- [ ] Review gate: run every `06a` Check against the diff before proposing the merge — especially P1 (no business branching in the page or actions), P2/P3 (logged once, in one place), and P10 (every hunk traces to this story)
