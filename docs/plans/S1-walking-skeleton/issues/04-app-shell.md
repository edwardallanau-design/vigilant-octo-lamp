# 04 — App shell and login styled per 08

**Status:** ready-for-agent

**What to build:** The demoable S1 surface: the persistent app shell — left sidebar on desktop, bottom tab bar on mobile, **Dashboard as the only nav destination** (plan D5; links accrete per story) — plus the login screen styled to conventions: inline error, pending state on submit, dark-first with both themes presentable. The dashboard itself is an empty placeholder (the real morning briefing is S4). Load the `frontend-design` skill before building screens (CLAUDE.md rule).

**Blocked by:** 03 — Auth gate.

- [ ] Shell matches `08`: sidebar (desktop) / bottom tabs (mobile), single Dashboard link, constrained content column, spacing and type tokens observed
- [ ] Dark-first; light theme still presentable (no toggle — that's S6)
- [ ] Login form styled with inline error and disabled/pending submit; uses the documented single-field deviation from the RHF form pattern (plan §6 — full pattern starts with S2's domain forms)
- [ ] Empty dashboard placeholder behind the gate
- [ ] Unit and e2e suites stay green (assertions updated if selectors moved)
