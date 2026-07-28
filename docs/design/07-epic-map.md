# 07 · Epic Map  *(the living backlog — maintained forever)*

## Committed — Epic E1: v1 "Resumable Daily Organizer"

*The morning briefing + the one-checkpoint habit, end to end, deployed. Stories below are agent-ready (anchor · slice · ACs · boundary). Sequence: S1 → S2 → S3 → S4 → S5 → S6.*

---

### S1 · Walking skeleton — deployed, authenticated shell
**Context anchor.** Epic E1 · foundation · follow `04-architecture.md` (layout, ADR-003/004/005), `06b` (stack, auth placement).
**Vertical slice.** Repo scaffold (Next.js 15, TS, Tailwind v4, shadcn/ui, Drizzle, docker-compose Postgres, `db:reset`) → Auth.js Credentials login with owner passphrase (JWT session, no auth tables, failed-attempt delay — ADR-008) → middleware gate → app shell (sidebar nav, empty dashboard) → `/api/health` → deployed to Vercel + Neon with migrations applied.
**ACs.**
1. Unauthenticated visit to any page redirects to `/login`; `/api/health` returns 200 publicly.
2. Correct passphrase lands on the dashboard shell with a persistent session; wrong passphrase shows a clear error after a short delay, and never reveals timing differences.
3. Production URL serves the authenticated shell; the migration pipeline is wired against Neon (zero migrations exist until S2 — the step must run, applying nothing).
4. `pnpm db:reset` gives a fresh migrated local DB (seeding becomes meaningful in S2); `pnpm test` and `pnpm e2e` run green (one smoke e2e: login → shell).
**Scope boundary.** No database tables at all (ADR-008: no auth tables; domain tables start in S2). No dashboard content. No UI beyond shell + login.

### S2 · Activity management
**Context anchor.** E1 · `activities` feature · follow `02` (entity, INV-4/6, state machine), `06b` §7 seam pattern, `08` (card, forms, dialogs).
**Vertical slice.** Activity CRUD end to end: create (name, category, link) → list (Activities page, grouped active/paused/done) → edit → status transitions (pause/resume/complete/reopen/archive/unarchive) → Archive page → confirmed hard delete.
**ACs.**
1. Created activity appears in the list as `active` with its category badge.
2. Every legal transition available in the UI; illegal ones rejected by the service (unit-tested per state-machine table) and absent from the UI.
3. Archive removes it from active views, Archive page restores it; history intact (INV-4).
4. Hard delete requires typed confirmation and cascades.
5. Happy-path e2e: create → pause → resume → complete → archive.
**Scope boundary.** No checkpoints, no dashboard, no today-plan. Don't touch S1's auth/shell beyond adding nav links.

### S3 · Checkpoints — the resume context
**Context anchor.** E1 · `checkpoints` feature · follow `02` (INV-1/2, append-only), `05` (envelope, revalidation), `08` (quick-checkpoint dialog).
**Vertical slice.** Capture a checkpoint (note + optional next step) from an activity → activity detail page shows latest checkpoint prominently + full history (newest first) → activity list rows show latest checkpoint summary + relative time.
**ACs.**
1. Checkpoint saved from the activity in ≤ 2 interactions from the Activities page; visible immediately (revalidation).
2. Latest checkpoint (and its next step) is what renders everywhere resume context appears — verified derived, not stored (INV-2).
3. History is append-only in the UI: no reorder, no backdate; delete allowed with confirm.
4. A checkpoint on archived activities is impossible (service-rejected, UI-absent).
5. Happy-path e2e: add checkpoint → see it on detail + list.
**Scope boundary.** No dashboard composition, no today-plan. No edits to the activity state machine.

### S4 · Dashboard home — the morning briefing
**Context anchor.** E1 · `dashboard` composition · follow `01` (the anti-abandonment constraint), `08` (activity card, one-phone-screen density).
**Vertical slice.** The home screen: **Today section** (placeholder if S5 not yet landed: hidden) → **active activities** as cards sorted stalest-relevant (recently-touched first, stale flagged), each with resume context and quick-checkpoint → paused section collapsed below → designed empty state for first run.
**ACs.**
1. Opening `/` answers *what's in flight* and *where am I on each* with zero clicks: every active card shows latest note + next step + relative time.
2. Quick-checkpoint from a card completes in one dialog without leaving home.
3. Activities untouched for 7+ days show a stale treatment (visual only — no status change, INV-6 untouched).
4. First-run empty state offers "add your first activity" CTA.
5. Happy-path e2e: seeded activities render; quick checkpoint updates the card.
**Scope boundary.** No today-plan logic (S5). No stats. Composition only — no new domain rules.

### S5 · Today plan — the organizer
**Context anchor.** E1 · `dayplan` feature · follow `02` (DayPlanEntry, INV-5, date-not-instant), `05` (timezone convention).
**Vertical slice.** Plan today: add activities to today's plan with optional intent (from home or Today page) → reorder → mark done/skip/undo → **Today section on home** shows the plan above the activity cards → yesterday's unfinished entries offered once for carry-over or dismissal.
**ACs.**
1. Adding an activity twice to the same day is impossible (INV-5 service-tested; UI prevents).
2. Done/skip/undo transitions per the state machine; done entries stay visible (struck) until the day ends.
3. Home's Today section shows plan entries with intents; empty plan → gentle "plan today?" prompt, never a blocker.
4. On first open of a new day with unfinished yesterday-entries: one carry-over prompt (carry all / pick / dismiss); dismissing is final for that day.
5. Date boundaries follow the owner's timezone (`YYYY-MM-DD`, no UTC drift) — unit-tested around midnight cases.
6. Happy-path e2e: plan two activities → complete one → next-day carry-over offered for the other. *(Time control via injected clock in the service — no real-time waits.)*
**Scope boundary.** No recurring plans, no scheduling/times, no notifications. Home layout may only gain the Today section.

### S6 · Polish pass — v1 ships
**Context anchor.** E1 · cross-cutting UI · follow `08` strictly; audit every screen against it.
**Vertical slice.** Responsive audit (phone-first briefing) → loading skeletons + empty states everywhere → error toasts wired → keyboard: `n` = quick checkpoint, `/` = jump to activity → favicon/meta/title → light theme pass.
**ACs.**
1. Every route presentable at 375px and 1440px; briefing fits one phone screen per `08`.
2. No route lacks skeleton, empty, and error handling (manual audit checklist in the story plan).
3. Both themes pass a visual check; toggle persists.
4. Shortcuts work and are discoverable (tooltip/help hint).
**Scope boundary.** No new features or domain changes. UI/UX only.

---

## Backlog epics *(placeholders — named, not elaborated)*
- **E2 · History & insights** — activity timeline, weekly review view, streaks/consistency signals.
- **E3 · Search & tags** — free tagging across activities, quick-jump search.
- **E4 · Reminders** — "X is going stale" nudges (email/PWA push).
- **E5 · Data export & backup** — JSON/Markdown export, scheduled dump.
- **E6 · Mobile ergonomics / PWA** — installable, offline-tolerant reads.
- **E7 · Session timer** — optional start/stop timing feeding history (only if E2 proves wanted).
- **E8 · Custom categories** — user-defined categories replacing the fixed enum.
- **E9 · Agent/editor integration (MCP)** — the dashboard serves MCP over HTTP (`/api/mcp`, bearer-token auth) exposing `add_checkpoint` / `list_activities` / `plan_today`, registered user-scope in Claude Code so checkpoints can be captured — or agent-drafted from session context — without leaving the editor. *Elaborating this epic fires ADR-007's invalidating condition (an external consumer now exists) → amend ADR-007 and extend `05` with the token-auth route-handler conventions before slicing stories. Depends on S2 + S3.*

## Ideas — unsorted *(capture freely; promote or delete later)*
- Markdown rendering in checkpoint notes.
- "Focus mode": full-screen single activity with its history and next step.
- Per-activity links list (repo, docs, save files) beyond the single `link` field.
- Auto-suggest today's plan from staleness + recent momentum.
- Claude Code Stop-hook / skill that offers an auto-drafted checkpoint at the end of a coding session (builds on E9).

## Sequence / dependencies
S1 → S2 → S3 → S4 → S5 → S6 (strict; each builds on the previous). Backlog epics all depend on E1; E7 depends on E2; E9 depends on S2+S3 and is the leading candidate for first post-v1 epic (it directly serves the anti-abandonment constraint in `01`).
