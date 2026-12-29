# Changelog

## [3.5.0] - 2026-12-29

The **240 Volumetric Optical Icons, Unified Z2 Select & Table System** release. `@verseva/design@3.5.0` ships 240 bespoke Dual-Plane Volumetric Optical VERSEVA icons (`@verseva/design/react/icons`, `./react/icon-data`, `./icons/*`), a unified Spatial Glass Z2 dropdown system and upgraded `SelectField`, and the ratified table grammar (per-column logical alignment, `.table-frame` collective wrapper, grouped `DataTable`, and `TableActions` joined icon `.btn-group` with trailing Top-Layer overflow `<Menu>`), enforced by `verseva-a11y-craft-gate`.

### Added

- **240 Dual-Plane Volumetric Optical VERSEVA icons (`icons/`, `react/icons.tsx`, `react/icon-data.ts`, Studio `/icons`).** Added 240 bespoke monochrome optical icons across workspace, navigation, commerce, security, data, media, and action categories with an interactive `/icons` Studio browser and full package exports.
- **Unified Spatial Glass Z2 Select system (`components.css`, `react/select-field.tsx`, `react/select-state.ts`).** Upgraded `SelectField` and dropdown menus to a unified Z2 Spatial Glass popover surface with keyboard navigation, accessible focus management, and 208 resolved signature tokens.
- **Per-column Table alignment, `.table-frame`, grouped `DataTable`, and `TableActions` (`components.css`, `react/data-table.tsx`, `react/table-actions.tsx`, `bin/a11y-craft-gate.mjs`).** Added `data-align` logical alignment on `<th>`/`<td>`, `.table-frame` collective wrapper, single-`<thead>` grouped `<tbody class="table-group">` rendering, joined icon `.btn-group` row actions with trailing overflow `<Menu>`, and advisory craft-gate checks (`table-align-mismatch`, `table-blanket-center`, `table-stacked-ungrouped`, `table-unwrapped`, `table-row-word-buttons`).

## [3.4.0] - 2026-12-19

The **Multi-Platform Native Ports** release. `@verseva/design@3.4.0` extends VERSEVA Spatial Glass, Studio Snow (`#F6F7F8`) Light calibration, all 5 contrast-proven themes, and 5-Layer Tactile Haptics natively across **Swift 6 + SwiftUI** (`VersevaDesign` via SwiftPM), **React Native** (`@verseva/design-native`), and **Kotlin + Jetpack Compose** (`com.verseva:design`, zero Material 3 dependency) under the amended Law 13 **D12 Native Platform Boundary**, backed by deterministic cross-platform token emitters (`npm run tokens:emit:all` / `npm run tokens:check:all`) and multi-platform CI gates (`swift-check`, `kotlin-check`, React Native `tsc --noEmit`).

### Added

- **Swift 6 + SwiftUI native port (`Package.swift`, `swift/Sources/VersevaDesign/*`, `swift/Tests/VersevaDesignTests/*`, `bin/emit-swift-tokens.mjs`).**
  - Root SwiftPM manifest (`swift-tools-version: 6.0`, iOS 17+, macOS 14+) bundling the variable font trio (Archivo, Manrope, JetBrains Mono with SIL OFL 1.1 licenses) and shipping `VersevaTheme` / `VersevaBrand`, `VersevaPalette`, `.versevaTheme(brand:tactile:)`, `versevaConcentricRadius(...)`, WCAG luminance/contrast helpers, `.versevaGlass(.z1 | .z2 | .pill)` (iOS 26 / macOS 26 native `.glassEffect`, iOS 17-25 `Material`, and solid reduced-transparency fallback), `VersevaBentoTile`, `VersevaGlassWell`, `VersevaCommandPill`, `VersevaHaptics`, `VersevaActionButton` (`VersevaActionRunGate`), `VersevaHoldButton` (`VersevaHoldMilestones`), and `VersevaFeedbackPill` + `VersevaFeedbackPillController`.
  - Extended `bin/emit-swift-tokens.mjs` to emit `VersevaRadius.rInner` and `VersevaTactile` profiles (`standard`, `subtle`, `expressive`) directly from `tokens.css` modifier blocks, verified by `swift test` and `test/emit-swift-tokens.test.mjs`.
- **React Native native port (`packages/react-native/`, `bin/emit-rn-tokens.mjs`, `test/emit-rn-tokens.test.mjs`).**
  - Added `@verseva/design-native` with deterministic generated tokens (`src/tokens.generated.ts`) across all 5 themes in Dark and Studio Snow Light, `VersevaProvider` / `useVersevaTheme` / `useReducedMotion` / `useReducedTransparency`, D12 native glass wrappers (`BentoTile`, auto-nesting `GlassWell` via `SurfaceDepthContext`, `CommandPill` probing `expo-glass-effect` -> `expo-blur` -> solid fallbacks), 5-layer native haptics (`triggerNativeHaptic` probing `expo-haptics` -> `react-native-haptic-feedback` -> RN `Vibration`), `ActionButton`, `HoldButton`, `FeedbackPill` + `useFeedbackPill()`, and pure zero-DOM state machines exported at `@verseva/design-native/state`.
- **Kotlin + Jetpack Compose native port (`kotlin/`, `bin/emit-kotlin-tokens.mjs`, `test/emit-kotlin-tokens.test.mjs`).**
  - Added zero-Material-3 Android Compose library `com.verseva:design` (`minSdk = 26`, `compileSdk = 35`, Kotlin `2.0.21`, Compose BOM `2024.10.01`) with deterministic ARGB token generation (`Tokens.generated.kt`), `VersevaTheme` / `LocalVersevaPalette`, `VersevaBentoTile`, `VersevaGlassWell`, `VersevaCommandPill`, `versevaConcentricRadiusDp(...)`, `rememberVersevaHaptics()` (`HapticFeedbackConstants` with API 30+ `CONFIRM` / `REJECT`), `VersevaActionButton`, `VersevaHoldButton`, `VersevaFeedbackPill` + `rememberVersevaFeedbackPill()`, and JUnit suite `VersevaDesignTest.kt`.
- **Multi-platform token scripts, CI jobs, and canonical docs (`package.json`, `.github/workflows/gates.yml`, `docs/native.md`).**
  - Added `npm run tokens:emit:all` and `npm run tokens:check:all`, extended `npm run typecheck` to check `packages/react-native/tsconfig.json`, excluded `swift`, `kotlin`, and `packages` from web CSS gates and `scripts/assemble.mjs` (plus `Package.swift` / `Package.resolved`), added `swift-check` (`swift:6.0` container on `ubuntu-latest`) and `kotlin-check` (JDK 17 + Gradle `8.10.2` on `ubuntu-latest`) jobs into the required `test-and-gate` check, and published `docs/native.md` with setup recipes and the 5-Layer Tactile Haptics parity matrix.
- **Studio `/distribute` Native ports tabs (`studio/src/chapters/pages/distribute.tsx`).**
  - Added an interactive **Native ports** tile (`#native-ports`) with `SwiftPM`, `React Native`, and `Kotlin` install/usage/verify tabs and copy buttons, and updated `#ai-native` to point to `npm run tokens:check:all` and `/docs/native.md`.

### Changed

- **Doctrine, MCP server, and AI discovery (`docs/laws.md`, `docs/tokens.md`, `README.md`, `bin/verseva-mcp.mjs`, `scripts/generate-llms.mjs`).** Amended Law 13 (D12) to explicitly govern Apple SwiftUI, React Native, and Android Jetpack Compose alongside Web; updated `docs/tokens.md`, `README.md`, `bin/verseva-mcp.mjs` (`3.4.0` instructions, tool descriptions, and native search synonyms), and `scripts/generate-llms.mjs` to index `docs/native.md` and all three native token emitters.

## [3.3.0] - 2026-12-18

The **Studio Snow Light, Floating Morph-Capsule Dock & 5-Layer Tactile Haptics** release. `@verseva/design@3.3.0` lifts Light mode Z0 to airy **Studio Snow (`#F6F7F8`)** with calibrated glass hairlines (205 total signature tokens), upgrades `.cdock` (`TenantDock`) to the ratified **Floating Morph-Capsule** (`44px` split Z2 `30px`-blur Spatial Glass capsules blooming to `212px` with zero layout shift, strictly concentric `34x34px` `r=11px` inverted active squircle, inline tenant names + counts, and optional `Pin` toggle), and ships the complete zero-dependency **5-Layer Tactile Haptics** kit (`haptics`, `ActionButton`, `HoldButton`, `FeedbackPill`, optimistic row states, and stacked `toast.promise()`).

### Added

- **5-Layer Tactile Haptics primitives & utility (`react/haptics.ts`, `react/action-button.tsx`, `react/hold-button.tsx`, `react/feedback-pill.tsx`, `react/labels.ts`, `components.css`, `registry.json`).**
  - **Layer 1 (`react/haptics.ts`):** Pure SSR-safe tactile utility exported at `@verseva/design/react/haptics` (`HAPTIC_PATTERNS`, `isReducedMotion`, `triggerHaptic`, `stampOpticalContact`) firing `navigator.vibrate()`, pointer-origin achromatic optical contact caustics (`--px`, `--py`, `data-caustic="on"`, `260ms`), and strictly opt-in zero-asset Web Audio micro-tick synthesis (`sound: true`, off by default). Silently no-ops under `prefers-reduced-motion: reduce` and `[data-reduced-motion="true"]`.
  - **Layer 2 (`react/action-button.tsx`):** Width-locked morphing async `ActionButton` (`.action-btn`) driving `idle -> pending -> success -> idle` or `error` (`--tactile-shake` horizontal shake + retry) automatically when `onClick` returns a Promise, with `1 / 1` CSS grid width lock, animated `.tactile-check` icon, and separated polite/assertive live regions (`ACTION_BUTTON_LABELS`).
  - **Layer 3 (`react/hold-button.tsx`, `.switch`):** Pointer and keyboard (`Space` / `Enter`) `HoldButton` (`.hold-btn`) driving `--hold-p` (`0..1`) via `requestAnimationFrame` over `900ms` with escalating 25/50/75% `tick` milestones, smooth short-hold reset (`HOLD_BUTTON_LABELS`), and reduced-motion safety hold preservation, paired with liquid elongation `.switch` pending states.
  - **Layer 4 (Optimistic rows):** `.lrow.is-pending`, `.lrow.is-confirmed`, and `.lrow.is-rejected` rollback styling for likely reversible row commits (Law 10).
  - **Layer 5 (`react/feedback-pill.tsx`, `react/toast.tsx`):** Top-center Dynamic Spatial Glass `FeedbackPill` (`.fpill`) + `useFeedbackPill()` hook (`FEEDBACK_PILL_LABELS`) with persistent `role="status"` / `role="alert"` live-region transitions, paired with stacked toasts (`data-stack="0".."2"`), GPU `.toast-drain` countdown bar, and `toast.promise()` in-place pending-to-settled morphing.
- **Tactile Haptics tokens & `[data-tactile]` intensity axis (`tokens.css`, `tailwind.css`, `tailwind.preset.cjs`, `bin/token-resolver.mjs`).** Added 4 tokens (`--tactile-press-scale: 0.972`, `--tactile-icon-scale: 0.92`, `--tactile-caustic`, `--tactile-shake: 4px`, bringing the resolved signature to 205 tokens), runtime `[data-tactile="subtle"]` (`0.986 / 0.96 / 2.5px`) and `[data-tactile="expressive"]` (`0.955 / 0.89 / 5.5px`) overrides, and `[data-reduced-motion="true"]` / `@media (prefers-reduced-motion: reduce)` collapse to `1 / 1 / 0px`.
- **Interactive Tactile Haptics lab & 3.3 Studio specimens (`/motion`, `/components`).** Added a dedicated **Tactile Haptics** interactive section in `/motion` with live `Subtle | Standard | Expressive` selector, opt-in Web Audio sound toggle, and live demonstrations of all 5 layers; upgraded `DockSpecimen` (`#dock`, `#dock-rail`) in `/components` to live interactive Floating Morph-Capsule Glass Bloom with inline names/counts, added live `<ActionButton>`, `<HoldButton>`, and `<FeedbackPill>` tiles, and added a `toast.promise()` demo to `#toast`.

### Changed

- **Studio Snow Light Z0 calibration (`tokens.css`, `docs/laws.md`, `docs/tokens.md`, `docs/theming.md`).** Lifted Light `--bg` from `#E6E7EA` Mineral Alabaster to `#F6F7F8` Studio Snow (`--surface-sunken: #ECEEF0`, `--disabled-bg: #E8EAED`, overhead snow dome `--z0-field` `0.96 -> 0.40`, airy neutral graphite glass shadows) while preserving strictly achromatic RGB channel spread `<= 5`, Dark `#070809`, and all WCAG AA/AAA composited contrast floors.
- **Floating Morph-Capsule `.cdock` (`react/tenant-dock.tsx`, `components.css`, `docs/component-contract.md`, `docs/laws.md`).** Replaced the 72px bare-canvas tenant column with a sticky `44px` slot holding two content-hugging floating Z2 (`30px` blur) capsules (`r=16px`, `5px` inset), concentric `34x34px` (`r=11px`) solid inverted active squircle, borderless high-contrast inactive initials, softened neutral `.cside .switcher .otile`, zero-layout-shift `212px` hover/`:focus-within` Glass Bloom revealing `.cdock-name` + optional `.cdock-cnt` counts, and optional `pinnable` / `pinned` / `defaultPinned` / `onPinnedChange` Pin toggle (`data-pinned="true"`). Single-tenant hosts (`< 2` tenants) remain byte-for-byte dockless.
- **MCP server & registry discovery (`bin/verseva-mcp.mjs`, `registry.json`).** Registered `haptics`, `action-button`, `hold-button`, and `feedback-pill`, updated `toast` and `tenant-dock` registry metadata, expanded `INTENT_SYNONYMS` for tactile/haptics/hold/promise/morph/bloom queries, and added `pending`/`success`/`holding`/`confirmed`/`aria-pressed` state extraction plus util export parsing in `get_component_schema`.

## [3.2.0] - 2026-12-17

The **Horizon Light-Arc Cinema & Studio Polish** release. `@verseva/design@3.2.0` debuts the procedural Three.js **Horizon Light-Arc Cinema** landing page with a unified floating Z2 `30px` Spatial Dock command bar and horizontal 3-platter Z1 Bento horizon strip, brings universal icon-prefixed **Tree-Rail** section navigation to every remaining Studio page and chapter, fixes the Settings popover `"Spatial Glass"` pill spacing, and cleanly retires the legacy Asset Library (`/library`) with permanent `308` redirects to `/gallery`.

### Added

- **Horizon Light-Arc Cinema 3D landing stage (`studio/src/front/HorizonArcStage.tsx`, `FrontDoorPage.tsx`, `front.css`).** Added a client-only lazy-imported Three.js + GLSL procedural Horizon Light-Arc (parabolic incandescent optical core, volumetric optical sheath, secondary counter-arc, smoked-glass Dark / sculpted mineral-quartz Light planetary horizon limb with Fresnel crescent rim, 260 deterministic bokeh dust motes, damped pointer parallax, and 2D Canvas fallback) framing the centered monumental headline, a unified floating Z2 `30px` Spatial Dock command bar (`Get started`, `Browse`, copyable `$ npm i @verseva/design` pill, `npm | CLI`), and a 3-platter horizontal Z1 Bento telemetry strip straddling the horizon line, pushing the 4 entry tiles cleanly below the first fold.
- **Universal Tree-Rail sectioning across all Studio pages & chapters (`PageToc.tsx`, `chapters-model.mjs`, `studio.css`, 8 chapter/Studio pages).** Extended the icon-prefixed Tree-Rail navigator and `.cwb-sec-hd` visual section groups across `/motion` (4 groups), `/distribute` (3 groups), `/foundations` (4 groups wrapping all 8 preserved anchor IDs), `/web-ui` (2 groups), `/decks` (2 groups), `/docs-pdf` (2 groups), `/widgets` (4 sections with sub-anchors), and `/gallery` (2 groups).

### Fixed

- **Settings popover (`ColorPanel`) Spatial Glass pill clipping & spacing (`ColorPanel.tsx`, `studio.css`, `studio/test/color-panel.test.tsx`).** Moved `Material` (`Spatial Glass | Reduced`) onto its own full-width row and paired `Density` (`Default | Compact`) beside `Gaze optics` (`On | Off`) with `minmax(max-content, 1fr)` segment tracks and balanced `var(--s-3)` / `var(--s-4)` spacing so `"Spatial Glass"` never overflows or clips on desktop or mobile.

### Removed

- **Legacy Asset Library (`/library`, `studio/public/library/`, `studio/src/library/`, legacy Three.js stage/exporter files).** Removed 5.9 MB of superseded pre-Spatial-Glass 3D GLBs, thumbnails, and library pages/nav entries while keeping `three` for the Horizon Light-Arc landing stage and adding permanent 1-hop `308` redirects from `/library` and `/library/:path*` to `/gallery` in `vercel.json`.

## [3.1.1] - 2026-12-17

Surgical Light-mode `.glass-well` / `.inset-well` calibration patch (building cleanly on `3.1.0` with zero breaking changes vs `3.0.1` so downstream apps upgrade directly to `3.1.1`).

### Fixed

- **Light-mode top-level `.glass-well` / `.inset-well` luminance on Z0 (`tokens.css`, `components.css`, `docs/laws.md`, `docs/tokens.md`, `tailwind.css`, `tailwind.preset.cjs`).** Calibrated Light `--glass-well` from `rgba(15, 16, 19, 0.065)` (which compounded over `#E6E7EA` Mineral Alabaster into muddy `#D8D9DD`, making top-level dense tables read muted/disabled) to luminous matte quartz `rgba(255, 255, 255, 0.88)` (`#FCFCFD` composited, crisp `rgba(15, 16, 19, 0.10)` border, subtle `0 1px 2px rgba(15, 16, 19, 0.04)` edge lift, strictly achromatic RGB delta `<= 4`), while keeping Dark `--glass-well` (`rgba(6, 7, 9, 0.68)`) untouched.
- **Scoped nested platter recess (`tokens.css`, `components.css`).** Added `--glass-well-nested`, `--glass-well-nested-border`, and `--glass-well-nested-shadow` (`rgba(15, 16, 19, 0.055)` Light / `var(--glass-well)` Dark), auto-applied via `:where(.glass-z1, .bento-tile, .glass-z2, .spatial-dock, .modal-sheet) :is(.glass-well, .inset-well)` so wells nested inside bright white Z1/Z2 platters keep their subtle physical recess.
- **Assistive fallbacks & dual contrast gate (`tokens.css`, `components.css`, `bin/contrast-gate.mjs`).** Added explicit solid `--glass-well` (`var(--surface)`) and `--glass-well-nested` (`var(--surface-2)`) overrides under `prefers-reduced-transparency: reduce`, `[data-reduced-transparency="true"]`, and `[data-sim-transparency="reduce"]` plus `prefers-contrast: more` high-contrast borders (`>= 3:1`), and upgraded `verseva-contrast-gate` to audit both `glass-well+z0` and `glass-well-nested+z1` at `4.5:1` across all text rungs.

## [3.1.0] - 2026-12-17

The **Spatial Glass Refinement & Data Storytelling** release. `@verseva/design@3.1.0` calms the Z0 studio backdrop into a single overhead ambient dome (removing background grid lines and busy diagonal ribbons), fixes browser tab favicon legibility with an optically scaled rounded obsidian squircle, ships executive Data Storytelling chart primitives (`BulletChart`, `WaterfallChart`, `SlopeChart`) and framing CSS, upgrades `/decks` and `templates/deck.html` to an 8-slide SCR Executive Presentation suite with Dot-Dash storylining, organizes `/components` into 8 clean sections (68 parts including flagship Spatial Glass specimens), and curates `/gallery` down to 6 flagship Spatial Glass example sites.

### Added

- **Executive Data Storytelling primitives (`react/viz.tsx`, `components.css`, `docs/component-contract.md`).** Added `BulletChart` (`BulletItem`, Stephen Few target-vs-actual qualitative bands + actual bar + vertical target tick + single `--data-3` spotlight), `WaterfallChart` (`WaterfallStep`, variance bridge from start through `--success`/`--danger` deltas to net total with direct value labels and baseline), and `SlopeChart` (`SlopeSeries`, before-vs-after slopegraph with collision-resolved direct left/right labels and optional crimson spotlight series), alongside Data Storytelling framing recipes (`.viz-story-hd`, `.viz-takeaway`, `.viz-callout`, `.viz-direct-lbl`, `.viz-annotation`, `.viz-guide`, `.viz-guide-row`), non-focus widget tile accent neutralizers, reduced-motion, coarse-pointer, and forced-colors support.
- **8-slide SCR Executive Presentations (`/decks`, `templates/deck.html`).** Expanded the 16:9 Spatial Glass presentation stage and self-contained deck template to 8 consulting-grade SCR archetypes (Cover, SCR Summary Bento, Situation KPIs, Complication Spotlight, Root Cause Waterfall Bridge, Before-vs-After Resolution, 3-Phase Roadmap, Decision Ask) with a live `Slide | Dot-Dash Storyline` view toggle and Dark/Light slide preview switch.
- **Flagship Spatial Glass specimens & 8-section Components hub (`/components`).** Grouped all 68 component specimens into 8 hole-free sections (`Spatial Glass`, `Actions & Controls`, `Forms & Inputs`, `Navigation`, `Overlays & Dialogs`, `Data Display`, `Feedback & Status`, `Console & Workspace`) with flagship `SpatialStage`/`BentoGrid`, `SpatialDock`/`CommandPill`, and `GlassWell` live specimens and clean top-level section navigation.

### Changed

- **Calm single-dome Z0 studio backdrop (`tokens.css`, `docs/laws.md`, `docs/tokens.md`, `docs/theming.md`, `README.md`).** Removed both `64px` `repeating-linear-gradient` grid layers and diagonal light ribbons from `--z0-field` in Dark and Light modes, leaving a single serene monochrome overhead ambient studio dome (`0.085` peak Dark / `0.72` soft alabaster highlight Light) behind Z1/Z2 Spatial Glass platters.
- **Curated 6-example Spatial Glass Gallery (`/gallery`, `site/examples/`, `blocks/`).** Upgraded the 6 flagship examples (`three-hero`, `pulse`, `console`, `launch`, `pricing`, `crud-detail`) to VERSEVA Spatial Glass with hole-free Bento rows and pruned legacy matte mocks from the gallery showcase (preserving CLI block compatibility and 308 redirects).

### Fixed

- **Sharp VERSEVA browser tab favicon & app icons (`studio/scripts/seo-kit.mjs`, `studio/test/seo-kit.test.ts`).** Added optical `faviconPlacement()` scaling so `icon.svg` (`512x512`) renders a rounded obsidian squircle (`rx="112"`) with a subtle `0.22` contrast border ring and a crisp `#FFFFFF` emblem at 74% width (`0.72` secondary wings), `favicon.ico` (`16x16` and `32x32`) rasterizes a transparent-corner rounded squircle (subtle 1px ring at 32px) with a 74% white emblem masked strictly to the squircle boundary, app icons (`180`, `192`, `512`) render at 60%, `icon-maskable-512.png` sits cleanly inside Android's 80% safe zone at 54%, and `og.png` (`1200x630`) keeps its full 1/3 social-card clear space.

## [3.0.1] - 2026-12-17

Fast-track polish patch for `@verseva/design@3.0.0` so downstream apps adopt a calmer Spatial Glass Z0 canvas and a razor-sharp browser tab emblem immediately.

### Changed

- **Calm, grid-free Z0 studio field (`tokens.css`, `docs/tokens.md`).** Stripped the `64px` calibration grid lines (`repeating-linear-gradient`) and diagonal light ribbons from `--z0-field` in both Dark and Light modes, leaving a single calm, strictly achromatic overhead studio dome (`0.085` Dark / `0.72` Light peak) so Z1/Z2 volumetric glass platters stand cleanly without background noise.
- **Legible browser tab favicon and app icon scaling (`studio/scripts/seo-kit.mjs`).** Upgraded `icon.svg` and `favicon.ico` (16px + 32px) from a 33% square tile (`5.3px` wide at 16px) to a bold `72-74%` VERSEVA mark inside a rounded obsidian squircle with a subtle glass perimeter rim and boosted `.72` overlapping wing opacity so the mark stays crisp on dark and light browser tabs. Scaled `apple-touch-icon.png` / `icon-192.png` / `icon-512.png` to `60%` and `icon-maskable-512.png` to `54%` while preserving `og.png` full clear space (`1/3`).

## [3.0.0] - 2026-12-17

The **VERSEVA Spatial Glass** release. `@verseva/design@3.0.0` evolves the signature material from flat matte content cards over an unlit canvas into **Monochrome Volumetric Glass** + **Modular Bento**: a three-plane achromatic glass architecture (`Z0` studio light field, `Z1` `20px` Medium Optical Frost Bento platters with double-edge optical meniscus and static 120px micro-grain, `Z2` `30px` Heavy Spatial Frost floating chrome, Tier 3 `12px` Clear Crystal Command Pills, and recessed `.glass-well` reading containers), live pointer- and keyboard-coupled (`:focus-within`) `--gx`/`--gy` Fresnel optics locked to 60fps, achromatic optical Z-plane color calibration (zero blue-slate shadows, RGB channel delta `<= 5`), upgraded composited contrast and craft gates, Spatial Glass React primitives and MCP synonyms, and Swift 6 `VersevaRadius.rBento` parity while preserving 100% of CRAFT invariants.

### Breaking Changes

- **Light and Dark Z0 canvas calibration (`tokens.css`, Law 2).** Light `--bg` moves from `#F4F5F8` to `#E6E7EA` Mineral Alabaster (and Dark `--bg` from `#0B0D10` to `#070809`) so luminous frosted-white quartz Z1/Z2 platters separate sculpturally without gray fog. Surfaces assuming a near-white Light canvas behind borderless dark marks or custom text should verify contrast against `#E6E7EA` or mount the content on a `.glass-z1` / `.bento-tile` platter.
- **Two-class Law 1 surface contract (`docs/laws.md`, `components.css`).** Volumetric Bento and metric workspaces opt into `.z0-stage`, `.bento-grid`, `.bento-tile` / `.glass-z1`, `.glass-z2` / `.spatial-dock` / `.modal-sheet`, and `.cmd-pill` / `.glass-pill`; long-form editorial prose (`> 65ch`), dense multi-column data tables, and multi-field forms must sit inside recessed `.glass-well` containers (`--glass-well`) so sustained reading holds full legibility.
- **Composited Z0 peak-light + gaze contrast enforcement (`bin/contrast-gate.mjs`).** Custom themes declaring `--glass-z1-fill`, `--glass-z2-fill`, or `--glass-well` over custom `--z0-field` backdrops are now audited for worst-case composited WCAG AA contrast (`--z0-field` Dark combined peak ceiling `<= 0.19`); overly bright or tinted Z0 fields that erode text contrast now fail `verseva-contrast-gate`.

### Added

- **Spatial Glass 3-tier token system (`tokens.css`, `tailwind.css`, `tailwind.preset.cjs`).** Added `--z0-field`, `--glass-z1-fill`, `--glass-z1-blur` (`20px`), `--glass-z1-border`, `--glass-z1-border-hover`, `--glass-z1-shadow`, `--glass-z1-shadow-hover`, `--glass-z1-solid` (`#131417` Dark / `#F8F9FA` Light), `--glass-z2-fill`, `--glass-z2-blur` (`30px`), `--glass-z2-border`, `--glass-z2-shadow`, `--glass-z2-solid` (`#1A1B1F` Dark / `#FFFFFF` Light), `--glass-pill-fill`, `--glass-pill-blur` (`12px`), `--glass-pill-border`, `--glass-pill-shadow`, `--glass-gaze-glow`, `--glass-fresnel-ring`, `--glass-well`, `--glass-well-border`, `--glass-well-shadow`, `--glass-grain` (static cached 120px monochrome SVG `fractalNoise` tile), and `--r-bento: 20px` (paired with concentric `--r-inner: 12px`). Mapped Spatial Glass border, well, Bento radius (`--radius-bento`), and Z1/Z2/pill shadows into Tailwind v4 and v3 bridges.
- **Runtime reduced-transparency and gaze controls (`tokens.css`, `bin/token-resolver.mjs`).** Added `[data-reduced-transparency="true"]` (mirroring `@media (prefers-reduced-transparency: reduce)` with `--glass-z1-solid` / `--glass-z2-solid` and zero blur) and `[data-gaze="off"]` runtime modifier hooks.
- **Spatial Glass CSS contract and React primitives (`components.css`, `react/spatial-glass.tsx`).** Added `.z0-stage`, `.bento-grid`, `.bento-tile`, `.glass-z1`, `.glass-z2`, `.spatial-dock`, `.modal-sheet`, `.cmd-pill` / `.glass-pill`, and `.glass-well` / `.inset-well` plus typed React exports (`SpatialStage`, `BentoGrid`, `BentoTile`, `SpatialDock`, `CommandPill`, `GlassWell`, `useSpatialGaze` via `@verseva/design/react/spatial-glass`) featuring live pointer- and keyboard-coupled (`:focus-within`) `--gx`/`--gy` Fresnel border awakening (`0.34 -> 1.0`) and zero-overshoot `linear()` spring lift (`translateY(-1.5px)`) with zero hover blur mutation and zero sibling dimming.
- **MCP Spatial Glass discovery (`bin/verseva-mcp.mjs`).** Added 11 `INTENT_SYNONYMS` (`spatial`, `glass`, `bento`, `platter`, `gaze`, `fresnel`, `well`, `dock`, `volumetric`, `pill`, `capsule`) routing agents to `spatial-glass` and related surface primitives.

### Changed

- **Doctrine & documentation (`docs/laws.md`, `docs/tokens.md`, `docs/component-contract.md`, `docs/theming.md`, `README.md`, `scripts/generate-llms.mjs`).** Ratified 2026-12-17 amendments to Law 1 (Monochrome Volumetric Glass two-class surface contract), Law 2 (Achromatic Optical Z-Plane Calibration), Law 7 (`--r-bento: 20px` concentric Bento scaling), Law 8 (Gaze-Awakened Fresnel Physics, banning hover blur mutation and sibling dimming), and Law 13 (upgraded gates and D12 parity). Updated `scripts/generate-llms.mjs` so `/llms*.txt` endpoints reflect 3.0 tokens, laws, and upgraded gate coverage with zero em dashes.
- **Achromatic Optical Z-Plane Calibration (`tokens.css`).** Purged all cool blue-slate shadow tints (`rgba(40, 46, 70, ...)`, `rgba(26, 32, 52, ...)`) in favor of pure neutral graphite `rgba(15, 16, 19, ...)` (`max(R,G,B) - min(R,G,B) <= 5`). Calibrated Dark neutrals (`--text-1: #F4F5F7`, `--text-2: #C6C7CA`, `--text-3: #A0A2A5`, `--surface: #111214`, `--surface-2: #17181B`, `--surface-3: #1E1F23`), Light neutrals (`--text-1: #0C0D0F`, `--text-2: #434548`, `--text-3: #5B5D60`, `--surface-2: #F0F1F3`, `--warn: #7A570C`), high-contrast AAA overrides, and `--glass-sat` (`1.5 -> 1.08`). VERSEVA crimson (`#D92B24` Dark / `#C42B21` Light) and Split-End Action Grammar remain unchanged.

### Deprecated / Aliased

- **`--glass-fill-3`:** Retained as a pure `rgba(...)` color (`rgba(22, 23, 27, .76)` Dark / `rgba(255, 255, 255, .84)` Light) for legacy chrome consumers through `3.x`; migrate new surfaces to `--glass-z1-fill` / `--glass-z2-fill`.
- **`--glass-blur`:** Retained at `20px` for legacy callers through `3.x`; new surfaces use constant frost tier tokens `--glass-z1-blur` (`20px`), `--glass-z2-blur` (`30px`), and `--glass-pill-blur` (`12px`).
- **`--glass-rim` and `--glass-inset`:** Double-edge optical meniscus is now unified inside `--glass-z1-shadow` and `--glass-z2-shadow`; legacy aliases stay defined through `3.x` and are scheduled for removal in `4.0`.

### Gates

- **`verseva-contrast-gate` (`bin/contrast-gate.mjs`):** Added composited worst-case Spatial Glass verification across `--bg` + peak `--z0-field` studio light + `--glass-z1-fill` / `--glass-z2-fill` + live `--glass-gaze-glow` (`>= 4.5:1` for `--text-1`/`--text-2`, `>= 3.0:1` for `--text-3`) and `--glass-well` (`>= 4.5:1` across all text rungs), verified across Dark (`8.46:1 / 5.46:1 / 3.61:1` worst-case peak+gaze) and Light (`15.48:1 / 7.66:1 / 5.26:1` worst-case dark shadow overlap).
- **`verseva-a11y-craft-gate` (`bin/a11y-craft-gate.mjs`):** Added `achromatic-neutrality` (flags literal colors on neutral surface, glass, hairline, and shadow tokens with RGB channel spread `> 6`) and `hover-blur-jank` (flags `backdrop-filter: blur(...)` inside `:hover`, `:focus`, `:focus-within`, or `:active` rules to protect 60fps compositing). Both rules support `craft-ok: <reason>` waivers where explicitly justified.

### Swift 6 D12

- **D12 Native Platform Boundary preserved (`bin/emit-swift-tokens.mjs`, `swift/Sources/VersevaDesign/Tokens.generated.swift`).** Expanded `NATIVE_EXCLUDED_COLOR_RE` to keep `--z0-*` and `--glass-*` web-only alongside `--nav-*`, `--accent-bloom`, and `--surface-body` so Apple platforms continue inheriting native system Liquid Glass chrome. Added `--r-bento: 20px` to `VersevaRadius` (`VersevaRadius.rBento`).

### Migration (2.0.0 -> 3.0.0)

1. **Audit Light canvas contrast and local shadows:** Light `--bg` is now `#E6E7EA` Mineral Alabaster and Light shadows are strictly neutral graphite. Run `npx verseva-gate` against your theme files to confirm every `[data-brand]` Light accent and status pair clears WCAG AA, and remove any local blue-slate `rgba(40, 46, 70, ...)` overrides.
2. **Adopt Spatial Glass incrementally:** Existing `.card`, `.glass`, and legacy `--glass-fill-3` / `--glass-blur` / `--glass-rim` consumers keep working via 3.x aliases. To upgrade Bento dashboards and floating chrome, wrap the viewport in `.z0-stage`, apply `.bento-grid` + `.bento-tile.glass-z1` (`--r-bento`), `.spatial-dock.glass-z2` / `.modal-sheet.glass-z2`, and `.cmd-pill`, and place long-form prose (`> 65ch`), dense data tables, and multi-field forms inside `.glass-well`.
3. **Verify reduced transparency and 60fps locks:** Test surfaces under `@media (prefers-reduced-transparency: reduce)` or `[data-reduced-transparency="true"]` (solid `--glass-z1-solid` / `--glass-z2-solid` fallbacks) and ensure `verseva-a11y-craft-gate` reports zero `achromatic-neutrality` or `hover-blur-jank` findings. For opaque partner themes that ban glass, null both the 3.0 `--glass-z*` / `--z0-field` tokens and legacy `--glass-*` aliases per `docs/theming.md`.

## 2.0.0 · 2026-12-16

The 2.0 release. `@verseva/design` upgrades its material language to Sculpted Whisper-Glass (`--glass-rim` on floating chrome, overlays and dashboard widgets, with matte `--surface` content cards), ships Precision Springs (`linear()`, `--motion-scale` and `useViewTransition`), establishes the universal Cancel and Main Split-End Action Grammar across CSS, React, blocks and gates, adds eleven stateful React primitives, completes full RTL logical CSS and multilingual support, expands the static gate suite to six gates with `--json` diagnostics and `fixHint`, grows the MCP server to thirteen tools, publishes four tiered `llms*.txt` endpoints, adds a zero-Xcode Swift 6 token emitter, and rebuilds the Studio site around an Interactive Motion Lab and 65-part component workbench.

### Added

- **Sculpted Whisper-Glass and Precision Springs (`tokens.css`, `components.css`, `tailwind.css`, `tailwind.preset.cjs`).** Added `--glass-rim` overhead and leading specular rim tokens (nulled under `prefers-reduced-transparency: reduce`), critically damped zero-overshoot `@supports (transition-timing-function: linear(0, 1))` spring curves (`--ease-spring-snappy`, `--ease-spring-gentle`) with `cubic-bezier` fallbacks, `--stagger-step: 40ms` / `--stagger-max: 240ms`, and `--motion-scale: 1` (preserving raw `ms` literals on `--dur-*` and `--stagger-*` for native emitter parity). Added transform-only `.seg-indicator` and `.tabbar-indicator` spring-gliding indicators with static SSR fallbacks.
- **Cancel and Main Split-End Action Grammar (`components.css`, `react/*`, `blocks/*`, `bin/a11y-craft-gate.mjs`).** Unified `.card .ft`, `.modal .ft`, `.sheet .ft`, `.drawer-ft`, `.popover-ft` and `.form-ft` with automatic logical split-ends (`margin-inline-end: auto` on `:first-child:not(:last-child)`), explicit `.ft-start` / `.ft-end` slots for 3-button danger+pair or wizard rows, `.ft-cluster` opt-out for utility rows, and `< 560px` / `@container (max-width: 360px)` `column-reverse` full-width `44px` stacking (primary on top, Cancel at bottom). Added optional `footerStart?: React.ReactNode` to `Modal`, `Drawer`, `Sheet` and `Popover`, and added `action-footer-order` checking to `verseva-a11y-craft-gate`.
- **Eleven new stateful React primitives and utilities (`react/*`, `registry.json`, `package.json`).** Added `Combobox` (`combobox-state.ts` + `combobox.tsx`), `Popover` (`popover.tsx`), `Drawer` (`drawer.tsx`), `Sheet` (`sheet.tsx`), `Callout` (`callout.tsx`), `StateView` (`state-view.tsx`, `empty | filtered | error | denied | offline`), `DataTable` + `BulkBar` (`data-table.tsx`, sortable `aria-sort`, `.pin`, indeterminate header select, `.bulkscope`), `CopyButton` (`copy-button.tsx`), `Pagination` (`pagination.tsx`), and `Progress` (`progress.tsx`). Extended `Field` (`SelectField`, `TextareaField`, `Fieldset`, `FormErrorSummary`), `Switch` (`RadioGroup`, `Checkbox` `indeterminate` + `description`), `CommandBar` (`onStopAsk` Stop button), `ConsoleShell` (`banner` slot + `shortcutsEnabled` WCAG 2.1.4 toggle), `ConsoleTopbar` (`< 900px` mobile switcher sheet), and `motion.tsx` (`useViewTransition({ durationMs? })`).
- **Full RTL, multilingual scripts, compact density and high contrast (`tokens.css`, `components.css`, `react/*`).** Migrated physical directional CSS properties to CSS Logical Properties (`VD-19`), added `:root { --dir: 1 }` / `:dir(rtl), [dir="rtl"] { --dir: -1 }`, wired `isRtl()` and `locale?: string` across interactive React parts, added `:lang(ar|fa|ur|he|zh|ja|ko)` script rules, `[data-density="compact"]` semantic tokens (`--pad-card`, `--pad-cell-y`, `--pad-cell-x`, `--row-h`, `--control-h`), `@media (prefers-contrast: more)` AAA `>= 7:1` text and `>= 3:1` `--hairline` tokens, `@media (prefers-reduced-transparency: reduce)` and `@media (forced-colors: active)` assistive mode coverage, `dvh` viewport sizing and `env(safe-area-inset-*)` padding, plus `[data-sim-transparency="reduce"]` and `[data-sim-contrast="more"]` simulation hooks.
- **Six-gate suite with `--json` diagnostics, 13-tool MCP server, CLI DX and Swift 6 emitter (`bin/*`).** Added advisory `verseva-a11y-craft-gate` (`outline-none`, `undefined-token`, `non-semantic-click`, `missing-motion-guard`, `missing-transparency-guard`, `em-dash`, `retired-stop`, `lazy-confirm`, `action-footer-order`). Added structured `--json` `{ ok, gates, findings }` output with `fixHint` across `verseva-gate` and all sub-gates, `--strict-recipe` (and `verseva.json` `"strictRecipe": true`), OKLCH/HSL sRGB resolution and `prefers-contrast: more` measurement in `token-resolver` / `contrast-gate`, functional color literal detection (`rgb`/`hsl`/`oklch`) in `hex-gate`, `11px` consumer floor + Tailwind `text-[Npx]` + uppercase mono ban in `type-gate`, and `role="alertdialog"` in `recipe-gate`. Added five new MCP tools (`get_component_schema`, `search_components`, `audit_snippet`, `run_doctor`, `get_theming`), `verseva init --framework next|vite|astro` (inserting imports after Tailwind directives), pnpm/yarn/bun + `.scss` + component drift checks in `verseva doctor`, and zero-Xcode Swift 6 token emission in `bin/emit-swift-tokens.mjs` (`--check` drift mode, excluding web-only glass/nav/bloom tokens per Law 13 / D12).
- **Tiered AI-discovery bundles (`scripts/generate-llms.mjs`, `scripts/assemble.mjs`).** Generates four byte-deterministic endpoints at build time: `/llms.txt`, `/llms-components.txt`, `/llms-tokens.txt` and `/llms-full.txt`.
- **New blocks and templates (`blocks/*`, `templates/*`, `site/examples/*`).** Added fictional-brand blocks `pricing.html` (Northwind Cloud), `crud-detail.html` (Kestrel Ops) and `system-states.html` (Fieldwork), new self-contained `templates/email.html` (`npx verseva add email`), and upgraded `templates/deck.html` and `templates/document.html`.
- **Zero-exemption public-repo guard (`test/public-guard.test.mjs`).** Enforces zero private/partner/personal names and zero em dashes across all tracked, untracked non-ignored, `.swift`, `.cjs` and generated `llms*.txt` artifacts.

### Changed

- **Token and accessibility calibrations (Wave 1 D1-D5).** Calibrated contrast ladders, APCA legibility, `rem`-scaled controls, CVD-safe status hues, WCAG 2.2 `200%` text resize and `320px` reflow compliance, and wrapped pointer `:hover` rules inside `@media (hover:hover) and (pointer:fine)`.
- **Overlay widths, button centering and segmented active states (`components.css`).** Updated `.modal` to definite `width: 420px; max-width: 100%` and `.sheet` to `width: 400px; max-width: 100%` (with `.sheet .hd` and `44px` close hit targets), added `justify-content: center; text-decoration: none;` to `.btn`, and added `.seg button[aria-pressed="true"]` active and WHCM styling alongside `[aria-selected]` and `[aria-checked]`.
- **Sidebar active state and `.snav` clarity (`components.css`).** Switched `.snav a.active` and `[aria-current="page"]` to a flat `--selected-bg` fill with a `2px` leading `--accent` rail, reserving radial `--accent-bloom` for compact `.tab.on` and `.railbtn.active` controls.
- **Registry and docs (`site/r/*.json`, `docs/*`, `README.md`, `vercel.json`).** Regenerated all 70 `site/r/*.json` items, refreshed all eleven `docs/media/site-*.png` screenshots, documented Split-End Action Grammar, Sculpted Whisper-Glass, Precision Springs and D12 native boundaries across `docs/{laws,tokens,component-contract,theming}.md` and `README.md`, and added a permanent `/library` -> `/assets` redirect in `vercel.json`.

### Fixed

- **Collapsed 2px `#modal` specimen (`components.css`).** Replaced percentage-dependent `width: min(100%, 420px)` on container-queried `.modal` with definite `width: 420px; max-width: 100%` so modals never collapse inside flex items.
- **Native `<dialog class="drawer">` placement and `[hidden]` visibility (`components.css`, `react/drawer.tsx`).** Added `dialog.drawer` inline-end pinning, `::backdrop` scrim and closed `:not([open])` rules, and explicit `[hidden] { display: none }` rules for flex/grid contract containers.
- **CLI, MCP and token cascade accuracy (`bin/brief.mjs`, `bin/verseva-mcp.mjs`, `bin/token-resolver.mjs`, `bin/cmd-init.mjs`).** Preserved nested `###` subsections inside parent `##` briefs, resolved full transitive dependencies in MCP `add_component`, preserved real CSS source order across base and `@media (prefers-contrast: more)` rules, and inserted Tailwind bridge imports after `@import "tailwindcss";` / `@tailwind base;`.
- **Overlay focus return, clipboard fallback and View Transitions (`react/popover.tsx`, `react/data-table.tsx`, `react/copy-button.tsx`, `react/motion.tsx`).** Restored trigger focus after `releaseInert()` and guarded nested modals in `Popover`, scoped `BulkBar` page-selection checks to the active page, anchored `CopyButton` fallback `<textarea>` inside enclosing `<dialog>`, and prevented double callback execution on `AbortError` in `useViewTransition`.

### Studio site

- **Interactive Motion Lab (`/motion`).** Rebuilt into a hole-free 10-tile lab with a sticky Whisper-Glass `1x / 0.25x Slow-Mo / Reduced Motion` playback bar, SVG bezier + `linear()` curve visualizer and 17-token ledger, mid-flight interruption stress tester, live overlays, toast countdown stack, spring-gliding `Segmented` and `Tabs`, morphing stateful button, disclosure + `40ms` stagger cap, view transitions, and pointer/loading primitives.
- **65-part `/components` workbench and Worst-State Stress Switch.** Added live category filtering, quick search, interactive Button/Overlay/Toast/Segmented/Pagination demos, Stage-B primitive tiles, structured `HTML | CSS | React | Keys & ARIA | States | AI Spec` tabs with `Copy CLI` and `Copy Agent Brief` on `SpecimenTile`, and a live Worst-State Stress Switch (`Long copy`, `RTL`, `Compact`, `Reduced transparency`, `High contrast`, `Error / empty`).
- **Distribute, ColorPanel v2, Gallery toolbar and shell polish.** Rebuilt `/distribute` with Framework Quickstarts, 13-tool MCP table + client config tabs, browser-native Paste-to-Prove gate sandbox, tiered `/llms*.txt` links and live Theme Presets; upgraded `ColorPanel` v2 with WCAG + APCA proof and `CSS | Tailwind v4 | Swift 6` token export; added a Whisper-Glass viewport/resize/theme toolbar on `/gallery/<slug>` with `data-embed="studio"` crumb suppression; added interactive previews on `/decks` and `/docs-pdf` plus the Email template tile; replaced mobile `<select>` nav with native `<Drawer>`, fixed mobile topbar containment and 1-column `/assets` loops, and kept the main entry chunk at `133.37 kB` gzip (`< 150 kB` budget).

## 1.10.0 · 2026-12-06

The sections release. The tenant dock can group its tiles: a short divider between a top group and the main group, and a group pinned to the foot of the column. Each tenant takes an optional `section`; a dock that passes none renders the 1.9.0 markup byte for byte. No class, token, prop or export is renamed or removed.

### Added

- **Tenant dock sections: `section` on each tenant (PR 260).** `section?: 'top' | 'main' | 'bottom'`, default `'main'`. Top tiles come first in the scroll list, then a divider when both top and main tiles exist, then main tiles. Bottom tiles render in their own list, pinned to the foot of the column: the scroll list scrolls, the pinned group stays put. The sections are fixed, not free-form group keys, so the markup stays predictable. The part still has no `kind`; what a section means belongs to the host.
- **`li.cdock-sep` and `ul.cdock-end` (PR 260).** The divider is 24px by 1px in `--hairline`, centred, `aria-hidden`, with no role. The pinned list is `flex:none`, and its last tile ends on the sidebar card's bottom content line, as the first tile starts on its top one. Tokens only: no new hex and no new custom property.
- **Contract and README (PR 260).** The Tenant dock section documents sections, the markup, the sizes and the accessibility rows.

### Changed

- **`site/r` is regenerated (PR 260).** `tenant-dock`, and `deck` and `document`, which inline `components.css`. A project that copies parts in with `verseva add` needs the 1.10.0 package (its `components.css` carries `.cdock-sep` and `.cdock-end`) and then `npx verseva add tenant-dock --force`, the only copied part that changed; a project still before 1.9.0 runs `npx verseva add console-state console-shell tenant-dock --force` as 1.9.0 describes. Re-apply local edits afterwards. A project that imports the parts from the package needs only the bump.

### For hosts

- **Sections are presentation, never access control (PR 260).** The 1.9.0 rule stands: list only tenants the user may enter, and re-check membership on the server at the moment of the switch. Putting a tile in the bottom section does not hide or protect it.
- **Keyboard (PR 260).** Every tile stays a Tab stop, as in 1.9.0. The pinned list follows the scroll list in the DOM, so Tab order runs top to bottom as drawn. A current tile in the pinned group does not scroll the list.

### Tests

- **No sections means no change (PR 260).** Dock markup is held byte for byte to markup frozen from 1.9.0 (`studio/scripts/freeze-dock-markup.mjs`, `studio/test/fixtures/tenant-dock-1.9.0.json`) across three prop sets, plus an all-`'main'` list.
- **Sections in the studio suite (PR 260).** The divider sits between top and main only; the pinned list is absent with no bottom tile; one tile in any section renders nothing; Tab order runs top to bottom; focus survives a re-render; axe passes with three sections, beside the rail and with bottom tiles only.
- **Sections in Chrome (PR 260).** `test/served/tenant-dock-react.test.mjs` holds the divider centred and the pinned tile's foot on the sidebar card's bottom content line, with 6 tiles and with 30.

## 1.9.0 · 2026-12-03

The tenancy release. The console shell gains a level above the org switcher: the tenant dock, a column of tiles that exists only when the signed-in user can switch between two or more top-level tenants. With none or one, the shell's markup is the 1.8.0 markup, down to the ids React generates on the server. No class, token, prop or export is renamed or removed. Read Changed before upgrading: the rail tip is capped, and a project that copies parts in with `verseva add` needs one command to adopt the dock. The studio site loads each chapter page on its own route, the org tile shows a company's own icon, and three site defects are fixed.

### Added

- **Tenant dock: `.cdock`, `TenantDock` (PR 253).** A level-one switcher for products with two levels of tenancy, for example a group that owns several companies: the dock switches the group, the org switcher in the sidebar head switches the company. A 72px column of 48px tiles on the page canvas, at the leading edge of `.cshell`, outside the glass sidebar: a logo or two initials per tenant, a neutral pill on the active tile, the name in the rail tip on hover and on keyboard focus. Collapsing the sidebar leaves the dock in place. Under 900px the dock is hidden with the sidebar; a host may supply its own switching at those widths. New contract section, the `TenantDock` React part (`npx verseva add tenant-dock`), and the raw markup: `nav.cdock`, `ul.cdock-list`, `button.cdock-tile`, with the mark on the existing `.otile`. The column's grid track comes from `:has()`: a browser without it lays the shell out wrong when a dock is present. Known limits, as in the contract: a dock that appears after first paint shifts the layout by one column, and every tile is a Tab stop.
- **`ConsoleShell` gains an optional `dock` prop (PR 253).** It takes the dock's props as data (`tenants`, `currentId`, `onSwitch`, `labels`, `className`), not a slot, so a dock with fewer than two tenants cannot be rendered. The part is controlled and stateless: it calls `onSwitch(id)` for a tile that is not current and nothing else. The host owns which company is current after a switch, routing and persistence. `OrgSwitcher` is unchanged.
- **`DOCK_MIN`, `dockTenants()` and `TENANT_DOCK_LABELS` in `react/console-state` (PR 253).** `dockTenants()` is the rule in one pure function: the first occurrence of each id, in order, an entry with an empty id dropped, and an empty list below `DOCK_MIN` (2). Server code can call it. The default landmark name is "Groups"; pass `labels.nav` to rename it.
- **What a tenant is belongs to the host (PR 253).** A tile is any top-level place the user can stand in: a group, a company that belongs to no group, a personal space, an operator console. The part has no `kind`; a tile reads differently through its `logo` and its `name`.
- **The recipe gate knows `cdock-tile` (PR 253).** A `button.cdock-tile` counts as a contract part, so raw dock markup copied from the contract is not reported as a hand-built button.

### Changed

- **The rail tip is capped at 220px and three lines on every host (PR 253).** `.railtip` now sets `box-sizing:border-box`, wraps long words, and clips after three lines, so a long name stays within 220px and three lines instead of growing without limit. An ordinary one-line tip is the same size and position as in 1.8.0. On a host with no box-sizing reset the cap now includes the tip's 10px side insets: a label whose text is 200 to 220px wide wraps to two lines where it fit on one, and a long tip is 220px wide where it was 240px. With a reset nothing changes. In forced-colours mode the tip gains a 1px edge; it had none.
- **Rail tips also show for dock tiles, with the sidebar expanded (PR 253).** `useRailTips` keeps its signature and anchors inside `.cdock` as well as the collapsed sidebar. Its scroll handling is one capturing listener on the shell root, so a tip also hides when the dock list scrolls. A shell with no dock behaves as in 1.8.0.
- **`verseva add console-shell` also copies `tenant-dock` (PR 253).** `console-shell` now depends on it in the registry. **Upgrading a project created before 1.9.0:** `add` keeps files you already have, and the dock needs the 1.9.0 `console-state` and `console-shell`, so run `npx verseva add console-state console-shell tenant-dock --force`. `--force` rewrites those files and `cx`; re-apply your local edits afterwards. A project that imports the parts from the package needs nothing.
- **`console-shell` imports `tenant-dock` (PR 253).** A bundle that includes the shell carries the dock part even when no dock is shown.
- **`site/components.html` and `site/site.css` (shipped for `verseva board`) change (PRs 248, 253).** The Console shell specimen's org is VERSEVA, with its emblem in the tile; the Org switcher specimen shows the initials, logo and wordmark forms; two Tenant dock specimens show the dock beside the sidebar and beside the rail. `site/site.css` gains one frame rule for the dock. A board snapshot of this page will change.

### For hosts

- **The dock is presentation, never access control (PR 253).** The contract and README say so directly under the rule. Never pass a tenant the user may not enter and hide it with CSS or `className`: the list is sent to the browser. Treat the id passed to `onSwitch` as untrusted and re-check membership on the server at the moment of the switch.
- **What the host owes the dock (PR 253).** List a tenant only after the user has accepted membership; use opaque, server-issued ids that cannot collide across kinds; clean names server-side. A logo a tenant uploaded is untrusted input: render it as an `<img>` from your own host or an allow-listed one, sanitize or rasterize SVG uploads server-side, and never pass tenant markup through `dangerouslySetInnerHTML`. In raw HTML, escape the name for `aria-label`, `data-tip` and the initials text.

### Studio site

- **Chapter pages load as route chunks (PR 254).** The studio's entry chunk carried all 8 chapter pages on every route and sat about 130 bytes under its 150 kB gzip budget. Each chapter page is now its own chunk, loaded for the route that shows it; the entry chunk drops from 149.87 kB to 117.04 kB gzip in CI at this release, and the budget stays 150 kB. The stylesheet is unchanged, and every pre-rendered page holds the same markup. A page chunk that fails to load shows "Page did not load" and Retry. Inside a document the router now restores scroll on back and forward itself, once the page is on screen; a reload is still the browser's.
- **The org tile shows a company's own icon (PR 248).** The console shell specimen carries the VERSEVA emblem as its example.

### Fixed

- **Specimens share one spacing rule, and tiles hug their content (PR 249).** Buttons, badges and toasts in a specimen sit 12px apart where they touched, the Skeleton specimen shows its lines, and no tile on `/components` leaves more than 40px between its content and Show code.
- **Gallery frames show a skeleton, then the page (PR 250).** Gallery images are WebP, and the four inspiration shots load at the size they are shown. A frame that fails keeps its box, with the error and Retry in it.
- **Motion curves Replay works on every click (PR 247).**

### Tests

- **The no-dock shell is held to the 1.8.0 markup (PR 253).** `studio/test/fixtures/console-shell-1.8.0.json` is frozen from the 1.8.0 source by `studio/scripts/freeze-shell-markup.mjs`; each case of fewer than two tenants (omitted, empty, one, duplicate ids, an empty id) must equal it byte for byte, with and without the skip link and collapsed. The fixture records the React version it was rendered with and the test names the script to re-run when that changes.
- **The React shell is tested in a real browser (PR 253).** `test/served/tenant-dock-react.test.mjs` mounts `ConsoleShell` with a dock in Chrome: the active tile scrolls into view without moving the page, a 200-character name stays within the tip's cap, and the forced-colours edge is even on all four sides.

## 1.8.0 · 2026-11-27

The proof release. A surface can now be checked for the signature, not only for legal values: the recipe gate reports hand-built contract parts and missing material, `verseva doctor` shows version lag and local overrides, and `verseva board` shows any theme on every specimen with its ratios and bans. New parts: the bounded section, the step funnel, the date range control and the write-only secret field. New templates: a deck and a document. Charts gain withheld values, gaps, a hidden data table, and an opt-in cap. No class or token is renamed or removed. Read Changed before upgrading: chart markup, bar heights, filter chip height and the `--exclude` rule all move.

### Added

- **Deck template: `templates/deck.html`, `npx verseva add deck` (PR 228).** One self-contained HTML deck on the signature: eight sample slides, each face a title that states the claim and one support line, every number labelled Fact, Estimate or Projection, sources behind a Sources control. Arrow keys, Page Up and Down, Space, Home, End and a swipe move one slide at a time and keep `#n` in the URL. With scripting off the slides read as one scroll; print gives one slide per page at 1280 by 720. Registered under `blocks` with `kind: "template"`. `verseva add` falls back to blocks for template names and inlines `tokens.css` and `components.css`, so the file opens from `file://`. The template links no font host.
- **Document template: `templates/document.html`, `npx verseva add document` (PR 234).** A claim title, a meta line, four sections, labelled stats, a chart and a 36-row table. Print is A4 on white paper with a running header on every page, the table on its own page and its header row repeated on every page it spans. Everything reads with scripting off. Boots light; delete `data-theme` for dark. Its classes are template-local (`doc-` prefix); nothing is added to `components.css`.
- **`verseva board --manifest <file>` (PRs 225, 232).** Serves every contract specimen on 127.0.0.1 under the themes a local manifest names, with a brand switcher, so a theme author sees a theme on the whole system without publishing it. The board shows the live contrast ratio of every pair the contrast gate checks, for the brand and mode on screen, and a check that each ban the manifest declares (`bans: ["glass"]`, `["bloom"]`) renders on every matching specimen. The manifest and every theme must be regular `.css` files inside the working directory: paths that leave it, symlinks and FIFOs are refused, and a bad manifest or an unknown ban stops with one line and exit 2. The server answers only a loopback Host, refuses cross-site requests, serves only package files and themes by manifest id, and hashes its inline scripts from the shipped page. `templates/theme-manifest.example.json` names the four presets. The package now ships `site/components.html`, `site/site.css` and `site/theme.js` for it.
- **`verseva doctor` (PR 221).** Reports how far a product's installed `@verseva/design` lags the latest release, and every rule in its own CSS that targets a package class, as file, line and selector. `--json` prints a stable object (schema 1); `--strict` exits 1 when any override exists; errors exit 2. It reads only inside the working directory (no symlinks, no `node_modules`, no dot directories, not the `verseva.json` `dir`). Its only network call is one HTTPS GET to the public npm registry; offline it reports `latest unknown` and still lists overrides. CSS files over 1 MB are skipped and named.
- **Agent briefs: `verseva brief <name>` and the MCP tool `get_brief` (PR 224).** One call returns a component's source, the laws that bind it in full, its contract section with its bans, and the line that the gate suite must pass. Every `kind: component` entry in `registry.json` gains `laws` and `contract`; utilities, blocks and themes carry neither. Input is a registry name only; anything else fails in one line with a non-zero exit.
- **`verseva-recipe-gate` (PRs 201, 222, 226).** A fifth gate reports where a surface rebuilds a contract part by hand (a `button`, `table`, `input`, `textarea`, `select` or `dialog` with no contract class on it or its parent part), and where a project consumes none of the signature material (`--glass-*`, `--nav-*`, `--accent-bloom` and the classes that carry them). `--strict` exits 1 on findings. Waive one element with `recipe-ok: <reason>`; skip paths with `recipeAllow` and the material check with `"material": "none"` in `verseva.json`. How it runs in the suite is under Advisory.
- **Bounded section: `.bounded` (PRs 203, 218).** A section never grows with its data. `.bounded` on a section and `.bounded-rows` on its rows cap the rows on screen at 5, or at `data-cap="1"` to `"12"`; any other value falls back to 5. The foot holds a quiet "+N more" line and a Show all action named with its section. New contract section, the `BoundedSection` React part (`verseva add bounded-section`), and its limits in the pure module `bounded-state` (`BOUNDED_CAP`, `boundedCap`, `BOUNDED_MAX_CAP`).
- **Step funnel: `.funnel` (PR 231).** How many reach each step, the drop between steps, and the biggest drop flagged. `Funnel` takes the bar item shape (so a step can be suppressed), an optional share of the first step, a loading state, and a hidden data table on by default. It uses no hook, so it renders without a client boundary. Its words are `FUNNEL_LABELS` in `react/labels.ts`. New contract section and `npx verseva add funnel`.
- **Date range control: `.range-ctl`, `.range-fields` (PR 220).** One control sets the period a page of charts covers: the host's presets as a radiogroup on `.seg`, an optional Compare chip, a range line and two date fields for Custom; a compact form puts the presets behind one `.menu` trigger. Under 560px the custom dates open in the `.sheet`. The value is one plain object (`range`, `from`, `to`, `compare`); the part is controlled and never touches the URL. `.seg` gains `[aria-checked]` styling, and `.sheet` and `.modal` can sit on a native `<dialog>`. React: `DateRange` with the pure `date-range-state` module (`npx verseva add date-range`).
- **Secret field: a write-only field for keys and tokens (PR 219).** `SecretField` (`npx verseva add secret-field`) is empty after a save, shows the Set badge, and replaces in place with Save and Cancel. The stored value never comes back in, and the typed value is held by the input alone, cleared when the save lands. A failed save keeps the value for a retry and announces the error. Its words are `SECRET_FIELD_LABELS` in `react/labels.ts`. It adds no CSS. Its save contract is under Privacy.
- **Charts: withheld values and gaps (PR 212).** `Bars` and `HBars` items take `display` and `suppressed`. A suppressed item draws a fixed hatched stub with no fill, prints `display`, and keeps its value out of the scale, the `title` and every attribute. `LineChart` series and `Sparkline` values take `null` (or `NaN`) for a gap: the line breaks, a hatched band below the baseline marks it, and it is never drawn as zero or interpolated. The withheld word is copy (`vizLabels`, default in `react/labels.ts`). `Bars` and `HBars` use no hook.
- **Charts: an opt-in cap (PR 235).** `Bars`, `HBars` and `LineChart` take `cap`. Bars keep the first `cap` items by position and fold the rest into one Other mark on the alt fill. A line chart keeps the newest `cap` points and shows a "Last N" note in its legend and table caption. Without `cap`, nothing changes. The fold's privacy rules are under Privacy.
- **Container mode for the widget grid (PR 213).** Wrap `.wgrid` in `.wgrid-wrap`, or pass `container` to `WidgetGrid`, and the grid counts columns from its wrapper: 4 from 688px, 2 from 560px, 1 below. `CONTAINER_BREAKPOINTS` and `columnsForContainer` carry the numbers.
- **`'use client';` on every stateful React file (PR 208).** A server-component framework can import the parts. Pure files carry no directive and stay importable from server code. `verseva add` copies the directive with the file, and a test fails when a new stateful file misses it.
- **`--exclude <dir>` on the gate suite (PRs 183, 230).** `verseva-gate` and the hex, spacing, type and recipe gates take a repeatable `--exclude <dir>`. Nothing is excluded unless the flag is passed. The depth rule changed in this release; see Changed.
- **Token resolver: `npm run tokens:resolve` (PR 184).** `bin/resolve-tokens.mjs` resolves the cascade, `var()` and `color-mix()` in the token files to plain values, and fails loudly on malformed CSS.

### Changed

- **Every chart now carries a visually hidden data table (PR 229).** `Bars`, `HBars`, `LineChart` and `Sparkline` render their values in an `.sr-only` table (a `Sparkline` uses table roles on spans, valid inside a paragraph), and the visible chart becomes `aria-hidden`. Keyboard and touch users now reach the values. Consumer snapshot tests will change; pass `table={false}` to keep the old markup. Name a chart with `label`.
- **The React source typechecks clean under `strict` and `noUncheckedIndexedAccess` (PR 237).** Consumers whose `tsc` covers the shipped `.tsx` files no longer get errors from them. Behaviour is unchanged, with one fix: a `LineChart` hidden table now prints the withheld word (`vizLabels.withheld`) for a null or `NaN` point, the same word the hover shows, where the cell was empty.
- **Bar fill heights follow the plot area (PR 233).** A `Bars` fill was a share of the whole column, labels included, and tall fills were squeezed to one height. Fills are now proportional to the plot, so bars that rendered at equal heights for different values now differ.
- **`--exclude <name>` applies at every depth (PR 230).** It used to skip only a top-level directory of that name. A nested directory of that name is now skipped too, so you may scan less than before. Symlinked files and directories met during a scan are skipped, and a file whose real path leaves the scan root is not read.
- **Filter chips use the body font (PR 220).** `.fchip` now sets `font-family: inherit` instead of falling back to the browser's default face. Chips that were falling back grow about 3px taller.
- **Default labels moved into pure modules (PRs 208, 218).** A server component that imported a constant from a `'use client'` file got a client reference, so spreading default labels silently yielded nothing. The label constants now live in `react/command-state`, `react/console-state`, `react/widget-state` and the new `react/labels`, and `BOUNDED_CAP` and `boundedCap` in `react/bounded-state`. The old exports from client files still work in client code and are marked `@deprecated`; on a server they arrive as client references and lose their values, so import from the pure module there. Values are unchanged. Re-adding `smart-stack` or `viz` with `verseva add` now also copies `labels`.
- **`WidgetGrid` gains an opt-in `container` prop (PR 213).** Default rendering is unchanged.
- **Node 22 or later (PR 64).** `package.json` declares `engines.node >=22`, matching CI.
- **The CLI's subcommands live in `bin/cmd-<name>.mjs` (PR 202).** `verseva` discovers them, and stops with one line on a clashing, reserved or malformed command module. Commands and flags are unchanged.
- **CLI and MCP refuse symlinks and bad config (PRs 43, 44, 221).** MCP `add_component` refuses symlinked destinations, as the CLI does. A malformed `verseva.json`, `.mcp.json` or `package.json` fails with one line, which no longer quotes the parser message. A symlinked `verseva.json` is refused before it is read.
- **A missing path or token file makes a gate exit 2 (errored), never 1 (violation) (PR 45).**
- **`verseva list` aligns its description column (PR 120).** Names longer than 12 characters no longer break it.
- **React accessibility fixes (PRs 95, 108, 109).** Each tab has an id so its panel is labelled by it; an accordion's summary mirrors its open state in `aria-expanded`; `CardHeader` renders an interpolated text title as its `h4` heading.
- **Charts hold on edge data (PR 121).** An empty `Sparkline` or `LineChart` renders without throwing, hover skips a short series, and `Ring` clamps to 0 to 100.
- **The studio side nav sits flush against the window's left edge (PR 77).** Only the content column is capped (1208px) and centred.

### Experimental

- **`./react/*` exports (PR 208).** `@verseva/design/react/viz` resolves to `react/viz.tsx`, and the logic modules resolve to their `.ts` files. It is raw TypeScript source: your bundler transpiles it. Prop shapes may change in a minor release until the export is declared stable. No React peer is declared, and `verseva add` is unchanged.

### Advisory

- **The recipe gate runs inside `verseva-gate` as advisory (PRs 201, 222, 223, 226).** `verseva-gate` runs it after the four gates and prints its findings under an `advisory:` heading. It never changes the exit code, even when it errors or hangs: it is stopped after 60 seconds. The four gates' output and exit codes are unchanged, and the summary still counts four. `--no-advisory` skips it. Law 13 gains a dated amendment (2026-11-27); promotion to an enforcing gate is a later ruling.

### Privacy

- **The chart fold never leaks a withheld value (PR 235, opt-in).** A suppressed item never adds to Other. Other is itself suppressed, shown as "<5", when it holds a suppressed item, when its total is under 5, or when its total is not a finite number.
- **In charts, `display` alone is not a privacy floor (PR 212).** `display` only replaces the printed value; the bar still draws to scale. A withheld value needs `suppressed: true`.
- **The secret field's `onSave(value, signal)` gets an `AbortSignal` (PR 219).** Cancel, Escape and unmount abort it. A host that ignores the signal may still store a value after Cancel.

## 1.7.0 · 2026-11-05

The one-site release. Every chapter and gallery example is a native, pre-rendered studio page in one tile language, with its own head; old links land in the studio. The studio has a new shell (search, one-button mode, custom color, icon rail, sticky side nav, On this page) and a new home (live product hero, ambient Get started). Package changes: `.badge.bloom` is neutral; the React parts run on React 18 and 19 (`react/inert.ts`); `LiveActivity` gains optional `emptyAction` and `onOpenChange`; `verseva add` warns below React 18; the console and landing blocks hold at phone width. No class or token is renamed.

### Added

- **design.verseva.com is pre-rendered.** Every route in the studio routes table ships its own HTML: real headings
  without JS, a unique title and description, a canonical on design.verseva.com, Open Graph and Twitter tags, and
  JSON-LD (BreadcrumbList, plus WebSite on home). Pages hydrate in place, and client navigation keeps the whole head
  in step. The SPA rewrites in `vercel.json` are gone: each route is a file.
- **SEO kit, generated at build time** from the emblem and the dark canvas tokens at full clear space: `favicon.ico`,
  `icon.svg`, `apple-touch-icon.png`, 192 and 512 icons plus a maskable one, the `og.png` social card,
  `site.webmanifest`, `robots.txt` and `sitemap.xml` (every route).
- **A studio 404 page.** Unknown paths return 404 with the studio shell and a way back to Overview (noindex).
- **The gallery lives in the studio.** `/gallery` is a native page, and each example opens at `/gallery/<slug>`
  (the example in a frame that fits its document and follows the studio theme and brand) with its source at
  `/gallery/<slug>/code` (pre-rendered, with Copy). Links inside an example route through
  the studio. `/examples/*.html` still serve as files.
- **Components links to Widgets** from its header.
- **Old site links land in the studio.** `/code.html?f=examples/<slug>.html` (and `/site/code.html?f=`) 308s to
  `/gallery/<slug>/code`; any other `code.html` request goes to `/gallery`. Every `/site/<page>.html` 308s to its
  studio route (`/site/index.html` to `/`, `/site/examples.html` to `/gallery`), as the root copies already did. The
  registry JSON (`/r/*`, `/site/r/*`), `/examples/**`, `/site/examples/**`, `site.css` and `theme.js` stay files.
- **Studio command bar.** The top bar search (⌘K / Ctrl K) opens the package command bar over every route and
  every chapter and page section, built from the routes table and the section ids. A result navigates in the shell
  and lands focus on its section. Below 900px the search is an icon button and the bar is a full-height sheet.
- **Custom accent.** The color dot opens a popover with the five presets and Custom: a hue control and a hex field.
  Any pick is derived to `--accent`, `--accent-hover`, `--accent-ink` and `--focus` for dark and light, gated live
  (ink on accent and hover at 4.5:1, the accent and its hover on bg at 3:1, the accent on both surfaces at 3:1, text on the
  accent tint at 4.5:1; hover steps away from the page, as the presets do), and
  moved in OKLCH lightness to the nearest passing value when it fails, with the adjusted value and a pass or fail per
  check shown. The hue control changes only the hue of the original pick, so stepping back returns it. The popover
  traps focus while open. A chunk that fails to load shows a Retry in place. The choice persists and applies before first paint. Copy theme copies a ready
  `[data-brand="custom"]` theme file in the presets' shape (contrast-gate clean).
- **Icon rail.** The sidebar collapses to a 72px rail: one icon per Studio page and one per group, a tooltip on each,
  and a keyboard-operable flyout per group (arrows, Home, End, Enter, Esc back to the icon). The rail state persists
  and applies before first paint.
- **On this page.** Chapter and Foundations pages carry a right rail of their sections from 1200px, with scroll-spy
  (`aria-current="location"`) and focus moved on click.

### Changed

- **Top bar.** The studio header is the package three-column `.tbar`: lockup and version, the search trigger,
  then color, mode, pause motion and GitHub. Mode is one icon button that cycles light, dark and system, named
  "Theme: current. Switch to next", announced politely, and drawn from the head script's `data-mode` so it never
  shows a wrong icon. The five brand chips and the Light / Dark / System segmented control left the top bar (the
  Overview hero keeps its theme picker). The npm link left the bar.
- **Sidebar.** Studio, Chapters and Gallery are collapsible groups (open state persists; the group holding the
  active item stays open), Gallery lists its examples, counts stay neutral badges, and the active item carries the
  nav bloom. Per-chapter section anchors left the sidebar for the On this page rail and the command bar.
- **Phone shell from 900px.** The page and section select and the stacked header now apply below 900px (was 760px).
- **Lazy chunks.** The command bar (studio and /widgets), the color panel and the search commands load on first
  intent; their triggers stay in the main chunk, which measures 147.1 kB gzip under the unchanged 150 kB budget.
- **Studio home (`/`) is a live product hero.** "One source. Every surface" with one primary action, **Get started**
  (copies `npm i @verseva/design`, shows Copied, then lands on `/components#install`), and a quieter **Browse**
  (`/components`). Beside it, a real widget home on the package parts (`.wgrid` tiles): the smart stack rotates with
  its visible pause, a demo job ticks in the live activity capsule, and the focus widget's chart settles. Only the
  focus widget carries the accent. At phone widths the home drops to two tiles and the CTA stays above the fold.
- **Ambient motion on the home.** Get started carries a slow catch-light sweep inside its matte body (transform only,
  no glow, no outer shadow), held on hover and focus. A neutral drift (text-ladder and surface tones, no accent)
  moves behind the hero. Both start after mount and stop under Pause motion and under reduced motion.
- **Entry tiles** into Components, Widgets, Foundations and Gallery, labels and counts only, in the `/widgets` tile
  language, routed in the shell. The theme picker, token readout, frame stage and counts row leave the home (the
  header's color popover and Foundations carry them); the home no longer loads the 3D stage.
- **Studio specimen tiles.** Components and Foundations take the /widgets tile language: the package `.wgrid`
  bento and `.wtile` glass at `--r-lg`, with a header (category icon, name, neutral meta count), the live specimen
  in the body, and Show code with Copy in the footer. Tiles size to their content (S, M, L, XL; rows hug the
  specimen), XL drops to the M span under 1100px and every tile to one column under 560px. The tile carries the
  loading, empty and error states, and is one component (`studio/src/tiles/SpecimenTile.tsx`) for the chapters
  and the gallery to follow.
- **Components: 50 sections as tiles.** Section ids, deep links, the On this page rail and the demos are
  unchanged; each code panel shows the generated, byte-checked sample from `chapter-code.mjs`.
- **Foundations: each token family is a tile,** with its declarations (`:root` and the light flip) as its code.
- **Gallery: a bento of example tiles.** `/gallery` shows the 8 mock sites as XL, M and S tiles: the name and its
  tags as neutral badges in the header, a live thumbnail in the body, Live (`/gallery/<slug>`) and Code
  (`/gallery/<slug>/code`) in the footer. The tag filter chips stay, as neutral selection, with a count on each.
  Thumbnails are the example files scaled from 1280px: inert, `aria-hidden`, no pointer events, themed and branded
  with the studio. They load lazily (IntersectionObserver), at most 6 at once, 3 on phones, and sit still (CSS
  animations at their end state, the example's animation-frame loop held) until their tile is hovered or holds
  focus; never under Pause motion or reduced motion. Details and inspiration shots are tiles too.
- **Gallery example and code routes in the tile language.** `/gallery/<slug>` puts its frame in a tile (the file
  and tags in the header, Code in the footer) and `/gallery/<slug>/code` its source (Open live and Copy in the
  footer, Retry in the body on a failed chunk). Height fitting, theme and brand following, one scrollbar, the
  pre-rendered source, the breadcrumb JSON-LD and the 404s for unknown slugs are unchanged.
- **Retired: gallery parity.** `/gallery` and the code route no longer match `site/examples.html` and
  `site/code.html` element for element; both are logged in `studio/test/redesigned.ts` and held by
  `gallery-tiles.test.tsx` and the served `gallery.test.mjs` instead.
- **Web UI, Distribute and Docs + PDF as tiles.** Web UI: the ladders, type trio and radius tables, then the four
  contract specimens (Buttons, Status, Card + stat, Segmented + field) under their section. Distribute: the command
  blocks, the agent tool table and the theme presets. Docs + PDF: the memo in one XL tile. Section ids, cold deep links
  and the On this page rail are unchanged; the bento has no holes at 4 and 2 columns. The legacy doctrine sublabels
  above the Web UI specimens are gone (labels and counts only). These pages have no generated code samples, so their
  tiles show no code.
- **Data viz, Motion and Decks as tiles.** Data viz keeps law 3 the way a product must: one focus tile (Line + area)
  spends the data accent and the other nine charts draw on the text ladder. Motion's Replay, Roll it, Point at it,
  Resolve it and Open it sit in their tiles' footers; the theme wipe, the curves race and the Pause motion control
  work as before. Decks: the slide and the structure table side by side. The Data viz and Motion samples load on
  first intent (main chunk 141.22 to 137.56 kB gzip).
- **Data viz recipes follow the data-intensity rule.** Bar magnitude goes through `data-l` (new `.bar .fill[data-l]`
  rungs in `components.css`, with their text-ladder twins in a tile without `data-focus`), Stacked segments take
  series identity (series one, `--data-alt`, a neutral third on `--text-2`) instead of the magnitude ladder, the intensity legend
  uses the same rungs as its cells, and the source dot uses a neutral token, not `--success`. No chart colour is
  inline. The Data viz samples are generated from these specimens as drawn and held byte for byte
  (`specimen-code.test.tsx`), so a sample cannot drift from what renders.
- **Chart marks clear 3:1 and their labels 4.5:1 in both modes.** The text-ladder rung 1 a tile without `data-focus`
  draws (bars, heat cells, activity strips) lifts from 30% to 50% `--text-1` (light was 2.0:1, dark 2.6:1); the
  Stacked third series fills `--text-2` with a `--bg` label, and the Priced label takes `--surface` (4.46 to 5:1).
- **`SpecimenTile` `focus` prop** (default true): false drops `data-focus`, so the package recolours the tile's charts.

### Fixed

- **Gallery sources load per page, not in the main bundle.** Each `/gallery/<slug>/code` route loads only its own
  example's source as a separate chunk; the pre-rendered page still holds the full text without JS and hydrates with
  it in place. The main entry chunk drops from 176.3 kB to 146.8 kB gzip, held under a 150 kB budget by
  `test/served/bundle.test.mjs`, which also fails if any example source returns to it.
- **The landing example holds at phone width.** Below 600px its nav wraps the section links to their own row, so
  `examples/landing.html` is 375px wide at 375px (was 433px). Unchanged at 1280px.
- **Components no longer scrolls sideways on phones.** The `#table` specimen sits in its `.tscroll` scroller and the
  `#table-pin` specimen lets its `.pin.box` scroll, at 375px.

- **Theme before first paint.** The inline head script runs ahead of every stylesheet, and the Mode control shows the
  stored mode from first paint instead of sliding from System after load.
- **`/<route>/index.html`** opens that route instead of the not-found page.
- **Overview's Pulse and Launch tiles open their gallery pages** (`/gallery/pulse`, `/gallery/launch`) inside the
  studio, instead of the bare example files.

- **What's new New tag spends no accent.** `.badge.bloom` moves from `--accent-bloom` to the text ladder:
  `--text-1` at weight 600 on `--surface-2`, a step above Improved (`--text-2`). Law 3 budget: counts and info
  badges are neutral. The console-view accent test now renders an open What's new drawer.
- **Studio Pause motion stops every auto-moving element (WCAG 2.2.2).** The header control now stops every CSS
  animation on the page and in same-origin example frames (marquee, border beam, spinners, shimmer) and the
  Live now smart stack's rotation, as well as the 3D stage. Reduced motion is unchanged.
- **In-page anchors move focus (WCAG 2.4.1).** Ported chapter anchors, including the skip-link specimens
  (`#sh-main`, `#shr-main`), scroll and focus their target, adding `tabindex="-1"` where it is not focusable.
- **Deep links clear the sticky studio header.** Every studio scroll margin reads one variable,
  `--studio-scroll-pad`, built from the header's and the phone page select's measured heights (191px and 61px at
  375px, 66px at 1280px), with per-breakpoint fallbacks. Cold deep links now land on their section.
- **React 18 consumers: `widget-grid` and `smart-stack` compile and work again.** Both set `inert`, which
  `@types/react` 18 does not know, so `tsc` failed on React 18 projects; React 18 also drops a boolean
  `inert`, so edit mode and hidden stack pages were not inert there. A new registry util, `inert`
  (`react/inert.ts`), renders `inert` on both: `true` on React 19, `""` on React 18. Re-add the two parts
  (`npx verseva add widget-grid smart-stack`, which brings `inert`). Every registry React part now
  type-checks against `@types/react` 18 and 19 in CI. React 18 or later is needed for the React parts
  only; the CSS, tokens and preset need no React, and the package declares no React peer, so it installs
  into any project. `verseva add` warns in one line when it copies React parts into a project on an
  older React.
- **Skip to content (WCAG 2.4.1).** Every studio route opens with a "Skip to content" link, the first
  focusable element of the shell, hidden until focused, with the focus ring. It moves focus to the page's
  main content, in the pre-rendered HTML and after hydration.
- **The /widgets console keeps its phone nav.** The Home console specimen carries a `.navshell` below
  900px, where the console hides its sidebar, inside the specimen instead of fixed to the page.
- **Overview's Pulse and Launch covers open without a page reload.** They route through the studio like
  every other studio link.
- **Components and the console example hold at 360px.** The `#bulk` table specimen sits in a `.tscroll`
  scroller (it spilled past its box and scrolled the page sideways below 372px), and
  `examples/console.html` (and `blocks/console.html`) tightens its quotes table cells below 400px
  (366px wide at 360px before).
- **Old `/code.html?f=` links land on a clean URL.** The redirect passed its query through, so the code
  page opened at `/gallery/<slug>/code?f=...`; the studio now drops the stray `f` in place, on any
  gallery route.
- **On this page marks the deep-linked section on a page too short to scroll** (Decks at 1440x900: both tiles in
  one row below the line marked Slide anatomy for `/decks#structure`).
- **Gallery: the filter shows its result.** A filtered-out tile is no longer rendered (its `display:none` lost to the
  package `.wtile` display in the built CSS, so all 8 stayed on screen). Each filter's subset is sized to fill every
  row at 4 and 2 columns (its own sizes when they fit, else an XL first on an odd count and Ms in pairs), and the
  result is announced politely ("2 examples").
- **Gallery: a thumbnail that does not load shows the tile error with Retry.** A missing example answers with the
  studio shell (404.html); the tile no longer nests a studio in its thumbnail.
- **Gallery: the details bento has no holes** (Count-up stat and Skeleton to loaded take M), and the gallery joins the
  chapter copy guard (no em dash, no doctrine sublabels, every legacy text accounted for).
- **3D hero example: the copy holds its contrast over the scene.** The scene read its colours once at load, so a
  frame the studio flips to light after load kept a dark knot behind dark copy (about 1:1). It now re-reads the tokens
  on every theme or brand change and when a theme sheet lands, with light-mode lighting from the surface tones. A
  directional scrim in the ground colour sits between the scene and the copy (left to right on desktop, a band on
  phones), and the hint sits on a pill. A served probe samples the scene behind every line of copy over several
  frames, in both themes at 1440 and 375: headline and body at least 4.5:1, kicker and hint at least 3:1.
- **The studio side nav stays fixed while the page scrolls.** Expanded and collapsed to the rail, it sits below the
  header at full height, scrolls its own list when that is longer than the viewport, and keeps the collapse toggle
  in view at its foot (the expanded toggle had scrolled out of reach on long pages).
- **Home: the demo job is quiet.** It ticks visually but says nothing in its live region until the visitor opens the
  capsule panel.
- **Home: Copied is honest.** Get started says Copied only once `writeText` resolves. When the clipboard is denied or
  missing, or `writeText` throws, it says "Command below" and still lands on `/components#install` with focus there.
- **Home: the demo restarts.** Restart sits in the capsule panel whenever no job runs (done, rested or cancelled),
  and Cancel now stops the job. With the panel shut after a Cancel, a Restart shows in the tile instead.
- **`LiveActivity` takes `emptyAction` and `onOpenChange`.** `emptyAction` renders in the panel's empty state (a
  Restart, a Start); `onOpenChange` reports the panel opening and closing.
- Dropped the unused `.picker-lg` rules from `studio.css`.

### Tests

- `test/served/sidebar.test.mjs`: at 1280, `/components` scrolled to its end, the sidebar's top stays at the header
  bottom, it fills to the viewport bottom, and its collapse toggle is in view, expanded and collapsed.
- `test/served/home.test.mjs`: the law 3 accent budget on `/` at 1440 and 375 in both schemes (with a planted
  spend), the hero's animations (running, transform and opacity only, stopped by Pause motion and by reduced
  motion), Get started in Chrome (copied and denied, focus on `#install`), the budget with the job panel open, and the 375px fold at 667, 812 and 360 by 640. The served harness takes
  `reducedMotion`.
- The Components port's element-for-element parity with `site/components.html` (markup, `<style>` and the
  FROZEN pin) is retired, as the redesign changes its presentation on purpose (`studio/test/redesigned.ts`). The
  tile contract test (`specimen-tile.test.tsx`) replaces it; the specimen-to-sample and chapter script tests stay.
  Other chapters keep their parity tests.
- The class-name rule now covers the studio tile CSS.

## 1.6.0 · 2026-11-04

A widget home, a live activity capsule and a command bar, each as CSS recipes, React parts (`npx verseva add`) and a pure state module, with live specimens at design.verseva.com/widgets. No 1.5 class or token is renamed; two visible changes are listed under Changed and Fixed.

### Added

- **Widget grid `.wgrid` and tile `.wtile[data-size]`.** 4 columns, 2 under 1100px, 1 under 560px; S 1x1, M 2x1,
  L 2x2, XL 4x2, each tile rendering the view for its fitted size (XL drops to L at 2 columns, L and XL to M at 1).
  Glass at `--r-lg`; hover, focus-visible, press, disabled, loading (`.skel` copy), error with Retry, empty grid and
  reduced-motion states. Accent budget: charts in a tile draw on the text ladder; only the one `focus` widget keeps
  the accent.
- **Edit mode.** Rotation-only jiggle, remove with Undo, `aria-pressed` size buttons (sizes that do not fit stay,
  `aria-disabled`), reorder by drag, a touch handle, Move up and Move down, or Alt+Arrow; 44px hit areas; polite
  announcements; Esc leaves.
- **Smart stack `.wstack`** with a visible pause; the timer stops on hover, focus and under reduced motion.
- **Gallery drawer content `.wgal`** for adding widgets.
- **React parts** `widget-grid`, `smart-stack`, `widget-gallery` and the pure `widget-state` (`npx verseva add widget-grid`).
- **New global classes:** `.wgrid`, `.wgrid-empty`, `.wgrid-add`, `.wgrid-undo`, `.wtile`, `.wtile-body`, `.wtile-hd`,
  `.wtile-meta`, `.wtile-num`, `.wtile-sub`, `.wtile-foot`, `.wtile-rows`, `.wtile-row`, `.wtile-val`, `.wtile-skel`,
  `.wtile-skel-num`, `.wtile-skel-plot`, `.wtile-err`, `.wtile-errline`, `.wtile-x`, `.wtile-edit`, `.wtile-handle`,
  `.wtile-sizes`, `.wtile-move`, `.wstack`, `.wstack-pages`, `.wstack-page`, `.wstack-nav`, `.wstack-dot`,
  `.wstack-pause`, `.wstack-step`, `.wgal`, `.wgal-item`, `.wgal-icon`, `.wgal-name`, `.wgal-sizes`. Keyframes: `wtile-jiggle`.
- **Live activity capsule `.lact` and panel `.lact-panel`.** A glass capsule for long jobs in the top bar's
  `.tbar-end`, before the bell: the running job closest to done with its ring and percent, `+n` running. Ring and
  bar are `--text-1` while running, `--success` done, `--danger` on error (no accent). The panel lists every job
  with its step, bar, Cancel, and Retry on error; a bottom sheet under 900px. Done jobs leave after 6 seconds, never
  while the panel is open, and hand off to a notification; errors stay. Polite announcements at start, done, cancel
  and 25% steps; failures as alerts. React: `npx verseva add live-activity` (`activity-state` holds the rules).
  New global classes: `.lact`, `.lact-wrap`, `.lact-ring`, `.lact-track`, `.lact-arc`, `.lact-ti`, `.lact-tx`,
  `.lact-name`, `.lact-pc`, `.lact-more`, `.lact-panel`, `.lact-list`, `.lact-item`, `.lact-top`, `.lact-bar`,
  `.lact-step`, `.lact-err`, `.lact-acts`. New keyframes: `dc-lact-turn`, `dc-lact-slide`.
- **Command bar `.cmdk`** (React `command-bar` + `command-state`). Meta+K / Ctrl+K opens actions,
  go-to and recent items filtered as you type; with `onAsk`, a question becomes an Ask row and the
  answer streams in place, with an optional widget preview and Pin to Home. Listbox semantics,
  focus trap, Escape returns focus, `aria-busy` while streaming and one announcement when done,
  no-results and Ask-failure states, a full-height sheet on phone. Contract: "Command bar".
  New global classes: `.cmdk`, `.cmdk-ovl`, `.cmdk-field`, `.cmdk-input`, `.cmdk-mode`,
  `.cmdk-kbd`, `.cmdk-list`, `.cmdk-group`, `.cmdk-opt` (modifier `.ask`), `.cmdk-label`,
  `.cmdk-hint`, `.cmdk-empty`, `.cmdk-ans`, `.cmdk-q`, `.cmdk-a`, `.cmdk-caret`, `.cmdk-load`,
  `.cmdk-widget`, `.cmdk-acts`, `.cmdk-err`, `.cmdk-ft`, `.cmdk-trigger`, `.cmdk-close`; keyframes `cmdk-in`,
  `cmdk-blink`.
- **Three-column top bar.** `.tbar` is a grid (breadcrumb, centred search, actions) only when it
  holds a `.searchbox`; every other top bar keeps the 1.3 layout.

### Changed

- **Console top bars with a search now centre it.** Every `.tbar` that holds a `.searchbox`
  (including 1.3 consoles built on `ConsoleTopbar` with `ConsoleSearch`) takes the three-column
  layout; on phone the search fills the space the hidden breadcrumb leaves.

### Fixed

- **Counts and unread dots are neutral (law 3).** `.ibtn .num`, `.ibtn .dot`, `.notif .udot` and `.mhint .newdot`
  painted the accent, out of line with the law 3 budget since 1.4.0 (counts and info badges are neutral). They now
  draw on the text ladder: `--text-1`, with `--bg` ink on the count.

## 1.5.0 · 2026-11-01

### Added

- **Neutral checkbox `.chk`.** A native checkbox that fills with `--text-1` when checked, so selection inside content spends
  no accent (law 3 budget). Focus ring, disabled state.
- **Picker row `.pickrow` and `.pickgroup`.** Checkbox, a title over a mono key and a meta line, an optional trailing tag;
  centred, 44px minimum, the checked row on `--surface-2`.
- **Search block `.searchblock`.** A search field and its filter chips as one evenly spaced unit (16px padding, 12px gap),
  chips on one scrolling line.
- **Tag chip `.tchip`.** A read-only label with optional icon and count; `.on` marks the active one.

### Changed

- **Table cells centre vertically** (`.table th, .table td { vertical-align: middle }`).

## 1.4.0 · 2026-10-31

### Changed

- **Accent budget (law 3).** One primary action plus the active nav item or tab per view. `--accent-active-glow` is now
  `none` in both modes (law 3 already banned a colored outer glow; the bloom stays as the named device). Pressed filter
  chips (`.fchip[aria-pressed="true"]`) and hot nav counts (`.snav .cnt.hot`, and the collapsed-rail dot) are neutral.
  Products that COPY recipes (for example a vendored `.fchip` or console-shell CSS) re-copy these rules.

### Added

- **Two-line choice `.sel.two-line`.** A native radio or checkbox beside a label and a `.metaline`, 44px minimum height.
- **Table identity cell `.table .ident`.** Name (`b`, 600, `--text-1`, one line) over email (`small`, `--text-2`, wraps anywhere, never truncates).

## 1.3.1 · 2026-10-27

### Fixed

- **Console sidebar foot.** `.cside-ft` gets a `minmax(0,1fr)` column, so a long account email
  ellipsizes inside the capsule instead of pushing the capsule and the collapse row past the
  sidebar's glass edge (measured 268.9px against a 264px sidebar on the console block).
- **Console phone nav from 768px to 899px.** The sidebar hides below 900px but `.navshell` hid
  from 768px, leaving no nav in that band. A `.navshell` placed after `.cshell` now stays through
  899px; every other `.navshell` keeps the 768px rule.

## 1.3.0 · 2026-10-27

1.2.0 never reached npm. It ships inside 1.3.0: everything under 1.2.0 below is new on npm with this release.

Upgrading copied parts: `npx verseva add` keeps files you already have, so re-add `menu` first
(`npx verseva add menu --force`); the console shell parts need the 1.3.0 `Menu`.

### Added

- **Console shell.** The console frame as parts you adopt one at a time: a floating glass
  sidebar (`.cshell`, `.cside`, `.cside-nav`, `.cside-ft`) with an org switcher on top
  (`.switcher`: logo, wordmark or initials, your role, a checked org list and the org actions),
  grouped icon rows, a collapse row (`[` toggles) above the account capsule (`.capsule`:
  avatar, name, email, account menu, settings gear) and the platform stamp (`.platform`: mark
  and version). A top bar (`.tbar`) carries the breadcrumb, search with the ⌘K / Ctrl K chord,
  notifications (`.ibtn` with a count, `.notif` rows in a non-modal panel) and a guides menu.
  What's new opens as a right sheet (`.drawer` over `.scrim`): releases newest first, each
  change tagged New, Improved or Fixed (`.badge.bloom` is new), unread until opened. The
  sidebar collapses to a 72px icon rail (`.cside[data-collapsed]`) whose labels show on hover
  and on keyboard focus (`.railtip`); urgent counts become dots. Every part carries hover,
  focus-visible, press, disabled and reduced-motion states. Contract: "Console shell".
- **React parts** (`npx verseva add <name>`): `console-shell`, `org-switcher`,
  `account-capsule`, `console-topbar`, `whats-new`, and `console-state` (the pure rules:
  SemVer compare, the What's new unread rule, collapse persistence, shortcut guards). Storage
  keys: `verseva.whatsnew.seen`, `verseva.shell.collapsed`.
- **`templates/releases.json`**: the release-notes shape (`version`, `date`, `changes[]` of
  `kind` and `text`) with example data.
- **Specimens**: console shell, rail, org switcher, account capsule, top bar, notifications,
  What's new, and the loading, empty and error states of the panel and the drawer.
- **New global class names** in `components.css` (check your app for clashes before
  upgrading): `.cshell`, `.cside`, `.cside-nav`, `.cside-ft`, `.cmain`, `.cbody`, `.switcher`,
  `.otile`, `.oname`, `.oword`, `.capsule`, `.acct`, `.collapse-row`, `.ibtn`, `.platform`,
  `.pmark`, `.tbar`, `.tbar-end`, `.panel-hd`, `.notifs`, `.notif`, `.udot`, `.panel-empty`,
  `.panel-ft`, `.scrim`, `.drawer`, `.drawer-hd`, `.drawer-bd`, `.vchip`, `.railtip`, `.mhint`,
  `.newdot`, `.nl`, `.ni`, `.badge.bloom`. Release internals (`.rel`, `.relhead`, `.chgs`, `.chg`)
  apply inside `.drawer` only, and `.who` inside `.acct` only.
- `npm run typecheck`: the React parts under the studio's strict TypeScript (needs
  `studio/node_modules`).
- The `console` block and gallery example rebuilt on the shell, with a fictional org and
  platform.

### Changed

- `ConsoleNav` gains `collapsed` (rail rendering) and `icons`; labels render in `.nl`.
  `Menu` gains checkable items (`checked`), hints, disabled items, `renderTrigger`, `label`,
  `listClassName`, `align` and `onOpenChange`. Both stay backward compatible: 1.1.0 and 1.2.0
  copies compile and render unchanged.

### Deprecated

- `.orgchip`: use `.switcher`. Kept for existing copies, removed in 2.0.

### Fixed

- `.snav .cnt.hot` had no rule although the React nav emitted the class. It now renders as
  the accent bloom, and as a dot in the rail.

## 1.2.0 · 2026-10-22

### Fixed

- **Law 4: human labels are body, not mono.** `.table th` and `.grouplabel` shipped as
  uppercase, letter-spaced mono, which law 4 (mono is for machines) forbids for anything a
  human reads. Both are now the `label` role: 12px/600 sentence-case sans in `--text-2`, no
  tracking. Same fix on the site's `.ttable` headers and spec labels and the launch block's
  kicker; `docs/tokens.md` redefines the `label` role to match. Visible change for every
  consumer of the table and console nav.
- **`--text-3` contrast and its gate.** `--text-3` sets reading text (meta lines, captions,
  help, chart labels) but measured 3.5 to 4.0:1 while `verseva-contrast-gate` checked it at
  3:1. Lifted to the smallest values that clear 4.5:1 on bg, surface and surface-2: dark
  `#6B7280` to `#7A818E` (4.96 / 4.74 / 4.52), light `#7A828F` to `#686F7D` (4.63 / 5.05 /
  4.51). No preset theme re-values it. The gate now holds every reading-text role at 4.5:1:
  `text-3` on bg, surface and surface-2 (surface-2 is new), plus `danger` on surface (error
  help, danger menu items). A new test fails on the 1.1.0 values, so the gate would have
  caught this. The studio's live contrast table reads the same pairs.

### Added

Seven console recipes, promoted from a production CRM, each with every contract state
and a studio specimen:

- **Glass panel** `.glass` (+ `.hd`, `.bd`): law 1 material on content panels, no blur.
- **Sidebar active bloom**: `.snav a.active` / `aria-current="page"` now carries the accent
  bloom and glow from `.tab.on` (replaces the flat accent tint); `.snav a` gains
  focus-visible, press and `aria-disabled` states.
- **Row menu with a checked item**: `.menu.inline` trigger, `menuitemradio` /
  `menuitemcheckbox` items with a trailing `.tick`; `.menu.end`, disabled and busy items.
- **Read-only field list** `.kv` (`<dl>`), with `.unset` and skeleton states.
- **Timeline** `.tline` on `.lrows`, icon in the identity slot, `.new` entrance; `a.lrow`
  gains a focus ring.
- **Confirm to erase** `.modal.erase`: typed confirmation, armed only on an exact match.
- **Bulk selection** `.pick` checkbox column, selected-row wash, and the `.bulkbar` toolbar.

- **Pinned list headers.** Contract: long lists (an index, registry, inbox, log or
  import) pin their header row; lists fixed by design do not. New `.pin` wrapper
  pins `thead th` or a `.pin-head` row under the surface's sticky chrome
  (`--sticky-top`), clipping with `overflow: clip` so no ancestor silently becomes
  the sticky container. Below 1024px, or with `.pin.box`, the wrapper is a capped
  scroll box in both axes (`--sticky-bottom` reserves a floating bottom bar).
  Studio specimen: `#table-pin`.

The console example and block now run on these recipes.

## 1.1.0 · 2026-09-01

- **The data-viz kit.** `--data-alt` joins the tokens as the fixed second-series
  hue (validator-proven against the accent in both modes) and enters the contrast
  gate's permanent pairs. Contract: microbar, judged trend, hbars, activity
  strip/calendar, ring (label below the dial), markstrip, chart furniture.
  React: `npx verseva add viz`. New block: `pulse`.
- **The motion kit.** Tokens gain `--ease-exit` (leaving for good) and
  `--ease-back` (snap-back settle). Contract: staggered entrances, masked line
  reveal (JS-gated behind `html.js` so no-JS still reads), pointer spotlight,
  border beam, rolling numbers, sequenced text swap, finite attention ring,
  fr-track grow, marquee, overlay choreography. React: `npx verseva add motion`.
  New block: `launch`.
- **Behavior change: `.modal` and `.ovl.open` now animate their entrance**
  (scrim one beat faster than the panel, enter-only). Consumers of the shipped
  modal get the choreography without markup changes; reduced-motion disables it.
- **One theme control, sitewide.** Every page's toggle is now an icon (sun in
  the dark, moon in the light) that runs the View Transition circle wipe and
  remembers the choice across pages. The VERSEVA mark rides every wordmark and
  crumb as a currentColor SVG. Contract gains `.btn.icon`.

## 1.0.0 · 2026-08-31

The open release. VERSEVA Design goes MIT and public.

- **Open sourced.** License moves to MIT; the package publishes to the public npm
  registry as `@verseva/design`.
- **Accent re-cut to energetic red.** Dark `#E8352E`, light `#C42B21`; the former
  bronze family leaves the signature (it belongs to a sibling brand's theme). Law 3
  amended: saturation is a theme axis, the matte treatment is the law.
- **Fourteen laws.** Laws 7 and 8 amended to the shipped contract under the tokens-win
  ruling (controls 10–14, product cards 14, press = sit-down for bar controls /
  compress for floating); law 13 widened to the gate suite; new law 14, signature
  carriage.
- **The full gate suite.** `verseva-gate` runs four gates with one argument set:
  hex (off-token colors), contrast (4.5:1 / 3:1 floors, both themes and every
  `[data-brand]` block, alpha composited over the real backdrop), spacing (inline
  margin/padding/gap, including multi-line JSX style objects), type (off-token faces,
  sizes below the 9.5px floor, `font:` shorthand included). Each gate also ships
  standalone.
- **React, source-distribution.** A typed, dependency-free React kit
  (`react/`: button, field, switch, card, badge, toast, modal, segmented, chips,
  stat, skeleton, console-nav) delivered shadcn-style: `npx verseva add <name>`
  copies the source into your project, `npx verseva block add <name>` copies a
  full working page, `npx verseva init` wires the imports and the gate script.
  The registry is `registry.json`; blocks are byte-locked to the live gallery by
  test.
- **Navshell v2** (operator ruling): single tier, equal-width tabs, labels always
  visible, constant height; a tab's sub-sections live at the top of its own
  content. **Console navigation in two variants**: flat grouped rows (a production
  console model) and an accordion whose collapse is the `hidden` attribute with
  chevron-only motion and whose active group refuses to collapse (an institutional console
  model, mechanics ported 1:1).
- **Distribution rails.** `npx verseva build` flattens the registry into hostable
  per-item JSON; `add` resolves bare names, `@namespace/item` (via `verseva.json`
  registries), URLs, and local item files, with dependency resolution and
  traversal-proof basename writes.
- **`verseva-mcp`.** A zero-dependency stdio MCP server (`npx verseva mcp init`
  wires Claude, Cursor, or VS Code): agents list the registry, read component
  source, read tokens and laws, install components, and run the full gate suite
  via `run_gate` to prove their output, the tool no other design system ships.
- **Theme presets.** `cobalt`, `forest`, `violet`, `slate`: accent-axis presets,
  each contrast-gate proven across all four theme axes (64 pairs), installed via
  `npx verseva theme add <name>`.
- **Component breadth.** Ten new contract components (select + textarea fields,
  tabs, menu, tooltip, breadcrumbs, pagination, progress, callout, empty state,
  content accordion) with React counterparts for the interactive ones.
- **Spacing utilities.** `mt-* / mb-* / pt-* / pb-* / gap-*` mapped straight onto
  the scale (mt-5 = `var(--s-5)`): the seam law as a handrail, so rhythm between a
  control row and its content is never left to memory.
- **Docs, the shadcn bar and past it.** Components page: sticky side nav with
  scrollspy (the pill wall is gone), preview-first with a Show code toggle per
  component, snippets still auto-extracted from the live specimens. Gallery: every
  mock site now carries Open AND Code (a source viewer with copy). Home:
  design.verseva.com.
- **Templates.** `templates/starter.html`: a single-file starting point on the tokens.
- **Docs site.** Guidelines, component documentation with copyable snippets extracted
  from live specimens, and a gallery of interactive example sites (`site/` in the
  repo; design.verseva.com once DNS lands).

## 0.1.1 · 2026-08-22

Initial private release: signature tokens (bronze era), component contract, Tailwind
bridge, hex gate, design board.
