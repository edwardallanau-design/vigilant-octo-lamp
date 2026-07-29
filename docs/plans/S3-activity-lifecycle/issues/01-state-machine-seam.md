# 01 — The state machine: transition table, repo mutators, service, unit matrix

**Status:** ready-for-agent · **Phase 1**

**What to build:** The lifecycle rules, entirely server-side, with no UI. Every AC in this story ultimately rests on this ticket being right, so it lands first and alone.

**Blocked by:** nothing. **No migration** — `status`, `status_changed_at` and `archived_at` already exist from S2.

## Types — the table lives here, not in the service

- [ ] `ACTIVITY_TRANSITIONS = ['pause', 'resume', 'complete', 'reopen'] as const` + `ActivityTransition` union
- [ ] `TRANSITION_TABLE: Record<ActivityTransition, { from: readonly ActivityStatus[]; to: ActivityStatus }>` transcribing `02` exactly: `pause` active→paused · `resume` paused→active · `complete` active|paused→done · `reopen` done→active
- [ ] `legalTransitions(status): ActivityTransition[]` — the **one** function both the service and the UI consult (D2). Menu drift becomes impossible
- [ ] Keep all of this in `src/features/activities/types.ts`. It must stay free of runtime Drizzle imports — the client bundle imports this file (S2 D10)

## Repo — intent-named mutators, narrow patch (D1)

- [ ] `setStatus(id, status, at): Promise<Activity | null>` — writes `status` **and** `statusChangedAt` together. There must be no way to write one without the other
- [ ] `setArchivedAt(id, at: Date | null): Promise<Activity | null>`
- [ ] `delete(id): Promise<boolean>` — `true` when a row was removed
- [ ] **Do not widen `ActivityPatch`.** It stays `{name, category, link}` so `update()` structurally cannot touch lifecycle fields
- [ ] Repos still throw nothing and make no business decisions (`04`); missing rows come back `null`/`false`
- [ ] Mirror all three in `src/test/fakes.ts`. **`setStatus` in the fake must move `statusChangedAt`** — if it doesn't, the whole unit tier passes against a lie (see plan risks)

## Service

- [ ] `transition(id, trigger)`: read first → missing → `notFound()` · `archivedAt` set → `conflict('Cannot change an archived activity')` **(INV-7, checked before the table)** · trigger not legal from current status → `conflict(\`Cannot ${trigger} a ${status} activity\`)` **(INV-6)** · otherwise `repo.setStatus(id, table[trigger].to, new Date())`
- [ ] `archive(id)` / `unarchive(id)`: already-archived → `conflict()`; unarchiving a live one → `conflict()`. **Neither touches `status`** (`02`, INV-4)
- [ ] `delete(id)`: missing → `notFound()`; **`archivedAt` null → `conflict()` (INV-8)**; otherwise `repo.delete(id)`
- [ ] `listArchived()` — named method over `repo.list({ archived: true })` (D6)
- [ ] `new Date()` inline — no injected clock (D3)
- [ ] Logs: `activity.transitioned` (with trigger + resulting status), `activity.archived`, `activity.unarchived`, `activity.deleted` at info; business rejections at warn. Never double-log what `withAction` will see (P3)

## Unit tests — the matrix, hand-written (D12)

- [ ] `it.each` over **all 12 (status × trigger) cells** with outcomes **written out longhand**. Do **not** derive expectations from `TRANSITION_TABLE` — that tautology passes for any table, including a wrong one
- [ ] 5 legal: active+pause · paused+resume · active+complete · paused+complete · done+reopen — each asserts resulting status **and that `statusChangedAt` moved**
- [ ] 7 illegal: active+resume · active+reopen · paused+pause · paused+reopen · done+pause · done+resume · done+complete — each `CONFLICT`
- [ ] INV-7: all four triggers on an archived activity → `CONFLICT`, whatever its status
- [ ] INV-8: delete of a non-archived activity → `CONFLICT`; delete of an archived one succeeds
- [ ] Archive/unarchive conflicts both ways
- [ ] **AC-2 round trip:** a `done` activity → archive → unarchive → status is still `done` **and `statusChangedAt` did not move**. This single assertion is what makes "archiving is not a status transition" mechanically true; if archive is ever folded into the status machine, this is the test that catches it
- [ ] `transition`/`delete` on a missing id → `NOT_FOUND`
