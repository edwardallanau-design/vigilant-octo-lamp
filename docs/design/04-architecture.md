# 04 · Architecture & ADRs  `[PRODUCTION DEPTH — bones fixed; ADR log accretes]`

## Architecture overview

One deployable: a **Next.js (App Router) full-stack application** owning UI, server logic, and persistence access, backed by one Postgres database. Layers *within* the deployable (P1 mapping — names fixed in `06b`):

```
Boundary      app/ routes (RSC pages/layouts) · server actions · route handlers · middleware (auth gate)
Logic         feature services — business rules, state machines, invariants
Persistence   feature repositories — Drizzle queries; the only code that touches the DB
Cross-cutting src/lib — auth, errors, action wrapper, logger, env config, db client
```

Rules: pages/actions never contain business branching or queries (delegate to services); services never import Drizzle (take a repo); repos make no business decisions. Features are vertical modules (`src/features/<feature>/`); cross-feature imports go through the feature's public surface, not into its internals.

## Repository layout *(named decision)*

Single codebase, single deployable → **no sibling split**. Top level:

```
app/                  routes, layouts (boundary)
src/features/<f>/     actions.ts · service.ts · repo.ts · types.ts · *.test.ts  (vertical modules)
src/components/       ui/ (shadcn) · shared app components · <feature>/ subfolders for feature UI
src/lib/              cross-cutting: auth.ts · errors.ts · action.ts · log.ts · env.ts · db.ts
src/test/             fakes.ts · factories.ts (test scaffolding)
drizzle/              schema + generated migrations
tests/e2e/            Playwright specs
docs/design/          artifacts 00–08 (this package)
```

**Feature modules are scoped to aggregates** *(clarified 2026-07-29, S4).* A `src/features/<f>/` module owns one aggregate as `02` defines it — its root and every entity inside it. Members other than the root may carry their own files (`<member>-repo.ts`, `<member>-service.ts`), and projection-only reads that join across the aggregate live in `queries.ts` beside them. Rationale: the aggregate root is the persistence and consistency boundary, so an entity inside one cannot be given a sibling module without every one of its rules and reads reaching across a feature boundary — which the cross-feature rule above forbids.

**Where React components live** *(clarified 2026-07-28, S2).* **All** React components live under `src/components/` — shadcn primitives in `ui/`, components shared across screens at the top level, and feature-specific components (dialogs, forms) in a `<feature>/` subfolder. `src/features/*` stays **server-side only**: actions, service, repo, types, tests. Rationale: the core molecules are shared across features by design (`08`'s activity card is rendered by the activities list, the dashboard and the day plan), so colocating them inside one feature would force the other two to import across a module boundary for their primary UI.

## Shared / global resource placement *(named decision)*

Design artifacts → `docs/design/` · shared runtime types → `src/lib/types.ts` (cross-feature) and `src/features/*/types.ts` (feature-owned) · root tooling (package.json, tsconfig, drizzle.config, docker-compose, playwright.config) → repo root · standing rules → `CLAUDE.md` · live state → `BUILD_STATUS.md`. No shared libraries — one deployable.

## Cross-cutting

- **Auth** — Auth.js (Credentials provider): a single **owner passphrase** (`OWNER_PASSPHRASE` env var) exchanged at `/login` for a signed long-lived JWT session cookie (~30 days); no auth database tables; `middleware.ts` gates every route except `/login` and `/api/health`. The one authorization location (06b §8). See ADR-008.
- **Errors & logging contract** — one `AppError` taxonomy translated at one boundary (`withAction` wrapper / route-handler wrapper), logged once, mapped to one result envelope. Shapes in `06b` §3–4.
- **Config** — `src/lib/env.ts`: Zod-validated environment at boot; fail fast on missing vars. Secrets only in `.env.local` (gitignored) and the host's env UI.
- **Integrations** — none in v1.

## Deployment & environments *(named decision)*

- **Local** — app runs natively (`next dev`); **Postgres in Docker** (see ADR-004), treated as **ephemeral**: `db:reset` script drops, remigrates, seeds. Feature branches are built and tested here.
- **Preview** — every PR gets a Vercel preview deployment against a **dev-branch database** on Neon (a *Neon* database branch, unrelated to the git branch also called `dev`). Long-lived shared preview state, reset at the developer's discretion.
- **Production** — the git branch **`dev`** auto-deploys to Vercel; Neon main-branch database; real data. (`main` is GitHub's inert default branch — nothing deploys from it. See ADR-005.)

The playbook's four-stage pipeline (dev/preprod) is deliberately collapsed — ADR-005. Promotion path lives in CLAUDE.md's git workflow.

## Containerization scope *(named decision — stated, never inferred)*

**Datastore-only.** Local Postgres runs in Docker; the app runs natively. This is a deliberate deviation from the playbook's full-stack default: production is **not container-deployed** (Vercel builds and runs the app its own way), so a local app container buys no parity — behavioural parity comes from pinning the Node version (`.nvmrc`/`engines`), identical migrations, and the same env-var surface. Recorded as ADR-004 with its invalidating condition.

## Scale decisions *(Product mode: decided, not deferred)*

Caching, read replicas, queues/async, rate limiting: **decided — none.** One user and thousands of rows make every one of these pure liability. Invalidating condition for the lot: a second user (impossible by ADR-002) or measured briefing latency > 1s attributable to the DB.

---

## ADR log

### ADR-001 · Stack: TypeScript full-stack on Next.js
- **Context.** Demands are light (CRUD, one user, strong consistency, nice UI). Artifact 01 constraint: TS full-stack is the developer's declared preference; UI quality matters most.
- **Decision.** Next.js 15 (App Router, RSC, server actions) · TypeScript · Tailwind v4 + shadcn/ui · Drizzle ORM · Postgres · Auth.js · Zod · Vitest + Playwright.
- **Alternatives rejected.** Separate API + SPA (two deployables, more surface, nothing gained at this scale) · SQLite-on-a-VPS (fights the serverless host; managed Postgres is free at this scale) · desktop app (breaks the any-device constraint).
- **Assumption that makes this right.** The app stays a CRUD-plus-views system with no heavy compute or background work.
- **What would invalidate it.** A demand class Next.js serves badly arrives: long-running background jobs, real-time collaboration, heavy scheduled processing.

### ADR-002 · Single-tenant, single-user; isolation = the auth gate
- **Context.** Exactly one actor, forever, by design (Artifacts 00–01).
- **Decision.** No tenant/user columns, no row scoping. Middleware + one-email allowlist is the entire isolation model. (Full text in `03-tenancy-model.md`.)
- **Alternatives rejected.** `userId` columns "just in case" — speculative structure for a user who must never exist (P9 violation).
- **Assumption.** The owner is the only human ever.
- **Invalidation.** A second account is ever needed → new design, not a migration.

### ADR-003 · Hosting: Vercel (app) + Neon (Postgres)
- **Context.** Deployed web app, ~free tier, solo maintenance, TS stack.
- **Decision.** Vercel for build/deploy/previews; Neon managed Postgres with branch databases (dev branch for previews, main for prod); automated backups/PITR from the provider.
- **Alternatives rejected.** Fly.io/VPS (container control nobody needs, more ops) · Supabase (bundles auth/API layers that overlap the stack).
- **Assumption.** Free tiers hold at single-user load; serverless cold starts are acceptable for a personal tool.
- **Invalidation.** Cost leaves ~free, or the platform fights the app (e.g. background work arrives per ADR-001's invalidation).

### ADR-004 · Containerization: datastore-only locally, app container for smoke-testing
- **Context.** Playbook default is full local containerization for prod parity — but prod (Vercel) is not a container. Amended 2026-07-28 (S1): the owner wants a containerized app available on demand for local smoke-testing, independent of prod parity — an explicit workflow-discipline preference, not a claim that it improves Vercel fidelity.
- **Decision.** `next dev` remains the everyday loop (fast iteration). Docker runs Postgres always; the app gets a `Dockerfile` and a second `docker-compose.yml` service (`app`) so `docker compose up` can boot both together for a full containerized smoke test on request. Vercel is still the only real deploy target — this buys nothing for prod fidelity and isn't claimed to. Local DB is ephemeral (`db:reset`).
- **Alternatives rejected.** Full-stack compose as the *default* dev loop (slower inner loop for no parity gain, since Vercel's build/runtime still differs from any local container) — rejected; compose stays opt-in, `next dev` stays default.
- **Assumption.** Vercel remains the deploy target; the app container exists for the owner's testing discipline, not for parity.
- **Invalidation.** Moving to a container host → revisit; the app service would become the default loop, not just an on-request smoke test.

### ADR-005 · Environment pipeline collapsed: dev + PR previews
- **Context.** Playbook default is local → dev → preprod → main. Solo developer, one user, no release trains. Amended 2026-07-28 (S1): owner wants the production branch named `dev` (personal convention carried from other projects); `main` stays only as GitHub's default/landing branch and is otherwise inert — no deploy, no protection, nothing promotes into it. **Amended again 2026-07-28 (S2 design review):** the first amendment moved production to `dev` but left feature branches rooted at `main`. Since nothing promotes into `main`, it is frozen at the initial commit forever — so branching from it yields a tree with no application, and a PR targeting it shows the entire repository as its diff, destroying both review and the merge-base that tooling relies on.
- **Decision.** `dev` = production **and trunk** (Vercel's Production Branch, auto-deploys). Feature branches `feature/<story-id>-<slug>` branch **off `dev`**; tested locally (ephemeral DB); the PR targets **`dev`**, and squash-merging it *is* the promotion to production. Merges to `dev` are propose-first (CLAUDE.md) — same weight the collapsed pipeline originally gave to `main`, now on `dev`. GitHub's default branch stays `main` purely as the repo-landing page; it is inert and permanently behind.
- **Alternatives rejected.** Full four-stage pipeline (release discipline with no release problem — pure ceremony here). Keeping `main` as production (rejected 2026-07-28 at the owner's explicit request — no technical driver, a naming/workflow preference). Fast-forwarding `main` to `dev` after each merge to keep it a valid branch point (rejected: contradicts "nothing promotes into `main`", and adds a ritual whose only purpose is keeping a rule true). PRs against `main` while branching from `dev` (rejected: preserves the wording and loses the point — every diff would contain the whole repository).
- **Assumption.** One committer; preview deploys adequately rehearse production. (Note: the S1 merge into `dev` was done without a PR/preview step at the owner's explicit, twice-confirmed instruction — a deliberate one-off, not the standing practice this ADR recommends going forward.)
- **Invalidation.** Multiple contributors, or a class of bug that previews systematically fail to catch before prod.

### ADR-006 · Data layer: Drizzle ORM over Postgres
- **Context.** Typed SQL-shaped queries, first-class migrations, serverless-friendly.
- **Decision.** Drizzle schema-as-code in `drizzle/`, generated SQL migrations committed, applied via CI/step to Neon.
- **Alternatives rejected.** Prisma (heavier runtime/codegen for no gain at this size) · raw SQL (untyped boundary, P7 friction).
- **Assumption.** Schema stays modest (3 tables + auth).
- **Invalidation.** Drizzle DX failing at real migration needs, or leaving Postgres.

### ADR-007 · Mutations via server actions; reads via server components
- **Context.** One deployable; no external API consumers (non-goal).
- **Decision.** Reads: RSC calling services directly. Writes: server actions (`features/*/actions.ts`) wrapped by `withAction`, returning the one `ActionResult` envelope. Route handlers exist only for `/api/health` (and future export). Every action revalidates the paths it affects.
- **Alternatives rejected.** REST API + client fetch (a second contract surface with zero consumers).
- **Assumption.** No third-party client ever consumes this system (Artifact 01 non-goal).
- **Invalidation.** A real external consumer appears → introduce route-handler API surface per `05` conventions.

### ADR-008 · Authentication: owner passphrase, not OAuth
- **Context.** The app is public-internet-reachable, so INV-3 needs a credential. The initial design draft assumed Google OAuth + allowlist; challenged at design review (2026-07-28).
- **Decision.** One owner passphrase in an env var, exchanged via Auth.js Credentials provider (constant-time compare, failed-attempt delay) for a signed JWT session cookie. No user table, no OAuth app, no external login dependency.
- **Alternatives rejected.** Google OAuth (Google Cloud setup ceremony for one user, and registered redirect URIs fight ADR-005's dynamic Vercel preview URLs) · passkeys (better UX ceiling, more implementation surface than a one-user system justifies now).
- **Assumption that makes this right.** One user with a password manager; a strong passphrase typed roughly once per device per session lifetime is acceptable friction.
- **What would invalidate it.** A second user (ADR-002 falls first anyway), or evidence of credential-stuffing/abuse that a single rate-limited passphrase can't reasonably absorb → revisit toward passkeys.
