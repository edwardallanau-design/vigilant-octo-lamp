# 02 — Local database plumbing: Docker Postgres + migration machinery

**Status:** ready-for-agent

**What to build:** The full local database lifecycle with **zero tables** (plan D1): an ephemeral Dockerized Postgres, Drizzle migration machinery that runs cleanly with no migrations to apply, and a one-command reset. The deploy-time migrate step (plan D2) is wired as a script here; it gets exercised against Neon in ticket 05. First real DDL arrives in S2 — this ticket proves the machinery, not the schema.

**Blocked by:** 01 — Runnable scaffold.

- [ ] `docker compose up -d` starts local Postgres; `pnpm db:reset` drops, remigrates, and reports success (AC-4's database half)
- [ ] Reset refuses to run against any non-localhost database (stop-rule backstop)
- [ ] The migrate step exits 0 with zero migrations, logging that it applied nothing (deliberate S1 tolerance, plan §3)
- [ ] The Vercel build script runs migrate before build (D2)
- [ ] After reset, the database contains no tables (zero-table skeleton confirmed, ADR-008)
