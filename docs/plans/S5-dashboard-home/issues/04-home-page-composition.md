# 04 — Home page composition

**Status:** ready-for-agent · **Blocked by:** tickets 01, 02, 03 (needs `listForHome()`, the `/` revalidation set, and the card's `stale` prop all in place)

**What to build:** Replace the `app/(app)/page.tsx` placeholder with the actual morning briefing — the screen the whole product exists for (`01`).

## Install the new primitive

- [ ] `pnpm dlx shadcn@2 add collapsible` — **pin the major version**, not `@latest` (standing project convention, matches `08`'s new-york/zinc/Radix spec)

## `app/(app)/page.tsx`

- [ ] `export const dynamic = 'force-dynamic'` — same reason as `/activities` and `/activities/[id]`: live, per-request, authenticated data, must never be prerendered at build time
- [ ] `const { active, paused } = await activityQueries.listForHome()`
- [ ] **Active grid**: same card composition as `/activities` (D2) — `href`, `ActivityDropdownMenu` as `actions`, `CheckpointFormDialog` as `quickAction`, plus `stale={homeActivity.stale}` (ticket 03's new prop). Reuse the existing grid layout/classes from `/activities` rather than inventing a new one
- [ ] **Paused section**: a `Collapsible` (installed above), default-**closed**, trigger text `` `Paused (${paused.length})` ``; renders **only when `paused.length > 0`** (mirrors the existing `/activities` empty-section omission). Cards inside use the same composition as the active grid, minus the `stale` prop (paused activities are never flagged stale — D4/D7)
- [ ] **Empty state, variant A** — `active.length === 0 && paused.length === 0` **and** no activities exist at all: AC-4's CTA, "Add your first activity" opening `ActivityFormDialog`. Match `/activities`' existing empty-state copy/pattern for consistency
- [ ] **Empty state, variant B** — `active.length === 0 && paused.length === 0` but activities **do** exist (all `done`): softer copy ("Nothing active right now"), a secondary link/button to `/activities` — **no** activity-creation CTA (D10)
- [ ] **No Today section, no placeholder, no stub for it.** The epic text is explicit: hidden until S6 lands, not scaffolded. Do not add a heading, a comment, or an empty `<div>` marking where it will go — that's exactly the kind of "half-finished implementation" the standing engineering guardrails rule out

## Seed data (D11)

- [ ] `scripts/db-seed.ts` — activity `01900000-0000-7000-8000-000000000004` ("Learn conversational Japanese") gains `createdAt: daysAgo(10)` in `SEED_ACTIVITIES`. Comment why, one line, mirroring the existing comment above `SEED_CHECKPOINTS` (D19 in S4's plan set this precedent)
- [ ] Confirm after `pnpm db:reset`: this activity is the only one showing the stale badge; the other active/paused seeded activities (checkpoints at 90 minutes and 2 days ago) are not flagged

## Done when

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` green
- [ ] Manual, against a fresh `db:reset`: `/` shows the active cards sorted most-recent-first, the stale badge on exactly the backdated seed activity, a collapsed "Paused (n)" section that expands on click, and a checkpoint captured from a Home card updates that card without a manual refresh
- [ ] Manual, phone width (375px): the active section plus a couple of cards fits without feeling cramped, per `08`'s density rule — flag in the PR/handoff notes if it doesn't and needs a follow-up, don't silently rework the grid columns beyond what `/activities` already does
