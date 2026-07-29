# S4 · Checkpoints — the resume context

**Status:** design review complete, plan drafted, tickets published · **Branch:** `feature/S4-checkpoints` (off `dev`) · **Date:** 2026-07-29
**Anchors:** `01` (the anti-abandonment constraint — this story *is* it) · `02` (Checkpoint entity, INV-1/2/7, aggregate boundary — **amended by this story**, see Documentation changes) · `04` (layer rules, module = aggregate) · `05` (envelope, revalidation, `notFound()` on pages) · `06a` (P1–P10) · `06b` §2/§7 (layer names, seam, unit depth) · `08` (card, dialogs, destructive confirmation) · epic map S4.
**Tickets:** [`issues/`](./issues/) — five slices in dependency order, split across two phases.

## What this story really is

S2 built the layers. S3 built the rules over columns that already existed. **S4 is the first story since S2 to add a table** — and it is the story the whole product exists for. `01`'s guiding constraint names exactly one mandatory input for the system's lifetime: *one checkpoint when stopping*. Everything shipped so far is scaffolding around this one interaction.

Three consequences follow, and they shape every decision below:

1. **The capture path is the product.** AC-1's "≤ 2 interactions from the Activities page" is not a nicety, it is the anti-abandonment constraint expressed as a number. It rules out putting quick-checkpoint behind the row menu (menu → item → submit is three) and forces a first-class affordance on the card — which is what `08` already specifies the card carries.
2. **This is the first story with a real read-shape problem.** Every screen from here on renders *latest checkpoint per activity*. INV-2 forbids the obvious fix (a denormalised column), so the join is permanent and belongs behind one well-named seam, built once here and reused by S5's dashboard and S6's Today section.
3. **S3 left a promissory note.** Its plan: *"Delete's confirmation copy must not promise cascades yet — checkpoints don't exist until S4. S4 amends the copy when it adds the foreign key."* That FK, its cascade, and the copy change are non-optional S4 work, not polish.

**Risk profile:** one additive migration (a new table + FK + index) on a feature branch — permitted by `CLAUDE.md` without a stop rule; it touches no existing row and no existing column. The stop rules actually in play are the **`02`/`04` amendments** (proposed separately, before any code) and the final merge to `dev`.

## Acceptance criteria *(from the epic map)*

1. Checkpoint saved from the activity in ≤ 2 interactions from the Activities page; visible immediately (revalidation).
2. Latest checkpoint (and its next step) is what renders everywhere resume context appears — verified derived, not stored (INV-2).
3. History is append-only in the UI: no reorder, no backdate; delete allowed with confirm.
4. A checkpoint on an archived activity is impossible (service-rejected, UI-absent) — an `archivedAt` null-check, per INV-7.
5. Happy-path e2e: add checkpoint → see it on detail + list.

## Decisions resolved at design review (2026-07-29)

| # | Decision | Resolution |
|---|----------|------------|
| D1 | Where Checkpoint lives | **Inside `src/features/activities/`**, not a sibling `checkpoints` feature. `02` makes Activity the aggregate root that *owns* its checkpoints, and the root is the persistence boundary — an entity inside an aggregate does not get its own module. The test is mechanical: a separate module's **primary write rule** (INV-7 — reject appends while archived) and **primary read** (latest-per-activity) would *both* require reaching into `activities`, and `04` forbids cross-feature reaches into internals. A seam whose every crossing needs a fig leaf is cut in the wrong place. Files: `checkpoint-repo.ts`, `checkpoint-service.ts`, `queries.ts`; types and actions join the existing files. Rejected: a `checkpoints` feature (the epic map's wording — `07` is descriptive and gets amended to match) and folding everything into the existing `service.ts`/`repo.ts` (one 300-line service mixing two lifecycles). |
| D2 | Can a checkpoint be edited? | **No — and `02`'s contradiction gets resolved against edit.** The glossary says "Append-only"; the entity line said "edits allowed shortly after creation for typo-fixing convenience". Rejected the window: a 5-minute edit rule is the system's first wall-clock-dependent authorization rule, needing the clock seam S3's D3 explicitly deferred to S6, a new invariant in a one-way-door doc, and a stale-affordance path (a server-rendered card from ten minutes ago still shows Edit; the server rejects; now that's a case to design and test) — all to fix typos that delete + re-add already fixes. **Structural payoff (the S3 D1 argument applied to a second entity):** with no edit, `CheckpointRepo` has no `update` method and `NewCheckpoint` carries no `id` or `createdAt`, so rewriting *and* backdating are unrepresentable at the interface rather than guarded by discipline. It is also the reversible direction — adding `update` later is a pure addition inside one module; withdrawing a permitted edit later means older rows can no longer be trusted to say what they said. |
| D3 | Delete confirmation weight | **Plain `alert-dialog` confirm** showing the note excerpt + its timestamp, **no undo**. `08` reserves typed-name confirmation for "genuinely irrecoverable operations" — and a checkpoint's only identifying string is a free-text note, so typing it to confirm is self-parody. Undo has no cheap implementation left after D2: soft-delete means a nullable `deletedAt` filtered on every read (and "delete" stops meaning delete, fighting INV-1's cascade), while re-insert requires an `insert` that accepts explicit `id`/`createdAt` — handing straight back the backdating capability D2 just made impossible. A five-second undo window is not worth reopening that door. |
| D4 | Delete while archived | **Rejected.** INV-7 enumerates "edits, status transitions, checkpoint **appends** and day-plan entries"; deletion is absent. Read as an omission, not a carve-out: if a filed activity's history can still be pruned, the archive is not a stable record. Sanctioned routes remain (unarchive → delete → re-archive; or hard-delete the activity, which cascades). Makes the rule statable in one clause — **no checkpoint writes at all while archived** — and consistent with S3, which already makes you unarchive to fix a typo in the name. Requires an INV-7 wording amendment. |
| D5 | The latest-per-activity read | **One `DISTINCT ON` query in the checkpoint repo**: `latestByActivityIds(ids): Promise<Map<string, Checkpoint>>` (drizzle 0.45's `db.selectDistinctOn` — verified present in the installed version). Two queries per list page, flat in the number of activities. Rejected: N+1 (10–50 activities → 50 round trips against a `< 1s` phone-render NFR; parallelising it just moves the cost to 50 concurrent Neon connections) and fetching all checkpoints for the id set to reduce in JS (~5000 rows at scale to produce 50). |
| D6 | Where the join is composed | **A read model — `queries.ts` in the same module**, `makeActivityQueries({ activities, checkpoints })` exposing `listWithResumeContext()`, `listArchivedWithResumeContext()`, `getDetail(id)`. *Pattern named (CLAUDE.md): CQRS-lite read side — a projection-only object beside the write-side services.* Justified on three grounds: these methods **enforce no invariants**, so hanging them on a service whose job is invariant enforcement muddies that service's purpose; the join belongs to neither write-side service naturally; and widening `makeActivityService(repo)` to take a second repo would rewrite **19** existing construction sites in `service.test.ts` for the benefit of read-only methods. Rejected: composing in the RSC (a three-line zip duplicated across `/activities`, `/archive` and — in S5 — `/`). |
| D7 | Proving INV-2 (AC-2's "verified derived") | **No column, and one specific unit test.** No `latestCheckpointAt`/`latestCheckpointId` on `activities` — INV-2 forbids it outright. The verification is the test *"deleting the latest checkpoint makes the previous one the resume context"*: it can only pass if the value is derived at read time. A denormalised field would need explicit maintenance to survive it, so the test fails loudly the day someone adds one. |
| D8 | Activity detail page | **`/activities/[id]`**, `force-dynamic`, unknown id → `notFound()` per `05`. Carries: activity header (name, category, status, link), **the existing `ActivityDropdownMenu`** (edit + transitions + archive), primary "Add checkpoint", latest checkpoint prominent, then full history newest-first with a per-row delete. Cost of including the menu: four one-line additions to S3's actions so they revalidate `/activities/[id]` too. Paid because a detail page that cannot act is a dead end, and S5's cards link into it. |
| D9 | Archived activities on the detail page | **Reachable and read-only.** The Archive page's card title links to the same route; the page renders an "Archived" marker, the full history, and **no** mutation controls at all — no menu, no add, no per-row delete. Rejected: duplicating the archive row menu (Unarchive + typed-confirmation Delete) onto a second surface, which would also need a post-delete `redirect('/archive')` — a whole extra path for an action already available one click away. Rejected too: not linking at all — reading "what was I doing on this?" is the main reason to open a filed activity. Parked in `07` Ideas. |
| D10 | Navigating into detail | **The card title is the link**, not the card. The card already contains a dropdown trigger and now gains a checkpoint button; wrapping interactive controls in an anchor is invalid HTML and breaks keyboard semantics. `ActivityCard` gains an optional `href`. |
| D11 | Quick-checkpoint affordance | **A dedicated `quickAction` slot on the card**, mirroring the existing `actions` slot, rendered in a card footer. This is what makes AC-1 arithmetically true (open dialog = 1, submit = 2) and it is what `08` already says the card carries. AC-4's "UI-absent on archived" is satisfied **structurally**: the Archive page simply passes no `quickAction`, so absence needs no conditional inside the card. |
| D12 | Resume context on the card | **Always rendered; both list pages supply it.** `latestCheckpoint: Checkpoint \| null` is a required prop with a designed "No checkpoint yet" state. Rejected: an optional prop where `undefined` means "omit the block" and `null` means "show the empty state" — a subtlety in the app's core molecule, and exactly the context-dependence S3's D5 refused. The Archive page paying for one extra query is the cheaper price, and showing "last checkpoint 4 months ago" on a filed card is informative rather than noise. |
| D13 | Dialog copy | **The glossary's own words become the field labels:** note → **"Where I am"**, nextStep → **"What's next"** (`02` defines the checkpoint in exactly those terms). When a previous checkpoint has a next step, it is shown above the note field as muted read-only context — *never prefilled into the input*, which would silently copy a stale intention into a new record. |
| D14 | Relative time | **A pure server-side helper**, `formatRelativeTime(at, now)` in `src/lib/relative-time.ts`, formatted via the built-in `Intl.RelativeTimeFormat`, rendered inside `<time dateTime={iso}>`. No client component, no interval timer, no hydration mismatch — both list pages and the detail page are already `force-dynamic`, so every request recomputes. `now` is a **parameter of a pure function**, not an injected clock, so S3's D3 stands. **The `05` no-UTC-round-trip rule does not apply**: that governs day-plan *calendar dates*; a checkpoint timestamp is an instant. The 7-day **stale treatment is S5's AC-3** and is out of scope here. |
| D15 | Validation | `note`: trimmed, min 1, max 2000 (~350 words — a checkpoint is a short paragraph, not a journal). `nextStep`: trimmed, max 500, empty → `null` via the existing `nonEmptyTrimmed` helper. Columns stay `text` with no DB cap, consistent with `name`/`link`. |
| D16 | Ordering and "latest" | `createdAt desc, id desc` — everywhere, including the fake. IDs are UUIDv7 and therefore time-ordered, so the tiebreak is meaningful rather than arbitrary: a double-submitted form landing in the same millisecond still has a deterministic winner. INV-2 requires "latest" to be **single-valued**; without the tiebreak it isn't. |
| D17 | Cascade | **FK `activity_id → activities(id) ON DELETE CASCADE`**, plus a composite index on `(activity_id, created_at desc)` serving both the history read and the `DISTINCT ON`. INV-1 ("a checkpoint never outlives its activity") becomes a database guarantee, not service discipline — `activityService.delete` needs no change at all. S3's delete dialog copy is amended to *"This permanently deletes the activity and all of its checkpoints."* Rejected: showing the checkpoint count in the warning — it would mean loading checkpoint data on a page whose entire purpose is that these things are out of sight; parked in `07` Ideas. |
| D18 | Delete action input | **`deleteCheckpoint({ id })`**, not `{ id, activityId }`. The service must load the checkpoint anyway (to resolve its activity for the INV-7 check), so it returns `{ activityId }` for the action to revalidate with. Passing both would let the client assert a pairing the server has to re-verify regardless. |
| D19 | Seed | Checkpoints added with fixed UUIDs (so `onConflictDoNothing` stays idempotent) but `createdAt` computed **relative to seed run time** (`now − 90m`, `now − 2d`, `now − 9d`, …), not fixed absolute dates. A seed pinned to a literal date renders "7 months ago" forever and can never demonstrate "2 hours ago" — and S5's 7-day staleness fixture would rot immediately. Determinism is preserved where it matters: which activity has how many checkpoints, in what order. One active activity is deliberately left with **zero** checkpoints so a fresh `db:reset` exercises the empty state. |
| D20 | Pagination / history depth | **None in v1.** `01`'s scale assumption is 5–20 checkpoints per *week across all activities*; one activity accrues perhaps 100 a year, and rendering 100 list items costs nothing. Parked in `07` Ideas — it belongs to E2 (History & insights) if it ever bites. |
| D21 | The "one transaction" claim in `02` | **Amend the doc, don't add the transaction.** `02` says checkpoint appends "validate against the live activity in one transaction"; the implementation is read-then-write, exactly as S3's transitions already are. With one writer forever (ADR-002) there is no interleaving to protect against, and wrapping every append in a Drizzle transaction over a pooled serverless connection adds a failure mode for a race that cannot occur. The honest wording replaces the aspirational one. |
| D22 | Story size | **One story, two phases, five tickets** — the S3 shape. Hard mid-point after ticket 02: schema, module and unit/integration tiers green and committed, no UI. That is the context-window seam. |
| D23 | ADR? | **None.** D1 is the only candidate and it fails the "hard to reverse" bar — moving files inside one module boundary, with no data or infrastructure commitment. Same conclusion S3 reached about its D1. |

## The data model, as implemented

```
checkpoints
  id            uuid  pk, app-side uuidv7 ($defaultFn — PG17 has no uuidv7(), see 05)
  activity_id   uuid  not null → activities(id) ON DELETE CASCADE      (INV-1)
  note          text  not null                                         ("where I am")
  next_step     text  nullable                                         ("what's next")
  created_at    timestamptz not null default now()

  index (activity_id, created_at desc)
```

No `updated_at` — there is no update path (D2). No `latest_checkpoint_*` column anywhere on `activities` — INV-2 (D7).

**The repo interface is the invariant.** `CheckpointRepo` is deliberately incomplete:

```ts
type NewCheckpoint = { activityId: string; note: string; nextStep: string | null }

type CheckpointRepo = {
  insert(row: NewCheckpoint): Promise<Checkpoint>            // no id, no createdAt → no backdating
  findById(id: string): Promise<Checkpoint | null>
  listByActivity(activityId: string): Promise<Checkpoint[]>  // createdAt desc, id desc
  latestByActivityIds(ids: string[]): Promise<Map<string, Checkpoint>>
  delete(id: string): Promise<boolean>
  // no update() — rewriting history is unrepresentable (D2)
}
```

## Implementation plan

### Phase 1 — the table and the module *(tickets 01–02)*

**1. Schema, migration, seed** *(ticket 01)* — the `checkpoints` table, generated migration, seed checkpoints on three of the six seeded activities.

**2. Types, repo, service, read model, tests** *(ticket 02)* — Zod schemas and the `Checkpoint`/`ActivityWithResumeContext` types; `checkpoint-repo.ts` + its fake; `checkpoint-service.ts` (`add`, `listFor`, `remove`); `queries.ts`; `makeCheckpoint` in `factories.ts`; the unit tier; the integration smoke test extended in place.

**Checkpoint:** typecheck + lint + unit + integration green, committed. **No UI exists yet.** This is the context-window seam (D22).

### Phase 2 — the screens *(tickets 03–05)*

**3. Activity detail page** *(ticket 03)* — `/activities/[id]`, header + menu, latest-prominent + history, the delete dialog, the four revalidation additions to S3's actions.

**4. Capture from the list** *(ticket 04)* — `CheckpointFormDialog`, the card's `quickAction` slot and resume-context block, `href` on the title, both list pages switched to the read model, the archive page's delete-copy amendment.

**5. E2E, docs, verification** *(ticket 05)*.

### Revalidation map

| Action | Revalidates | Why |
|---|---|---|
| `addCheckpoint` | `/activities` + `/activities/${activityId}` | The card's resume context and the history list both change |
| `deleteCheckpoint` | `/activities` + `/activities/${activityId}` | Deleting the latest one changes the card too (D7) |
| `updateActivity` · `transitionActivity` · `archiveActivity` · `unarchiveActivity` | **gain** `/activities/${id}` | The detail page now renders name, status and archived state (D8) |
| `deleteActivity` | `/archive` (unchanged) | The detail route ceases to exist; nothing to revalidate |

All checkpoint actions use `try { … } finally { revalidatePath(…) }` per S3's D8 — a `CONFLICT` is precisely the signal that the client's view is stale.

**`/` is deliberately not revalidated.** The dashboard has no content until S5, and S5's ticket owns adding it to this map — recorded here so it is a decision, not an oversight.

## Risks / notes

- **The fake is test infrastructure that must itself be right.** `fakeCheckpointRepo.latestByActivityIds` must sort `createdAt desc, id desc` identically to the SQL, or the entire unit tier — including D7's INV-2 proof — passes against a lie. The thin integration tier exists to catch exactly this divergence; ticket 02 extends `repo.int.test.ts` rather than adding a file (`06b`: integration stays thin).
- **`DISTINCT ON` ordering is a trap.** Postgres requires the `ORDER BY` to lead with the `DISTINCT ON` expression: `ORDER BY activity_id, created_at DESC, id DESC`. Getting this wrong returns an *arbitrary* checkpoint per activity, not the latest — and it will look correct in any test where each activity has one checkpoint. The integration test must seed an activity with **three** checkpoints.
- **`onDelete: 'cascade'` must reach the generated SQL.** Declaring it in the Drizzle schema is not proof; read `drizzle/migrations/*.sql` after `db:generate` and confirm the constraint, then assert the cascade in the integration test.
- **The e2e spec must not assert on counts, positions, or relative-time strings.** `fullyParallel: true` means specs share one database (the standing S2/S3 note), and D19's seed makes relative text time-dependent by design.
- **Empty `ids` array.** `latestByActivityIds([])` must return an empty Map without issuing SQL — an `IN ()` is a syntax error in Postgres and a fresh database with zero activities is the first-run state.
- **Seeded checkpoints must survive `db:reset` ordering.** The seed inserts activities and checkpoints in one script; checkpoints reference activity ids, so ordering matters and `onConflictDoNothing` must not silently skip a checkpoint whose parent insert was skipped.

## Documentation changes

- **`02` — three amendments (one-way-door artifact → stop rule, proposed and approved before any code):**
  1. Checkpoint entity purpose line: append-only defined as *inserted and deletable, never rewritten, reordered or backdated*; the "edits allowed shortly after creation" clause struck (D2).
  2. INV-7: "checkpoint appends" → "checkpoint writes (appends **and** deletions)" (D4).
  3. Aggregates: the "in one transaction" claim replaced with the honest single-writer wording (D21).
- **`04` — one amendment (stop rule):** the repository-layout block gains a parenthetical that a feature module is scoped to an **aggregate**, and members other than the root may carry their own repo/service files (D1).
- **`06b`** gains: §2, the same aggregate-scoping line with the layer-name consequence; §7, a note that `queries.ts` read models take repos through the same single seam and are unit-tested with the same fakes. *(Conventions doc — free to gain detail.)*
- **`08`** gains: the card's resume-context block and `quickAction` slot as part of the core molecule; timestamps rendered as `<time>` with server-computed relative text; checkpoint dialog labels drawn from the glossary (D13).
- **`07`**: the S4 row keeps its ACs; *Ideas — unsorted* gains three lines (history pagination · checkpoint count in the delete warning · acting on an archived activity from its detail page). The "`checkpoints` feature" wording in S4's context anchor is corrected to reflect D1.
- **`CLAUDE.md`** gains one gotcha: relative time is instant-based — the no-UTC-round-trip rule governs day-plan calendar dates only, so nobody "fixes" `formatRelativeTime` into a timezone bug.
- **`BUILD_STATUS.md`**: S4 row on landing, plus an off-epic ledger line for the merge.
- **No ADR** (D23). **`05` unchanged** — the envelope, revalidation and `notFound()` conventions already cover everything here.

## Out of scope (guardrails)

Dashboard composition and any content on `/` · today-plan · stale treatment (S5 AC-3) · sorting activities by staleness or recency (name A–Z stands) · checkpoint edit in any form · checkpoint pagination or search · markdown rendering in notes · acting on an archived activity from its detail page · changes to the activity state machine, its columns, or the create/edit form · optimistic UI · sheet-on-mobile (still deferred to S7) · auth or middleware changes · e2e in CI.
