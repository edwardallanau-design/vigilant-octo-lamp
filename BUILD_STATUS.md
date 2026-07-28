# BUILD_STATUS

Live map of what's built. Sources of truth: design → `docs/design/` · story plans → `docs/plans/` (created per story) · commits → `git log --grep <story-id>`. On session start: read this, verify against code — code wins, flag mismatches.

## Story table — Epic E1 · v1 "Resumable Daily Organizer"
*(derived from `docs/design/07-epic-map.md`)* — key: ⬜ not started · 🔄 in progress · ✅ done · ⚠ blocked

| # | Story | Status | Plan |
|---|-------|:------:|------|
| S1 | Walking skeleton — deployed, authenticated shell | 🔄 | [plan + tickets](docs/plans/S1-walking-skeleton/) — code merged to `dev`; AC-3 (production URL) pending owner's Vercel/Neon checklist |
| S2 | Activity management | ⬜ | — |
| S3 | Checkpoints — the resume context | ⬜ | — |
| S4 | Dashboard home — the morning briefing | ⬜ | — |
| S5 | Today plan — the organizer | ⬜ | — |
| S6 | Polish pass — v1 ships | ⬜ | — |

## Off-epic ledger *(unplanned changes — starts empty)*

| Date | Change | Why it wasn't a story |
|------|--------|----------------------|
| 2026-07-28 | Agent-skills config: `docs/agents/{issue-tracker,triage-labels,domain}.md` + `## Agent skills` block in CLAUDE.md (via `/setup-matt-pocock-skills`) | Tooling/config scaffolding, not product work |
| 2026-07-28 | Production branch renamed from `main` to `dev` (ADR-005 amended); GitHub default stays `main`, now inert. S1 merged directly to `dev`, skipping the PR/preview step, at owner's explicit request. | Personal workflow preference (owner: "used to that discipline" from other projects), not a story — but a stop-rule-gated, one-way-door change, proposed and approved before acting |
