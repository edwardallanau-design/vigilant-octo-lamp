# 01 — Runnable scaffold with health check and both test harnesses

**Status:** ready-for-agent

**What to build:** The repo becomes a running application with working rails for everything that follows. A fresh clone can install, boot the app locally, and hit a public health endpoint; configuration is validated at boot and fails fast when misconfigured; unit and e2e test harnesses both run green with real content (not placeholders); CI checks every PR. Conforms to the architecture layout (`04`), the stack decisions (`06b` §1), and the UI kit choices (`08` — new-york style, zinc base, violet primary, dark-first).

**Blocked by:** None — can start immediately.

- [ ] `pnpm dev` serves the app; `GET /api/health` returns 200 `{ status: 'ok' }` publicly (envelope per `05`)
- [ ] Environment validation fails fast on missing/malformed vars; a committed env example documents every var with placeholders; real env files are gitignored (secrets rule)
- [ ] `pnpm test` runs the env-validation unit tests green (Vitest)
- [ ] `pnpm e2e` runs a health-endpoint spec green (Playwright boots the app itself)
- [ ] CI runs typecheck, lint, and unit tests on PR and is green
- [ ] Node version pinned for local/Vercel parity (ADR-004)
