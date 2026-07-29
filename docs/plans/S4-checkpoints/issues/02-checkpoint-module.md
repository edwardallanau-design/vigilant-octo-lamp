# 02 — The checkpoint module: types, repo, service, read model, tests

**Status:** ready-for-agent · **Phase 1**

**What to build:** Everything server-side, in `src/features/activities/` (D1 — checkpoints are part of the Activity aggregate, not a sibling feature). Still no UI. Every AC in this story rests on this ticket being right.

**Blocked by:** ticket 01.

## Types — `src/features/activities/types.ts`

- [ ] `export type Checkpoint = typeof checkpoints.$inferSelect` (type-only Drizzle import — this file is in the client bundle, S2 D10)
- [ ] `createCheckpointSchema`: `note` trimmed, min 1, max 2000 · `nextStep` optional, trimmed, max 500, empty → `null` via the existing `nonEmptyTrimmed` helper (D15)
- [ ] `export type ActivityWithResumeContext = Activity & { latestCheckpoint: Checkpoint | null }`
- [ ] **No update schema.** There is no update path (D2)

## Repo — `src/features/activities/checkpoint-repo.ts`

- [ ] Interface exactly as below — the omissions are the invariant, not an oversight:
  - `insert(row: NewCheckpoint): Promise<Checkpoint>` where `NewCheckpoint = { activityId, note, nextStep: string | null }`. **No `id`, no `createdAt`** → backdating is unrepresentable (D2)
  - `findById(id): Promise<Checkpoint | null>`
  - `listByActivity(activityId): Promise<Checkpoint[]>` — `createdAt desc, id desc`
  - `latestByActivityIds(ids: string[]): Promise<Map<string, Checkpoint>>`
  - `delete(id): Promise<boolean>`
  - **no `update()`** — do not add one "for symmetry"
- [ ] `latestByActivityIds` uses `db.selectDistinctOn([checkpoints.activityId])` with `ORDER BY activity_id, created_at DESC, id DESC`. **The order-by must lead with `activity_id`** — Postgres requires it, and getting it wrong returns an arbitrary row per activity while still looking correct in any test where each activity has one checkpoint (see plan risks)
- [ ] `latestByActivityIds([])` returns an empty Map **without issuing SQL** — `IN ()` is a Postgres syntax error and zero activities is the first-run state
- [ ] Repos throw nothing and make no business decisions (`04`); missing rows come back `null`/`false`
- [ ] Mirror the whole interface in `src/test/fakes.ts` as `fakeCheckpointRepo(seed?)`. **Its sort must be `createdAt desc, id desc`, identical to the SQL** — if it isn't, the unit tier passes against a lie (plan risks)

## Service — `src/features/activities/checkpoint-service.ts`

- [ ] `makeCheckpointService({ checkpoints, activities })` — both repos injected; same single seam as `06b` §7, no mocking library
- [ ] `add(activityId, input)`: activity missing → `notFound('Activity', activityId)` · `archivedAt` set → `conflict('Cannot add a checkpoint to an archived activity')` **(INV-7, AC-4)** · otherwise `checkpoints.insert(...)`
- [ ] `listFor(activityId): Promise<Checkpoint[]>`
- [ ] `remove(id): Promise<{ activityId: string }>` — checkpoint missing → `notFound('Checkpoint', id)` · load its activity · archived → `conflict('Cannot delete a checkpoint on an archived activity')` **(INV-7 as amended, D4)** · otherwise delete and return the activity id **for the action to revalidate with** (D18)
- [ ] `new Date()` never appears here — `createdAt` is a column default (D2 means the service has no timestamp to set)
- [ ] Logs: `checkpoint.created` / `checkpoint.deleted` at info with `{ id, activityId }`; business rejections at warn with a `reason`. Never double-log what `withAction` will see (P3)
- [ ] Export the composed `checkpointService` at the bottom, matching `service.ts`'s existing shape

## Read model — `src/features/activities/queries.ts` (D6)

- [ ] `makeActivityQueries({ activities, checkpoints })` — *CQRS-lite read side: projection only, enforces no invariants, which is precisely why it is not on either service*
  - `listWithResumeContext(): Promise<ActivityWithResumeContext[]>` — active list, name A–Z (unchanged from S3), each zipped with its latest checkpoint or `null`
  - `listArchivedWithResumeContext(): Promise<ActivityWithResumeContext[]>` — same for the archive
  - `getDetail(id): Promise<{ activity: Activity; checkpoints: Checkpoint[] } | null>` — **returns `null`, does not throw**, so the page can call `notFound()` per `05`
- [ ] Two queries per list — never a per-activity lookup (D5)
- [ ] Export the composed `activityQueries`

## Actions — `src/features/activities/actions.ts`

- [ ] `addCheckpoint` — schema `createCheckpointSchema.extend({ activityId: z.string() })`; revalidates `/activities` **and** `` `/activities/${activityId}` ``
- [ ] `deleteCheckpoint` — schema `{ id }` only (D18); revalidates the same two paths using the `activityId` the service returned
- [ ] Both use `try { … } finally { revalidatePath(…) }` (S3 D8 — a `CONFLICT` is the signal the view is stale)
- [ ] Do **not** revalidate `/` — S5 owns that (plan's revalidation map)

## Factories — `src/test/factories.ts`

- [ ] `makeCheckpoint(overrides?)` — already promised by `06b` §7; defaults valid, overrides partial

## Unit tests — `checkpoint-service.test.ts` (thick, `06b` §7)

- [ ] `add`: succeeds on an active activity · `NOT_FOUND` on a missing activity · **`CONFLICT` on an archived one, whatever its status (INV-7, AC-4)**
- [ ] `add` twice: the second checkpoint becomes the resume context (INV-2 through the read model)
- [ ] **AC-2's proof (D7): delete the latest checkpoint → the previous one becomes the resume context.** This test can only pass if the value is derived at read time; it is the mechanical ban on a denormalised column
- [ ] `remove`: `NOT_FOUND` on a missing id · `CONFLICT` when the owning activity is archived (D4) · returns the owning `activityId` on success
- [ ] Ordering: three checkpoints created in the same millisecond still yield a deterministic latest (`id desc` tiebreak, D16)
- [ ] Read model: an activity with no checkpoints comes back with `latestCheckpoint: null`, not omitted from the list
- [ ] Read model: `getDetail` on an unknown id returns `null` (not a throw)
- [ ] Validation belongs to the schema, not the service — do not re-test Zod here

## Integration — extend `repo.int.test.ts` in place (`06b`: integration stays thin)

- [ ] Insert and list by activity, newest first
- [ ] **`latestByActivityIds` against an activity with three checkpoints** — this is the only test that catches a wrong `DISTINCT ON` order-by (plan risks)
- [ ] `latestByActivityIds([])` → empty Map
- [ ] **Cascade: delete an activity that has checkpoints, then confirm the checkpoint rows are gone** (INV-1, D17)
- [ ] No new file

## Done when

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` · `pnpm test:int` all green
- [ ] Committed. **This is the phase seam (D22)** — no UI exists yet, and that is correct
