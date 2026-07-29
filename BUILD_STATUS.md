# BUILD_STATUS

Live map of what's built. Sources of truth: design → `docs/design/` · story plans → `docs/plans/` (created per story) · commits → `git log --grep <story-id>`. On session start: read this, verify against code — code wins, flag mismatches.

## Story table — Epic E1 · v1 "Resumable Daily Organizer"
*(derived from `docs/design/07-epic-map.md`)* — key: ⬜ not started · 🔄 in progress · ✅ done · ⚠ blocked

| # | Story | Status | Plan |
|---|-------|:------:|------|
| S1 | Walking skeleton — deployed, authenticated shell | 🔄 | [plan + tickets](docs/plans/S1-walking-skeleton/) — code merged to `dev`; AC-3 (production URL) pending owner's Vercel/Neon checklist |
| S2 | Activity foundation — create, edit, list | 🔄 | [plan + tickets](docs/plans/S2-activity-foundation/) — squash-merged to `dev` (all 6 ACs met, typecheck/lint/unit/int/e2e/build/containerized-smoke-test green), no PR/preview (owner's explicit request, as S1); Vercel production deploy pending |
| S3 | Activity lifecycle — transitions, archive, delete | 🔄 | [plan + tickets](docs/plans/S3-activity-lifecycle/) — code complete on `feature/S3-activity-lifecycle` (all 6 ACs met, typecheck/lint/unit/int/e2e/build/containerized-smoke-test green); no PR/preview yet, not merged to `dev`. No migration and no `02`/`04` amendment needed |
| S4 | Checkpoints — the resume context | ⬜ | — |
| S5 | Dashboard home — the morning briefing | ⬜ | — |
| S6 | Today plan — the organizer | ⬜ | — |
| S7 | Polish pass — v1 ships | ⬜ | — |

*Renumbered 2026-07-28: the original S2 "Activity management" split into S2 (foundation) + S3 (lifecycle); old S3–S6 shifted to S4–S7. See the epic map's note for why.*

## Off-epic ledger *(unplanned changes — starts empty)*

| Date | Change | Why it wasn't a story |
|------|--------|----------------------|
| 2026-07-28 | Agent-skills config: `docs/agents/{issue-tracker,triage-labels,domain}.md` + `## Agent skills` block in CLAUDE.md (via `/setup-matt-pocock-skills`) | Tooling/config scaffolding, not product work |
| 2026-07-28 | Production branch renamed from `main` to `dev` (ADR-005 amended); GitHub default stays `main`, now inert. S1 merged directly to `dev`, skipping the PR/preview step, at owner's explicit request. | Personal workflow preference (owner: "used to that discipline" from other projects), not a story — but a stop-rule-gated, one-way-door change, proposed and approved before acting |
| 2026-07-28 | **S2 design review** (`/grill-with-docs`). Epic E1 renumbered (old S2 split into S2 + S3; old S3–S6 → S4–S7). `02` amended: `archived` became an orthogonal `archivedAt` flag rather than a status, `link` widened from URL to free text, `updatedAt` explicitly declined, INV-7 (archived is frozen) and INV-8 (delete is archive-gated) added. `04`: ADR-005 amended again — feature branches and PRs now target `dev`, because `main` is frozen at the initial commit and branching from it yields a tree with no application; plus a clarification on where React components live. `05`: app-side UUIDv7 (PG17 has no `uuidv7()`), `Date` vs ISO-8601. `CLAUDE.md`: git workflow + three gotchas. | Design work, not a story — but stop-rule-gated one-way-door changes to `02` and `04`, each proposed and approved individually before writing. The archive change was free only because zero rows exist; post-launch it would have needed an unrecoverable backfill. |
| 2026-07-29 | Two pre-existing bugs found and fixed while building S2, outside the ticket scope: (1) `db-reset.ts`/`db-migrate.ts`/`db-seed.ts` never actually composed — each script's `main()` ran fire-and-forget at module scope, so `db:reset` returned before migration or seeding finished; and Drizzle's migration journal lives in its own `drizzle` schema, which `DROP SCHEMA public` never touched, so a second reset silently skipped all DDL. Both scripts now export `main()` and `db-reset.ts` awaits them directly, and the reset drops the `drizzle` schema too. (2) `/activities` was being static-prerendered at build time despite reading live, per-request DB state behind auth — fixed with `export const dynamic = 'force-dynamic'`. | Latent defects surfaced by being the first story to actually exercise migrations/seeding and the first authenticated page with a live DB read; fixing them was necessary for S2's own ACs (AC-5's `db:reset`, AC-6's e2e) to be true, not separate scope. |
| 2026-07-29 | S2 squash-merged straight to `dev` (`8f29e61`), skipping the PR/preview step, at owner's explicit request — same one-off pattern as S1. `git push origin dev` triggers Vercel's production build, which runs `vercel-build` (`db:migrate && next build`) against the production Neon database; this is the first deploy to apply real DDL (the `activities` table) to prod. No seed step runs against prod — expected, prod starts with an empty table. | Owner's explicit, repeated instruction to skip the standing PR/preview flow (CLAUDE.md's git workflow) for this merge — not the standing practice going forward. |
