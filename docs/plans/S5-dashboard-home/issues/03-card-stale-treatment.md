# 03 — Card stale treatment

**Status:** ready-for-agent · **Blocked by:** the `02` amendment (D5) approved (same dependency as ticket 01 — this is the other consumer of the pinned threshold)

**What to build:** The visual half of AC-3. `ActivityCard` gains one optional prop; nothing about its existing callers (`/activities`, `/archive`) changes behavior since neither passes it yet.

## `app/globals.css`

- [ ] New semantic token `--stale`, defined in both `:root` and `.dark`, alongside the existing `--category-*` block — a distinct hue from `--category-hobby` (amber) and `--destructive` (red), consistent in style (oklch, similar lightness/chroma range) with the tokens already there
- [ ] Register it in the `@theme inline` block as `--color-stale: var(--stale)`, same pattern as every other color token

## `src/components/activity-card.tsx`

- [ ] New optional prop `stale?: boolean` (default falsy — undefined and `false` behave identically, no designed distinction between them)
- [ ] When true, render a small outline `Badge` reading "Stale" next to the existing category/status row, using the new token (`text-stale`/`border-stale` or equivalent utility from the token — no raw Tailwind palette color, per `08`)
- [ ] `/activities` and `/archive` remain unchanged — they don't pass `stale`, so nothing renders differently there. Confirm this by inspection; both pages' code is out of scope for this ticket's diff

## Done when

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` green
- [ ] Manual check in both themes (light and dark, `next-themes` toggle): the badge is legible and visually distinct from the hobby category dot and from any destructive/error styling elsewhere on the page
