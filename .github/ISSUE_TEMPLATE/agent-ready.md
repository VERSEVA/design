---
name: Agent-ready ticket
about: One PR-sized unit of work for a human engineer or AI builder. Fill every section.
title: "[S] "
---

<!-- Title: imperative, one line, starting with a size tag: [XS], [S], [M], [L], or [XL].
     Queue intake: apply `agent-ready` (or legacy `claude-ready`) only after the spec or UI look gate is approved.
     Use descriptive role names (Software Architect, Security Specialist, QA Verifier), never persona nicknames.
     Delete the Concurrency section when no double-write path is touched.
     No secrets: name env vars only, never paste values. No em dashes. -->

## Context
<!-- Why this exists. Link the approved spec, parent issue, or ADR. Pointers, not pasted bodies. -->
- Spec / Parent: `<link>`

## Spec
<!-- Exact behavior to build at the seams the spec names. List files or modules expected to change. -->

## Out of scope
<!-- What must NOT be changed in this ticket. -->

## Acceptance criteria
- [ ] <!-- Observable behavior 1, proven by a failing test written first (RED -> GREEN) -->
- [ ] <!-- Observable behavior 2 -->
- [ ] Repository single check exits 0 on the head SHA

## Verify steps
<!-- Exact commands run from the worktree root, narrowest step first, each expected to exit 0. -->
```bash
npm ci
npm test -- <path-or-pattern>
npm run check
```

## Safety class
<!-- Required. Write exactly one of: two-way door | one-way door
     two-way door: reversible and internal.
     one-way door: schema, migration, money, auth, data deletion, public API (requires owner approval before merge). -->
two-way door

## Concurrency
<!-- Required when this ticket books, claims, allocates, reserves, deducts stock or credits, numbers documents, or takes payment. Delete otherwise. -->
Mechanism: <!-- row lock | atomic conditional update | unique/exclusion constraint | serializable transaction | idempotency key -->

- [ ] Guarantee lives in the database statement, constraint, or idempotency key, not app code alone
- [ ] Parallel-request test fires N concurrent requests against real Postgres and asserts single-winner / exact totals
- [ ] Parallel-request test is listed in Acceptance criteria and Verify steps

## Repo and base branch
- Repo: `verseva/design`
- Base: `staging`
