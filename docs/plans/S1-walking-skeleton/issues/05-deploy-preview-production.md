# 05 — Deploy: Vercel + Neon preview green, production proposed

**Status:** ready-for-agent

**What to build:** The skeleton goes live. Open the PR so the Vercel preview exists, hand the owner the hosting checklist (plan doc, "Owner checklist" — Vercel project, Neon main + dev branches, env vars), verify the preview end to end, then **propose the squash-merge to main and stop** — merging to production is propose-first, always (stop rule). After the owner merges: verify production and close out the story's bookkeeping.

**Blocked by:** 02 — Database plumbing · 03 — Auth gate · 04 — App shell.

- [ ] PR open with CI green; Vercel preview build succeeds with the migrate step running as a no-op against the Neon dev branch (AC-3's wiring proof)
- [ ] Owner checklist completed (accounts, repo import, env vars — owner-side, plan D6)
- [ ] On the preview URL: unauthenticated redirect, passphrase login, shell renders, health returns 200
- [ ] Squash-merge to `main` proposed to the owner — never performed autonomously
- [ ] After merge: production URL serves the authenticated shell; BUILD_STATUS row updated (S1 done, plan linked); expected first-build failure on docs-only `main` confirmed self-healed
