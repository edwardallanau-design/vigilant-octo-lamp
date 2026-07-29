# 06b · Engineering Decisions

*Per-system half of Artifact 06. Principles (`06a`) ratified verbatim, 2026-07-28. Mode: **Product** → dial **Full**, right-sized to a single-user system: "Full" means every decision below is made deliberately — including the ones whose answer is "collapsed on purpose."*

## 1. Stack
- Backend: TypeScript · Next.js 15 App Router (server actions + RSC) · Drizzle ORM · Postgres (Neon prod/preview, Docker local)
- Frontend: React 19 · Tailwind CSS v4 · shadcn/ui (see `08-ui-conventions.md`)
- Infra: Vercel (deploy + previews) · Docker (local Postgres only, ADR-004) · GitHub + Vercel CI (typecheck, lint, unit tests on PR)

## 2. Layer names — *P1*
- Boundary: `app/` routes (RSC) · `actions.ts` (server actions) · route handlers · `middleware.ts`
- Logic: `service.ts` per feature (`src/features/<f>/service.ts`)
- Persistence: `repo.ts` per feature — the only Drizzle importers
- Cross-cutting: `src/lib/` (`auth.ts`, `errors.ts`, `action.ts`, `log.ts`, `env.ts`, `db.ts`)
- **A feature module is scoped to an aggregate, not a table** *(S4).* Members of the aggregate other than the root get their own `<member>-repo.ts` / `<member>-service.ts` inside the same module (e.g. `checkpoint-repo.ts`, `checkpoint-service.ts` inside `activities/`) — see `04`'s repository-layout clarification for the rationale.

## 3. Exception taxonomy — *P2*
- Root: `AppError extends Error` with `code: 'NOT_FOUND' | 'VALIDATION' | 'CONFLICT' | 'FORBIDDEN' | 'INTERNAL'` and optional `fieldErrors`. Constructors: `notFound(entity, id)`, `validation(fieldErrors)`, `conflict(msg)`, `forbidden()` in `src/lib/errors.ts`. No category class tree — the code field is the taxonomy (collapsed on purpose; five codes, three tables).
- Single handler: `withAction` in `src/lib/action.ts` — parses input, invokes, catches: `AppError` → envelope untouched; anything else → log once, `INTERNAL`. Route handlers use the sibling `withRoute` mapping codes → statuses (05).
- Services throw `AppError`; repos throw nothing deliberately (driver errors bubble to `withAction` — the one translation point for infrastructure failures).

## 4. Logging — *P3*
- Format: single-line JSON to stdout via `src/lib/log.ts` (`log.info/warn/error(event, fields)`); Vercel captures stdout. No log library (decided).
- Fields: `event` (e.g. `activity.completed`), entity ids, `code` on errors. No request-scoped trace ids in v1 (single user; Vercel request logs suffice — decided, revisit if debugging ever hurts).
- Ownership: service logs success (`info`) and business rejection (`warn`); `withAction` alone logs failures (`error`). Never logged: session tokens, the passphrase (or any login-attempt input), env values.

## 5. API contract — *P5*
→ Owned by `05-api-conventions.md` (envelope, codes, naming, revalidation). One success shape, one error shape, no exceptions.

## 6. Boundary gateway & shared types — *P6/P7*
- The client↔server chokepoint **is** the server-action layer: client components call typed actions; no `fetch` anywhere in components. `ActionResult<T>` + a tiny client helper `useActionState`-based pattern for pending/error display.
- Outbound third-party calls: none in v1 (Auth.js owns Google internally). First one added must get a wrapper module in `src/lib/`.
- Shared types: cross-feature in `src/lib/types.ts`; feature-owned in `features/<f>/types.ts`. No `any` at any boundary; no inline re-declared shapes.

## 7. Test stack — *P8* (decided to operational depth)
- **Depth decision (explicit, not inherited):** unit **thick** on services (state machines, invariants, plan rules) · integration **thin** (one repo smoke test per feature against real local Postgres) · e2e **one happy path per story** · no component/UI unit tests in v1.
- Tools: Vitest (unit + integration) · Playwright (e2e).
- **Location & naming:** unit colocated `service.test.ts` beside `service.ts` · integration colocated `repo.int.test.ts` (runs only via `pnpm test:int`, needs Docker DB) · e2e `tests/e2e/<story-slug>.spec.ts`.
- **Seam (one, highest):** services receive their repo as an argument (`makeActivityService(repo)`); unit tests pass the in-memory fake from `src/test/fakes.ts` implementing the repo's interface. No mocking library, no other seams. **Invariant-bearing fields get intent-named repo mutators** (e.g. `setStatus(id, status, at)`, `setArchivedAt(id, at)`) rather than a widened generic patch — this makes "write status without moving its companion timestamp" unrepresentable at the interface instead of merely undisciplined (S3 decision D1).
- **Read models (`queries.ts`)** take their repos through the same single seam and are unit-tested with the same fakes — they are not a second seam, just a projection-only consumer of the existing one. They exist beside a feature's write-side services (not on them) when a read enforces no invariants of its own, e.g. joining an aggregate's members for a list view (S4 decision D6).
- **Fixtures:** factory functions in `src/test/factories.ts` — `makeActivity(overrides?)`, `makeCheckpoint(overrides?)`, `makePlanEntry(overrides?)`; defaults valid, overrides partial.
- **E2E auth:** Playwright global-setup signs in through `/login` with the local test passphrase (from env), reuses storage state across specs.
- **Exemplar (the suite's shape — match it):**

```ts
// src/features/activities/service.test.ts
import { describe, expect, it } from 'vitest'
import { makeActivityService } from './service'
import { fakeActivityRepo } from '@/test/fakes'
import { makeActivity } from '@/test/factories'

describe('completeActivity', () => {
  it('moves an active activity to done', async () => {
    const repo = fakeActivityRepo([makeActivity({ status: 'active' })])
    const svc = makeActivityService(repo)
    const result = await svc.complete('a-1')
    expect(result.status).toBe('done')
  })

  it('rejects completing an archived activity (INV-7)', async () => {
    const repo = fakeActivityRepo([makeActivity({ id: 'a-1', archivedAt: new Date() })])
    const svc = makeActivityService(repo)
    await expect(svc.complete('a-1')).rejects.toMatchObject({ code: 'CONFLICT' })
  })
})
```

## 8. Authorization placement & roles
- Location: `middleware.ts` (session gate, every route except `/login`, `/api/health`) + the Auth.js Credentials `authorize` callback (constant-time compare against `OWNER_PASSPHRASE` from env, failed-attempt delay). These two are the entire authorization system (ADR-008).
- Hard rule confirmed: no inline auth checks in pages, actions, services, or repos.
- Roles: one — Owner. No role field exists anywhere.

## 9. Pointers
- Tenancy → `03-tenancy-model.md` · Architecture & module rules → `04-architecture.md` · Domain & invariants → `02-domain-model.md` · UI → `08-ui-conventions.md`
