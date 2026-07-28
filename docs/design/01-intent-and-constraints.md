# 01 · Intent & Constraints

**Build mode.** **Product.** The bet is made: this tool should exist, ship, and be maintained regardless of early-usage signal. No kill criteria, no validation gate. Scale-class decisions get **decided** (mostly as "not needed at this scale — recorded"), not deferred.

**Why this exists (success condition).** A deployed, maintained personal dashboard that is genuinely the first thing opened in the morning: it answers *what's in flight, what will I work on today, and where am I on each* in one screen, and costs at most one cheap checkpoint note per work session to keep accurate. Done = shipped to production, used daily, maintained.

**The design's one guiding constraint (anti-abandonment).** Personal dashboards die from update friction. Therefore: the **only** input the app ever requires to stay useful is one checkpoint when stopping ("where I am / what's next"). Everything else (plans, statuses) is optional convenience. Any feature that adds a second mandatory input is wrong by definition.

**Actors.** One: the **Owner** (Edward). Pays, uses, administers.

**Non-goals.**
- No multi-user, sharing, or collaboration — ever, by design (a second user invalidates ADR-002).
- v1: no native mobile app (responsive web) · no notifications · no time tracking/timers · no offline mode · no public API · no external integrations · no stats/history visualizations (backlog).

**Who pays / primary user.** Edward, both. Hosting held at ~free tier.

**Scale assumptions.** 1 user · ~10–50 live activities · ~5–20 checkpoints/week · low thousands of rows/year. No growth curve exists.

**NFRs.**
- **Availability** — personal-grade; free-tier hosting outages are acceptable. No SLO.
- **Latency** — morning briefing renders < 1s perceived on a phone; checkpoint capture < 30s end-to-end including typing.
- **Consistency** — strong everywhere: one Postgres, no caches, no queues (decided, see ADR-007).
- **Durability** — managed-Postgres automated backups/PITR; manual export is a backlog epic.
- **Security** — every route behind the owner's authenticated session except login and health check.
- **Compliance** — none.
