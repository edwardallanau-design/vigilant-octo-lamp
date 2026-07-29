# S5 · Dashboard home — the morning briefing

**Status:** implemented on `feature/S5-dashboard-home` — all 5 ACs met, typecheck/lint/unit/int/e2e/build/containerized-smoke-test green, not yet merged · **Branch:** `feature/S5-dashboard-home` (off `dev`) · **Date:** 2026-07-29
**Anchors:** `01` (the anti-abandonment constraint — this story is the screen that constraint exists for) · `02` (Stale glossary term — **amendment proposed**, see D5) · `08` (activity card, one-phone-screen density, new patterns this story adds) · `06a` (P1–P10, especially P9 restraint) · epic map S5.
**Tickets:** [`issues/`](./issues/) — five slices in dependency order.

## What this story really is

Every prior story built a piece; nothing has composed them yet. `/` has been a placeholder since S1. S5 is pure composition — `01`'s own scope boundary says so: "no new domain rules." The two hard parts are not new rules, they're read-shaping decisions: what order the cards appear in, and how "stale" gets computed and shown — both **derived, display-only** concerns, same category as S4's resume-context join (INV-2). Nothing here writes a new kind of row or touches the state machine.

**Risk profile:** no migration, no schema change. The only one-way-door touch is a proposed one-line amendment to `02`'s glossary (D5) — everything else lands in `08` (free to gain detail) or is pure composition.

## Acceptance criteria *(from the epic map)*

1. Opening `/` answers *what's in flight* and *where am I on each* with zero clicks: every active card shows latest note + next step + relative time.
2. Quick-checkpoint from a card completes in one dialog without leaving home.
3. Activities untouched for 7+ days show a stale treatment (visual only — no status change, INV-6 untouched).
4. First-run empty state offers "add your first activity" CTA.
5. Happy-path e2e: seeded activities render; quick checkpoint updates the card.

## Decisions resolved at design review (2026-07-29)

| # | Decision | Resolution |
|---|----------|------------|
| D1 | Which statuses appear on Home | **Active + paused only.** `done` is excluded — it's not "in flight," and it stays reachable on `/activities`/`/archive`. *(Owner-confirmed.)* |
| D2 | Card composition | **Full parity with the Activities page**: title links to `/activities/${id}`, `ActivityDropdownMenu` (edit/transitions/archive), `quickAction` = `CheckpointFormDialog`. Reuses `ActivityCard` exactly as already composed — zero new component surface — and lets the owner act (pause/complete/archive) without leaving the briefing, which serves `01`'s constraint better than a read-only card would. *(Owner-confirmed.)* |
| D3 | Active-section sort | **Recency-desc**: most-recently-touched activity first (by latest checkpoint, or `createdAt` if none); stale ones sink toward the bottom and get a visual flag (D5) rather than being resorted to the top. Matches the epic text's own parenthetical ("recently-touched first, stale flagged") literally. *(Owner-confirmed.)* |
| D4 | Staleness definition & clock | **One instant, two uses.** `resumeInstant = latestCheckpoint?.createdAt ?? activity.createdAt`; `stale = now − resumeInstant ≥ 7 × 24h`. Same value backs both the sort key and the flag — no drift between "why is this at the bottom" and "why does it say stale." Plain 168-hour cutoff, no timezone/calendar handling (an instant, exactly like checkpoint timestamps and `formatRelativeTime` already are — the `05` no-UTC-round-trip rule governs day-plan *calendar dates* only, per the existing `CLAUDE.md` gotcha). *(Owner-confirmed.)* |
| D5 | Visual treatment for stale | **A new `--stale` semantic CSS variable** (both themes, `globals.css`), applied as a small outline `Badge` ("Stale") on the card, plus `ActivityCard` gains an optional `stale?: boolean` prop. Per `08`'s own rule ("never a raw hex… new semantic needs become new CSS variables"), this is the only compliant option — reusing `--destructive` overstates severity (it's reserved for real errors/dangerous actions) and reusing hobby's `--category-hobby` amber would collide with an unrelated existing meaning. **Pairs with a proposed `02` amendment** (see below) pinning the glossary's "is old" to the concrete threshold, so the number lives in the domain doc, not only in a component. |
| D6 | Paused section | **A `shadcn/ui` `Collapsible`** (new primitive, installed via `shadcn@2` per the standing version-pin), default-**closed**, trigger reads "Paused (n)". Renders only when the paused count is > 0 (mirrors the existing `if (sectionActivities.length === 0) return null` pattern on `/activities`). Sorted **name A–Z**, not recency — the epic text specifies the stalest-relevant sort for the *active* section only, and a de-emphasized secondary group doesn't need a second sort rule to reason about. |
| D7 | Where the shaping logic lives | **A pure helper + a read-model method**, same split S4 used for time (`relative-time.ts`) and the join (`queries.ts`, D6-S4). New `src/lib/staleness.ts` exports `resumeInstant(activity)` and `isStale(activity, now)` — pure, unit-testable with no DB. `queries.ts` gains `listForHome()`, returning `{ active: HomeActivity[]; paused: ActivityWithResumeContext[] }` (`HomeActivity = ActivityWithResumeContext & { stale: boolean }`), built by filtering `listWithResumeContext()`'s already-non-archived rows to active/paused and applying D1/D3/D4/D6 above. No new repo method — filtering ≤50 in-memory rows by status costs nothing and doesn't justify widening `ActivityRepo`'s interface (P9). |
| D8 | `now` handling | **`listForHome()` computes `new Date()` once, internally** — the same instant backs the stale flag and the sort key for that response. Each `ActivityCard` still computes its own `new Date()` for its relative-time text, exactly as today (S4's pattern, unchanged) — sub-millisecond skew between the two is invisible to a human and threading a shared `now` prop through the card would widen its surface for no observable benefit (P9). |
| D9 | Revalidation map | **`/` joins the revalidation set** for every action whose result Home now renders: `createActivity`, `updateActivity`, `transitionActivity`, `archiveActivity`, `unarchiveActivity`, `addCheckpoint`, `deleteCheckpoint`. **Not** `deleteActivity` — delete is archive-gated (INV-8) and archived activities never appear on Home, so there's nothing on `/` to invalidate. This is the addition S4's plan explicitly deferred: *"`/` is deliberately not revalidated… S5's ticket owns adding it to this map."* |
| D10 | Empty states | **Two, not one.** *Zero activities ever* (true first run) → AC-4's CTA, "Add your first activity" opening `ActivityFormDialog`, matching `/activities`' existing empty-state copy/pattern. *Activities exist but none are active or paused* (e.g. everything's `done`) → softer copy ("Nothing active right now"), no creation CTA (creating a duplicate isn't the right nudge when activities already exist), a secondary "View activities" link instead. `08` requires "one CTA" per empty state; this is two distinct empty states, each with its own single CTA. |
| D11 | Seed data | **Backdate one seeded activity.** `db-seed.ts`'s activity 4 ("Learn conversational Japanese," active, zero checkpoints) gets an explicit `createdAt: daysAgo(10)` — without it, no seeded activity would ever render stale, because every other `createdAt` defaults to seed-run time. Mirrors S4's D19 reasoning (a seed pinned to "now" can't demonstrate a time-dependent state). Determinism preserved: which activity is stale doesn't change between runs, only "how many days ago" drifts forward with real time, same as the other seed checkpoints already do. |
| D12 | E2E assertion discipline | **No counts, no positions, no relative-time strings, no reliance on which card is "first."** Same standing note as S4's D-risk section: `fullyParallel: true` means specs share one database, and D3's recency sort is now explicitly time-dependent. Assert on presence (the created activity's name is visible) and on the checkpoint dialog updating *that activity's own card* — not on where it lands in the list. |
| D13 | ADR? | **None.** No schema, infrastructure, or structural boundary decision here — pure composition and one CSS token. Same conclusion S3 and S4 reached for their non-structural decisions. |

## Proposed `02` amendment (stop rule — needs approval before ticket 01)

`02`'s glossary currently reads:

> **Stale** — an active activity whose last checkpoint (or creation) is old; surfaced, never auto-changed.

D4/D5 above turn "is old" into a concrete, code-bearing rule. Proposed replacement:

> **Stale** — an active activity whose last checkpoint (or creation, if none) is **7+ days (168h)** old, measured as an instant — no timezone or calendar handling, the same convention as checkpoint timestamps; surfaced, never auto-changed.

**Why this belongs in `02` and not only in code/the epic map:** `07`'s AC-3 already states "7+ days," but `07` is a living backlog doc, not where domain truth is pinned. Once this story ships, "stale" is a rule other stories (S6's Today section, a future E2 history view) will need to read *consistently* off one page, the same reason `CLAUDE.md` carries a standing gotcha that relative time is instant-based rather than letting each story rediscover it. Formalizing the number here also forecloses a future "fix" into calendar-day semantics, the same failure mode the existing gotcha was written to prevent.

**Not proposing:** a new numbered invariant (INV-9). Staleness enforces nothing — no write is accepted or rejected because of it ("surfaced, never auto-changed" already says so) — so it stays a glossary-line fact, not an invariant, consistent with how `02` already separates the two.

## Data flow, as planned

```
app/(app)/page.tsx  (RSC, force-dynamic)
  → activityQueries.listForHome()
      → activityRepo.list({ archived: false })   (existing, unchanged)
      → withResumeContext(...)                    (existing, unchanged — S4 D6)
      → filter to active | paused                 (new, D1)
      → active:  sort by resumeInstant desc, stale flag attached   (new, D3/D4/D7)
      → paused:  sort by name asc                                  (new, D6)
  → renders: active grid → Collapsible "Paused (n)" → two empty-state variants (D10)
```

`src/lib/staleness.ts` (new, pure, mirrors `relative-time.ts`):
```ts
export function resumeInstant(activity: ActivityWithResumeContext): Date
export function isStale(activity: ActivityWithResumeContext, now: Date): boolean
```

`ActivityCard` gains one prop: `stale?: boolean` → renders an outline `Badge` using the new `--stale` token when true.

## Implementation plan

**1. Read model & staleness helper** *(ticket 01)* — `src/lib/staleness.ts` + unit tests; `queries.ts` gains `listForHome()` + unit tests via the existing fakes. No UI.

**2. Revalidation map additions** *(ticket 02)* — seven one-line additions of `revalidatePath('/')` across `actions.ts` (D9). Mechanical, isolated diff.

**3. Card stale treatment** *(ticket 03)* — `--stale` CSS variable (both themes) in `globals.css`; `ActivityCard`'s `stale?: boolean` prop and Badge.

**4. Home page composition** *(ticket 04)* — install `shadcn/ui`'s `collapsible` (`shadcn@2`, per the version-pin memory); rewrite `app/(app)/page.tsx`: active grid, paused `Collapsible`, both empty-state variants, `force-dynamic`. Seed backdate (D11) lands here too, since it's what makes the stale treatment visible on a fresh `db:reset`.

**5. E2E, docs, verification** *(ticket 05)*.

## Documentation changes

- **`02`** — the Stale glossary amendment above (stop rule, propose-and-wait — **not yet written**).
- **`08`** gains: the card's `stale` prop and the `--stale` token (D5); the collapsed-secondary-section pattern — `shadcn` `Collapsible`, default-closed, count in the trigger label (D6). *(Conventions doc — free to gain detail, no approval needed.)*
- **`07`** — S5 row status updates on landing; ACs are already accurate, no rewording needed.
- **`BUILD_STATUS.md`** — S5 row + an off-epic ledger line for the design review, then again for the merge.
- **No ADR** (D13). **`04`, `05`, `06b` unchanged** — no new layer, no new envelope shape, no new aggregate-scoping question.

## Out of scope (guardrails)

Today-plan / Today section in any form (S6 owns it — the epic text is explicit that it stays hidden until S6 lands, not stubbed) · stats or history visualizations · sorting the paused section by recency · a third "Done" section on Home · checkpoint or activity domain-rule changes of any kind · pagination · markdown rendering · auth/middleware changes · e2e in CI.
