# 05 · API Conventions

*This system's public surface is server actions + RSC reads (ADR-007), so these conventions govern actions and the few route handlers — not a REST catalog.*

## Reads
- Server components call feature **services** directly (never repos, never inline queries). No client-side data fetching in v1.
- Missing single resource on a page → `notFound()` (Next 404), not a custom error page.

## Mutations (server actions)
- Live in `src/features/<feature>/actions.ts`, marked `'use server'`, and are always wrapped: `export const createActivity = withAction(schema, handler)`.
- **Envelope (the one shape):** every action returns `ActionResult<T>`:
  - success → `{ ok: true, data: T }`
  - failure → `{ ok: false, error: { code, message, fieldErrors? } }`
  - `code ∈ NOT_FOUND | VALIDATION | CONFLICT | FORBIDDEN | INTERNAL`
- Expected failures never throw across the boundary; they are returned in the envelope. Unexpected errors are caught by `withAction`, logged once, returned as `INTERNAL` with no internal detail.
- **Validation:** every action's input parsed with its Zod schema first act (P4); parse failure → `VALIDATION` with `fieldErrors` keyed by field name.
- **Revalidation:** the action that mutates owns `revalidatePath(...)` for every affected route. Callers never revalidate.

## Route handlers (the exceptions)
- `GET /api/health` — public, `200 { status: 'ok' }`.
- Any future handler maps `AppError` codes: NOT_FOUND→404 · VALIDATION→400 · CONFLICT→409 · FORBIDDEN→403 · else→500, using the same error object shape as the action envelope.

## Naming & data conventions
- Fields: `camelCase`. Timestamps: `timestamptz` columns, carried through the app as JS `Date` (Drizzle `mode: 'date'`); **ISO-8601 UTC is their serialised and rendered form**, not their in-process type. Day-plan dates: `YYYY-MM-DD` strings in the **owner's timezone** (a calendar date, not an instant — never convert through UTC).
- IDs: opaque UUIDv7 in `uuid` columns — sortable, no meaning encoded. **Generated app-side** via Drizzle's `$defaultFn`, because Postgres gained a native `uuidv7()` only in PG18 while the deployment targets PG17, and `gen_random_uuid()` is v4 — random, not sortable. Consequence: any future raw-SQL insert path must supply its own id.
- Versioning: none (no external consumers — ADR-007).

## Auth
- Session via Auth.js cookie; `middleware.ts` gates everything except `/login`, `/api/health`. Actions and handlers may assume an authenticated owner; they never re-check inline (06b §8).
