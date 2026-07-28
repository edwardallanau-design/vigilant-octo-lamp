# S1 · Walking skeleton — deployed, authenticated shell

**Status:** plan drafted, tickets published · **Branch:** `feature/S1-walking-skeleton` · **Date:** 2026-07-28
**Anchors:** `04-architecture.md` (layout, ADR-003/004/005/006/008) · `06b` (stack, auth placement, test depth) · `05` (health route) · `08` (shell layout) · epic map S1 (as amended 2026-07-28).
**Tickets:** [`issues/`](./issues/) — five tracer-bullet slices, dependency order.

## Acceptance criteria (post-amendment)

1. Unauthenticated visit to any page redirects to `/login`; `/api/health` returns 200 publicly.
2. Correct passphrase lands on the dashboard shell with a persistent session; wrong passphrase shows a clear error after a short delay, and never reveals timing differences.
3. Production URL serves the authenticated shell; the migration pipeline is wired against Neon (zero migrations exist until S2 — the step must run, applying nothing).
4. `pnpm db:reset` gives a fresh migrated local DB (seeding becomes meaningful in S2); `pnpm test` and `pnpm e2e` run green.

## Decisions resolved at grilling (2026-07-28)

| # | Decision | Resolution |
|---|----------|------------|
| D1 | Tables in S1 | **Zero.** ADR-008 wins over stale epic-map text (amended). Migration *machinery* ships in S1; first real DDL is S2's `activities` table. No throwaway proof table (P9). |
| D2 | How migrations reach Neon | **Vercel build step**: `vercel-build` script runs migrate before `next build`. Previews migrate the Neon dev branch; `main` deploys migrate prod. Drizzle's journal is the sole record of applied DDL — no hand-run SQL against Neon, ever. |
| D3 | Passphrase storage | **Plaintext in env** (`OWNER_PASSPHRASE`). Rationale: an env leak also leaks `AUTH_SECRET` (session forgery), so hashing buys nothing; the env store is the boundary. Compare = SHA-256 digest both sides → constant-time equality. |
| D4 | Failed-attempt delay | **Stateless fixed ~1.5s sleep on failure.** Serverless instances share no memory and ADR-008 forbids auth tables, so counter-based lockout has nowhere to live; 04 decided "rate limiting: none". AC-2's "no timing differences" = between different *wrong* guesses (constant-time compare), not success-vs-failure. |
| D5 | Shell nav contents | **Dashboard only.** Links accrete per story (S2: Activities + Archive, S5: Today) — matches S2's "adding nav links" boundary. |
| D6 | Hosting setup split | Owner does browser-side (Vercel/Neon accounts, repo import, env vars) from the checklist below; agent does everything scriptable. |
| D7 | Test scope | Unit: passphrase verify + env validation only (the only logic S1 owns). No integration tier until the first repo exists (S2). One e2e spec pinning the full AC-1/AC-2 surface. Playwright global-setup (storage-state login) wired now — auth-owned plumbing. |

## Implementation plan

### 1. Toolchain
- Install pnpm (`npm i -g pnpm` — corepack shims need admin on this machine).
- Pin Node: `.nvmrc` = `24`, `"engines": { "node": "24.x" }` (ADR-004 behavioural parity; Vercel reads `engines`).

### 2. Scaffold
- `create-next-app@15` (TS, Tailwind v4, ESLint, App Router, no src-dir) into a scratchpad dir, merged into repo root (repo is non-empty: docs, CLAUDE.md).
- Layout per 04: `app/` at root; `src/lib`, `src/components`, `src/test` created; `tsconfig` paths `@/*` → `./src/*`. `src/features/` starts in S2 (nothing to put there — no speculative dirs).
- shadcn/ui init: new-york style, zinc base; `--primary` overridden to violet in `globals.css` (08). Components added: `button`, `card`, `input`, `label` only. Dark-first: `class="dark"` on `<html>` (next-themes toggle is S6's).
- `.gitignore`: keep `create-next-app`'s `.env*` entry, add `!.env.example` (CLAUDE.md secrets rule).

### 3. Database plumbing (no tables)
- `docker-compose.yml`: `postgres:17-alpine`, named volume, port 5432.
- Drizzle: `drizzle-orm` + `pg` driver (works for both local Docker and Neon over TCP/SSL); `drizzle-kit` dev-dep. `drizzle/schema.ts` (empty export, S2 fills it), `drizzle.config.ts`, migrations output `drizzle/migrations/`.
- `scripts/db-migrate.ts` (run via `tsx`): applies `drizzle/migrations/` via drizzle-orm's migrator; **if no journal exists yet → logs "no migrations yet" and exits 0** (keeps D2's build step green during S1).
- `scripts/db-reset.ts`: **refuses unless `DATABASE_URL` host is localhost** (stop-rule backstop: never resets a non-local DB), then `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` → migrate → seed (no-op placeholder until S2).
- `src/lib/db.ts`: pg Pool + drizzle client (imported only by future repos — 04 layer rule).

### 4. Config
- `src/lib/env.ts`: Zod-validated (`DATABASE_URL` url, `AUTH_SECRET` ≥ 32 chars, `OWNER_PASSPHRASE` ≥ 12 chars). **Pattern: fail-fast boot config** — exported `parseEnv(raw)` pure function (the unit-test seam) + eagerly parsed `env` const.
- `.env.example` committed with placeholders; `.env.local` created locally, never committed.

### 5. Auth (ADR-008)
- `src/lib/passphrase.ts`: `verifyPassphrase(submitted, expected)` — Web Crypto `subtle.digest` SHA-256 both sides, constant-time XOR compare over the digests. **Edge-safe by construction** (no `node:crypto` import — the module ends up in the middleware bundle via Auth.js config).
- `src/lib/auth.ts`: Auth.js v5 (`next-auth@beta`) — Credentials provider; `authorize` verifies, on failure `await sleep(1500)` then `null`; JWT strategy, `maxAge` 30 days; `pages.signIn = '/login'`.
- `app/api/auth/[...nextauth]/route.ts`: handler export.
- `middleware.ts`: session gate; public: `/login`, `/api/health`, `/api/auth/*`, Next static assets. Authenticated visit to `/login` redirects home. **The one authorization location** (06b §8) — no inline checks anywhere else.
- `app/api/health/route.ts`: `GET` → `200 { status: 'ok' }` (05). No DB ping — health means "the deployment serves".

### 6. UI (frontend-design skill loaded before this step — CLAUDE.md rule)
- `app/login/page.tsx` + client form: single passphrase field, submit via server action calling Auth.js `signIn`; `useActionState` for pending/error; inline error message (08 error convention). **Documented deviation from 08's RHF+zodResolver form pattern:** a one-field credential form gains nothing from RHF; the full form pattern starts with S2's domain forms. Flagged here for review rather than silently applied.
- `app/(app)/layout.tsx`: shell — left sidebar (desktop) / bottom tab bar (mobile), Dashboard link only, content column `max-w-5xl mx-auto`, 08 tokens throughout.
- `app/(app)/page.tsx`: empty dashboard placeholder (S4 owns the real morning briefing + designed empty state).

### 7. Tests (D7)
- Vitest: `src/lib/passphrase.test.ts` (accepts correct, rejects wrong, no throw on length mismatch, delay applied on failure via fake timers) · `src/lib/env.test.ts` (`parseEnv` rejects missing/short vars, accepts valid).
- Playwright: `playwright.config.ts` (webServer boots `next dev` with test env) · `tests/e2e/global-setup.ts` (logs in with test passphrase, saves storage state for future specs) · `tests/e2e/s1-walking-skeleton.spec.ts` (runs unauthenticated by design): `/` redirects to `/login` → `/api/health` 200 without session → wrong passphrase shows error → correct passphrase lands on shell → session survives reload.
- No `test:int` script until S2 (first repo).

### 8. CI + deploy wiring
- `.github/workflows/ci.yml`: pnpm install → typecheck → lint → unit tests, on PR (06b §1).
- `package.json` scripts: `dev` · `build` · `vercel-build` (`db:migrate && next build`, D2) · `start` · `lint` · `typecheck` · `test` · `e2e` · `db:generate` · `db:migrate` · `db:reset`.

### 9. Verification & landing
- Local: `docker compose up -d` → `pnpm db:reset` → `pnpm test` → `pnpm e2e` → `pnpm build` all green.
- Commit(s) `feat(skeleton): …` with `S1` in body, no agent trailer; push; open PR.
- **Amended 2026-07-28 (ADR-005):** the owner's git branch `dev` — not `main` — is production; `main` is GitHub's default branch only, inert. Owner completes the checklist below (Vercel's *Production Branch* setting must be set to the git branch `dev`) → verify the deployment (login, shell, health) → after merge, mark AC-3 done, update BUILD_STATUS. For S1 specifically, the owner explicitly asked to skip the PR/preview step and squash-merge `feature/S1-walking-skeleton` straight to `dev` — a deliberate one-off, not the standing practice (see ADR-005's note).

## Owner checklist (browser-side, ~10 min)

Note: "Neon **dev** branch" below is a *Neon database branch* (unrelated to the git branch also named `dev`) — Neon's own convention for a non-prod database used by PR previews.

1. **Neon:** create project `activitydashboard` (Postgres 17). It has a `main` branch by default; create a database branch named `dev` from it. Copy both connection strings (pooled).
2. **Vercel:** create account (log in with GitHub) → *Add New Project* → import `edwardallanau-design/vigilant-octo-lamp` → framework auto-detects Next.js → **don't override the build command** (the repo's `vercel-build` script owns it) → in Project Settings → Git, set **Production Branch** to the git branch `dev` (not the default `main`).
3. **Env vars (Vercel → Project → Settings → Environment Variables):**
   - `DATABASE_URL` — Production scope: Neon **main** database string · Preview scope: Neon **dev** database string.
   - `AUTH_SECRET` — all scopes; generate locally with `openssl rand -base64 33` (or `npx auth secret`); never reuse the local one.
   - `OWNER_PASSPHRASE` — all scopes; you choose it (12+ chars, password manager). **Never paste it into chat.**
4. Once the `dev` git branch has real code (after S1's merge) and Production Branch is set correctly, the production build should go green — no docs-only-`main` failure expected here since production never points at `main`.

## Risks / notes

- `next-auth@beta` (v5) is the App Router-native line; if its API drifted past my knowledge, resolve against its docs at build time, keeping ADR-008's shape (Credentials, JWT, no adapter).
- Tailwind v4 + shadcn interplay is version-sensitive; scaffold order (CNA → shadcn init) is chosen to let each tool own its config.
- **shadcn CLI pinned to `shadcn@2`.** The `shadcn` package's current major (v4.x, `pnpm dlx shadcn@latest`) replaced the "new-york style + Radix + `--base-color zinc`" model this doc and `08` assume with a new preset system (Base UI primitives, presets like `base-nova`) and no equivalent flags. `shadcn@2` still has `--base-color zinc` and installs Radix-based, `new-york`-style components matching `08` literally. Use `pnpm dlx shadcn@2 add <component>` for every future component addition (S2+) until `08` is deliberately revisited for the new preset system.
- The migrate-step "skip if no journal" tolerance is deliberate and temporary — S2's first generated migration makes it exercise real DDL. If S2's preview fails at that step, the wiring (not the DDL) is the suspect.

## Out of scope (guardrails)

No domain entities, no `src/features/*`, no `withAction`/`errors.ts`/`log.ts` (land with the first real action in S2 — building them now would be dead code), no dashboard content, no nav links beyond Dashboard, no theme toggle, no seeding logic.
