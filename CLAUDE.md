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
- Commits: `feat(scope): …` / `fix(scope): …` / `chore(scope): …`, story id in the message body (`S3`) so `git log --grep S3` finds them. **No agent signature** — no `Co-Authored-By`, no "Generated with" trailer.
- Worktrees only when parallel stories genuinely require them; branch first, worktree checks out that branch, remove after merge.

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
