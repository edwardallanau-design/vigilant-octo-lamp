# 00 · Requirements Brief

*Recorded from the requirements discussion (conversation, 2026-07-28). All areas converged; solo founder — no disagreement register needed.*

---

## 1. Problem & why-now

**Problem.** Edward juggles many parallel undertakings — software projects, games, general activities. Returning to any of them after days away, the context is gone: *where was I, what was I doing, what was next?* Today nothing captures that; re-finding context is slow enough that things stall or get dropped.
**Why now.** The juggling is the normal state, not a phase. Every week without a resumption tool costs re-discovery time on every context switch.
**Shape.** Leakage — time and momentum lost to forgotten context — plus drudgery (mentally reconstructing state).
**Resolution.** ✅ Agreed

## 2. Actors — *one-way door*

**Actors.** Exactly one: **the Owner** (Edward). Same person pays, uses, administers. No second role of any kind.
**Resolution.** ✅ Agreed

## 3. Core domain objects & the journey

**Core objects.** **Activity** (a project, game, or general pursuit — the unit being juggled) · **Checkpoint** (a "where I am / what's next" note captured when stopping) · **Day plan** (the activities chosen for today, with intent).
**The journey — the morning briefing is the product.** First thing in the morning, open the dashboard and see in one screen: *what's in flight* (active activities), *what I'll work on today* (the day plan), *where I am on each* (latest checkpoint). Work happens outside the app; when stopping, capture one cheap checkpoint. An activity's life: created → active (accreting checkpoints) ↔ paused → done, archivable at any point.
**Shape.** Accreting record (activities gain checkpoint history) + daily selection (plan today from the active set).
**Resolution.** ✅ Agreed

## 4. Invariants

1. A checkpoint always belongs to exactly one activity and never outlives it.
2. An activity's resume context **is** its latest checkpoint — derived, never stored in a second place that can drift.
3. Nothing is readable or writable without the owner's authenticated session.
4. Archiving destroys nothing; history survives. Hard delete is explicit, confirmed, and cascades.
5. A day plan holds at most one entry per activity per date.
6. Status changes follow the declared state machine; illegal transitions are rejected.

**Resolution.** ✅ Agreed

## 5. One-or-many / scale / tenancy — *the big one-way door*

**Scale.** One user, forever, by design. Tens of activities, a few checkpoints per day, thousands of rows per year. Trivial at every horizon.
**Tenancy.** Single-tenant, single-user. No tenancy machinery; isolation collapses to the authentication gate (→ Artifact 03, one-line ADR).
**Resolution.** ✅ Agreed

## 6. Constraints & non-goals

**Hard constraints.** Deployed web app reachable from any device (phone + desktop) · TypeScript full-stack (developer's declared preference) · hosting cost ≈ free tier · solo developer building with agents.
**Non-goals (v1).** No multi-user or sharing · no native mobile app (responsive web only) · no notifications/reminders · no time tracking or timers · no offline mode · no public API · no integrations (GitHub, calendars).
**Resolution.** ✅ Agreed

## Success / validation

Product mode — the bet is made; no kill criteria (see Artifact 01). The gate section of the playbook (§6) does not apply to this build.

## Handoff gate

| Area | Feeds | One-way door? | Resolution |
|------|-------|:---:|:---:|
| Problem & why-now | 01 | | ✅ |
| Actors | 01 + 02 + 04 | **yes** | ✅ |
| Domain objects & journey | 02 | | ✅ |
| Invariants | 02 | | ✅ |
| Tenancy / scale | 03 | **yes** | ✅ |
| Constraints & non-goals | 01 + 04 | | ✅ |

**Gate: PASSED** → Artifact 01.
