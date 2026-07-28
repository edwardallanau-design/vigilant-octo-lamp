# 04 — Activities screen: the card, the form dialog, the list

**Status:** ready-for-agent

**What to build:** The first real screen. `08` designates the activity card as "the app's core molecule, one component everywhere it appears" — build **that** component now, with the checkpoint region simply absent until S4, rather than a throwaway row that S5 would have to reconcile (D16).

**Load the `frontend-design` skill before starting** (CLAUDE.md rule for UI stories), and read the existing components in `src/components/` before creating new ones (`08`).

Add shadcn components with **`shadcn@2`**, never `@latest` — v4 replaced the new-york/zinc/Radix model `08` is written against. Needed: `dialog`, `dropdown-menu`, `form`, `select`, `badge`.

**Blocked by:** 03 — the page calls the service and the form shares its Zod schema.

- [ ] The four category colours are defined **once** as CSS variables in `globals.css` (project=violet, game=emerald, hobby=amber, other=slate) — never a raw hex in a component (08)
- [ ] `src/components/activity-card.tsx`: name, category badge, status, link. **All React components live under `src/components/`; `src/features/*` stays server-side only** (04, as clarified)
- [ ] The link renders as an anchor **only** when it parses as http(s); anything else renders as plain selectable text — this is what makes free-text links safe (D4)
- [ ] `src/components/activities/activity-form-dialog.tsx`: one dialog serving both create and edit, RHF + `zodResolver` on the feature's schema, submit disabled + spinner while pending, server `fieldErrors` mapped back onto fields, success closes and toasts (08). Category defaults to `project`
- [ ] **The edit form exposes no status control** (AC-2) — lifecycle moves only through named transitions, or the form silently bypasses INV-6
- [ ] `app/(app)/activities/page.tsx`: an RSC calling the service directly (never the repo, never an inline query), rendering cards ordered name A–Z
- [ ] A designed empty state with an "add your first activity" CTA (08 — every list has one)
- [ ] Row menu is a `DropdownMenu` containing **Edit** only, built now because S3 adds six more items to it
- [ ] `app/(app)/layout.tsx` gains the **Activities** nav item — and *only* that one; Archive's link waits until S3 gives it a page
