# 03 · Tenancy & Isolation Model

**This system is genuinely single-tenant and single-user, so per the playbook this artifact collapses to a one-line ADR:**

> **ADR-002 (recorded in `04-architecture.md`): Single-tenant, single-user. There are no tenant columns, no row-level scoping, no per-user filtering anywhere in the schema or queries. Isolation is enforced entirely at the authentication gate: middleware rejects every request lacking the owner's authenticated session (one owner credential — ADR-008), so all data behind the gate belongs to the one owner by construction. Invalidating condition: a second human ever needs an account — that is a new system design, not a migration.**

**How any query is scoped to a tenant:** it isn't, and that is the decision — the gate guarantees only the owner can issue one.
