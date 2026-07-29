# 02 · Domain Model  `[PRODUCTION DEPTH]`

*Amended 2026-07-28 (S2 design review): `archived` became an orthogonal flag rather than a status, `link` widened from URL to free text, and two invariants (INV-7, INV-8) were added. Rationale in the S2 plan's decision table.*
*Amended 2026-07-29 (S4 design review): Checkpoint is append-only with no edit path at all; INV-7 extended to cover checkpoint deletion, not just appends; the aggregate's "one transaction" claim replaced with the actual read-then-write, single-writer wording. Rationale in the S4 plan's decision table (D2, D4, D21).*
*Amended 2026-07-29 (S5 design review): the Stale glossary term's "is old" pinned to a concrete threshold (7+ days / 168h from the last checkpoint or creation, measured as an instant). Rationale in the S5 plan's decision table (D4, D5).*

## Glossary (ubiquitous language)

- **Activity** — anything pursued across multiple sessions: a project, a game, a hobby/practice, or a general undertaking. The unit being juggled. *Not* a task or a calendar event.
- **Checkpoint** — a timestamped capture made when stopping work on an activity: **note** ("where I am") and optional **next step** ("what's next"). Append-only.
- **Resume context** — an activity's latest checkpoint. Derived, never stored separately (INV-2).
- **Day plan** — the set of activities chosen for a given date, each with an optional **intent** (what you mean to do on it today).
- **Archived** — an activity filed out of view. A *filing action*, not a lifecycle stage: filing never changes an activity's status, and unfiling restores it exactly as it was. Archived activities are frozen (INV-7).
- **Stale** — an active activity whose last checkpoint (or creation, if none) is **7+ days (168h)** old, measured as an instant — no timezone or calendar handling, the same convention as checkpoint timestamps; surfaced, never auto-changed.
- **Morning briefing** — the home screen: today's plan + active activities with resume context. A view, not an entity.

## High-level flow (the journey — one actor: the Owner)

1. **Brief (morning):** open dashboard → see today's plan, active activities, resume context on each → start working (outside the app).
2. **Capture (on stopping):** open the activity (or its card) → write one checkpoint: where I am, optionally what's next → close. Under 30 seconds. This is the only mandatory habit.
3. **Plan (morning or evening, optional):** pick activities for today, add intents; yesterday's unfinished entries are offered for carry-over or dropping.
4. **Groom (occasional):** add new activities; pause, resume, complete, archive; browse an activity's checkpoint history.

The state machines below derive from this flow.

## Entities

- **Activity** — `id`, `name`, `category` (`project | game | hobby | other`), `status` (`active | paused | done`), `link` (optional — a pointer to where the activity lives: URL, file path, or app URI; free text, since a save location is not a URL), `createdAt`, `statusChangedAt`, `archivedAt` (nullable — set when filed). *Purpose: the thing being juggled.* `statusChangedAt` is set at creation and moved **only** by the four lifecycle transitions, so on a `done` activity it is the completion moment. There is deliberately no `updatedAt`: nothing in the product reads one, and staleness derives from checkpoints.
- **Checkpoint** — `id`, `activityId`, `note` (required, free text), `nextStep` (optional), `createdAt`. *Purpose: the resume context.* **Append-only**: a checkpoint is inserted and may be deleted, but never rewritten, reordered or backdated — there is no edit path at all.
- **DayPlanEntry** — `id`, `date` (calendar date, owner's timezone), `activityId`, `intent` (optional), `state` (`planned | done | skipped`), `sortOrder`, `createdAt`. *Purpose: today's selection.*

## Aggregates

- **Activity** *(root)* → owns its **Checkpoints**. Strongly consistent within: status transitions and checkpoint appends validate against the live activity immediately before writing. With a single writer (ADR-002) this read-then-write needs no explicit transaction. Deleting an activity (explicit, confirmed) cascades its checkpoints and plan entries — enforced by the foreign key, not by service discipline.
- **DayPlan** *(root = a date)* → owns that date's **DayPlanEntries**. Strongly consistent within a date: the one-entry-per-activity rule (INV-5) is enforced at the day level. References activities by id; eventually consistent *across* aggregates is irrelevant here — one DB, one user, strong everywhere.

## Invariants

- **INV-1** — Every checkpoint belongs to exactly one activity and never outlives it.
- **INV-2** — Resume context = latest checkpoint by `createdAt`. Never duplicated into a second stored field (no drift, ever).
- **INV-3** — No read or write without the owner's authenticated session (except `/login`, `/api/health`).
- **INV-4** — Archive destroys nothing. Filing sets `archivedAt` and leaves `status` and all history untouched; unfiling clears `archivedAt` and restores the activity exactly as it was. Hard delete is a distinct, confirmed operation that cascades checkpoints and plan entries.
- **INV-5** — At most one DayPlanEntry per (date, activity).
- **INV-6** — Status transitions obey the state machine below; illegal transitions are rejected in the logic layer, not the UI.
- **INV-7** — An archived activity is **frozen**: edits, status transitions, checkpoint writes (appends and deletions) and day-plan entries are all rejected while `archivedAt` is set. Only unarchive and hard delete are legal on it.
- **INV-8** — Hard delete is **archive-gated**: an activity cannot be deleted unless `archivedAt` is set. Archive is the reversible default; deletion is a deliberate second step taken from the Archive view.
- **Idempotency note** — no payments, no webhooks, no at-least-once delivery anywhere in this system; the only retry surface is a double-submitted form, handled by INV-5's uniqueness and by checkpoint capture being append-only (a double-tap creates a duplicate checkpoint, which is visible and deletable — accepted, not a corruption risk).

## State machines

**Activity.status**

| From | To | Trigger |
|---|---|---|
| active | paused | pause |
| paused | active | resume |
| active, paused | done | complete |
| done | active | reopen |

Illegal (rejected): any transition not listed above — including `done → paused` and every self-transition — and *any* transition at all while the activity is archived (INV-7).

**Archiving is not a status transition.** `archive` sets `archivedAt`; `unarchive` clears it. Both are legal from any status, and neither touches `status` — which is what makes INV-4 literally true and keeps `statusChangedAt` pointing at the completion moment on a finished-then-filed activity. Archiving an already-archived activity, or unarchiving a live one, is rejected as a conflict.

**DayPlanEntry.state** — `planned → done` (mark done) · `planned → skipped` (skip) · `done | skipped → planned` (undo). No other transitions.
