# S3 · Activity lifecycle — transitions, archive, delete

**Status:** design review complete, plan drafted, tickets published · **Branch:** `feature/S3-activity-lifecycle` (off `dev`) · **Date:** 2026-07-29
**Anchors:** `02` (state machine, INV-4/6/7/8 — **unchanged by this story**) · `04` (layer rules, component location) · `05` (envelope, revalidation) · `06a` (P1–P10) · `06b` §7 (seam, unit depth) · `08` (dialogs, destructive confirmation — gains two conventions here) · epic map S3.
**Tickets:** [`issues/`](./issues/) — five slices in dependency order, split across two phases.

## What this story really is

S2 built every layer and used them for create/edit/list. S3 adds **no new layer and no new column** — the `status`, `status_changed_at` and `archived_at` columns all shipped in S2's `0000_cloudy_skrulls.sql` and have sat unused. This story is pure behaviour: the rules that govern those three columns, and the screens that expose them.

That is the payoff of the S2 design review. Moving `archived` from a status value to an orthogonal flag, and adding INV-7/INV-8, were done while the table was empty. Doing that work now would mean a migration against production rows and an unrecoverable backfill. **`02` and `04` therefore need no amendment for S3** — the modelling is already correct, and this story only implements it.

The consequence for risk: **no DDL, no seed change, no production-data stop rule.** The only stop rule in play is the final merge to `dev`.

## Acceptance criteria *(from the epic map)*

1. Every legal transition is available in the UI; illegal ones are rejected by the service (unit-tested per the state-machine table) and absent from the UI.
2. Archive removes the activity from active views and the Archive page restores it; the round trip leaves `status` and history untouched (INV-4) — a `done` activity archived and unarchived is **still `done`**.
3. An archived activity is frozen: edits and transitions are service-rejected with `CONFLICT` and absent from the UI (INV-7).
4. Hard delete is rejected unless the activity is archived (INV-8), requires typed confirmation, and is offered only from the Archive page.
5. The grouped list shows active/paused/done sections, name A–Z within each, and group membership updates immediately after a transition.
6. Happy-path e2e: create → pause → resume → complete → archive → unarchive (still `done`).

## Decisions resolved at design review (2026-07-29)

| # | Decision | Resolution |
|---|----------|------------|
| D1 | Repo seam for lifecycle writes | **Intent-named mutators**, not a widened patch. `setStatus(id, status, at)`, `setArchivedAt(id, at\|null)`, `delete(id)`. `ActivityPatch` stays `{name, category, link}`, so the edit path **cannot** reach `status` — S2's AC-2 ("the edit form exposes no status control") becomes structurally true rather than merely true today. Writing `status` without moving `statusChangedAt` is made unrepresentable at the interface, not guarded by discipline. Cost: two extra fake methods. |
| D2 | Transition API shape | **One trigger-parameterised method**, `transition(id, trigger)`, driven by a table. Rejected: four named methods (four near-identical wrappers around the same table) and a target-state `setStatus(id, 'paused')` (target `active` is reachable by both `resume` and `reopen`, so keying on target discards the trigger vocabulary `02` defines). The table is the single definition; the **UI reads the same table**, so AC-1's "illegal ones absent from the UI" is satisfied by construction rather than by a hand-maintained list that can drift. |
| D3 | Clock | **No injected clock.** The service calls `new Date()`; `06b` permits exactly one seam and S6 owns clock injection where date boundaries actually matter. Unit tests assert `statusChangedAt` **moved**, never that it equals a fixed instant. |
| D4 | Activities page grouping | **Three labelled sections** (Active / Paused / Done), each keeping S2's responsive card grid, name A–Z within each, **empty sections omitted entirely**. Stays a pure server component with no client state. AC-5 supersedes S2's AC-1 ordering — not a regression: S2 shipped flat because `active` was the only reachable status. Rejected: tabs (hides two-thirds of what's in flight, against the product's premise) and collapsing `Done` by default (speculative; archive is the intended disposal route, and S7 can add it on evidence). |
| D5 | The activity card | **Unchanged.** Its status text is mildly redundant under a section heading of the same word, but it is **load-bearing on the Archive page** — it is how a user and the e2e assertion see that an archived `done` activity is still `done` (AC-2). Making it conditional would add a context-dependence prop to the app's core molecule, which S5 reuses under different grouping. |
| D6 | Archive page | **Flat grid, name A–Z**, at `/archive`, via a named `listArchived()` service method (consistent with D1). Rejected: grouping by status (the active/paused/done distinction is operationally meaningless once filed, and triples the chrome on a page that usually holds three items) and `archivedAt desc` (optimises "undo what I just filed", which the **Undo action on the archive toast** solves better and permanently). |
| D7 | Hard delete confirmation | **Type the activity's name**, compared trimmed + case-insensitive, confirm disabled until it matches, in a shadcn **`alert-dialog`** (focus-trapped, no dismiss-on-outside-click). Rejected: typing `DELETE` — it proves intent but not *target*, and the archive gate already covers accidental intent; the realistic failure is deleting the wrong row from a list of similar names. Three gates (archive → separate page → typed name) is justified because delete cascades checkpoints, the product's core value, with no undo and no backup until E5. |
| D8 | Refused transitions | **Strict per `02`** (all self-transitions illegal), surfaced as a toast — **and revalidation runs on failure too**, via `try { … } finally { revalidatePath(…) }`. A `CONFLICT` on a transition *is* the signal that the client's view is stale, so the one case that most needs a refresh is the case S2's success-only revalidation would have skipped. Rejected: idempotent no-ops (would require amending `02` and make the service report success for work it didn't do, hiding genuine multi-tab divergence). |
| D9 | Toast copy by error code | **`CONFLICT`** echoes the server message verbatim — these are human-authored and specific (*"Cannot pause a paused activity"*, *"Cannot change an archived activity"*). **`NOT_FOUND`** does **not** echo: `notFound()` renders `Activity "0198f2c1-…" not found`, which is a fine log line and hostile toast copy, so the client maps the code to *"That activity no longer exists."* **`INTERNAL`** keeps the generic copy. General rule: `CONFLICT` describes a domain state the user should understand; the others describe conditions that help the developer. **Recorded in `08`.** |
| D10 | Pending feedback | **`useTransition`** inside the already-`'use client'` dropdown menu: spinner replaces `⋮`, menu disabled while in flight. Rejected: `useOptimistic` — optimistic *re-grouping* requires lifting the whole grouped list into a client component holding the activity array as state, inverting S2's server-first composition and `04`'s layer rules for a perceived-latency win. Blast radius decided it: one already-client component vs. re-architecting the page. Parked in the epic map's Ideas tier. |
| D11 | Story size | **One story, two phases.** The surface is roughly 2× S2's, and `CLAUDE.md` sets WIP limit one per context window. Rejected: splitting into two stories — the ACs interlock (AC-2's round trip is only meaningful because transitions leave a `done` status behind), both halves share one service, one fake and one test file, and this would be the epic's *second* renumbering. Instead the build has a hard mid-point where phase 1 is green and committed. |
| D12 | Unit-test construction | **Full 12-cell matrix** (5 legal / 7 illegal) with expectations **hand-written longhand in the test**, deliberately duplicating `02`'s table. Rejected: generating the matrix from the production `TRANSITION_TABLE` — that is a tautology which passes for *any* table including a wrong one; it tests that the service reads a constant, not that the constant is right. |

## The state machine, as implemented

Lives in `src/features/activities/types.ts` — **not** in `service.ts` and **not** in `drizzle/schema.ts`. The UI needs `legalTransitions()` and the UI is a client component; `types.ts` is already the file the client imports (it carries the Zod schemas) and it imports Drizzle **type-only**, so nothing runtime crosses the boundary. Putting the table in the schema file would drag `drizzle-orm` into the client bundle — the same reasoning as S2's D10.

```
pause     active           → paused
resume    paused           → active
complete  active | paused  → done
reopen    done             → active
```

**5 legal cells of 12.** The 7 illegal: `active`+resume, `active`+reopen, `paused`+pause, `paused`+reopen, `done`+pause, `done`+resume, `done`+complete. Plus, per INV-7, **all four triggers are illegal while `archivedAt` is set**, checked before the table is consulted.

Archiving is **not** in this table and never touches `status` (`02`). Archiving an already-archived activity, or unarchiving a live one, is a `CONFLICT`.

## Implementation plan

### Phase 1 — the machine and the grouped list *(tickets 01–02)*

**1. Dependencies.** One shadcn addition via **`shadcn@2`** (pinned — `@latest` is v4 and replaced the new-york/zinc/Radix model `08` is written against): `alert-dialog`. Nothing else.

**2. Types + repo + service + unit matrix** *(ticket 01)* — `ACTIVITY_TRANSITIONS` tuple, `TRANSITION_TABLE`, `legalTransitions(status)`; the three new repo methods and their fake counterparts; `transition()` on the service; the 12-cell matrix.

**3. Transitions in the UI** *(ticket 02)* — `transitionActivity` action, menu items rendered from `legalTransitions()`, `useTransition` pending state, toast policy, and the three-section Activities page.

**Checkpoint:** typecheck + lint + unit green, committed. This is the context-window seam (D11).

### Phase 2 — filing and disposal *(tickets 03–05)*

**4. Archive / unarchive** *(ticket 03)* — service methods, actions revalidating **both** `/activities` and `/archive` (the item moves between them), row menu item, and the archive toast's **Undo** action.

**5. Archive page + hard delete** *(ticket 04)* — `/archive` route, sidebar + bottom-bar nav item, the archive row menu (Unarchive + Delete **only** — no Edit, per INV-7/AC-3), and the typed-confirmation `alert-dialog`.

**6. Integration, e2e, docs, verification** *(ticket 05)*.

### Revalidation map

| Action | Revalidates | Why |
|---|---|---|
| `transitionActivity` | `/activities` | Transitions are impossible on archived activities (INV-7), so `/archive` cannot be affected |
| `archiveActivity` / `unarchiveActivity` | `/activities` **and** `/archive` | The activity moves between the two pages |
| `deleteActivity` | `/archive` | The row only ever exists there |

All four use `try { … } finally { revalidatePath(…) }` per D8.

## Risks / notes

- **The fake is test infrastructure that must itself be right.** The thick unit tier runs against `fakeActivityRepo`; if its `setStatus` forgets to move `statusChangedAt`, every unit test passes while production is wrong. The thin integration tier exists precisely to catch fake/repo divergence — ticket 05 extends `repo.int.test.ts` for the three new methods rather than adding a file (`06b`: integration stays thin).
- **`revalidatePath` inside `finally`** must be verified to behave when the handler throws. It marks a cache tag and does not depend on a response, so it should be safe — but confirm it in practice rather than by argument, since the whole self-healing behaviour of D8 rests on it.
- **The seed already covers every S3 surface** — 3 active, 1 paused, 2 done, one of those (`Chess opening study`) archived. A fresh `db:reset` renders all three sections *and* a populated Archive page with no seed change. That archived-`done` row is a ready-made AC-2 fixture.
- **The e2e spec must not assert on counts or positions.** `fullyParallel: true` means specs share one database (S2's note still applies). Scope every assertion to a unique activity name.
- **Delete's confirmation copy must not promise cascades yet.** Checkpoints don't exist until S4; AC-4 explicitly scopes this ticket to the gate and the confirmation. S4 amends the copy when it adds the foreign key.
- **`08` deviation carried forward from S2:** dialogs render as `Dialog` at every breakpoint rather than sheet-on-mobile. Still deferred to S7's responsive audit; the new `alert-dialog` follows the same deviation deliberately, not by omission.

## Documentation changes

- **`08`** gains two conventions (added detail to a conventions doc — permitted freely, no stop rule): *destructive confirmation* (alert-dialog + typed entity name, trimmed/case-insensitive, confirm disabled until match) and *toast copy by error code* (D9).
- **`06b`** gains one line on the existing **Seam** entry: invariant-bearing fields get intent-named repo mutators; generic patches carry only free-form fields (D1). This is where S4's checkpoint repo will look for it.
- **`07`** gains one *Ideas — unsorted* line: optimistic transitions (D10).
- **`02`, `04`, `05` unchanged.** No ADR: D1 is the only candidate, and it fails the "hard to reverse" bar — it is a refactor inside one module boundary, not a data or infrastructure commitment.
- **`BUILD_STATUS.md`** S3 row on landing.

## Out of scope (guardrails)

Checkpoints and any checkpoint cascade · dashboard content · today-plan · activity detail page · new fields on `Activity` · any change to the create/edit form beyond menu items · optimistic UI · collapsible sections · e2e in CI · sheet-on-mobile · auth or middleware changes · any migration whatsoever.
