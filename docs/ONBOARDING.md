# Day-1 Onboarding: design

Target time: **15 minutes** from clone to green check and PR readiness (for both human engineers and AI sessions).

## 1. Prerequisites

- **Runtime:** `Node 22+, npm 10+`
- **Tools:** `git` (`2.25+` for worktrees), `gh` (authenticated to GitHub)
- **Windows line-ending guard:** run `git config --global core.autocrlf false` before cloning so `.sh` scripts preserve LF endings (enforced by `.gitattributes`).

## 2. Clone and Environment Setup

```bash
gh repo clone verseva/design
cd design
```

The root `@verseva/design` package has zero runtime dependencies and requires no `.env` file for local development or checks. When working on React TypeScript checks or the Studio site (`studio/`), install Studio dependencies once:

```bash
npm --prefix studio ci --no-audit --no-fund
```

Environment variables used in CI only (never stored locally or committed):

| Variable | Scope | Purpose |
|---|---|---|
| `NPM_TOKEN` / `NODE_AUTH_TOKEN` | GitHub Actions (`publish.yml`) | Public `@verseva/design` npm registry publish on tagged GitHub Releases |

## 3. Run the Single Check

Every PR is gated on the single check command (`npm test && npm run gate`) and native token parity. Run them clean before editing code, reading the exit code directly:

```bash
npm run check; echo "exit $?"
npm run tokens:check:all; echo "exit $?"
```

## 4. Isolated Worktrees and First PR

Never work two tickets in the same checkout. Create one worktree per issue under `.worktrees/<issue>/` (gitignored):

```bash
git fetch origin --prune
git worktree add -b feat/<issue>-short-description .worktrees/<issue> origin/main
cd .worktrees/<issue>
```

1. Read [`AGENTS.md`](../AGENTS.md), [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md), [`docs/laws.md`](./laws.md), and [`docs/verify/README.md`](./verify/README.md).
2. Write the failing test first (`RED`), implement the minimal fix (`GREEN`), and run `npm run check` to exit `0`.
3. When touching TypeScript, React primitives, or `studio/`, also run `npm run studio:build && npm run typecheck`.
4. Push your branch, open a PR using `.github/PULL_REQUEST_TEMPLATE.md`, obtain an independent `Code Reviewer` pass (different model family if AI-reviewed), and delete the worktree/branch after merge.
