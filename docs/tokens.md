# Token architecture

Role-based: every token is a ROLE with a fixed meaning; `tokens.css` supplies the 205 signature
values (3.4.0), brand themes override values via `[data-brand]` blocks (see `theming.md`), and
deterministic emitters project platform-invariant craft tokens into Swift 6 (`VersevaDesign`),
React Native (`@verseva/design-native`), and Kotlin + Jetpack Compose (`com.verseva:design`; see
`native.md` and `npm run tokens:check:all`). Roles are
fixed portfolio-wide; a brand that needs a new role proposes it here first, for every brand,
or it does not exist.

Rendered at `design.verseva.com/foundations` (sync rule: any change here or in `tokens.css` updates the
studio in the same change; the markdown and CSS are the source, the studio is the render).

## 1. Color roles

Values: see `tokens.css` (dark default, `[data-theme="light"]` flip block).

| Role | Meaning |
|---|---|
| `--surface-sunken` | Recessed wells (`.seg`, `.switch`, `.progress`, disabled inputs, `.media` frame; `#050607` Dark / `#ECEEF0` Light) |
| `--bg` | Z0 page floor (`#070809` Dark / `#F6F7F8` Studio Snow Light) |
| `--z0-field` | Calm, strictly achromatic single-dome overhead Z0 studio light field (zero grid lines, zero diagonal ribbons) refracted behind Z1/Z2 glass |
| `--surface` / `--surface-2` | Card / raised or nested surface (and read-only `.tchip`) |
| `--surface-3` | Floating overlays (`.modal`, `.drawer`, `.sheet`, `.menu-list`, `.toast`, `.viztip`, `.cmdk`) |
| `--scrim` | Backdrop scrim behind modals, drawers, sheets and command bar |
| `--hairline-soft` / `--hairline` / `--hairline-strong` | Divider ladder: recessive / default / emphasis-hover |
| `--text-1` / `--text-2` / `--text-3` | Text ladder; `--text-3` meta, captions and hints only, never body |
| `--accent` / `--accent-hover` / `--accent-active` / `--accent-ink` | THE brand action color (one per brand), its hover/active shifts, ink on it |
| `--focus` | Focus ring (gated >= 3:1 on `--bg`, `--surface`, `--surface-2`) |
| `--wash-hover` / `--wash-active` / `--selected-bg` | Interactive surface washes and row selection tint |
| `--disabled-bg` / `--disabled-ink` / `--disabled-border` / `--disabled-opacity` | Semantic disabled states (`--disabled-opacity: 0.48` for non-filled/icon controls; filled buttons hold `opacity: 1` with semantic disabled roles) |
| `--accent-fill` / `--accent-fill-hover` / `--btn-inset` / `--btn-shadow` / `--sec-fill` / `--sec-border` | Matte button dimensionality and secondary control boundary (null-able by flat themes) |
| `--success` / `--warn` / `--danger` / `--info` (+ `-bg` tints and `-border` tokens) | Status fg / tint / border triads |
| `--danger-solid` / `--danger-ink` | Armed destructive solid fill and its AA ink (e.g. `.modal.erase`) |
| `--accent-2` | Optional: secondary color, informational emphasis only, never action |
| `--highlight` | Optional: non-text marker device |

### Color rules

- **Dark foundations are the default.** A theme may declare itself light-native with a stated reason.
- **Accent budget:** primary actions, key emphasis, signature moments. Rough ceiling: one
  accent-colored cluster per viewport. One accent per view.
- **Contrast floors (contract):** every rung of the text ladder (`--text-1`, `--text-2`,
  `--text-3`) on `--bg`, `--surface` and `--surface-2` >= 4.5:1, because each rung sets reading
  text (`--text-3` carries meta lines, captions, help text and chart labels);
  `--accent-ink` on `--accent` and `--accent-hover` >= 4.5:1; status text (`--success`, `--warn`,
  `--danger`, `--info`) on its tint and `--surface` >= 4.5:1; `--danger-ink` on `--danger-solid`
  >= 4.5:1; large display, `--focus` (on `--bg`, `--surface`, `--surface-2`), and non-text
  meaningful parts >= 3:1. Calibrated signature values:
  - Dark CTA: `--accent` `#D92B24` / `--accent-hover` `#C4251E` with `#FFFFFF` `--accent-ink`
    (4.86:1 WCAG AA / Lc -77.4 APCA on `--accent`; 5.78:1 on `--accent-hover`). Light CTA:
    `--accent` `#C42B21` with `#FFFFFF` `--accent-ink` (5.65:1).
  - Dark text ladder (achromatic delta `<= 3`): `--text-1` `#F4F5F7`, `--text-2` `#C6C7CA`,
    `--text-3` `#A0A2A5` on Z0 `#070809` / `--surface` `#111214` / `--surface-2` `#17181B`. Over
    Z1 Spatial Glass, typical contrast holds `16.19:1 / 10.45:1 / 6.90:1` and worst-case triple-stacked
    peak Z0 light + live gaze holds `8.46:1 / 5.46:1 / 3.61:1` (`--glass-well` holds `16.84:1 / 10.87:1 / 7.18:1`).
  - Light text, warn, and danger (achromatic delta `<= 5`): `--text-1` `#0C0D0F`, `--text-2`
    `#434548`, `--text-3` `#5B5D60` on Z0 `#F6F7F8` Studio Snow / `--surface` `#FFFFFF` /
    `--surface-2` `#F0F1F3` / `--surface-sunken` `#ECEEF0` / `--disabled-bg` `#E8EAED` (worst-case
    dark mineral shadow overlap on Z1 clears `>= 4.5:1` across all rungs); Light `--warn`
    calibrated to `#7A570C` (`>= 4.5:1` on `#F6F7F8`); `--danger` `#9B1C42` separated cleanly from
    Light `--accent` `#C42B21`. All Light shadows use neutral graphite `rgba(15, 16, 19, ...)` with
    zero blue-slate tinting.
  `verseva-contrast-gate` enforces every solid ladder pair AND worst-case composited Spatial Glass
  (peak `--z0-field` + `--glass-z1-fill` / `--glass-z2-fill` + `--glass-gaze-glow` and `--glass-well`)
  across dark, light, `@media (prefers-contrast: more)` AAA overrides, and every `[data-brand]` theme.
- **Achromatic neutrality ceiling (law 1 & law 2):** all non-accent neutral surface, glass,
  hairline, shadow, and text tokens hold `max(R,G,B) - min(R,G,B) <= 5` in the signature (enforced
  at `<= 6` by `achromatic-neutrality` in `verseva-a11y-craft-gate`). VERSEVA crimson remains the
  sole chromatic voice on neutral glass planes.
- **Muted and earned:** no saturated-for-attention values.
- **Status is never color-alone:** pair with icon or text.
- **Ladder discipline:** grays come from the 5-rung canvas, hairline, and text ladders, never ad-hoc values.
- **Hairlines are decoration, not contract-bearing UI parts.** Every hairline step sits far below
  3:1 by construction. A boundary that makes a control a control, or a stroke carrying meaning,
  comes from the TEXT ladder (`--text-3` or above, e.g. `--sec-border`) or the shape carries a fill.

## 2. Type roles

Scale ~1.25 on a 16px root (`rem` throughout `components.css` so 200% browser text scaling holds);
themes may tune ratio within 1.2–1.333 and must supply premium faces on customer-facing surfaces.

| Role | Token (`--fs-*`) | Value | LH (`--lh-*`) | Weight | Tracking (`--ls-*`) |
|---|---|---|---|---|---|
| `display` | `--fs-display` | `clamp(2.6rem, 6vw, 4.4rem)` | `1.05` (`--lh-display`) | `var(--display-weight)` | `-0.02em` (`--ls-display`) |
| `h1` | `--fs-h1` | `clamp(1.95rem, 3.2vw, 2.44rem)` | `1.1` (`--lh-h1`) | `var(--display-weight)` | `-0.015em` (`--ls-h1`) |
| `h2` | `--fs-h2` | `clamp(1.56rem, 2.4vw, 1.95rem)` | `1.15` (`--lh-h2`) | `var(--heading-weight)` | `-0.01em` (`--ls-h2`) |
| `h3` | `--fs-h3` | `clamp(1.25rem, 1.8vw, 1.56rem)` | `1.25` (`--lh-h3`) | `600` | `0` |
| `body-lg` / `body` | `--fs-body-lg` / `--fs-body` | `1.125rem` / `1rem` | `1.55` / `1.6` | `400` | `0` (`--ls-body`) |
| `ui` / `sm` / `xs` | `--fs-ui` / `--fs-sm` / `--fs-xs` | `0.9375rem` / `0.875rem` / `0.8125rem` | `1.4` / `1.5` | `400` / `500` | `0` |
| `caption` | `--fs-caption` | `0.75rem` | `1.4` (`--lh-caption`) | `500` | `+0.01em` (`--ls-caption`) |
| `label` | `--fs-label` | `0.75rem` | `1.3` (`--lh-label`) | `600` | `0`, sentence case, sans (table headers, nav group labels) |
| `micro` | `--fs-micro` | `0.625rem` | `1.2` | `500` / `600` | Law 4 chart-internal microlabels only |

- Max 2 families per brand + mono for machine artifacts only (law 4). One `h1` and at most one `display` per page.
- **TYPE LAW (mono-is-for-machines):** mono only for machine artifacts (IDs, codes, SKUs,
  payloads, code inputs), live timers/stage displays, chart-internal microlabels <=10px
  (`--fs-micro`), and pure-number identity chips. Everything a human reads is body. Non-chart UI
  labels hold a `0.75rem` (12px) floor. Never uppercase tracked-out mono footnotes or labels: table
  headers and nav group labels are the `label` role, quiet sentence-case sans.
- **Optical craft:** `components.css` applies `font-optical-sizing: auto`, `font-kerning: normal`,
  `font-synthesis-weight: none`, `text-wrap: balance` on headings, and `text-wrap: pretty` on body
  containers. Line length 45–75ch body, 65ch target (`--container-prose`).

## 3. Spacing, density & direction

4px base; the `--s-1..10` scale is the only source of spatial values; off-scale pixels are drift.
Marketing section rhythm: floor `--s-9`, standard `--s-10`. Product surfaces: section gaps
`--s-5`/`--s-6`; card padding `--s-4`/`--s-5`/`--s-6` by density.

**SEAM LAW (sections-must-breathe):** on product surfaces, section→section >=18px (32 standard,
20 tight); stacked cards in one panel >=12px; a full-width button after a list >=14px. Rhythm at
class level, never per-screen inline margins.

- **Compact density (`[data-density="compact"]`):** set `data-density="compact"` on `<html>` or a
  console container to tighten operational surfaces without hand-picked pixels:
  - Default: `--pad-card: var(--s-5)` (20px), `--pad-cell-y: 12px`, `--pad-cell-x: 16px`,
    `--row-h: 44px`, `--control-h: 40px`.
  - Compact: `--pad-card: var(--s-4)` (16px), `--pad-cell-y: var(--s-2)` (8px),
    `--pad-cell-x: var(--s-3)` (12px), `--row-h: 36px`, `--control-h: 34px`.
- **Directional scalar (`--dir`):** `:root` sets `--dir: 1`; `:dir(rtl), [dir="rtl"]` flips
  `--dir: -1`. Components multiply horizontal translates and directional icons by `var(--dir)` and
  use CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline`) so RTL surfaces
  mirror automatically.

## 4. Radius & aspect ratios

Signature posture is **soft-large** (law 7): `--r-sm` (10px) inputs, chips and standalone controls;
`--r-md` (14px) compact product cards, panels and buttons (`--r-btn: var(--r-md)`); `--r-bento`
(20px) volumetric Spatial Glass Bento tiles (paired with concentric `--r-inner: 12px` inside tiles;
emitted to Swift 6 `VersevaRadius.rBento` / `VersevaRadius.rInner`, React Native
`VERSEVA_RADIUS.bento` / `VERSEVA_RADIUS.inner`, and Kotlin `VersevaRadius.rBento` /
`VersevaRadius.rInner` under D12); `--r-lg` (22px) modals, drawers and elevated
surfaces (sheets 26–30px); `--r-pill` (999px) pills, capsules and avatars; decorative and data
marks 4–8px and never on a control. Themes declare ONE posture and map the roles to it.

- **Concentric nested corners (law 7, ratified 2026-12-06):**
  `--r-inner: max(calc(var(--r-outer) / 2), calc(var(--r-outer) - var(--bw-outer) - var(--pad-outer)))`
  (defaulting `--r-outer: var(--r-md)`, `--bw-outer: 1px`, `--pad-outer: var(--s-1)`). Override the
  three input variables on a container to derive a concentric child radius that holds the `outer / 2`
  floor and eases back toward natural radius by `2 * outer`.
- **Aspect ratios:** `--ratio-video` (`16 / 9`), `--ratio-wide` (`16 / 10`, default on `.media`),
  `--ratio-card` (`4 / 3`), `--ratio-square` (`1 / 1`).

## 5. Elevation & stacking

Hairline-first: structure from borders, shadows reinforce (`--e-1/2/3`). On dark, elevation also
lightens the surface (`--surface` -> `--surface-2` -> `--surface-3`), never shadow-alone. A theme
may define a signature shadow device with an explicit emphasis-only budget.

One canonical 11-step stacking scale replaces all raw `z-index` literals:

| Token | Value | Layer |
|---|---:|---|
| `--z-base` | `0` | Page flow |
| `--z-sticky` | `10` | Pinned headers (`.pin`), widget edit handles |
| `--z-chrome` | `20` | Top bar (`.tbar`), bulk bar (`.bulkbar`) |
| `--z-rail` | `30` | Floating sidebar (`.cside`) |
| `--z-nav` | `40` | Floating phone nav (`.navshell`) and tenant dock (`.cdock`) |
| `--z-popover` | `50` | Dropdown menus and panels (`.menu-list`) |
| `--z-tooltip` | `60` | Tooltips (`.tipbox`, `.railtip`, `.viztip`) |
| `--z-scrim` | `70` | Overlay backdrop scrims (`.scrim`, `.ovl`) |
| `--z-overlay` | `80` | Drawers and command bar (`.drawer`, `.cmdk-ovl`) |
| `--z-toast` | `90` | Notifications and undo toasts (`.toastwrap`, `.wgrid-undo`) |
| `--z-skip` | `100` | Focused skip link (`.skip:focus`) |

## 6. Motion

Durations: `--dur-1` (`120ms`), `--dur-2` (`200ms`), `--dur-3` (`320ms`), `--dur-4` (`480ms`),
`--dur-exit` (`150ms` accelerating exit), `--dur-fade` (`120ms` calm reduced-motion crossfade),
`--stagger-step` (`40ms`), `--stagger-max` (`240ms`), `--motion-scale` (`1`, simulation multiplier
keeping raw `ms` literals on `--dur-*`/`--stagger-*` in `:root` for Swift 6, React Native, and
Kotlin emitter parity), and
`--motion-dist` (`1`, collapsed to `0` under reduced motion). Eight named easings: `--ease-standard`,
`--ease-emph`, `--ease-spring`, `--ease-spring-snappy`, `--ease-spring-gentle`, `--ease-entrance`,
`--ease-exit`, and `--ease-back`.

- **Precision springs (`@supports (transition-timing-function: linear(0, 1))`):**
  `--ease-spring-snappy` (fast critically damped zero-overshoot settle for tactile controls and
  reveals) and `--ease-spring-gentle` (deeper zero-overshoot settle for large overlays, drawers,
  and sheets) upgrade automatically to multi-point `linear()` curves in supporting browsers, with
  smooth `cubic-bezier` fallbacks in `:root`.
- Animate transform and opacity only; no unnamed magic numbers.
- Overlays enter decelerating on `--ease-entrance` or `--ease-spring-gentle` and exit accelerating
  on `--dur-exit` / `--ease-exit` via `@starting-style` and `transition-behavior: allow-discrete` so
  close/reopen transitions stay interruptible.
- Press feedback: `.btn` and full-width bar controls compress to `scale(var(--tactile-press-scale))`
  (`0.972`) with subtle seat travel; icon controls compress to `scale(var(--tactile-icon-scale))`
  (`0.92`) at `--dur-1` / `--ease-standard`.
- **Tactile Haptics tokens (3.3.0, 4 tokens):**
  - `--tactile-press-scale`: `0.972` (default tactile button compression).
  - `--tactile-icon-scale`: `0.92` (icon button and dock tile compression).
  - `--tactile-caustic`: `rgba(255, 255, 255, 0.22)` Dark / `rgba(15, 16, 19, 0.09)` Light
    (strictly achromatic pointer-origin optical contact sheen, `260ms`).
  - `--tactile-shake`: `4px` (horizontal rejection shake amplitude on `ActionButton` error and
    optimistic row `.is-rejected` rollback).
- **Tactile intensity modifiers (`[data-tactile]`):** set `data-tactile="subtle"` or
  `data-tactile="expressive"` on `<html>` or any scoped workspace container to tune physical weight
  without touching color or layout tokens:
  - Default (`crisp` / omitted): `--tactile-press-scale: 0.972`, `--tactile-icon-scale: 0.92`,
    `--tactile-shake: 4px`.
  - `[data-tactile="subtle"]`: `--tactile-press-scale: 0.986`, `--tactile-icon-scale: 0.96`,
    `--tactile-shake: 2.5px`.
  - `[data-tactile="expressive"]`: `--tactile-press-scale: 0.955`, `--tactile-icon-scale: 0.89`,
    `--tactile-shake: 5.5px`.
- **Reduced motion (`@media (prefers-reduced-motion: reduce)` and `[data-reduced-motion="true"]`):**
  `tokens.css` collapses `--motion-dist` and `--motion-scale` to `0`, `--dur-1..4`, `--dur-exit`,
  `--stagger-step`, and `--stagger-max` to `0ms`, `--tactile-press-scale` and `--tactile-icon-scale`
  to `1`, and `--tactile-shake` to `0px`, while keeping `--dur-fade: 120ms` for calm opacity-only
  overlay crossfades and disabling travel, press transforms, optical caustics, and shimmer loops.

## 7. Data-visualization

- **Sequential magnitude:** `--data-0..3` single-hue ladder (accent at 0 / 36 / 64 / 100%) for volume,
  never type.
- **Two-series contrast:** `--data-3` (accent) is series one; `--data-alt` (`#3B82C4` dark / `#1D6FD8`
  light) is series two. Themes whose accent sits near blue (`themes/cobalt.css`, `themes/slate.css`)
  re-value `--data-alt` to warm ochre (`#D99B38` dark / `#B4690E` light) so two-series charts keep
  clear hue separation.
- **Categorical & diverging:** CVD-safe `--cat-1..5` (fixed order, max 5 then "Other") and
  `--div-low` / `--div-mid` / `--div-high` for diverging scales. Status colors stay reserved.
- **Data storytelling (3.1.0):** lead charts with an action title stating the conclusion rather
  than the axis (`.viz-story-hd`, `.viz-takeaway`), keep peer and context marks in muted
  monochrome (`--text-2` / `--text-3` / `--hairline-strong`) while reserving `--data-3` for the
  single preattentive spotlight, place direct series labels at the mark (`.viz-direct-lbl`) to
  avoid legend eye-ping-pong, and pin event or inflection context inline (`.viz-callout`,
  `.viz-annotation`).
- **Furniture:** `--chart-grid` recessive (`var(--hairline)`), `--chart-label` (`var(--text-3)`)
  mono <=10px (`--fs-micro`).

## 8. Signature material (Monochrome Volumetric Glass) & assistive media

The 3.0 VERSEVA surface language (**VERSEVA Spatial Glass**: Monochrome Volumetric Glass, ratified
2026-12-17 in Law 1) evolves soft-glass into three physically separated achromatic Z-planes plus
recessed optical reading wells, lit by ONE overhead studio light field and coupled to live gaze
Fresnel optics. All `--z0-*` and `--glass-*` tokens remain web-only under D12 (Law 13) so Apple
SwiftUI, React Native, and Android Jetpack Compose surfaces use native system glass and foundation
materials (see `native.md`).

### 3.0 Spatial Glass token roles

| Role | Tier | Meaning |
|---|---|---|
| `--z0-field` | Z0 Studio Field | Calm, strictly achromatic single-dome overhead studio ambient light (`0.085` peak Dark / `0.96` soft snow highlight Light; zero grid lines, zero diagonal ribbons) refracted through Z1/Z2 glass |
| `--glass-z1-fill` / `--glass-z1-blur` | Z1 Medium Frost (`20px`) | Obsidian-smoke (Dark) or frosted-quartz (Light) Bento platter fill + constant `blur(20px) saturate(108%) contrast(103%)` (Light adds `brightness(1.02)`) |
| `--glass-z1-border` / `--glass-z1-border-hover` | Z1 Medium Frost | Crisp Z1 glass rim and awakened focus/hover border (`rgba(255,255,255,.18/.28)` Dark; `rgba(255,255,255,.88/.96)` Light) |
| `--glass-z1-shadow` / `--glass-z1-shadow-hover` | Z1 Medium Frost | Outer neutral contact keyline, grounded float shadow, and double-edge optical meniscus (bright top entry rim, 2px concentric inner crystal wall, bottom refractive exit bounce) |
| `--glass-z1-solid` | Z1 Fallback | Opaque reduced-transparency fallback fill (`#131417` Dark / `#F8F9FA` Light) |
| `--glass-z2-fill` / `--glass-z2-blur` | Z2 Heavy Frost (`30px`) | Elevated Spatial Dock, Command Rail, Navshell, and Split-End Modal fill + constant `blur(30px) saturate(110%) contrast(104%)` |
| `--glass-z2-border` / `--glass-z2-shadow` | Z2 Heavy Frost | Intensified perimeter catchlight, outer keyline, levitation shadow, and amplified double-edge meniscus separating Z2 above Z1 |
| `--glass-z2-solid` | Z2 Fallback | Opaque reduced-transparency fallback fill (`#1A1B1F` Dark / `#FFFFFF` Light) |
| `--glass-pill-fill` / `--glass-pill-blur` / `--glass-pill-border` / `--glass-pill-shadow` | Tier 3 Clear Crystal (`12px`) | Floating Command Pills and status capsules (`.cmd-pill` / `.glass-pill`) on constant `blur(12px) saturate(112%) brightness(1.04)` Dark (`108%` / `1.02` Light) |
| `--glass-gaze-glow` | Live Gaze Specular | 360px radial sheen anchored to `var(--gx, 50%) var(--gy, 0%)`, contrast-capped (`0.11` Dark / `0.76` Light) so peak gaze clears WCAG AA |
| `--glass-fresnel-ring` | Live Fresnel Perimeter | 320px radial perimeter ring at `var(--gx, 50%) var(--gy, 0%)` masked to a 1.25px border (`0.34` resting to `1.0` active Dark; `0.40` to `1.0` Light) |
| `--glass-well` / `--glass-well-border` / `--glass-well-shadow` | Top-Level Optical Well | Calm reading/table container on Z0 (`rgba(6, 7, 9, .68)` Dark / luminous matte quartz `rgba(255, 255, 255, .88)` brighter than `#F6F7F8` Studio Snow Light with crisp `rgba(15, 16, 19, .10)` border and subtle lift) for long-form prose (`> 65ch`), dense tables, and multi-field forms |
| `--glass-well-nested` / `--glass-well-nested-border` / `--glass-well-nested-shadow` | Nested Platter Well | Auto-scoped recess inside `.glass-z1` / `.bento-tile` / `.glass-z2` / `.spatial-dock` / `.modal-sheet` (`var(--glass-well)` Dark; subtle recessed `rgba(15, 16, 19, .055)` inside bright white platters in Light) |
| `--glass-grain` | Micro-Texture | Static cached 120px monochrome SVG `fractalNoise` sandblast tile (`opacity 0.04` Dark / `0.028` Light) at zero per-frame filter cost |
| `--r-bento` | Bento Geometry | `20px` outer radius for volumetric Bento platters paired with concentric `--r-inner: 12px` |

### Legacy 2.0 material aliases (retained through 3.x)

The 2.0 tokens stay defined for backward compatibility with existing consumers, navshells, and
matte controls:

| Legacy token | 3.0 status and migration |
|---|---|
| `--glass-fill-3` | Retained as a pure `rgba(...)` color (`rgba(22, 23, 27, .76)` Dark / `rgba(255, 255, 255, .84)` Light) so legacy `background-color` chrome consumers keep working; migrate new spatial surfaces to `--glass-z1-fill` / `--glass-z2-fill` |
| `--glass-blur` | Retained at `20px` for legacy callers; new surfaces use constant tier tokens `--glass-z1-blur` (`20px`), `--glass-z2-blur` (`30px`), or `--glass-pill-blur` (`12px`) |
| `--glass-rim` & `--glass-inset` | Double-edge optical meniscus is unified into `--glass-z1-shadow` and `--glass-z2-shadow`; legacy aliases stay defined through 3.x (scheduled for removal in 4.0) |
| `--glass-sat` | Calibrated from `1.5` to `1.08` so scrolled media and crimson charts never oversaturate behind frosted glass |

Additional unchanged signature roles: `--glass-border`, `--glass-shadow`, `--glass-glow`,
`--surface-body`; navshell tiers `--nav-gap`, `--nav-frame`, `--nav-main`, `--nav-pill-inset`;
accent devices `--accent-on`, `--accent-bloom`, `--accent-active-glow`; matte button roles
`--accent-fill`, `--accent-fill-hover`, `--btn-inset`, `--btn-shadow`, `--sec-fill`, `--sec-border`
(no colored outer glow, label AA held).

Richness comes from material, light, edge, and curve, NOT decorative color gradients.
**matte-is-not-flat**; **nav-tier-brightness is mode-specific** (see `laws.md`). A theme that
bans the material (opaque brands) must NULL both 3.0 and legacy glass tokens, not just skip them:
values agreeing while materials disagree is the recorded failure mode.

- **Reduced transparency (`@media (prefers-reduced-transparency: reduce)`, `[data-reduced-transparency="true"]`, & `[data-sim-transparency="reduce"]`):**
  `tokens.css` replaces translucent fills with solid neutral ladder values
  (`--glass-z1-fill: var(--glass-z1-solid)`, `--glass-z2-fill: var(--glass-z2-solid)`,
  `--glass-fill-3: var(--surface)`, `--glass-border: var(--hairline-strong)`,
  `--nav-frame: var(--surface-2)`, `--nav-main: var(--surface)`, `--scrim: var(--bg)`), clears
  blur and optical layers (`--z0-field: none`, `--glass-z1-blur: none`, `--glass-z2-blur: none`,
  `--glass-pill-blur: none`, `--glass-gaze-glow: none`, `--glass-grain: none`, `--glass-blur: 0px`,
  `--glass-sat: 1`, `--glass-glow: none`, `--glass-inset: none`, `--glass-rim: none`,
  `--surface-body: none`, `--nav-pill-inset: none`), and `components.css` removes `backdrop-filter`
  from all Spatial Glass tiers and fixed chrome.
- **Static gaze toggle (`[data-gaze="off"]`):** suppresses live `--glass-gaze-glow` speculars and
  lowers resting Fresnel ring opacity while preserving static sandblast micro-grain and double-edge
  meniscus borders.
- **Higher contrast (`@media (prefers-contrast: more)` & `[data-sim-contrast="more"]`):** `tokens.css` supplies dark and light
  AAA blocks (strictly achromatic delta `<= 5`) lifting `--text-1..3` past 7:1 and strengthening
  `--hairline` / `--hairline-strong` to >= 3:1 non-text contrast (gated by `verseva-contrast-gate`).
  The `data-sim-*` and `data-reduced-transparency` attributes allow live in-page stress testing
  without toggling OS settings.
- **Forced colors (`@media (forced-colors: active)`):** `components.css` restores `1px solid CanvasText`
  boundaries on surfaces and controls, `Highlight` / `HighlightText` on active, checked and selected
  states, `CanvasText` on dots, thumbs and chart fills, `GrayText` at `opacity: 1` on disabled
  controls, and `outline: 2px solid transparent` on shadow-ring focus controls so Windows High
  Contrast Mode preserves focus rings cleanly.

## Tailwind

v4: `@import "@verseva/design/tailwind.css"` (maps all color roles including `--color-glass-well`,
`--color-glass-z1-border`, and `--color-glass-z2-border`, 8 easings including precision springs,
durations, stagger tokens, compact density spacing tokens, `--z-*` stacking scale, fluid type ramp,
Spatial Glass shadows `--shadow-glass-z1` / `--shadow-glass-z2` / `--shadow-glass-pill`, and aspect
ratios into `@theme inline`; radius roles emit as `--radius-*`, including `--radius-bento`). v3:
`presets: [require('@verseva/design/preset')]`. Spacing rides Tailwind's own 4px scale
(p-1 = `--s-1` … p-32 = `--s-10`).
