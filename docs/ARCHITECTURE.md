# Architecture: design

Concise system map for humans and AI roles (`Software Architect`, `Software Engineer`, `Security Specialist`, `UI/UX Designer`). Update this file whenever a package export, native emitter, or enforcement gate changes.

## 1. System Overview

- **Primary surface:** `CSS Design System Package, CLI / MCP Server, Six-Gate Linter Suite, Native Token Ports, and Static Studio Site`
- **Core responsibility:** `Owns the VERSEVA Spatial Glass token contract (tokens.css, themes/), component CSS contract (components.css), Tailwind preset, React source primitives (react/), native ports (SwiftUI, React Native, Kotlin/Compose), 13-tool MCP server, six enforcement gates (hex, contrast, spacing, type, recipe, a11y-craft), and the Studio documentation site. Delegates application routing, authentication, persistence, and domain state to consuming applications.`

## 2. Directory Map

| Path | Owns | Boundary Rule |
|---|---|---|
| `tokens.css`, `components.css`, `themes/`, `tailwind.*` | Canonical CSS custom properties, Spatial Glass component styles, Tailwind bridge | Zero build step required for CSS consumers; every hex color originates in `tokens.css` or `themes/*.css` |
| `bin/` | `verseva` CLI, `verseva-mcp` stdio server, six enforcement gates, and native token emitters | Node 22+ standard library only; zero external runtime npm dependencies |
| `react/`, `blocks/`, `templates/` | Copy-or-import React primitives and standalone HTML reference blocks | Must pass `npm run gate` and `npm run typecheck` across React 18 and React 19 |
| `swift/`, `kotlin/`, `packages/react-native/` | Generated and maintained native platform ports (`VersevaDesign`, `@verseva/design-native`, `com.verseva:design`) | Generated token files must stay in lockstep with `tokens.css` (`npm run tokens:check:all`) |
| `studio/`, `site/`, `scripts/` | Vite + React documentation studio and static `out/` site assembler | `studio/` holds dev-only dependencies; assembled output must pass `gate:studio` and `test:served` |
| `test/` | Node built-in unit tests (`test/*.test.mjs`) and served Chrome probes (`test/served/*.test.mjs`) | Every gate rule and CLI flag carries positive and negative fixture coverage |
| `.agents/` | Descriptive AI role cards, repo skills, enforced rules | Vendor-neutral Markdown only |

## 3. Security Invariants

- **Identity source:** `Public stateless open-source package and local developer CLI (no user authentication or database)`
- **Data isolation:** `CLI gates and MCP tools read local workspace files read-only unless an explicit scaffold/init subcommand is invoked`
- **Privileged credentials:** `No runtime secrets; npm publish token (NPM_TOKEN) exists only inside GitHub Actions release environment on hosted ubuntu-latest runners`

## 4. Concurrency Hotspots

| Path / Feature | Mechanism | Proof Test |
|---|---|---|
| `Served headless Chrome test suite` | `Sequential port/browser isolation (--test-concurrency=1 in npm run test:served)` | `test/served/*.test.mjs` |

## 5. External Integrations & Environment Variables

List variable **names only** (never values):

| Integration | Env Var Names | Failure / Timeout Posture |
|---|---|---|
| `npm Registry (release CI only)` | `NPM_TOKEN`, `NODE_AUTH_TOKEN` | `Fails closed in publish.yml if prepublishOnly (npm test && npm run gate) exits non-zero` |

## 6. One-Way Doors (Owner Approval Required)

- Removing or renaming public CSS custom properties in `tokens.css` or `components.css` class contracts
- Breaking `package.json` `exports` paths, `bin` entrypoints, or gate CLI exit-code contracts
- Changing the fourteen-law design canon (`docs/laws.md`) or relaxing an enforcing gate rule
- Publishing a new semver version to the public npm registry
