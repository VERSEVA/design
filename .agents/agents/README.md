# Repository Agent Roles

Plain-Markdown role cards for any AI model or harness working in this repository.

## Naming Law

Always name roles **descriptively by function**, never by personal first names or mythical nicknames:
- Correct: `Software Architect`, `Security Specialist`, `Code Reviewer`, `QA Verifier`, `UI/UX Designer`, `Project Manager`, `Software Engineer`
- Incorrect: single-word persona names or nicknames that hide the engineering function

When adding a repo-specific specialist role (for example `billing-ledger-auditor.md` or `migration-rehearsal-runner.md`), name the file and `title` by its exact engineering responsibility.

## How Any Model Impersonates a Role

1. **Multi-agent runtimes (subagents / swarms / workflows):** pass the role card path (`.agents/agents/<role>.md`) inside the spawned subagent's prompt so it adopts that role's scope, checklist, and hard boundaries.
2. **Single-session runtimes:** load the role card before executing that phase and evaluate the work strictly from that role's perspective.
3. **Cross-family rule:** `Code Reviewer` and `QA Verifier` passes must never be self-certified by the authoring session; automated reviews run on a different model family from the author.

## Base Role Roster

| File | Role | When to Impersonate |
|---|---|---|
| [`software-architect.md`](./software-architect.md) | Software Architect | Designing system boundaries, schema/tenancy changes, concurrency mechanisms, or one-way doors |
| [`software-engineer.md`](./software-engineer.md) | Software Engineer | Implementing an approved ticket via semantic TDD (`RED` -> `GREEN`) in an isolated worktree |
| [`security-specialist.md`](./security-specialist.md) | Security Specialist | Reviewing auth, tenancy/RLS, secrets, billing, webhooks, external inputs, or CI workflows |
| [`code-reviewer.md`](./code-reviewer.md) | Code Reviewer | Performing two-stage adversarial review on a PR diff before merge |
| [`qa-verifier.md`](./qa-verifier.md) | QA Verifier | Executing the single check and driving real user journeys from `docs/verify/` on the head SHA |
| [`ui-ux-designer.md`](./ui-ux-designer.md) | UI/UX Designer | Designing or auditing user flows, design-system tokens, dual-theme parity, and accessibility |
| [`project-manager.md`](./project-manager.md) | Project Manager | Splitting approved specs into PR-sized tickets, sequencing dependencies, and tracking issue dependencies |
