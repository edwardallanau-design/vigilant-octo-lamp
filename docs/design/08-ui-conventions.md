# 08 · UI Conventions

## Framework & component library
Next.js 15 · Tailwind CSS v4 · **shadcn/ui** (new-york style) · lucide-react icons · sonner (toasts) · next-themes. Fonts: Geist Sans / Geist Mono. **Build with this kit; read existing components in `src/components/` before creating new ones.**

## Design tokens
- **Colour** — shadcn semantic CSS variables only (`background`, `card`, `muted`, `primary`, `destructive`, `border`…). Base neutrals: zinc. Accent (`primary`): **violet**. Never a raw hex in a component; new semantic needs become new CSS variables in `globals.css`.
- **Theme** — dark-first (default dark; light supported via next-themes; both must stay presentable).
- **Category colour** — each activity category has one muted accent (project=violet, game=emerald, hobby=amber, other=slate) applied as a subtle badge/edge, defined once as CSS variables, never per-component.
- **Spacing** — Tailwind scale. Page gutter `p-6` (mobile `p-4`), card internals `p-4`, grid/stack gaps `gap-4`.
- **Type** — Tailwind scale: page title `text-2xl font-semibold`, section heading `text-lg font-medium`, body `text-sm`, secondary `text-sm text-muted-foreground`, timestamps `text-xs text-muted-foreground`.
- **Radius / shadow** — radius `0.5rem` (shadcn default); shadows minimal (`shadow-sm` on cards, none on inputs).

## Repeat patterns
- **Layout / nav** — left sidebar (desktop): Dashboard · Today · Activities · Archive; collapses to a bottom tab bar on mobile. Content column `max-w-5xl mx-auto`.
- **The activity card** — the app's core molecule, one component everywhere it appears: name + category badge + status, latest checkpoint (note, next step, relative time, stale emphasis when old), and the **quick-checkpoint** affordance.
- **Forms** — shadcn `Form` + react-hook-form + `zodResolver` sharing the action's Zod schema; inline field errors under fields; submit disabled + spinner while pending; server `fieldErrors` mapped back onto fields; success closes the dialog/sheet and toasts.
- **Dialogs vs pages** — create/edit and quick-checkpoint are dialogs (sheet on mobile); browsing (activity detail, history, archive) is a page.
- **States** — loading: skeletons matching final layout (never spinners for page loads) · empty: every list has a designed empty state with one CTA · errors: unexpected → sonner toast; field-level → inline.
- **Density** — comfortable, card-based; the morning briefing must fit "today + several activity cards" on one phone screen without feeling cramped.

## Rule
Match existing screens. Read components from the code. Do not invent tokens or reinvent patterns already here. Agents: load the `frontend-design` skill when building or reshaping screens (CLAUDE.md rule).
