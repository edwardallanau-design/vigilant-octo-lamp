# CLAUDE.md — standing rules

## Context-package index *(knowledge lives there, not here)*
Requirements → `docs/design/00-requirements-brief.md` · Intent/mode → `docs/design/01-intent-and-constraints.md` · **Domain & invariants → `docs/design/02-domain-model.md`** · Tenancy → `docs/design/03-tenancy-model.md` · Architecture & ADRs → `docs/design/04-architecture.md` · API conventions → `docs/design/05-api-conventions.md` · Engineering principles → `docs/design/06a-engineering-principles.md` · Engineering decisions → `docs/design/06b-engineering-decisions.md` · Epic map / backlog → `docs/design/07-epic-map.md` · UI conventions → `docs/design/08-ui-conventions.md`

All code conforms to 06a + 06b at the **Full** dial (Product mode). Name and justify any design pattern used.

## State — always maintain
`BUILD_STATUS.md`. Every story that lands updates its row (status + plan link); every change that wasn't a planned story gets a line in the off-epic ledger. **Non-negotiable** — a stale tracker misleads with authority. On session start: read BUILD_STATUS, verify against code; code wins, flag mismatches.

## Work discipline
- WIP limit **one**: one story per session/context window. Vertical slices only.
- One story = one plan → build → tests green against the ACs → review gate (06a Checks) → done.
- **Park ideas, never pursue in-session:** out-of-scope thoughts get one line in the epic map's *Ideas — unsorted* tier; then return to the story.
- UI stories: load the `frontend-design` skill before building or reshaping screens; obey `08-ui-conventions.md`.

## Stop rules (propose and wait for approval)
- Any schema migration touching existing production data (additive migrations on a feature branch are fine).
- Any change to auth (`middleware.ts`, `src/lib/auth.ts`, passphrase/session handling) beyond a story that explicitly owns it.
- Hard-deleting data, dropping tables, resetting any non-local database.
- Merging to `dev` (= deploying to production — see ADR-005; `main` is inert, GitHub-default only) — see git workflow.
- Changing a one-way-door artifact (00–04). Conventions (05, 06b, 08) may gain detail freely; record why.

## Never commit secrets
`.env*` (except `.env.example`) is gitignored **before the first commit** — real secrets live only in gitignored files locally and in Vercel's env UI. The repo carries `.env.example` with placeholders. Backstop: scan every staged diff for `API_KEY=`, `SECRET`, `PASSWORD=`, tokens, high-entropy strings, any `.env` file; refuse to commit on a match. A committed secret is compromised even after deletion — rotate it.

## Git workflow *(collapsed pipeline — ADR-005)*
- `dev` = **production *and* trunk** (Vercel's Production Branch, auto-deploys). `main` is GitHub's default branch only — inert, permanently frozen at the initial commit, nothing deploys from it, nothing promotes into it. Feature branches `feature/<story-id>-<slug>` **off `dev`**; tested locally (ephemeral DB) and, normally, on a PR's Vercel preview.
- Flow: feature branch → PR **against `dev`** → preview verified → **squash-merge to `dev`** (the merge *is* the production deploy). Routine git (branching, committing to feature branches) is autonomous; **merging to `dev` is propose-first, always.**
- **When the owner skips the PR/preview step** (the S1/S2/S3 one-off pattern — instruction, not standing practice): still push the feature branch to `origin` first (so the work exists on GitHub even without a PR), *then* `git checkout dev && git pull && git merge --squash feature/<branch>`, commit on `dev` directly, and `git push origin dev` last — that final push is what triggers the Vercel production deploy. Update `BUILD_STATUS.md`'s story row and add an off-epic ledger line for the merge itself (see prior entries) in the same commit.
- Commits: `feat(scope): …` / `fix(scope): …` / `chore(scope): …`, story id in the message body (`S3`) so `git log --grep S3` finds them. **No agent signature** — no `Co-Authored-By`, no "Generated with" trailer.
- Worktrees only when parallel stories genuinely require them; branch first, worktree checks out that branch, remove after merge.

## Test stack & how to run

- **Stack:** Vitest (unit + integration) · Playwright (e2e). Unit **thick** on services (state machines, invariants) · integration **thin** (one repo smoke test per feature, real Postgres) · e2e **one happy path per story**. Depth rationale in `06b` §7.
- **Commands:** `pnpm typecheck` · `pnpm lint` · `pnpm test` (unit, no DB) · `pnpm test:int` (integration, needs the Docker Postgres running) · `pnpm e2e` (Playwright; boots `next dev` itself via `webServer`, resets+seeds the DB in `global-setup.ts`) · `pnpm build`.
- **Local DB:** `docker compose up -d postgres` before `test:int`, `e2e`, or `db:reset`. If Docker Desktop isn't already running, launching it takes real time to boot the Linux VM — check `docker info` in a poll loop rather than a fixed sleep.
- **Full verification gate** (run before proposing any merge): `docker compose up -d` → `pnpm db:reset` → `typecheck` → `lint` → `test` → `test:int` → `e2e` → `build` → containerized smoke test (below).
- **Containerized smoke test** (ADR-004; local only, not how Vercel builds/runs the app): `docker compose --profile app up -d --build`. This container does **not** auto-migrate/seed on every start — the `Dockerfile`'s `vercel-build` step (`db:migrate && next build`) only migrates, at *build* time, matching real Vercel behaviour; seeding is separate. If the named volume (`postgres-data`) already has data from a previous run, `pnpm db:reset` against `localhost:5455` before smoke-testing, or you'll be looking at stale rows. The app container's passphrase is the fixed one in `docker-compose.yml` (`docker-smoke-test-passphrase`), **not** `.env.local`'s `OWNER_PASSPHRASE` — don't reuse the dev login. Health check: `curl localhost:3000/api/health`. Tear down after: `docker compose --profile app down`.
- **Driving the UI directly** (beyond Playwright specs, e.g. an ad-hoc smoke script): a Playwright driver script must live *inside* the repo tree (e.g. `tests/e2e/`) for Node ESM to resolve `@playwright/test` from `node_modules` — a script written to the OS temp dir or scratchpad will fail with `ERR_MODULE_NOT_FOUND`. Delete the throwaway script when done; don't leave it committed.

## Agent skills

### Issue tracker

Local markdown — issues live as files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as `Status:` lines in issue files. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context; the glossary and ADR roles are served by `docs/design/02-domain-model.md` and `docs/design/04-architecture.md` — never create a parallel `CONTEXT.md` or `docs/adr/`. See `docs/agents/domain.md`.

## Gotchas *(grows during the build)*
- Day-plan dates are calendar dates in the owner's timezone (`YYYY-MM-DD` strings) — never round-trip them through `Date`/UTC (see `05`).
- `main` never advances (ADR-005). Never branch from it, PR against it, or use it as a diff base — `dev` is the trunk.
- Archiving is **not** a status change: it sets `archivedAt` and leaves `status` alone (INV-4/7). Active views filter `archived_at IS NULL`; they do not test `status`.
- Postgres 17 has no `uuidv7()` (PG18 only). IDs are generated app-side by Drizzle's `$defaultFn` — a raw-SQL insert would produce a row with no id.
- Relative time (`formatRelativeTime`) is instant-based, not calendar-date-based — `05`'s no-UTC-round-trip rule governs day-plan **calendar dates** only. A checkpoint's `createdAt` is a timestamptz instant; don't "fix" the relative-time helper into a timezone conversion it doesn't need.
