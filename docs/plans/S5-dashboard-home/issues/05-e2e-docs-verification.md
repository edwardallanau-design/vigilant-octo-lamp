# 05 — E2E, documentation, and the verification gate

**Status:** ready-for-agent · **Blocked by:** ticket 04

**What to build:** AC-5's happy path, the documentation this story owes, and the full gate before proposing the merge.

## E2E — `tests/e2e/s5-dashboard-home.spec.ts` (one happy path, `06b` §7)

- [ ] AC-5, end to end: visit `/` → assert a known seeded active activity's name is visible with its resume context → capture a checkpoint **from that activity's Home card** → assert the new note is visible on that same card
- [ ] **Scope every locator to a unique activity name/note** (`` `E2E home ${Date.now()}` `` if creating one, or target a fixed seeded name) — specs share one database under `fullyParallel: true` (standing S2/S3/S4 note)
- [ ] **Assert on presence and identity only** (D12) — no counts, no card positions, no relative-time strings, no assumption about which card is "first." The recency sort is explicitly time-dependent and this spec runs alongside others touching the same rows
- [ ] The stale badge, the paused Collapsible, and both empty-state variants are **not** covered here — they're either pure-logic unit-tested (ticket 01) or a manual check (ticket 04's "Done when"). Don't duplicate coverage across tiers

## Documentation

**`02`**'s amendment (D5) was approved and written before ticket 01 started — confirm the shipped `isStale` threshold actually matches the glossary wording now, not just at proposal time.

- [ ] **`08`** — the card's `stale` prop and `--stale` token (D5); the collapsed-secondary-section pattern, `Collapsible` default-closed with a count in the trigger label (D6)
- [ ] **`07`** — S5's row moves to done; no AC wording changes needed (they were already accurate)
- [ ] **`BUILD_STATUS.md`** — the S5 row (status + plan link), and an off-epic ledger line for the merge itself, in the same commit
- [ ] **No ADR** (D13) and **`04`/`05`/`06b` unchanged** — confirm rather than assume

## Verification gate (CLAUDE.md — run all of it before proposing the merge)

- [ ] `docker compose up -d` → `pnpm db:reset`
- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` · `pnpm test:int` · `pnpm e2e` · `pnpm build`
- [ ] Containerized smoke test: `docker compose --profile app up -d --build`; `pnpm db:reset` against `localhost:5455` first if the named volume holds stale rows; log in with the **fixed compose passphrase**, not `.env.local`'s; `curl localhost:3000/api/health`; walk the briefing + quick-checkpoint path by hand; `docker compose --profile app down`
- [ ] **Manual check the automated tiers cannot make:** confirm `/activities` and `/archive` render identically to before this story (no `stale` prop passed, no visual change) — this story's card change must be additive-only
- [ ] Review gate (`06a` Checks) — `/code-review` on both axes before proposing

## Merge

- [ ] **Stop rule.** Merging to `dev` is a production deploy (ADR-005) — propose and wait
- [ ] This deploy ships **no schema change** — say so explicitly in the proposal (first deploy since S1 with zero new DDL)
