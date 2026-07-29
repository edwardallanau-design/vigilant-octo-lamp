# 03 — Activity detail page: history, capture, delete

**Status:** ready-for-agent · **Phase 2**

**What to build:** `/activities/[id]` — the first page in the app that is not a list. It owns the two checkpoint dialogs and the relative-time helper; ticket 04 reuses both on the card.

**Blocked by:** ticket 02. **Load the `frontend-design` skill before building** (CLAUDE.md rule for UI stories) and obey `08`.

## Dependencies

- [ ] One shadcn addition, via **`shadcn@2`** (pinned — `@latest` is v4 and replaced the new-york/zinc/Radix model `08` is written against): `textarea`. Nothing else — `alert-dialog`, `form`, `dialog`, `dropdown-menu` all landed in S2/S3

## Relative time — `src/lib/relative-time.ts` (D14)

- [ ] `formatRelativeTime(at: Date, now: Date): string` — **pure**, `now` is a parameter, not an injected clock (S3 D3 stands)
- [ ] Formats via the built-in `Intl.RelativeTimeFormat('en', { numeric: 'auto' })` — no dependency, and it gives "yesterday" rather than "1 day ago"
- [ ] Thresholds: under a minute → "just now"; then minutes, hours, days, weeks
- [ ] Unit tests at each threshold boundary with a fixed `now`
- [ ] **Do not convert through a calendar date.** `05`'s no-UTC-round-trip rule governs day-plan dates; a checkpoint timestamp is an instant and needs no timezone handling at all
- [ ] Always render inside `<time dateTime={at.toISOString()}>` so the exact instant survives in the markup

## Checkpoint dialogs — `src/components/activities/`

**`checkpoint-form-dialog.tsx`** (client)

- [ ] shadcn `Form` + react-hook-form + `zodResolver` sharing `createCheckpointSchema` (`08`)
- [ ] Labels are the glossary's own words (D13): note → **"Where I am"** (`Textarea`, ~4 rows, required), nextStep → **"What's next"** (`Input`, optional — the narrower control signals brevity)
- [ ] When the activity has a previous checkpoint with a `nextStep`, show it above the note field as muted read-only context ("Last time: …"). **Never prefill it into an input** — that silently copies a stale intention into a new record (D13)
- [ ] Submit disabled + spinner while pending; server `fieldErrors` mapped back onto fields; success closes the dialog and toasts (`08`)
- [ ] Takes `trigger: React.ReactNode` so both this page and the card can supply their own affordance (the `ActivityFormDialog` pattern)

**`delete-checkpoint-dialog.tsx`** (client)

- [ ] shadcn **`alert-dialog`**, plain confirm — **no typed-name confirmation** (D3): `08` reserves that for genuinely irrecoverable operations, and a checkpoint's only identifying string is free text
- [ ] Body shows the note excerpt and its timestamp so the right row is visibly the one being deleted
- [ ] **No undo action on the toast** (D3) — undo would require an `insert` that accepts `id`/`createdAt`, handing back the backdating capability D2 removed

**`action-result.ts`**

- [ ] Add an options argument for the `NOT_FOUND` copy (currently hard-coded to *"That activity no longer exists."*, which is wrong for a checkpoint). Default unchanged; checkpoint callers pass *"That checkpoint no longer exists."* Keeps `08`'s toast-copy-by-code convention in one place

## The page — `app/(app)/activities/[id]/page.tsx`

- [ ] `export const dynamic = 'force-dynamic'` — live, per-request data behind auth (the standing S2 gotcha)
- [ ] `const detail = await activityQueries.getDetail(id)`; `if (!detail) notFound()` — one service call, one guard, per `05`
- [ ] **Live (not archived)** — header: name (`text-2xl font-semibold`), category dot + badge, status, link; **the existing `ActivityDropdownMenu`** (edit + transitions + archive, D8); primary "Add checkpoint" button wired to `CheckpointFormDialog`
- [ ] Latest checkpoint rendered prominently above the rest (AC-2's "everywhere resume context appears"), then the full history newest-first
- [ ] Each history row: note, `Next: …` when present, relative time, and a ghost trash button opening the delete dialog — **including the latest row**; deleting it promotes the previous one, which is the visible face of D7
- [ ] Empty state: "No checkpoints yet" with the Add CTA (`08` — every list gets a designed empty state with one CTA)
- [ ] **Archived (D9)** — an "Archived" marker, the full history, and **no mutation controls at all**: no menu, no Add, no per-row delete. Unarchive and delete stay on the Archive page
- [ ] Server component throughout; only the dialogs and the existing menu are `'use client'`

## S3 revalidation additions (D8)

- [ ] `updateActivity`, `transitionActivity`, `archiveActivity`, `unarchiveActivity` each gain `` revalidatePath(`/activities/${id}`) `` alongside their existing paths — the detail page now renders name, status and archived state, so acting from it must refresh it
- [ ] `deleteActivity` unchanged — the route ceases to exist

## Done when

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` green
- [ ] Manually: open a seeded activity's detail page, add a checkpoint, see it appear at the top; delete it and see the previous one take over; open the archived seeded activity and confirm history renders with zero controls
