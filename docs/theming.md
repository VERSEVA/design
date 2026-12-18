# Theming

The package ships the VERSEVA signature as the default. A brand joins by THEME: a `theme.css` of
value overrides living WITH the brand (its skills pack or its repo), never inside this package,
plus a human-readable `design-register.md` beside it recording posture, ratification, and stated
deviations. Roles and the contract are never redefined by a theme.

## The two cuts

| Cut | Who | What they inherit |
|---|---|---|
| **FULL signature** | Owned surfaces | Everything: craft roles + Monochrome Volumetric Glass (VERSEVA Spatial Glass) material values as shipped |
| **CRAFT signature** | Partner / white-label surfaces | The skeleton, laws, quality floors, and moves; the partner's values on top; **no credit line** on the surface |

Partner theme files stay under partner org paths. Never conflate ownership.

## Authoring a theme

1. Scope every override under `[data-brand="<slug>"]`, with a
   `[data-brand="<slug>"][data-theme="light"]` flip block. The app opts in via
   `<html data-brand="<slug>">`; the light/dark axis stays `data-theme`.
2. Re-value only. Fill accent, functional set, faces, weights, radius mapping (`--r-*`,
   `--r-btn`), elevation. Check every value against the contrast floors before ratification;
   mark unratified values **PROPOSED** in the register.
   - **Data-viz `--data-alt` hue separation:** when a brand's `--accent` sits near the default blue
     `--data-alt` (`#3B82C4` dark / `#1D6FD8` light, roughly within +-45 degrees of blue), the theme
     must re-value `--data-alt` in both modes (for example warm ochre `#D99B38` dark / `#B4690E`
     light, as shipped in `themes/cobalt.css` and `themes/slate.css`) so two-series charts keep
     unmistakable hue separation.
3. **Bans must null.** A theme that bans a material (e.g. no glass, no bloom, or flat buttons)
   overrides both 3.0 Spatial Glass tokens and legacy 2.0 material aliases to inert values:
   `--z0-field: none`, `--glass-z1-fill: var(--surface)`, `--glass-z2-fill: var(--surface-3)`,
   `--glass-z1-blur: none`, `--glass-z2-blur: none`, `--glass-pill-blur: none`,
   `--glass-gaze-glow: none`, `--glass-fresnel-ring: none`, `--glass-grain: none`,
   `--glass-blur: 0px`, `--glass-sat: 1`, `--glass-fill-3: var(--surface)`,
   `--surface-body: none`, `--glass-inset: none`, `--glass-rim: none`, `--accent-bloom: none`; and
   for flat themes that ban matte button gradients or bevels, `--accent-fill: var(--accent)`,
   `--accent-fill-hover: var(--accent-hover)`, `--btn-inset: none`, `--btn-shadow: none`, and
   `--sec-fill: var(--surface)` (holding `--sec-border` at >=3:1 or a clear fill boundary per
   Law 11). Values agreeing while materials disagree is the recorded failure mode.
4. **Deviation is a decision.** Every departure from the signature carries a stated reason in
   the register (posture, material, faces). Silence means inherited unchanged; say so with an
   "inherited roles" table so an unmentioned role is distinguishable from an overlooked one.

## Partner themes and Monochrome Volumetric Glass

Partner and white-label themes choose one of two clean postures on top of 3.0 Spatial Glass:

- **Inherit Monochrome Volumetric Glass (accent-only theme):** re-value `--accent`,
  `--accent-hover`, `--accent-active`, `--accent-ink`, `--focus`, and (when the accent sits near
  blue) `--data-alt` inside `[data-brand="<slug>"]` and `[data-brand="<slug>"][data-theme="light"]`,
  leaving the strictly achromatic Z0/Z1/Z2 glass planes (calm single-dome studio field on `#070809`
  Dark / `#F6F7F8` Studio Snow Light, zero grid lines or diagonal ribbons) untouched. Because
  Z0/Z1/Z2 hold neutral RGB delta `<= 5`, any gate-proven
  brand accent reads cleanly as the sole chromatic voice. Verify Light accent and status tokens
  against both `#F6F7F8` (`--bg`) and `#FFFFFF` (`--surface`).
- **Opt out of Spatial Glass (opaque / flat partner theme):** null all 3.0 Spatial Glass tokens
  and legacy aliases as listed in step 3 above, set `"material": "none"` in `verseva.json` to skip
  the recipe material census, and verify with `verseva board` (`bans: ["glass"]`) that no blur,
  field, rim, or gaze layer remains active.

When a theme customizes Z0 backdrops or glass tokens directly, two upgraded gates hold the craft
floor automatically:

- **Achromatic neutrality (`achromatic-neutrality` in `verseva-a11y-craft-gate`):** flags any
  literal color on neutral surface, glass, hairline, or shadow tokens (`--bg`, `--surface*`,
  `--text-*`, `--hairline*`, `--glass-*`, `--z0-*`, `--nav-*`, `--e-*`) whose RGB channel spread
  `max(R,G,B) - min(R,G,B) > 6`, preventing blue-slate shadow drift or tinted wallpaper haze.
- **Peak Z0 + gaze contrast (`verseva-contrast-gate`):** when `--glass-z1-fill`, `--glass-z2-fill`,
  or `--glass-well` are declared, composites `--bg` plus peak `--z0-field` light stops (Dark
  combined peak luminance ceiling `<= 0.19`) through the translucent glass fill and live
  `--glass-gaze-glow`, failing any theme that dips below `4.5:1` (`--text-1`, `--text-2`) or
  `3.0:1` (`--text-3` on peak gaze; `4.5:1` across all rungs inside `--glass-well`).
- **Constant blur tier lock (`hover-blur-jank` in `verseva-a11y-craft-gate`):** forbids changing
  `backdrop-filter: blur(...)` inside `:hover`, `:focus`, `:focus-within`, or `:active` selectors
  so Spatial Glass stays locked at 60fps.

## Tactile intensity modes (`[data-tactile]`)

Tactile weight is an orthogonal runtime axis alongside `data-theme` (Dark `#070809` vs Studio Snow
`#F6F7F8` Light) and `data-brand` (accent preset). Set `data-tactile` on `<html>` or any scoped
workspace container without altering color tokens or layout geometry:

| Attribute | `--tactile-press-scale` | `--tactile-icon-scale` | `--tactile-shake` | Use |
|---|---:|---:|---:|---|
| (default / omitted) | `0.972` | `0.92` | `4px` | Crisp default for consoles and consumer products |
| `[data-tactile="subtle"]` | `0.986` | `0.96` | `2.5px` | Dense institutional tables and high-frequency data entry |
| `[data-tactile="expressive"]` | `0.955` | `0.89` | `5.5px` | Touch-forward consumer flows and marketing surfaces |
| `[data-reduced-motion="true"]` / OS reduce | `1` | `1` | `0px` | Disables press compression, error shake, caustics, vibration, and audio |

Themes customizing `--tactile-caustic` must keep it strictly achromatic (`max(R,G,B) - min(R,G,B)
<= 6` per `achromatic-neutrality`); colored ripple splashes are banned. Web Audio micro-ticks in
`react/haptics.ts` remain strictly opt-in (`sound: true`, off by default).

## Onboarding checklist (a theme is not live until all four)

1. `theme.css` at the brand's home, scoped as above.
2. `design-register.md` beside it (posture, values, component notes, bans, PROPOSED list).
3. The theme passes `verseva-gate`: switcher entry works in both modes, contrast pairs pass,
   bans actually null (render it and look).
4. The brand's state file records the theme location.

## Consuming

```css
/* Tailwind v4 app (globals.css) */
@import "tailwindcss";
@import "@verseva/design/tailwind.css";
@import "../path-to-brand/theme.css";   /* or copy it into the repo it themes */
```

```css
/* Framework-light surface (deck, artifact, static page) */
@import "@verseva/design/tokens.css";
@import "@verseva/design/components.css";
```

Non-JS surfaces (decks, artifacts) inline the same `tokens.css` content instead of importing.

## Enforcement

Wire the gate suite (`verseva-gate`: hex, contrast, spacing, type) into the consumer's
build so violations fail it. The contrast gate reads `[data-brand]` blocks as their own
themes, so a brand theme file passed via `--tokens` is measured, not trusted:

```json
"scripts": {
  "lint:hex": "verseva-hex-gate --tokens node_modules/@verseva/design/tokens.css --tokens src/app/theme.css src",
  "build": "npm run lint:hex && next build"
}
```

Ratified exceptions carry `hex-ok` on the line with a reason in the adjacent comment.

`verseva-gate` also runs two advisory gates after the four enforcing gates: `verseva-recipe-gate`
and `verseva-a11y-craft-gate`. Their findings print under an `advisory:` heading and never change
the exit code, even on an error or a hang (stopped after 60 seconds); `--no-advisory` skips them,
`--strict-recipe` promotes recipe to enforcing, and `--json` emits machine-readable diagnostics.
`verseva-recipe-gate` flags contract-owned elements (button, table, field, select, dialog,
`role="alertdialog"`) built without contract classes, and a project with no material use.
`verseva-a11y-craft-gate` audits static accessibility and craft rules (including focus rings,
undefined tokens, assistive media guards, em dashes, retired `.stop`, lazy confirms,
`action-footer-order` for Split-End Action Grammar, `achromatic-neutrality` delta `<= 6`, and
`hover-blur-jank`). Run either gate standalone with `--strict` to fail on findings. For live verification without OS toggles, `tokens.css` and `components.css` expose
`[data-tactile="subtle"|"expressive"]`, `[data-reduced-motion="true"]`,
`[data-reduced-transparency="true"]`, `[data-gaze="off"]`, `[data-sim-transparency="reduce"]`, and
`[data-sim-contrast="more"]` runtime and simulation hooks. Waive one recipe element with
`recipe-ok: <reason>`; in `verseva.json`, `recipeAllow` lists path substrings to skip and
`material: "none"` skips the census for a surface that carries no glass:

```json
{ "recipeAllow": ["src/legacy/"], "material": "full" }
```
