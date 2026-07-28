# 02 — The cross-cutting spine: errors, logging, action wrapper, test scaffolding

**Status:** ready-for-agent

**What to build:** Everything S1 deliberately deferred as "dead code until the first real action" — the error taxonomy, the logger, the one action wrapper, and the test scaffolding. Shapes are already fixed by `06b` §3–4 and `05`; this ticket implements them, it does not redesign them.

This is the story's highest-leverage ticket: every future feature inherits these four modules unchanged, so getting the boundaries right here is worth more than getting the UI right in ticket 04.

**Blocked by:** 01 — the fake and factory need the `Activity` type.

- [ ] `src/lib/errors.ts`: `AppError` carrying `code` (`NOT_FOUND|VALIDATION|CONFLICT|FORBIDDEN|INTERNAL`) and optional `fieldErrors`, with constructors `notFound`, `validation`, `conflict`, `forbidden` — no class hierarchy, the code field *is* the taxonomy (06b §3)
- [ ] `src/lib/log.ts`: `log.info/warn/error(event, fields)` emitting single-line JSON to stdout. Never logs the passphrase, session tokens, env values, or raw input (P3 — this is a floor, not a preference)
- [ ] `src/lib/action.ts`: `ActionResult<T>` and `withAction(schema, handler)` taking a **typed object, never FormData** (D11) — parses first (P4), returns `VALIDATION` with flattened `fieldErrors` on parse failure, passes `AppError` through untouched, and logs anything else **exactly once** before returning `INTERNAL` with no internal detail (P2)
- [ ] A comment at `withAction`'s definition records the rule: **actions never call `redirect()` or `notFound()`** — Next implements both by throwing, and the catch-all would swallow them into `INTERNAL`
- [ ] `src/lib/types.ts` exists for cross-feature shared types (feature-owned types stay in the feature)
- [ ] `src/test/factories.ts`: `makeActivity(overrides?)` — defaults valid, overrides partial
- [ ] `src/test/fakes.ts`: `fakeActivityRepo(seed?)` implementing `ActivityRepo` over an in-memory array. **No mocking library** (06b §7 — the repo argument is the one and only seam)
