# 04 — Capture from the list: the card's quick-checkpoint and resume context

**Status:** ready-for-agent · **Phase 2**

**What to build:** The interaction the whole product exists for (`01`). AC-1's "≤ 2 interactions" is arithmetic, not a preference — this ticket is what makes it true.

**Blocked by:** ticket 03 (both dialogs and the relative-time helper come from there).

## `ActivityCard` — the core molecule completed (`08`)

The card gains three things and stays a **server component** with no conditional context-awareness (S3 D5 held that line; D10/D11/D12 keep it):

- [ ] `href?: string` — when present, **the title** renders as a `Link`. **Not the whole card** (D10): the card already holds a dropdown trigger and now a checkpoint button, and wrapping interactive controls in an anchor is invalid HTML and breaks keyboard semantics
- [ ] `quickAction?: React.ReactNode` — a slot rendered in a card footer, mirroring the existing `actions` slot. The Archive page passes nothing, so AC-4's "UI-absent on archived" is **structural**, needing no conditional inside the card (D11)
- [ ] `latestCheckpoint: Checkpoint | null` — **required**, with a designed "No checkpoint yet" state (D12). Do **not** make it optional with `undefined` meaning "hide the block": that subtlety in the app's most-reused component is exactly what S3 D5 refused
- [ ] The resume-context block: note (clamped to ~2 lines), `Next: …` when present, relative time in a `<time>` element. Secondary type per `08` (`text-sm text-muted-foreground`, timestamps `text-xs`)
- [ ] **No stale treatment.** The 7-day visual emphasis is S5's AC-3

## Activities page — `app/(app)/activities/page.tsx`

- [ ] Switch the read to `activityQueries.listWithResumeContext()`
- [ ] Pass `href={`/activities/${activity.id}`}` and a `quickAction` — a `CheckpointFormDialog` whose trigger is a labelled button on the card ("Checkpoint", with an icon)
- [ ] **Count the interactions**: button → dialog (1), submit (2). If the affordance ends up inside the row menu, AC-1 is failed by construction
- [ ] Grouping (Active / Paused / Done), name A–Z within each, empty sections omitted — **unchanged from S3 D4**. No re-sorting by recency; that is S5

## Archive page — `app/(app)/archive/page.tsx`

- [ ] Switch to `activityQueries.listArchivedWithResumeContext()` and pass `latestCheckpoint`
- [ ] Pass `href` — the archived detail page is read-only but reachable (D9)
- [ ] Pass **no** `quickAction` (AC-4)

## The S3 promissory note (D17)

- [ ] `delete-activity-dialog.tsx` copy becomes: *"This permanently deletes the activity and all of its checkpoints. This cannot be undone."* S3's plan explicitly deferred this to S4 — the FK now exists, so the warning is finally true
- [ ] **No checkpoint count in the copy** — it would mean loading checkpoint data on a page whose whole purpose is that these things are out of sight (parked in `07` Ideas)

## Done when

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` green
- [ ] Manually against a fresh `db:reset`: the seeded activity with no checkpoints shows the empty state; the others show note + next step + relative time; a checkpoint captured from a card appears on that card without a manual refresh; the Archive page shows resume context but no Checkpoint button
