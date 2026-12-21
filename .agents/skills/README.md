# Repository-Local Skills

Place procedures unique to **this repository** under `.agents/skills/<skill-name>/SKILL.md`.

- **Auto-discovery:** Antigravity, Codex, and Cursor discover `.agents/skills/*/SKILL.md` natively using progressive disclosure (loading only `name` and `description` until needed). Other models discover them from `AGENTS.md`.
- **No global duplication:** never copy org-wide craft or workflow skills here. Keep only repo-specific runbooks (for example `seed-local-db`, `rehearse-migrations`, `verify-checkout-flow`).
- **To add a skill:** copy `_template/SKILL.md` to `<skill-name>/SKILL.md` and ensure `name` in YAML frontmatter matches `<skill-name>`.
