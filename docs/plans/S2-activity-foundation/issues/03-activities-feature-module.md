# 03 — The `activities` feature module: repo, service, actions, unit tests

**Status:** ready-for-agent

**What to build:** The first vertical feature module, establishing the pattern every later feature copies. Layer rules from `04` are the acceptance bar: pages and actions carry no business branching, the service never imports Drizzle, the repo makes no business decisions.

Build **only the four repo methods S2 uses**. `delete` lands in S3 alongside the feature that calls it, and `ActivityPatch` starts as `name | category | link` and widens in S3 — the narrow-CRUD *shape* was the decision (D12), not a licence to write unused methods now (P9).

**Blocked by:** 01 (schema + types), 02 (errors, log, action wrapper, fakes).

- [ ] `types.ts`: value tuples, derived unions, `Activity` (type-only), and `createActivitySchema` / `updateActivitySchema` — the **same** Zod schemas the form will use (D11). `name` trimmed 1–100, `category` required, `link` trimmed ≤2048 with empty coerced to `null` (D4)
- [ ] `repo.ts`: the `ActivityRepo` interface plus its single Drizzle implementation — **the only Drizzle importer in the feature**. `list({ archived })` owns its `ORDER BY name` (D17). Repos throw nothing: missing rows come back as `null` (06b §3)
- [ ] `service.ts`: `makeActivityService(repo)` plus a default instance wired to the real repo (06b §7). `list()`, `create(input)`, `update(id, input)`
- [ ] `update` reads first: missing id → `notFound()`; **`archivedAt` set → `conflict()` (INV-7)**
- [ ] Service logs `activity.created` / `activity.updated` at info and business rejections at warn; it never logs failures the wrapper will see (P3 — no double logging)
- [ ] `actions.ts`: `'use server'`, `createActivity` and `updateActivity`, each `withAction`-wrapped, each owning `revalidatePath('/activities')` (05). Callers never revalidate
- [ ] `service.test.ts` against the fake: create returns `active` · update changes fields · update of a missing id → `NOT_FOUND` · **update of an archived activity → `CONFLICT`** · `list` excludes archived
- [ ] No inline auth checks anywhere in the module — `middleware.ts` is the entire authorization system (06b §8)
