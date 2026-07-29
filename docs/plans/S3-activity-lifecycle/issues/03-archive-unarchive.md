# 03 — Archive / unarchive

**Status:** ready-for-agent · **Phase 2**

**What to build:** The filing verb, wired end to end. The Archive *page* is ticket 04 — this ticket makes archiving work from the Activities page and gives it a one-click undo.

**Blocked by:** 01 (service methods), 02 (menu + toast pattern to copy).

- [ ] `archiveActivity` / `unarchiveActivity` actions, `withAction`-wrapped, input `{ id }`
- [ ] Both revalidate **`/activities` and `/archive`** in a `finally` — the activity moves between the two pages, so refreshing one leaves the other stale
- [ ] **Archive** appears in the Activities row menu for **every status** — archiving is legal from any status (`02`) and never touches `status` (INV-4)
- [ ] Separate it from the transition items with a `DropdownMenuSeparator`; it is a different kind of verb, not a fifth transition
- [ ] Archive's success toast carries an **Undo action** calling `unarchiveActivity` (D6). This is what makes `archivedAt desc` ordering unnecessary on the Archive page — and it is the reason archive can be the universal "get it off my screen" gesture without hesitation
- [ ] Reuse ticket 02's `useTransition` pending pattern and the D9 toast policy verbatim — no second pattern
- [ ] No Unarchive item here (nothing archived is on this page); it lives in ticket 04's archive row menu
