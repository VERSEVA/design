# Theming

The package ships the VERSEVA signature as the default. A brand joins by THEME: a `theme.css` of
value overrides living WITH the brand (its skills pack or its repo), never inside this package,
plus a human-readable `design-register.md` beside it recording posture, ratification, and stated
deviations. Roles and the contract are never redefined by a theme.

## The two cuts

| Cut | Who | What they inherit |
|---|---|---|
| **FULL signature** | Owned surfaces | Everything: craft roles + the soft-glass material values as shipped |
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
   overrides the material tokens to inert values: `--glass-blur: 0px`, `--glass-sat: 1`,
   `--surface-body: none`, `--glass-inset: none`, `--glass-rim: none`, `--accent-bloom: none`; and for flat themes that
   ban matte button gradients or bevels, `--accent-fill: var(--accent)`,
   `--accent-fill-hover: var(--accent-hover)`, `--btn-inset: none`, `--btn-shadow: none`, and
   `--sec-fill: var(--surface)` (holding `--sec-border` at >=3:1 or a clear fill boundary per
   Law 11). Values agreeing while materials disagree is the recorded failure mode.
4. **Deviation is a decision.** Every departure from the signature carries a stated reason in
   the register (posture, material, faces). Silence means inherited unchanged; say so with an
   "inherited roles" table so an unmentioned role is distinguishable from an overlooked one.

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
undefined tokens, assistive media guards, em dashes, retired `.stop`, lazy confirms, and
`action-footer-order` for Split-End Action Grammar). Run either gate standalone with `--strict` to
fail on findings. For live verification without OS toggles, `tokens.css` and `components.css`
expose `[data-sim-transparency="reduce"]` and `[data-sim-contrast="more"]` simulation hooks. Waive
one recipe element with `recipe-ok: <reason>`; in `verseva.json`, `recipeAllow` lists path
substrings to skip and `material: "none"` skips the census for a surface that carries no glass:

```json
{ "recipeAllow": ["src/legacy/"], "material": "full" }
```
