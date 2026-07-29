# 05 — E2E, documentation, and the verification gate

**Status:** ready-for-agent · **Phase 2**

**What to build:** AC-5's happy path, the documentation this story owes, and the full gate before proposing the merge.

**Blocked by:** tickets 03 and 04.

## E2E — `tests/e2e/s4-checkpoints.spec.ts` (one happy path, `06b` §7)

- [ ] AC-5, end to end: create an activity → capture a checkpoint **from its card** (proving the ≤ 2-interaction path, not the detail-page path) → assert the note is visible on the card → open the detail page via the title link → assert the note appears there too
- [ ] **Scope every locator to a unique activity name** (`` `E2E checkpoint ${Date.now()}` ``). `fullyParallel: true` means specs share one database — the standing S2/S3 note
- [ ] **Assert on no counts, no positions, and no relative-time strings.** D19's seed makes relative text time-dependent by design; asserting "just now" is a flake waiting for a slow CI machine
- [ ] Delete, supersede-by-a-second-checkpoint, and the archived rejection are **unit-tested** (ticket 02) — do not duplicate them here. Integration and e2e stay thin

## Documentation

**`02` and `04`** were amended before ticket 01 (stop rule, approved separately). Verify the shipped code actually matches them — code wins, and a doc that describes something else is worse than no doc.

- [ ] **`06b` §2** — a feature module is scoped to an **aggregate**; members other than the root may carry their own `<member>-repo.ts` / `<member>-service.ts` (D1)
- [ ] **`06b` §7** — `queries.ts` read models take repos through the same single seam and are unit-tested with the same fakes; `makeCheckpoint` now exists in `factories.ts`
- [ ] **`08`** — the card's resume-context block and `quickAction` slot are part of the core molecule; timestamps render as `<time>` with server-computed relative text; checkpoint dialog labels are drawn from the glossary (D13)
- [ ] **`07`** — correct S4's context anchor to reflect D1 (checkpoints live in the activities module, not a `checkpoints` feature). *Ideas — unsorted* gains three lines: history pagination (belongs to E2) · checkpoint count in the delete warning · acting on an archived activity from its detail page
- [ ] **`CLAUDE.md`** gotcha — relative time is instant-based; the no-UTC-round-trip rule governs day-plan **calendar dates** only, so nobody "fixes" `formatRelativeTime` into a timezone bug
- [ ] **`BUILD_STATUS.md`** — the S4 row (status + plan link), and an off-epic ledger line for the merge itself, in the same commit
- [ ] **No ADR** (D23) and **`05` unchanged** — confirm rather than assume

## Verification gate (CLAUDE.md — run all of it before proposing the merge)

- [ ] `docker compose up -d` → `pnpm db:reset`
- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` · `pnpm test:int` · `pnpm e2e` · `pnpm build`
- [ ] Containerized smoke test: `docker compose --profile app up -d --build`; `pnpm db:reset` against `localhost:5455` first if the named volume holds stale rows; log in with the **fixed compose passphrase**, not `.env.local`'s; `curl localhost:3000/api/health`; walk the capture path by hand; `docker compose --profile app down`
- [ ] **Manual check the automated tiers cannot make:** confirm no `latest_checkpoint*` column exists on `activities` (INV-2/D7), and read the generated migration SQL once more for `ON DELETE CASCADE`
- [ ] Review gate (`06a` Checks) — `/code-review` on both axes before proposing

## Merge

- [ ] **Stop rule.** Merging to `dev` is a production deploy (ADR-005) — propose and wait
- [ ] This deploy applies **real DDL to the production Neon database** (the first since S2's migration): a new table, FK and index. Additive, touching no existing row, but say so explicitly in the proposal
