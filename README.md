# VERSEVA Design

[![npm](https://img.shields.io/npm/v/%40verseva%2Fdesign?color=D92B24&label=%40verseva%2Fdesign)](https://www.npmjs.com/package/@verseva/design)
[![gates](https://github.com/verseva/design/actions/workflows/gates.yml/badge.svg)](https://github.com/verseva/design/actions/workflows/gates.yml)
[![license](https://img.shields.io/badge/license-MIT-white)](LICENSE)

The signature design system of [VERSEVA](https://verseva.com): **VERSEVA Spatial Glass**
(Monochrome Volumetric Glass + Modular Bento in `@verseva/design@3.4.0`), 205 signature tokens
including Studio Snow (`#F6F7F8`) Light calibration, three constant frost strata
(`30px / 20px / 12px`), Floating Morph-Capsule `.cdock`, 5-Layer Tactile Haptics
(`ActionButton`, `HoldButton`, `FeedbackPill`, `haptics`, `toast.promise()`), native ports for
**Swift 6 + SwiftUI** (`VersevaDesign`), **React Native** (`@verseva/design-native`), and **Kotlin +
Jetpack Compose** (`com.verseva:design`), live gaze Fresnel optics, Data Storytelling executive
charts (`BulletChart`, `WaterfallChart`, `SlopeChart`), one energetic red accent, a fourteen-law
canon, and a six-gate pipeline (four enforcing gates including composited Spatial Glass contrast
checks, plus the advisory recipe and a11y-craft gates) that enforces it. Two CSS files, no build
step. MIT.

[![The VERSEVA Design site](https://raw.githubusercontent.com/verseva/design/main/docs/media/site-home.png)](https://design.verseva.com)

Docs, live specimens, and every example below run at
**[design.verseva.com](https://design.verseva.com)**.

```sh
npm i @verseva/design
```

```html
<link rel="stylesheet" href="node_modules/@verseva/design/tokens.css">
<link rel="stylesheet" href="node_modules/@verseva/design/components.css">
```

Consumer surfaces boot light (`<html data-theme="light">`); consoles run the dark
default. `templates/starter.html` is a working single-file starting point.

## VERSEVA Spatial Glass & Tactile Haptics (3.3)

`@verseva/design@3.3.0` expands **VERSEVA Spatial Glass** to **205 signature tokens**, calibrates
Light mode Z0 to luminous **Studio Snow (`#F6F7F8`)**, promotes the **Floating Morph-Capsule
`.cdock`** (`44px` split Z2 glass capsules blooming to `212px` with zero layout shift), and ships
the **5-Layer Tactile Haptics** kit while keeping 100% of CRAFT invariants intact:

- **Three constant frost strata (`30px / 20px / 12px`) & Studio Snow Light (`#F6F7F8`):** Z0
  grounds the viewport in a calm, strictly achromatic single-dome overhead studio ambient field
  (`--z0-field` on `#070809` Dark / `#F6F7F8` Studio Snow Light; `--surface-sunken: #ECEEF0`; zero
  background grid lines, zero diagonal ribbons); Z1 Bento and metric platters (`.glass-z1` /
  `.bento-tile`, `--r-bento: 20px` + concentric `--r-inner: 12px`) float on constant `20px` Medium
  Optical Frost with a double-edge meniscus and static 120px monochrome sandblast micro-grain; Z2
  floating chrome (`.glass-z2` / `.spatial-dock` / `.modal-sheet` / `.navshell`) floats on constant
  `30px` Heavy Spatial Frost; Tier 3 Clear Crystal Capsules (`.cmd-pill` / `.glass-pill`) float on
  constant `12px` Clear Crystal.
- **Floating Morph-Capsule `.cdock`:** replaces the 72px bare-canvas tenant column with a sticky
  `44px` slot holding two content-hugging floating Z2 (`30px` blur) capsules (`r=16px`, `5px`
  inset), a concentric `34x34px` (`r=11px`) solid inverted active squircle, borderless high-contrast
  inactive initials, zero-layout-shift `212px` hover/`:focus-within` Glass Bloom revealing full
  tenant names and live counts, and an optional `Pin` lock.
- **5-Layer Tactile Haptics (`ActionButton`, `HoldButton`, `FeedbackPill`, `haptics`,
  `toast.promise()`):** physical spring compression (`--tactile-press-scale: 0.972`,
  `--tactile-icon-scale: 0.92`) with pointer-origin achromatic caustics (`--tactile-caustic`,
  `260ms`) and SSR-safe vibration + opt-in Web Audio micro-ticks (`sound: true`, off by default);
  width-locked morphing async `ActionButton` (pending shimmer -> animated checkmark or
  `--tactile-shake: 4px` error shake + retry); 900ms destructive `HoldButton` with escalating
  25/50/75% ticks; optimistic row `.is-pending` / `.is-confirmed` / `.is-rejected` rollback; and
  Dynamic Spatial Glass `FeedbackPill` + stacked `toast.promise()`. Tune intensity globally or per
  container via `[data-tactile="subtle"|"expressive"]`.
- **Calm optical wells for dense reading:** long-form editorial prose (`> 65ch`), dense
  multi-column tables, charts, and multi-field forms sit inside recessed `.glass-well` containers
  (`--glass-well`).
- **Live gaze Fresnel optics at locked 60fps:** pointer hover and keyboard `:focus-within` wake
  `--gx`/`--gy` Fresnel borders (`0.34 -> 1.0`) with zero-overshoot `linear()` spring lift
  (`translateY(-1.5px)`), constant `backdrop-filter` blur per Z-tier (zero hover blur repaint
  jank), and zero sibling opacity dimming.
- **Data storytelling kit (`@verseva/design/react/viz`):** pairs `Sparkline`, `LineChart`, `Bars`,
  `HBars`, `Ring`, `ActivityStrip`, and `Trend` with three executive storytelling charts
  (`BulletChart`, `WaterfallChart`, `SlopeChart`) and framing recipes (`.viz-story-hd`,
  `.viz-takeaway`, `.viz-callout`, `.viz-direct-lbl`, `.viz-annotation`, `.viz-guide`) built around
  action titles, muted monochrome context + single `--data-3` spotlight, and direct labeling.
- **Verified optics & assistive fallbacks:** max non-accent RGB channel delta `<= 5` across Dark
  and Light (zero blue-slate shadows), worst-case peak-light + live-gaze WCAG AA headroom,
  automatic solid fallbacks (`--glass-z1-solid` / `--glass-z2-solid`) under
  `@media (prefers-reduced-transparency: reduce)` and `[data-reduced-transparency="true"]`, and
  complete tactile suppression under `prefers-reduced-motion: reduce` / `[data-reduced-motion="true"]`.

## The chapters

Every chapter is preview-first: live specimens, a Show code toggle, snippets
extracted from the specimens themselves so the docs cannot drift.

<table>
  <tr>
    <td width="50%">
      <a href="https://design.verseva.com/components"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-components.png" alt="Components: live specimens with Show code"></a>
      <p align="center"><b>Components</b> · the contract, every state, copy the code</p>
    </td>
    <td width="50%">
      <a href="https://design.verseva.com/data-viz"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-dataviz.png" alt="Data viz: numbers on marks, live two-series chart"></a>
      <p align="center"><b>Data viz</b> · numbers on the marks, axes are a luxury</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://design.verseva.com/motion"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-motion.png" alt="Motion: live curve race, replayable demos, theme wipe"></a>
      <p align="center"><b>Motion</b> · enter decelerating, exit accelerating, attention is finite</p>
    </td>
    <td width="50%">
      <a href="https://design.verseva.com/distribute"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-distribute.png" alt="Distribute: CLI, registries, agents, themes"></a>
      <p align="center"><b>Distribute</b> · the CLI, your registries, agents with proof</p>
    </td>
  </tr>
</table>

## The gallery

Fully coded, fully interactive example sites. Every one passes the six-gate suite; every
one is one command away: `npx verseva block add <name>`.

<table>
  <tr>
    <td width="50%">
      <a href="https://design.verseva.com/gallery/pulse"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-pulse.png" alt="Pulse: the analytics console"></a>
      <p align="center"><b>Pulse</b> · the viz kit assembled, crosshair hover, range toggle</p>
    </td>
    <td width="50%">
      <a href="https://design.verseva.com/gallery/launch"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-launch.png" alt="Launch: the motion kit assembled"></a>
      <p align="center"><b>Launch</b> · line reveal, rolling stats, magnetic CTA, theme wipe</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://design.verseva.com/gallery/three-hero"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-three-hero.png" alt="Three.js hero reading the tokens at runtime"></a>
      <p align="center"><b>Signal Foundry</b> · a Three.js hero reading the tokens at runtime</p>
    </td>
    <td width="50%">
      <a href="https://design.verseva.com/gallery/console"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-console.png" alt="Ops console with org switcher, rail, notifications and What's new"></a>
      <p align="center"><b>Ops console</b> · org switcher, rail, notifications, What's new</p>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <a href="https://design.verseva.com/gallery"><img src="https://raw.githubusercontent.com/verseva/design/main/docs/media/site-gallery.png" alt="The gallery: 6 curated Spatial Glass examples with preview and code"></a>
      <p align="center"><b>The gallery</b> · 6 curated Spatial Glass examples (including Northwind Cloud pricing and Kestrel Ops CRUD), live previews, code one click away</p>
    </td>
  </tr>
</table>

## React, source-distribution

The shadcn model, held to the signature: components land in YOUR project as typed,
dependency-free source you own, and the gate suite can prove the result stayed
on-signature, which is the part no other system does.

```sh
npx verseva init                                     # or: npx verseva init --framework next|vite|astro
npx verseva add button action-button hold-button feedback-pill haptics field toast confirm-dialog spatial-glass console-shell console-nav org-switcher tenant-dock account-capsule console-topbar whats-new viz motion
npx verseva add combobox popover drawer sheet callout state-view data-table copy-button pagination progress
npx verseva block add pulse                          # also: three-hero, console, launch, pricing, crud-detail
npx verseva add email                                # self-contained transactional email template (also: deck, document)
npx verseva list
npx verseva brief button   # source + the laws that bind it + its contract section
npx verseva doctor         # version lag + local contract-class overrides
npx verseva board --manifest themes.json
```

Upgrading from 1.1.0 or 1.2.0: re-add `menu` first (`npx verseva add menu --force`). `add` keeps files you already have, and the console shell parts need the 1.3.0 Menu.

Upgrading a project created before 1.9.0: re-add `console-state` and `console-shell` when you add `tenant-dock` (`npx verseva add console-state console-shell tenant-dock --force`). `add` keeps files you already have, and the dock needs the 1.9.0 versions of both. `--force` rewrites those files and `cx`, so re-apply your local edits afterwards.

`tenant-dock` is the console shell's level-one switcher: a column of tiles before the sidebar, in the DOM only when the user can switch between two or more top-level tenants. Showing or hiding the dock is presentation, never access control. The host decides which tenants a user may see and enforces every switch and every request server-side; the list passed in is the output of that check, not a substitute for it. Never pass a tenant the user may not enter and hide it with CSS or `className`: the list is sent to the browser. Treat the id passed to `onSwitch` as untrusted and re-check membership on the server at the moment of the switch.

What a tenant is belongs to the host. A tile is any top-level place the user can stand in: a group that owns several companies, a company that belongs to no group, a personal space, an operator console. The part does not care and has no `kind`; a tile reads differently through its `logo` and its `name` (the tip and the accessible name). What the host owes the dock:

- **Ids and names.** List a tenant only after the user has accepted membership. Use opaque, server-issued ids that cannot collide across kinds: the dock keeps the first of two entries that share an id. Clean names server-side: lookalike characters and bidirectional control characters can make one tile pass for another.
- **Logos.** A logo a tenant uploaded is untrusted input: render it as an `<img>` from your own host or an allow-listed one, sanitize or rasterize SVG uploads server-side, and never pass tenant markup through `dangerouslySetInnerHTML`.
- **Raw HTML.** A tenant's name lands in `aria-label`, `data-tip` and the initials text: escape it for each context, or use a template engine that escapes by default. React does this for you.

A tenant may carry `section: 'top' | 'main' | 'bottom'` (default `'main'`). Top tiles come first, then a short divider, then main tiles; bottom tiles are pinned to the foot of the dock. Each section keeps the order you pass. A list with no sections renders exactly as in 1.9.0. The section is placement, not a kind: the part still does not know what a tile is.

`add` resolves dependencies and refuses nothing you can't edit; `block add` copies a
full working page with its css hrefs pointed at `node_modules`. The registry is
`registry.json` in this package; every listed file ships in the tarball.

Experimental: the same parts import straight from the package, `import { Sparkline } from '@verseva/design/react/viz'`. It is raw `.tsx` source, so your bundler transpiles it (in Next.js, add the package to `transpilePackages`), and prop shapes may change in a minor release until the export is declared stable.
The source is type-checked under your compiler flags: it typechecks clean under `strict` plus `noUncheckedIndexedAccess`, on `@types/react` 18 and 19.
In a server component, import default labels and limits from the pure modules (`command-state`, `console-state`, `widget-state`, `labels`), not from the client file that re-exports them.

`add` also takes `@namespace/item` (mapped in `verseva.json` under `registries`),
full URLs, and local `.json` item files, and `npx verseva build` flattens YOUR
registry into hostable per-item JSON so anyone can distribute on the same rails.
Contained by construction: written names flatten to basenames, symlink destinations
are refused, only source extensions install, fetched items must embed content, deps
stay on their item's origin, and registries are https-only.

## Doctor

```sh
npx verseva doctor            # text report
npx verseva doctor --json     # one JSON object on stdout
npx verseva doctor --strict   # exit 1 when any override exists
```

Two kinds of drift, in one report: how far the installed `@verseva/design` lags
the latest release, and every rule in YOUR CSS that targets a package class
(the contract class set from `components.css`), as file, line and selector.
The installed version comes from `package-lock.json`, else an exact pin in
`package.json`; the latest comes from one HTTPS GET to the public npm registry
(5 second timeout, no redirects, an answer over 1 MB counts as unknown). Offline
it prints `latest unknown` and still reports overrides. It reads only inside the
working directory: no symlinks are followed, `node_modules`, dot directories and
the `verseva.json` `dir` are not scanned, and a CSS file over 1 MB is skipped and
named. Exit 0 always, 1 under `--strict` with an override, 2 on error; a reader
that closes the pipe early (`| head`) does not change the code.

Limits: a malformed or symlinked `verseva.json` stops the CLI with exit 1 before
doctor runs, as it does for every command. Only `package-lock.json` is read, so a
pnpm or yarn lockfile, a range or operator pin such as `=1.4.0` with no
`package-lock.json`, and a workspace or `file:` package all report installed
unknown.

`--json` (schema 1):

```json
{
  "schema": 1,
  "package": "@verseva/design",
  "declared": "^1.5.0",
  "installed": "1.5.0",
  "installedFrom": "package-lock.json",
  "latest": "1.7.0",
  "lag": { "major": 0, "minor": 2, "patch": 0 },
  "state": "behind",
  "overrides": [
    { "file": "src/app.css", "line": 5, "selector": ".checkout .btn", "classes": ["btn"] }
  ],
  "skipped": []
}
```

`declared` is the range in `package.json` (or `null`), `installed` and
`installedFrom` are `null` when no version can be read, `latest` and `lag` are
`null` when the registry is unreachable. `state` is `behind`, `current` or
`ahead` (`null` with `lag`); a prerelease is behind its release. `lag` counts the
first numeric level that differs, the levels below it 0 (all 0 unless `behind`).
`skipped` lists CSS files not scanned, as `{ "file", "reason" }` (`over 1 MB`).
`:not()`, `:has()` and other filtering pseudo-classes do not count as targeting
a class; `:is()` and `:where()` do. `overrides` holds one row per selector (a
selector list gives one row per member), sorted by file then line; `file` is a
POSIX path relative to the working directory.

## Board

```sh
npx verseva board --manifest themes.json              # a free port
npx verseva board --manifest themes.json --port 4390
```

Every contract specimen (the Components page) under any theme a local manifest
names, on `http://127.0.0.1:<port>/`, so a theme is seen on the whole system
before it ships. Themes stay private: the manifest and the theme files live in
your project, never in this package. Pick a theme from the switcher in the
topbar; `?brand=<id>` opens one directly; an edit to a theme file shows on reload.

```json
{
  "themes": [
    { "id": "acme", "label": "Acme", "css": "brand/theme.css", "bans": ["glass"] }
  ]
}
```

`id` is the theme's `[data-brand]` slug (lowercase letters, digits, dashes);
`label` is text (1 to 64 characters); `css` resolves against the working
directory. `templates/theme-manifest.example.json` names the four presets and
runs from the package root.

Two checks sit above the specimens, for the theme and mode on screen. Contrast:
every pair in `bin/contrast-pairs.mjs`, its alpha composited over the real
backdrop (the contrast gate's math, read from the live computed tokens), with
its ratio, its floor (4.5 body, 3 large text and UI parts) and pass or fail.
Bans: `bans` (optional) names materials the theme bans, each proven on every
specimen a row in `bin/board-bans.mjs` names. A ban passes only when every row
matches at least one specimen and holds on all of them.

| Ban | Check | Specimen | Property | Expected |
|---|---|---|---|---|
| `glass` | theme adds no glass | `.card` | `backdrop-filter` | `none` |
| `glass` | glass blur nulled | `.navshell`, `.bulkbar` | `backdrop-filter` | `blur(0px)` (or `none`) |
| `glass` | glass specular rim and inset nulled | `.glass`, `.cside` | `background-image`, `--glass-inset`, `--glass-rim` | `none` |
| `bloom` | bloom nulled | `.tab.on`, `.snav a[aria-current="page"]` | `background-image` | `none` |

A ban name not in the table stops the board with one line and exit 2.

Contained by construction: the manifest and every theme must be regular files
inside the working directory (a path that leaves it, a symlink anywhere on the
path, a FIFO or a directory is refused), themes end in `.css`, and sizes are
capped (manifest 64 KB, at most 64 themes, theme 1 MB). The server binds
127.0.0.1 only, answers only a `127.0.0.1` or `localhost` Host on its port,
refuses requests a browser marks as started by another site,
serves the package's own files plus `/theme/<id>.css` by manifest id, and returns
404 for any other path however it is encoded. Every response carries
`X-Content-Type-Options: nosniff`. A bad manifest stops with one line and exit 2.

## Agents

```sh
npx verseva mcp init --client claude   # cursor | vscode
```

One zero-dependency stdio MCP server exposing 13 tools:

- **Discovery & schemas:** `list_registry`, `search_components`, `get_component`, `get_component_schema`, `get_block`, `get_brief`
- **Doctrine & tokens:** `get_tokens`, `get_laws`, `get_theming`
- **Installation & proof:** `add_component`, `audit_snippet`, `run_doctor`, `run_gate`

Agents can inspect structured component schemas, audit inline HTML/TSX/CSS snippets in-memory with
fix hints, install components with full transitive dependencies, and run `run_gate` to prove their
output stayed on-signature before calling anything done.

For static AI discovery without MCP, the built site publishes four tiered machine-readable indexes:
`design.verseva.com/llms.txt` (concise map), `design.verseva.com/llms-full.txt` (complete laws,
tokens, component contract, theming guide, and registry bundle),
`design.verseva.com/llms-components.txt` (component schemas, props, ARIA, and contract briefs), and
`design.verseva.com/llms-tokens.txt` (complete token reference and CSS custom properties).

## Native Ports (Swift 6, React Native, Kotlin)

Craft laws (all 5 theme presets in Dark `#070809` and Studio Snow `#F6F7F8` Light, contrast floors,
4px spacing scale, soft-large radius including `--r-bento: 20px` and concentric `--r-inner: 12px`,
motion curves, elevation, and 5-Layer Tactile Haptics profiles) are platform-invariant across Web,
Apple, React Native, and Android under the **D12 Native Platform Boundary** (`docs/laws.md` Law 13).
Swift 6 and Kotlin exclude web-only CSS material tokens (`--z0-*`, `--glass-*`, `--nav-*`,
`--accent-bloom`, `--surface-body`, `--r-pill`) to inherit native Liquid Glass / `Capsule` and
Compose `CircleShape` optics, while React Native emits `VERSEVA_MATERIALS` fallback tokens and
`VERSEVA_RADIUS.pill` for `expo-glass-effect` / `expo-blur` with mandatory reduced-transparency and
reduced-motion fallbacks.

| Platform | Artifact | Install / Consume |
|---|---|---|
| **Swift 6 + SwiftUI** | `VersevaDesign` (`Package.swift`) | SwiftPM: `https://github.com/VERSEVA/design` (`from: "3.4.0"`) |
| **React Native** | `@verseva/design-native` (`packages/react-native/`) | `npm install @verseva/design-native` (optional Expo / RN peers) |
| **Kotlin + Jetpack Compose** | `com.verseva:design` (`kotlin/`) | `implementation("com.verseva:design:3.4.0")` (zero Material 3) |

All three native token sets are emitted deterministically from `bin/token-resolver.mjs` and verified
in CI:

```sh
npm run tokens:emit:all
npm run tokens:check:all
```

Full setup, API reference, D12 boundaries, and the 5-Layer Tactile Haptics cross-platform parity
table live in [`docs/native.md`](docs/native.md).

## Themes

Four accent presets ship gate-proven across all four theme axes (base and brand,
dark and light): `cobalt`, `forest`, `violet`, `slate`.

```sh
npx verseva theme add cobalt
```

Link it after `tokens.css`, set `<html data-brand="cobalt">`. One accent, matte
(law 3): a preset re-values the accent axis only.

## What's in the box

| Path | What |
|---|---|
| `tokens.css` | The signature: color ladders, one accent, type trio, 4px spacing scale, radius posture, elevation, motion, data-viz ladder. Dark default, one light flip block, `[data-brand]` theming |
| `components.css` | The component contract: buttons, fields, cards, tables, badges, toasts, modals, chips, stats, the viz kit, the motion kit, the navshell, plus scale-mapped spacing utilities (`mt-5`, `pb-4`, `gap-3`). Every contract state ships |
| `tailwind.css` / `preset` | The Tailwind bridge for utility-first stacks |
| `bin/` | The gate suite (below) |
| `docs/` | The laws, token reference, component contract, theming guide, and multi-platform native ports guide (`docs/native.md`) |
| `templates/starter.html` | Delete the copy, keep the bones |

## The gate suite

Taste here is enforced, not hoped for. Six gates (four enforcing plus two advisory: `recipe` and
`a11y-craft`), one argument set, optional `--json` structured diagnostics (`{ ok, gates, findings }`),
and `--strict-recipe` to promote recipe to enforcing; exit 0 ships:

```sh
npx verseva-gate --tokens node_modules/@verseva/design/tokens.css src
```

| Gate | Fails on | Exception |
|---|---|---|
| `verseva-hex-gate` | Any hardcoded hex, `rgb()`, `rgba()`, `hsl()`, `hsla()`, or `oklch()` literal not drawn from tokens | `hex-ok` + reason |
| `verseva-contrast-gate` | A token pair below 4.5:1 body / 3:1 parts, in dark, light, `prefers-contrast: more`, any `[data-brand]` block, or composited Spatial Glass worst-case peak Z0 light + live gaze and `--glass-well` floors, alpha composited | none: craft law |
| `verseva-spacing-gate` | Inline margin/padding/gap (the seam law), multi-line JSX style objects included | `sp-ok` + reason |
| `verseva-type-gate` | Off-token faces, consumer sizes below 11px (preserving 9.5-10.5px Law 4 mono microlabels), Tailwind `text-[Npx]`, uppercase mono, `font:` shorthand | `type-ok` + reason |

Two advisory gates run after the four and print under an `advisory:` heading without changing the
exit code (stopped after 60 seconds; `--no-advisory` skips them):

- **`verseva-recipe-gate`:** reports buttons, tables, fields, selects, dialogs, and
  `role="alertdialog"` elements built without the contract's classes, plus a project that consumes
  none of the signature material (`--glass-*`, `--nav-*`, `--accent-bloom`, or a material class).
  Pass `--strict-recipe` (or `strictRecipe: true` in `verseva.json`, or run `verseva-recipe-gate --strict`) to fail on findings.
- **`verseva-a11y-craft-gate`:** static accessibility and craft audit catching `outline: none`
  without `:focus-visible`, undefined `var(--*)` without fallbacks, non-semantic clickable
  `<div>`/`<span>`, custom animations or `backdrop-filter` missing reduced-motion /
  reduced-transparency guards, em dashes, retired `.stop`, lazy `"Are you sure?"` prompts,
  `action-footer-order` violations (Split-End Action Grammar DOM order and overlay `.btn-secondary`
  Cancel buttons), `achromatic-neutrality` (non-accent neutral RGB channel spread `> 6`), and
  `hover-blur-jank` (`backdrop-filter: blur(...)` mutation inside `:hover`, `:focus`,
  `:focus-within`, or `:active` selectors). Waive a single line with `craft-ok: <reason>`; run
  standalone with `--strict` to exit 1.

| Control | Effect |
|---|---|
| `recipe-ok: <reason>` | Waives one element: inside its tag or on the line above. The reason is required |
| `recipeAllow` in `verseva.json` | Path substrings the recipe gate skips |
| `material` in `verseva.json` | `"full"` (default) runs the material census; `"none"` skips it |

Wire it into your build:

```json
{
  "gate": "verseva-gate --tokens node_modules/@verseva/design/tokens.css --tokens src/theme.css src",
  "build": "npm run gate && next build"
}
```

## The laws, shortest form

1. One accent, matte. An accent that is everywhere is not an accent.
2. Mono is for machines. Everything a human reads is body type.
3. Sections must breathe. Space comes from the scale, never inline margins.
4. Hierarchy from fill, not size. Equal-sized pairs; the fill says which leads.
5. No hand-picked hexes. Every color comes from tokens; the gates decide.

The full fourteen, dated and amended in the open, live in [`docs/laws.md`](docs/laws.md).

## Theming

Brands re-value the same roles in one `[data-brand="slug"]` block; structure never
changes, and the contrast gate measures every brand block as its own theme. Recipe in
[`docs/theming.md`](docs/theming.md). Appearance (`data-theme`) and brand accent are
independent axes.

## Credit

Finished work built on the system may carry the line, in the display face:

**Built on VERSEVA Design.**

MIT © Verseva Services Corp
