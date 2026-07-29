# 01 — The `checkpoints` table: schema, migration, seed

**Status:** ready-for-agent · **Phase 1**

**What to build:** The first new table since S2. No application code reads or writes it yet — this ticket ends with a migrated, seeded database and nothing else.

**Blocked by:** the `02`/`04` amendments being approved (D2's "no update path" and D4's "no writes while archived" are what the interfaces in ticket 02 encode). Nothing else.

## Schema — `drizzle/schema.ts`

- [ ] `checkpoints` table beside `activities`:
  - `id` — `uuid('id').primaryKey().$defaultFn(() => uuidv7())`. **App-side, not `gen_random_uuid()`** — PG17 has no `uuidv7()` and v4 is not sortable (`05`, and the standing gotcha)
  - `activityId` — `uuid('activity_id').notNull().references(() => activities.id, { onDelete: 'cascade' })` **(INV-1)**
  - `note` — `text('note').notNull()`
  - `nextStep` — `text('next_step')` (nullable)
  - `createdAt` — `timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()`
- [ ] Composite index on `(activity_id, created_at desc)` — serves both the history read and the `DISTINCT ON` (D5/D17)
- [ ] **No `updated_at`.** There is no update path (D2)
- [ ] **Nothing added to `activities`.** No `latest_checkpoint_at`, no `latest_checkpoint_id` — INV-2 forbids it, and D7's unit test is what enforces the ban

## Migration

- [ ] `pnpm db:generate`, commit the generated SQL
- [ ] **Read the generated SQL before moving on.** Confirm by eye: `ON DELETE CASCADE` is present on the FK, and the index carries `DESC` on `created_at`. Declaring these in the Drizzle schema is not proof they reached the DDL
- [ ] Additive only — a new table, no `ALTER` against `activities`. If the diff contains anything touching an existing column, stop and re-read the schema change

## Seed — `scripts/db-seed.ts` (D19)

- [ ] Fixed UUIDs (`019...0101`, `...0102`, …) so `onConflictDoNothing` stays idempotent across repeated `db:reset`
- [ ] **`createdAt` computed relative to seed run time**, not literal dates — `new Date(Date.now() - 90 * 60_000)`, `- 2 days`, `- 9 days`, etc. A seed pinned to an absolute date renders "7 months ago" forever and rots S5's staleness fixture on day one
- [ ] Coverage the later tickets depend on:
  - **Rebuild the personal dashboard** (active) — 3 checkpoints, most recent ~90 minutes old, one with a `nextStep`, one without → history depth, and the fixture for the `DISTINCT ON` integration test
  - **Elden Ring** (active) — 1 checkpoint, ~2 days old, with a `nextStep`
  - **Learn conversational Japanese** (active) — **zero checkpoints**, deliberately, so a fresh `db:reset` renders the "No checkpoint yet" empty state (D12)
  - **Chess opening study** (done, archived) — 1–2 checkpoints, ~9+ days old → gives the archived detail page (D9) real history and the cascade something to cascade
- [ ] Insert activities **before** checkpoints in the same script; a checkpoint whose parent was skipped by `onConflictDoNothing` must not fail the run
- [ ] Console line reports both counts

## Done when

- [ ] `docker compose up -d postgres` → `pnpm db:reset` succeeds from an empty database **and** when run twice in a row
- [ ] `pnpm typecheck` and `pnpm lint` green
- [ ] A manual `select` (or a psql one-liner) confirms checkpoints exist with varied ages and one activity has none
