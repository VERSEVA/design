# Enforced Repository Rules

Canonical ledger of repository-specific invariants minted via `correct-loop`. Antigravity discovers `.agents/rules/*.md` natively, and `AGENTS.md` routes every other model and human reviewer here.

Every rule listed below should be enforced by an automated check (architecture, type, lint, test, or CI script) included in the repository's single check command. Any rule marked `docs-only` must state why automated enforcement is not possible.

| ID | Rule | Level | Enforced by | Proven against | Added | Source |
|---|---|---|---|---|---|---|
| R-001 | No vendor-specific AI config files (`CLAUDE.md`, `GEMINI.md`, `.claude/`, `.cursor/`) committed to git | script / gitignore | `.gitignore` + `repo-doctor.sh check` | baseline | 2026-12-21 | Agnostic Repo Standard |
| R-002 | Role cards and instructions use descriptive titles (`Software Architect`), never persona nicknames | script | `repo-doctor.sh check` | baseline | 2026-12-21 | Agnostic Repo Standard |
