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
- **The activity card** — the app's core molecule, one component everywhere it appears: name + category badge + status, latest checkpoint (note, next step, relative time, stale emphasis when old), and the **quick-checkpoint** affordance. `latestCheckpoint` is a required prop (never optional/omitted) with a designed "No checkpoint yet" state, so absence is a rendered state rather than a silent gap — a caller that doesn't want the quick-checkpoint affordance (e.g. the Archive page) simply passes no `quickAction`, so its absence needs no conditional inside the card itself (S4 D11/D12). Timestamps render inside `<time dateTime={iso}>` with server-computed relative text (`formatRelativeTime`, `src/lib/relative-time.ts`) — pure, takes `now` as a parameter, no client component or clock injection.
- **Forms** — shadcn `Form` + react-hook-form + `zodResolver` sharing the action's Zod schema; inline field errors under fields; submit disabled + spinner while pending; server `fieldErrors` mapped back onto fields; success closes the dialog/sheet and toasts.
- **Dialogs vs pages** — create/edit and quick-checkpoint are dialogs (sheet on mobile); browsing (activity detail, history, archive) is a page.
- **States** — loading: skeletons matching final layout (never spinners for page loads) · empty: every list has a designed empty state with one CTA · errors: unexpected → sonner toast; field-level → inline.
- **Density** — comfortable, card-based; the morning briefing must fit "today + several activity cards" on one phone screen without feeling cramped.
- **Destructive confirmation** — shadcn `alert-dialog` (not `dialog`): focus-trapped, no dismiss-on-outside-click. For an operation that destroys data with no undo, require typing the entity's exact name (trimmed, case-insensitive comparison), shown selectable in the dialog body; confirm button disabled until it matches. Reserve this weight for genuinely irrecoverable operations — a lesser destructive action (e.g. one with an undo toast) only needs a plain confirm.
- **Toast copy by error code** — `CONFLICT` echoes the server's message verbatim (human-authored, describes a domain state the user should understand). `NOT_FOUND` and `INTERNAL` do **not** echo the server message (it may carry a raw id or diagnostic detail meant for logs) — map to a short, code-specific client message instead.
- **Checkpoint dialog labels** *(S4)* — field labels are the glossary's own words for the concept, not generic form copy: `note` → **"Where I am"**, `nextStep` → **"What's next"** (`02` defines Checkpoint in exactly those terms). When a previous checkpoint's next step exists, show it above the note field as muted read-only context ("Last time: …") — never prefilled into the input, which would silently copy a stale intention into a new record.
- **Stale treatment** *(S5)* — an active activity untouched 7+ days (`02`'s Stale glossary term) gets a small outline `Badge` reading "Stale" on the card, using a dedicated `--stale` CSS variable distinct from every category colour and from `--destructive`. `ActivityCard`'s `stale?: boolean` prop controls it; callers that don't compute staleness (e.g. the paused/archived views) simply don't pass it.
- **Collapsed secondary section** *(S5)* — a de-emphasized group (the dashboard's Paused section) uses `shadcn/ui`'s `Collapsible`, default-**closed**, with the item count in the trigger label (`"Paused (n)"`). Renders only when the group is non-empty, same as any other empty-section omission on this app.

## Rule
Match existing screens. Read components from the code. Do not invent tokens or reinvent patterns already here. Agents: load the `frontend-design` skill when building or reshaping screens (CLAUDE.md rule).
