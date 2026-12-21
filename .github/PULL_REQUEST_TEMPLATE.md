<!--
Title: Conventional Commits, `type(scope): subject`, imperative, no trailing period.
Example: feat(billing): enforce idempotency key on invoice webhook
Evidence is pinned to the head SHA. Re-run and update this block on every new push.
Use descriptive role titles (Code Reviewer, Security Specialist, QA Verifier), never persona nicknames.
No walls of text and no em dashes.
-->

## Why
<!-- 1 to 3 sentences: the problem and the approach. -->

Ticket: Closes #<n>
Spec: <link to spec or issue section>

## Summary
<!-- Smallest structural view that makes the change clear: file tree, data flow, or state table. -->

## Scope
<!-- What this PR covers and what is deferred to follow-up tickets. -->

## Evidence
Head SHA: `<sha>`
- Single check: `<command, e.g. npm run check>` exit `<0 | N>`
- Verify (`docs/verify/README.md`): `<target URL or local prod build>` : `<PASS | FAIL | BLOCKED>`, journeys: `<list>`
- Before: `<screenshot link / failing test>`
- After: `<screenshot link / passing test>`
- Not verified: `<what and why, or "nothing">`
- Reviews:
  - Code Reviewer: `<SHIP | findings>`, model family `<family>`, at `<sha>`
  - Security Specialist: `<SHIP | findings | not applicable>`, at `<sha>`

## Concurrency check
<!-- Required when booking, claiming, allocating, reserving, deducting stock/credits, numbering documents, or taking payment. Otherwise write "not applicable". -->
Path: `<path | not applicable>`
Mechanism: `<row lock | atomic conditional update | unique/exclusion constraint | serializable tx | idempotency key>`
Parallel-request test: `<test path or "not applicable">`

## Merge risk
**Door:** `two-way` | `one-way`
**Blast radius:** `<low | medium | high>: <affected surface and why it is safe>`
**Migrations / production writes:** `none` | `<migration files + rollback plan>`
**New env vars (names only):** `none` | `<VAR_NAME_1, VAR_NAME_2>`

## Decisions made without asking
<!-- Reversible calls made inside the approved spec, one bullet each. Write "none" if none. -->

## Skips
<!-- Any workflow step skipped, as `skip: <step>: <reason>`. Write "none" if every step ran. -->
