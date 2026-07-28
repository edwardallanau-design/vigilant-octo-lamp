# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## This repo's mapping

This repo is **single-context**, and its domain docs predate this file — they live in `docs/design/` (indexed in `CLAUDE.md`):

- **Glossary / domain model** (the `CONTEXT.md` role) → `docs/design/02-domain-model.md`
- **Architectural decisions** (the `docs/adr/` role) → `docs/design/04-architecture.md` (ADR-001…ADR-008), plus `docs/design/06b-engineering-decisions.md` for engineering-level decisions

When a skill says "read `CONTEXT.md` before exploring" or "check the ADRs", read those files. Do **not** create a root `CONTEXT.md` or a `docs/adr/` directory — that would fork the canon.

## Recording new terms and decisions

- New or changed domain terms, and new ADRs, are edits to `02` / `04` — both are **one-way-door artifacts** (CLAUDE.md stop rules): propose the edit and wait for approval.
- Engineering-decision detail may be added to `06b` freely; record why.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `docs/design/02-domain-model.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal — either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`, and remember `02` is propose-first).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-007 (server actions for mutations) — but worth reopening because…_
