# 02 — Revalidation map: `/` joins the set

**Status:** ready-for-agent · **Blocked by:** nothing (independent of ticket 01; can land in either order)

**What to build:** The addition S4's plan explicitly deferred: *"`/` is deliberately not revalidated… S5's ticket owns adding it to this map."* Home is about to render activity status, archived state, and resume context — every action that changes one of those must invalidate `/` too, regardless of which page the action was actually invoked from.

## `src/features/activities/actions.ts`

Add `revalidatePath('/')` alongside the existing `revalidatePath` calls (D9) in exactly these seven actions:

- [ ] `createActivity` — a new activity defaults to `active` and would otherwise not appear on Home until an unrelated revalidation happened to fire
- [ ] `updateActivity`
- [ ] `transitionActivity`
- [ ] `archiveActivity`
- [ ] `unarchiveActivity`
- [ ] `addCheckpoint`
- [ ] `deleteCheckpoint`

**Do not** touch `deleteActivity` — delete is archive-gated (INV-8), so the target was already absent from Home before the delete; there is nothing on `/` to invalidate.

## Done when

- [ ] `pnpm typecheck` · `pnpm lint` green
- [ ] Diff touches only `actions.ts` — seven one-line additions, nothing else. No test changes needed; revalidation calls aren't unit-tested today (S3/S4 precedent) and this doesn't change that
