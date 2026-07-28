# 01 — First table: `activities` schema, migration, and seed

**Status:** ready-for-agent

**What to build:** The first real DDL in the project. The `activities` table per `02` **as amended today** — `status` is `active|paused|done` and archiving is a nullable `archivedAt`, *not* a status (D3). Plus the first generated migration and a deterministic seed, which S5 later relies on as a test fixture.

Enum value lists are declared once as `as const` tuples in `src/features/activities/types.ts`, and `drizzle/schema.ts` imports them to build its `pgEnum`s — **not** the other way round. The create/edit form is a client component that imports the Zod schema; sourcing the value lists from the Drizzle schema would pull `drizzle-orm` into the client bundle (plan §2).

**Blocked by:** nothing — first ticket.

- [ ] `activities` table exists with `id` (uuid PK, app-side UUIDv7 via `$defaultFn` — PG17 has no `uuidv7()`, D9), `name`, `category`, `status` (default `active`), `link` (nullable), `createdAt`, `statusChangedAt`, `archivedAt` (nullable)
- [ ] Timestamps are `timestamptz` with Drizzle `mode: 'date'`; **no indexes beyond the primary key** (D10)
- [ ] Category and status value tuples live in the feature's `types.ts`; the schema imports them; `Activity` is `typeof activities.$inferSelect`
- [ ] `pnpm db:generate` produces the first migration and it is committed
- [ ] `scripts/db-seed.ts` inserts ~6 activities with **fixed UUIDs and fixed names** across all four categories, a spread of statuses, and one archived — `onConflictDoNothing`, so re-running is a no-op
- [ ] `pnpm db:seed` exists; `pnpm db:reset` runs drop → migrate → **seed** and reports success (AC-5's database half)
- [ ] Seeding goes through Drizzle, not raw SQL — app-side ID generation means a raw insert would produce a row with no id
