# 03 — Auth gate end to end: passphrase login protects every route

**Status:** ready-for-agent

**What to build:** The complete authentication path per ADR-008, deliberately unstyled: the owner logs in with the passphrase at `/login`, receives a long-lived JWT session, and the middleware gate protects every route except login and health. A bare placeholder page sits behind the gate (ticket 04 styles it). This is the story's core integration risk — Auth.js v5 Credentials wiring — burned down in isolation. Auth never touches the database (no auth tables), which is why this is **not** blocked by ticket 02.

**Blocked by:** 01 — Runnable scaffold.

- [ ] Unauthenticated visit to any page redirects to `/login`; `/api/health` stays public (AC-1)
- [ ] Correct passphrase lands on the gated placeholder with a persistent ~30-day session that survives reload (AC-2)
- [ ] Wrong passphrase shows a clear error after a fixed short delay; comparison is constant-time — unit-tested, delay via fake timers (AC-2, plan D3/D4)
- [ ] No auth tables exist; no auth checks anywhere outside the middleware + the credentials authorize callback (06b §8)
- [ ] The e2e spec pins the full surface: redirect, health-public, wrong-passphrase error, successful login, reload persistence
- [ ] Playwright global-setup signs in and saves storage state for future authenticated specs (06b §7)
