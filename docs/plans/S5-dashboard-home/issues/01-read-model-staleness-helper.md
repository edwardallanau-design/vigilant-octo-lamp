# 01 — Read model & staleness helper

**Status:** ready-for-agent · **Blocked by:** the `02` amendment (D5) must be approved and written first — `isStale`'s threshold is the domain rule that amendment pins.

**What to build:** The pure, DB-free logic this whole story hangs off: what "stale" means and what order the active section renders in. No UI, no route changes.

## `src/lib/staleness.ts` (new)

- [ ] `resumeInstant(activity: ActivityWithResumeContext): Date` — `activity.latestCheckpoint?.createdAt ?? activity.createdAt` (D4)
- [ ] `isStale(activity: ActivityWithResumeContext, now: Date): boolean` — `now.getTime() - resumeInstant(activity).getTime() >= 7 * 24 * 60 * 60 * 1000` (D4). Name the `168h` constant; don't inline a bare magic number
- [ ] Unit tests: exactly-7-days boundary (stale), one millisecond under (not stale), an activity with a checkpoint newer than its `createdAt` (checkpoint wins), an activity with **no** checkpoints (falls back to `createdAt`)

## `queries.ts` — `listForHome()`

- [ ] `HomeActivity = ActivityWithResumeContext & { stale: boolean }` in `types.ts`, alongside `ActivityWithResumeContext`
- [ ] `listForHome(): Promise<{ active: HomeActivity[]; paused: ActivityWithResumeContext[] }>`:
  - reuse `listWithResumeContext()` (already non-archived, D1's "no repo change" call) — do **not** add a status filter to `ActivityRepo.list`
  - filter to `status === 'active'` / `status === 'paused'`; `done` rows are dropped (D1)
  - `now = new Date()` computed **once**, passed to `isStale` for every active row (D8) — do not call `new Date()` per row
  - active: sort by `resumeInstant(...)` descending (D3), attach `stale`
  - paused: sort by `name` ascending (D6); **no** `stale` field — it's an active-only concept per `02`'s glossary line ("an active activity whose...")
- [ ] Unit tests via the existing fakes (`makeActivityQueries` already takes injected repos): active/paused split excludes `done`; recency ordering is correct including the no-checkpoint-falls-back-to-createdAt case; paused ordering is alphabetical; archived activities never appear in either bucket (already covered structurally by reusing `listWithResumeContext`, but assert it explicitly here since this is the method Home actually calls)

## Done when

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` green
- [ ] No changes to `repo.ts`, `checkpoint-repo.ts`, `service.ts`, or any route/component — this ticket is logic and tests only
