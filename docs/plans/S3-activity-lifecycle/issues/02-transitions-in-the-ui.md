# 02 — Transitions in the UI + the grouped Activities page

**Status:** ready-for-agent · **Phase 1** · load the `frontend-design` skill first (CLAUDE.md)

**What to build:** The action, the row-menu items, and the three-section list. End of phase 1 — everything must be green and committed here.

**Blocked by:** 01.

## Action

- [ ] `transitionActivity` in `actions.ts`, `withAction`-wrapped, input `{ id, trigger }` with `trigger` a Zod enum over `ACTIVITY_TRANSITIONS`
- [ ] **`try { … } finally { revalidatePath('/activities') }` (D8)** — revalidation must run on the failure path too, because a `CONFLICT` here *means* the client's view is stale. Verify this actually behaves when the handler throws; the self-healing UX depends on it
- [ ] Only `/activities` — transitions are impossible on archived activities (INV-7), so `/archive` is unreachable from here

## Row menu

- [ ] Render transition items from **`legalTransitions(activity.status)`** (D2). Never hard-code the list — that is the drift AC-1 forbids
- [ ] `TRANSITION_LABEL` record in the component (Pause / Resume / Complete / Reopen), matching how `CATEGORY_LABEL` is already handled in `activity-card.tsx`
- [ ] `useTransition`: spinner replaces the `⋮` icon and the menu is disabled while in flight (D10). No `useOptimistic` — the card moves when the server says it moved
- [ ] Toast policy (D9), applied here and reused everywhere after: `CONFLICT` → echo `result.error.message` · `NOT_FOUND` → **"That activity no longer exists."** (never echo — the server message carries a raw UUID) · `INTERNAL` → existing generic copy · success → short confirmation
- [ ] Edit stays first in the menu; transitions follow

## The grouped Activities page (AC-5, D4)

- [ ] Three sections — **Active**, **Paused**, **Done** — each rendering S2's existing card grid, name A–Z within each
- [ ] **Omit empty sections entirely.** No empty headings
- [ ] Section headings per `08`: `text-lg font-medium`
- [ ] Stays a **server component**. Grouping is a `reduce` over the already-sorted `list()` result — no new service method, no client state
- [ ] The whole-page empty state (no activities at all) is unchanged from S2
- [ ] **Do not touch `activity-card.tsx`** (D5) — its status text is redundant here but load-bearing on the Archive page

## Phase 1 checkpoint

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` green, and committed. This is the deliberate context-window seam (D11) — stop here if context is running short
