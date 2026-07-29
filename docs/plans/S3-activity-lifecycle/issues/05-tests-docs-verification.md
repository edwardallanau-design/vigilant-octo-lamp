# 05 — Integration test, e2e, documentation, verification

**Status:** ready-for-agent · **Phase 2**

**Blocked by:** 01–04.

## Integration tier — thin, but not optional

- [ ] **Extend `repo.int.test.ts`**; do not add a file (`06b`: integration stays thin, one repo smoke test per feature)
- [ ] Cover the three new methods against real local Postgres: `setStatus` (writes both columns) · `setArchivedAt` (set and clear) · `delete` (returns `true`, row gone; `false` for a missing id) · `list({ archived: true })` returns the filed rows
- [ ] This is the tier that catches **fake/repo divergence** (plan risks). The unit matrix runs entirely against `fakeActivityRepo`, so a fake whose `setStatus` forgot `statusChangedAt` would show 25 green tests and a broken product

## E2E (AC-6)

- [ ] `tests/e2e/s3-activity-lifecycle.spec.ts`: create → pause → resume → complete → archive → unarchive → **still `done`**
- [ ] Assert the final status **on the card in the Archive page / restored list** — that is the visible proof of INV-4, and the reason D5 left the card's status text alone
- [ ] **Never assert on counts or row positions.** `fullyParallel: true` means specs share one database; scope every assertion to a unique activity name (S2's note still applies)

## Documentation

- [ ] **`08`** — two new conventions: *destructive confirmation* (alert-dialog + typed entity name, trimmed/case-insensitive, confirm disabled until match, destructive styling, offered from one screen only) and *toast copy by error code* (D9: `CONFLICT` echoes, `NOT_FOUND` and `INTERNAL` do not)
- [ ] **`06b`** — one line on the existing **Seam** entry: invariant-bearing fields get intent-named repo mutators; generic patches carry only free-form fields (D1). S4's checkpoint repo needs to find this
- [ ] **`07`** — one *Ideas — unsorted* line: optimistic transitions (D10, parked deliberately)
- [ ] **`02`, `04`, `05` unchanged.** If this ticket finds itself wanting to edit `02`, stop — that is a stop-rule change and a signal the implementation drifted from the model
- [ ] **`BUILD_STATUS.md`** — S3 row: status + plan link
- [ ] No ADR (plan §Documentation changes explains why D1 fails the "hard to reverse" bar)

## Verification gate (06a Checks)

- [ ] `docker compose up -d` → `pnpm db:reset` → `pnpm typecheck` → `pnpm lint` → `pnpm test` → `pnpm test:int` → `pnpm e2e` → `pnpm build`
- [ ] Containerized smoke test still green (the project's standing discipline; `output: standalone` stays off — it breaks the native Windows build)
- [ ] Manual: confirm the **stale-view self-heal** (D8) by hand — open `/activities` in two tabs, pause in tab A, pause the same card in tab B, and check that tab B shows the `CONFLICT` toast **and** re-renders with the correct menu. This is the one behaviour no automated test in this story covers
- [ ] **Propose the merge to `dev` and wait.** Merging is the production deploy (ADR-005) and is propose-first, always
