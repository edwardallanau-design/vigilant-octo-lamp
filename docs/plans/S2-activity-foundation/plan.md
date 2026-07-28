# S2 · Activity foundation — create, edit, list

**Status:** design review complete, plan drafted, tickets published · **Branch:** `feature/S2-activity-foundation` (off `dev`) · **Date:** 2026-07-28
**Anchors:** `02` (entity + INV-3/4/7, as amended today) · `04` (layer rules, component location, ADR-005 as amended) · `05` (envelope, ids, timestamps) · `06a` (P1–P10) · `06b` §2–4 + §7 (spine, seam) · `08` (card, forms, dialogs) · epic map S2.
**Tickets:** [`issues/`](./issues/) — five slices, dependency order.

## What this story really is

The epic map called the original S2 "Activity CRUD end to end", which undersold it. S1 deliberately deferred the entire cross-cutting spine — "no `withAction`/`errors.ts`/`log.ts` … building them now would be dead code" — so this is the story where **every layer gets built for the first time**: the first table, the first migration, the first seed, the error taxonomy, the action wrapper, the logger, the repo/service/fake/factory pattern, and the integration test tier. The activity CRUD is the tracer bullet that justifies all of it.

That is why the original story was split (see the epic map's renumbering note): S2 is the spine plus create/edit/list; **S3** is the lifecycle (transitions, archive, delete).

## Acceptance criteria

1. A created activity appears in the list as `active` with its category badge; the list is ordered by name A–Z.
2. Editing name/category/link updates the list immediately via revalidation; **the edit form exposes no status control**.
3. Invalid input returns `VALIDATION` with `fieldErrors` rendered inline on the corresponding fields; the envelope matches `05`.
4. Editing an archived activity is service-rejected with `CONFLICT` (unit-tested against the fake, INV-7); archived activities are absent from the list.
5. `pnpm db:reset` yields a migrated **and seeded** local DB; `pnpm test`, `pnpm test:int` and `pnpm e2e` run green; CI runs typecheck + lint + unit + integration against a Postgres service on PRs to `dev`.
6. Happy-path e2e: create → appears in list → edit → the updated name shows.

## Decisions resolved at design review (2026-07-28)

| # | Decision | Resolution |
|---|----------|------------|
| D1 | Story size | **Split.** The original S2 hid the whole spine behind "CRUD". Epic renumbered: S2 foundation, S3 lifecycle, old S3–S6 → S4–S7. |
| D2 | Split seam | **Spine + schema + create + edit + flat list** here; state machine, grouping, Archive page, hard delete in S3. Edit reuses ~90% of create's machinery, so separating them would only re-load context; grouping is meaningless before transitions exist. |
| D3 | `archived` modelling | **Orthogonal flag.** `status` = `active\|paused\|done`; archiving sets nullable `archivedAt`. Archive/unarchive never touch `status`, so a finished-then-filed activity stays `done` and `statusChangedAt` still marks the completion moment. Makes INV-4 literally true; free now, an unrecoverable backfill later. **02 amended.** |
| D4 | `link` type | **Free text** (trim, ≤2048, empty → `null`). "Save location" is not a URL. Safety moves to rendering: anchor **only** when it parses as http(s), everything else plain text — which is also what blocks `javascript:`. **02 amended.** |
| D5 | Timestamps | `createdAt`, `statusChangedAt`, `archivedAt`. **No `updatedAt`** — nothing reads one, staleness derives from checkpoints (P9). **02 amended.** |
| D6 | Archived semantics | **Frozen** — edits, transitions, checkpoints (S4) and plan entries (S6) all rejected while `archivedAt` is set; only unarchive and delete are legal. Re-expresses what the old state table's illegal list carried implicitly, and matches S4's already-committed AC-4. **New INV-7.** |
| D7 | Delete gating | **Archive-gated** — delete rejected unless `archivedAt` is set, offered only from the Archive page. Archive becomes the universal "get it off my screen" verb; the destructive affordance lives on exactly one screen. **New INV-8** (enforced in S3). |
| D8 | Name uniqueness | **None.** IDs are identity; a duplicate is visible in a 10–50 row list and one delete away. No index, no `CONFLICT` path, no pre-check. |
| D9 | ID generation | **App-side UUIDv7** via Drizzle `$defaultFn`. PG17 has no `uuidv7()` (PG18 only) and `gen_random_uuid()` is v4, which is not sortable — so `05`'s "sortable" claim could not be honoured DB-side. **05 clarified.** |
| D10 | Enums & types | `pgEnum` for `status` and `category`; **one source of truth** for the value lists (see §2 — the direction of derivation is inverted from the review's sketch for bundling reasons). `timestamptz` with Drizzle `mode: 'date'`; `Date` in-process, ISO-8601 UTC as the serialised form. **No indexes beyond the PK** — 10–50 rows. |
| D11 | Action & form contract | `withAction(schema, handler)` takes a **typed object**, never `FormData`. Forms use shadcn `Form` + react-hook-form + `zodResolver` on the action's own schema; `fieldErrors` mapped back via `setError`. S1's `useActionState` login stays the documented one-off it was flagged as. |
| D12 | Repo interface | **Narrow CRUD**; every rule lives in the service (04: "repos make no business decisions"). **No mapper** — the repo returns Drizzle's inferred row type as the domain `Activity`. Repos throw nothing; `null`/`false` become `notFound()` in the service. |
| D13 | Integration tier | CI gains a `postgres:17-alpine` service and runs `pnpm test:int`; workflow triggers gain `dev`. The repo is the one layer unit tests deliberately cannot cover, so a test that runs only when someone remembers is the one most likely to rot. |
| D14 | E2E data | Playwright `globalSetup` runs `db:reset` + seed. Specs stay name-scoped regardless, because `fullyParallel: true` means parallel specs share one database. |
| D15 | E2E in CI | **No.** Browser downloads + a booted server roughly triple CI time for a single-committer project that runs e2e locally before proposing a merge. |
| D16 | Component location | `src/components/activity-card.tsx` is `08`'s one activity component, built now with the checkpoint region absent until S4. **All React components live under `src/components/`; `src/features/*` is server-side only.** **04 clarified.** |
| D17 | List order | **Name A–Z.** Stable positions, so S3's transitions don't reshuffle the page mid-groom; the dashboard (S5) owns recency, the Activities page owns the predictable index. |
| D18 | Branching | Feature branches off **`dev`**, PRs target **`dev`**. `main` is frozen at the initial commit, so branching from it yields a tree with no application and a PR diff containing the whole repo. **ADR-005 amended again; CLAUDE.md updated.** |

## Implementation plan

### 1. Dependencies

- `uuid` (for `v7`) — verify the installed major actually exports `v7` at install time.
- shadcn additions via **`shadcn@2`** (pinned — see S1's risk note and `08`): `dialog`, `dropdown-menu`, `form`, `select`, `badge`. `form` pulls `react-hook-form` and `@hookform/resolvers`; **`zod` here is v4, so `@hookform/resolvers` must be a version that supports it** — check before wiring.

### 2. Schema, migration, seed *(ticket 01)*

`drizzle/schema.ts` gains the `activities` table: `id` (uuid PK, `$defaultFn` → uuidv7), `name` (text, not null), `category` (enum, not null), `status` (enum, not null, default `active`), `link` (text, nullable), `createdAt` / `statusChangedAt` (timestamptz, not null, default now), `archivedAt` (timestamptz, nullable).

**One source of truth for the enum values, and it is not the schema.** The category/status value arrays are declared as `as const` tuples in `src/features/activities/types.ts`; `drizzle/schema.ts` imports them to build its `pgEnum`s. This inverts the direction sketched at review (which had TS unions derived *from* the schema) for a concrete reason: the create/edit form is a client component and imports the Zod schema, so if the value lists lived in `drizzle/schema.ts` the client bundle would pull `drizzle-orm` in at runtime. Types still flow the other way — `Activity` is `typeof activities.$inferSelect`, imported **type-only** so nothing runtime crosses into the client. *(Wrinkle: `pgEnum` wants a mutable tuple; a spread may be needed.)*

`scripts/db-seed.ts`: ~6 activities with **fixed UUIDs and fixed names**, covering all four categories, a spread of statuses, and one archived — inserted with `onConflictDoNothing` so `pnpm db:seed` is idempotent. Statuses S2 cannot yet produce through the UI are still seeded, because a fixture covering only `active` is useless the moment S3's grouped list exists, and S5's AC-5 ("seeded activities render") makes the seed a test fixture later. Wired into `scripts/db-reset.ts` after migrate; `db:seed` added to `package.json`.

### 3. Cross-cutting spine *(ticket 02)*

- `src/lib/errors.ts` — `AppError` with `code` + optional `fieldErrors`; constructors `notFound`, `validation`, `conflict`, `forbidden` (06b §3).
- `src/lib/log.ts` — `log.info/warn/error(event, fields)`, single-line JSON to stdout. Never logs secrets or input (06b §4, P3).
- `src/lib/action.ts` — `ActionResult<T>` + `withAction(schema, handler)`: parse first (P4) → parse failure returns `VALIDATION` with flattened `fieldErrors`; `AppError` passes through untouched; anything else is logged **once** at error and returned as `INTERNAL` with no internal detail (P2).
  **Rule, with a comment at the definition:** actions never call `redirect()` or `notFound()`. Next implements both by throwing, and `withAction`'s catch-all would swallow them into `INTERNAL`. Dialogs close client-side; navigation stays in components.
- `src/lib/types.ts` — cross-feature shared types only.
- `src/test/factories.ts` — `makeActivity(overrides?)`, defaults valid.
- `src/test/fakes.ts` — `fakeActivityRepo(seed?)`, an in-memory array implementing `ActivityRepo`. No mocking library (06b §7).

### 4. Feature module *(ticket 03)*

`src/features/activities/`:
- `types.ts` — value tuples + derived unions, `Activity` (type-only re-export), and the Zod schemas `createActivitySchema` / `updateActivitySchema` shared by action and form.
- `repo.ts` — the `ActivityRepo` interface and its single Drizzle implementation; the only Drizzle importer. `list({ archived })` owns its `ORDER BY name`. **Only the four methods S2 uses are built** (`list`, `findById`, `insert`, `update`); `delete` lands in S3 with the feature that calls it, and `ActivityPatch` starts as `name | category | link` and widens in S3 (P9 — the interface *shape* was the decision, not a mandate to write unused methods now).
- `service.ts` — `makeActivityService(repo)` plus a default instance wired to the real repo. `list()`, `create(input)`, `update(id, input)`. `update` reads first: missing → `notFound()`; `archivedAt` set → `conflict()` (INV-7). Logs `activity.created` / `activity.updated` at info, business rejections at warn (06b §4).
- `actions.ts` — `'use server'`; `createActivity`, `updateActivity`, each `withAction`-wrapped and each owning `revalidatePath('/activities')` (05). No other route is affected yet.
- `service.test.ts` — thick, against the fake: create returns `active`; update changes fields; update of a missing id → `NOT_FOUND`; **update of an archived activity → `CONFLICT` (INV-7)**; `list` excludes archived.
- `repo.int.test.ts` — thin smoke against real local Postgres: insert → findById → update → list excludes archived → ordering is by name.

### 5. UI *(ticket 04 — load the `frontend-design` skill first, per CLAUDE.md)*

- `globals.css`: the four category colours as CSS variables (project=violet, game=emerald, hobby=amber, other=slate) — defined once, never per-component (08).
- `src/components/activity-card.tsx`: `08`'s core molecule — name, category badge, status, link. The checkpoint region is simply absent until S4. Link renders as an anchor **only** for http(s) (D4); anything else is plain text.
- `src/components/activities/activity-form-dialog.tsx`: one dialog for both create and edit (mode from an optional `activity` prop). RHF + `zodResolver` on the feature's schema, submit disabled + spinner while pending, server `fieldErrors` mapped onto fields, success closes and toasts (08). Category defaults to `project`.
- `app/(app)/activities/page.tsx`: RSC calling the service directly (05), rendering a stack of cards ordered name A–Z, a "New activity" action, and a designed empty state with an "add your first activity" CTA.
- Row menu: shadcn `DropdownMenu` with **Edit** only — built now because S3 adds six more items to it.
- `app/(app)/layout.tsx`: add the **Activities** nav item. Archive's link waits for S3, when the page exists.

### 6. Tests, CI, verification *(ticket 05)*

- `vitest.config.ts`: exclude `**/*.int.test.ts` from the default project — the current `src/**/*.test.ts` include **matches** `repo.int.test.ts`, which would drag Postgres into `pnpm test`. Add `test:int` running only those.
- `.github/workflows/ci.yml`: add a `postgres:17-alpine` service with a health check, run `pnpm db:migrate` then `pnpm test:int`, and **add `dev` to both triggers** — since ADR-005 moved production to `dev`, merges to it currently run no CI at all. The trigger fix is outside S2's slice (P10) and gets its own off-epic ledger line when it lands.
- `tests/e2e/global-setup.ts`: run `db:reset` (migrate + seed) before signing in.
- `tests/e2e/s2-activity-foundation.spec.ts`: create → appears in list → edit → updated name shows. Assertions **name-scoped**, never on list length or row position.
- Verify: `docker compose up -d` → `pnpm db:reset` → `pnpm typecheck` → `pnpm lint` → `pnpm test` → `pnpm test:int` → `pnpm e2e` → `pnpm build`.

## Risks / notes

- **`db:reset` in `globalSetup` makes an existing guard load-bearing.** [`scripts/db-reset.ts`](../../../scripts/db-reset.ts) refuses any non-localhost host; with e2e now resetting automatically, that check is the only thing between a stray `DATABASE_URL` and Neon. Do not weaken it.
- **Zod v4 + `@hookform/resolvers`** — version compatibility must be confirmed at install, not assumed.
- **`shadcn@2`, not `@latest`** — v4 replaced the new-york/zinc/Radix model `08` is written against (S1 risk note).
- **Documented deviation from `08`:** create/edit render as a `Dialog` at every breakpoint; `08` asks for a sheet on mobile. Deferred deliberately — S7's responsive audit (AC-1, "every route presentable at 375px") is the gate that catches it, and a media-query-swapped dialog is polish, not foundation. Recorded here so it is a decision, not an omission.
- **The e2e spec must not assert on counts.** `fullyParallel: true` means specs share one database even though it starts clean.
- The first generated migration finally exercises the "skip if no journal" tolerance S1 built into `db-migrate.ts`. If the preview deploy fails at that step, suspect the wiring, not the DDL (S1 plan §9).

## Out of scope (guardrails)

Status transitions and the state machine · archive/unarchive · hard delete · the Archive page and its nav link · grouped list sections · activity detail page · checkpoints · dashboard content · e2e in CI · sheet-on-mobile · any second feature module.
