# Token architecture

Role-based: every token is a ROLE with a fixed meaning; `tokens.css` supplies the signature
values, brand themes override values via `[data-brand]` blocks (see `theming.md`). Roles are
fixed portfolio-wide; a brand that needs a new role proposes it here first, for every brand,
or it does not exist.

Rendered at `design.verseva.com/foundations` (sync rule: any change here or in `tokens.css` updates the
studio in the same change; the markdown and CSS are the source, the studio is the render).

## 1. Color roles

Values: see `tokens.css` (dark default, `[data-theme="light"]` flip block).

| Role | Meaning |
|---|---|
| `--surface-sunken` | Recessed wells (`.seg`, `.switch`, `.progress`, disabled inputs, `.media` frame) |
| `--bg` | Page floor |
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
    (4.86:1 WCAG AA / Lc -77.4 APCA on `--accent`; 5.78:1 on `--accent-hover`).
  - Dark text ladder: `--text-1` `#E8EBF0` (16.28 / 15.55 / 14.83), `--text-2` `#ADB4C0`
    (9.33 / 8.91 / 8.50), `--text-3` `#8D95A3` (6.45 / 6.16 / 5.88 on `--bg` / `--surface` /
    `--surface-2`), calibrated for both WCAG AA and APCA perceptual legibility while curbing
    dark-mode halation.
  - Light text and danger: `--text-3` `#686F7D` (4.63 / 5.05 / 4.51 on `--bg` / `--surface` /
    `--surface-2`); `--danger` `#9B1C42` (7.96:1 on `--surface`, 6.70:1 on `--danger-bg` +
    `--surface`), separated cleanly from light `--accent` `#C42B21`.
  `verseva-contrast-gate` enforces every pair across dark, light, `@media (prefers-contrast: more)`
  AAA overrides, and every `[data-brand]` theme.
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
`--r-md` (14px) product cards, panels and buttons (`--r-btn: var(--r-md)`); `--r-lg` (22px) modals,
drawers and elevated surfaces (sheets 26–30px); `--r-pill` (999px) pills and avatars; decorative and
data marks 4–8px and never on a control. Themes declare ONE posture and map the roles to it.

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
| `--z-rail` | `30` | Floating sidebar (`.cside`) and tenant dock (`.cdock`) |
| `--z-nav` | `40` | Floating phone nav (`.navshell`) |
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
keeping raw `ms` literals on `--dur-*`/`--stagger-*` in `:root` for Swift 6 emitter parity), and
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
- Press feedback: `.btn` and full-width bar controls sit down `translateY(calc(1px * var(--motion-dist)))`;
  tabs and icon controls compress `scale(.92–.97)` at `--dur-1` / `--ease-standard`.
- **Reduced motion (`@media (prefers-reduced-motion: reduce)`):** `tokens.css` collapses
  `--motion-dist` to `0` and `--dur-1..4`, `--dur-exit`, `--stagger-step`, and `--stagger-max` to
  `0ms`, while keeping `--dur-fade: 120ms` for calm opacity-only overlay crossfades and disabling
  travel, press transforms, and shimmer loops.

## 7. Data-visualization

- **Sequential magnitude:** `--data-0..3` single-hue ladder (accent at 0 / 36 / 64 / 100%) for volume,
  never type.
- **Two-series contrast:** `--data-3` (accent) is series one; `--data-alt` (`#3B82C4` dark / `#1D6FD8`
  light) is series two. Themes whose accent sits near blue (`themes/cobalt.css`, `themes/slate.css`)
  re-value `--data-alt` to warm ochre (`#D99B38` dark / `#B4690E` light) so two-series charts keep
  clear hue separation.
- **Categorical & diverging:** CVD-safe `--cat-1..5` (fixed order, max 5 then "Other") and
  `--div-low` / `--div-mid` / `--div-high` for diverging scales. Status colors stay reserved.
- **Furniture:** `--chart-grid` recessive (`var(--hairline)`), `--chart-label` (`var(--text-3)`)
  mono <=10px (`--fs-micro`).

## 8. Signature material (soft-glass) & assistive media

The VERSEVA surface language: soft (rounded, pressable, soft-shadowed) converged with glass
(light, translucency, air), lit by ONE overhead light source. Roles: `--glass-fill-3`,
`--glass-border`, `--glass-blur`, `--glass-sat`, `--glass-shadow`, `--glass-glow`,
`--glass-inset`, `--glass-rim` (Sculpted Whisper-Glass specular rim on floating chrome while
`.card` stays razor-clean matte), `--surface-body`; navshell tiers `--nav-gap`, `--nav-frame`,
`--nav-main`, `--nav-pill-inset`; accent devices `--accent-on`, `--accent-bloom`,
`--accent-active-glow`; matte button roles `--accent-fill`, `--accent-fill-hover`, `--btn-inset`,
`--btn-shadow`, `--sec-fill`, `--sec-border` (no colored outer glow, label AA held).

Richness comes from material, light, edge, and curve, NOT decorative gradients.
**matte-is-not-flat**; **nav-tier-brightness is mode-specific** (see `laws.md`). A theme that
bans the material (opaque brands) must NULL these tokens, not just skip them: values agreeing
while materials disagree is the recorded failure mode.

- **Reduced transparency (`@media (prefers-reduced-transparency: reduce)` & `[data-sim-transparency="reduce"]`):** `tokens.css` nulls
  translucent material tokens to solid ladder values (`--glass-fill-3: var(--surface)`,
  `--glass-border: var(--hairline-strong)`, `--glass-blur: 0px`, `--glass-sat: 1`,
  `--glass-glow: none`, `--glass-inset: none`, `--glass-rim: none`, `--surface-body: none`,
  `--nav-frame: var(--surface-2)`, `--nav-main: var(--surface)`, `--nav-pill-inset: none`,
  `--scrim: var(--bg)`), and `components.css` removes `backdrop-filter` from fixed chrome
  (`.navshell`, `.bulkbar`).
- **Higher contrast (`@media (prefers-contrast: more)` & `[data-sim-contrast="more"]`):** `tokens.css` supplies dark and light
  AAA blocks lifting `--text-1..3` past 7:1 (`#FFFFFF` / `#D6DBE3` / `#B4BCC9` dark; `#0B0D12` /
  `#282D38` / `#454C59` light) and strengthening `--hairline` / `--hairline-strong` to >= 3:1
  non-text contrast (gated by `verseva-contrast-gate`). The `data-sim-*` attributes allow live
  in-page stress testing without toggling OS settings.
- **Forced colors (`@media (forced-colors: active)`):** `components.css` restores `1px solid CanvasText`
  boundaries on surfaces and controls, `Highlight` / `HighlightText` on active, checked and selected
  states, `CanvasText` on dots, thumbs and chart fills, `GrayText` at `opacity: 1` on disabled
  controls, and `outline: 2px solid transparent` on shadow-ring focus controls so Windows High
  Contrast Mode preserves focus rings cleanly.

## Tailwind

v4: `@import "@verseva/design/tailwind.css"` (maps all color roles, 8 easings including precision
springs, durations, stagger tokens, compact density spacing tokens, `--z-*` stacking scale, fluid
type ramp, and aspect ratios into `@theme inline`; radius roles emit as `--radius-*`). v3:
`presets: [require('@verseva/design/preset')]`. Spacing rides Tailwind's own 4px scale
(p-1 = `--s-1` … p-32 = `--s-10`).
