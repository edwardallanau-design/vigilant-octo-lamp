# 04 — The Archive page + archive-gated hard delete

**Status:** ready-for-agent · **Phase 2** · load the `frontend-design` skill first (CLAUDE.md)

**What to build:** The one screen where destruction is possible, and the confirmation pattern that guards it. Whatever ships here becomes `08`'s standing destructive convention, so it outlives this story.

**Blocked by:** 01 (`listArchived`, `delete`), 03 (unarchive action).

## Dependency

- [ ] `alert-dialog` via **`shadcn@2`** — *not* `@latest` (v4 replaced the new-york/zinc/Radix model `08` is written against). It is the semantic destructive primitive: focus-trapped, no dismiss-on-outside-click. Do not reuse `dialog`

## Page

- [ ] `app/(app)/archive/page.tsx`, server component, `export const dynamic = 'force-dynamic'` (same reasoning as `/activities` — live per-request data behind auth)
- [ ] `listArchived()`, rendered as a **flat** card grid, name A–Z (D6). No status sections
- [ ] `activity-card.tsx` unchanged — its status text is the proof surface for AC-2 here (D5)
- [ ] Designed empty state per `08`: "Nothing filed away" and **no CTA** — the only sensible CTA would be "go archive something"
- [ ] Add **Archive** to `NAV_ITEMS` in `app/(app)/layout.tsx` (both the sidebar and the mobile bottom bar read from it). `08` already specifies this nav item; S2 deferred it until the page existed

## Archive row menu

- [ ] **Unarchive** and **Delete** only. **No Edit** — archived activities are frozen (INV-7, AC-3), so the affordance must be absent, not merely rejected
- [ ] Delete styled `destructive`, below a separator

## Delete confirmation (AC-4, D7)

- [ ] `alert-dialog` containing a text input; the user types the **activity's name**
- [ ] Comparison **trimmed and case-insensitive** — this is a proof of target, not a spelling test
- [ ] The name is shown selectable in the dialog body; confirm button **disabled until it matches**
- [ ] Copy states that deletion is permanent. **It must not promise cascades** — checkpoints do not exist until S4, which amends this copy when it adds the foreign key
- [ ] `deleteActivity` action revalidates `/archive` in a `finally`
- [ ] Service still enforces INV-8 independently — the UI only ever offers delete here, but the gate is not a UI concern (`02`, `04`)
