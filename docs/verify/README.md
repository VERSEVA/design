# Verification Map: design

Executable verification contract used by human engineers and the `QA Verifier` role to prove a PR's head SHA works across the package, gates, and assembled Studio site.

## Contract

| Part | Specification |
|---|---|
| **Primary surface** | `CSS / React / Native Design System Package, CLI Gates, MCP Server, and Static Studio Site` |
| **Single check** | `npm run check` (`npm test && npm run gate`; run directly, exit 0 required before journey verification) |
| **Launch (local prod)** | `npm run studio:build && npm run assemble && npx --yes serve out -l 4173` (always time-bounded; record PID) |
| **Preview target** | `design.verseva.com` preview deployment pinned to head SHA, or local assembled `out/` directory |
| **Doctor check** | `node bin/verseva.mjs --help && npm run tokens:check:all && npm run gate` |
| **Harness & handles** | `node --test` (`npm test`), Studio Vitest + axe (`npm --prefix studio test`), and headless Chrome suite (`npm run test:served`) driving ARIA roles and landmarks |
| **Evidence path** | `.verify/<head-sha>/` locally (gitignored) + attach Before/After screenshots to the PR body |
| **Cleanup** | Stop local preview servers by recorded PID (`kill $(cat .verify/server.pid)`) and verify port is free (`lsof -i :4173`) |

## Core User Journeys

Add one file per user-facing feature under [`features/`](./features/) (copy [`features/_template.md`](./features/_template.md)).

| Feature | Journey File | Auth Required? | Side Effect Asserted |
|---|---|---|---|
| `Six-gate enforcement & CLI` | `test/verseva-gate.test.mjs` | No | `npm run gate` exits 0 across tokens, themes, blocks, and Studio |
| `Native token parity` | `bin/emit-swift-tokens.mjs` | No | `npm run tokens:check:all` exits 0 with zero drift across Swift, React Native, and Kotlin |
| `Assembled Studio & specimen routes` | `test/served/crawl.test.mjs` | No | All served routes return 200 with zero off-token contrast, axe, or mobile overflow errors |
