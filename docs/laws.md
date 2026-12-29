# The VERSEVA signature: laws

The signature is the soft-glass language, evolved in 3.0 to Monochrome Volumetric Glass
(VERSEVA Spatial Glass) after first being proven at production scale across an institutional
console (~20 shipped waves) and a 53-screen consumer app. Dated laws, written into the tokens;
they bind every surface built on this package. Themes may deviate from the MATERIAL with a stated,
recorded reason; the craft laws (type, seams, contrast, states) are not deviable. Law 14 is a
posture law (commercial carriage): the one law the pipeline cannot enforce, binding by engagement
contract rather than by gate.

1. **Material: soft-glass.** Soft (tangible: rounded, pressable, soft-shadowed) converged with
   glass (light, translucency, air), lit by ONE overhead light source: bright catch-light
   top/left, shaded hairline bottom/right. Richness comes from material, light, edge, and curve,
   NOT gradients. Dark = light-on-dark translucent fills; light = white translucency + soft
   neutral-grey shadow, no color in shadows. (Amended 2026-12-16: `@media (prefers-reduced-transparency: reduce)`
   nulls glass tokens to solid `--surface` / `--nav-main`, drops `--glass-blur` to `0px`, and
   clears `backdrop-filter`; `@media (forced-colors: active)` restores system `CanvasText`
   borders, `Highlight`/`HighlightText` selection states, `GrayText` disabled states at
   `opacity: 1`, and visible focus outlines.) (Amended 2026-12-16, Sculpted Whisper-Glass:
   floating chrome surfaces carry the specular rim token `--glass-rim` paired with
   `--glass-inset`, while content cards `.card` stay razor-clean matte surfaces on `--surface` so
   chrome depth never competes with data legibility; `@media (prefers-reduced-transparency: reduce)`
   and banned-glass themes null `--glass-rim: none` alongside `--glass-blur` and `--glass-inset`.)
   (Amended 2026-12-17, VERSEVA Spatial Glass: Monochrome Volumetric Glass: revises the
   2026-12-16 matte-content clause into a two-class surface contract. (a) Z0 grounds viewports in
   a calm, strictly achromatic single-dome overhead studio ambient field (`--z0-field` on `#070809`
   Dark / `#E6E7EA` Mineral Alabaster Light, zero background grid lines and zero diagonal ribbons,
   with Dark peak luminance alpha capped `<= 0.19` so refraction stays serene and never erodes
   contrast). Z1 Bento and metric platters (`.glass-z1` / `.bento-tile`) float on constant
   `20px` Medium Optical Frost (`--glass-z1-blur`) with a double-edge optical meniscus (bright top
   entry rim, 2px concentric inner crystal wall, luminous bottom refractive exit bounce) and static
   cached 120px monochrome sandblast micro-grain (`--glass-grain`); Z2 floating chrome (`.glass-z2`
   / `.spatial-dock` / `.modal-sheet` / `.navshell`) floats on constant `30px` Heavy Spatial Frost
   (`--glass-z2-blur`); Tier 3 Clear Crystal Capsules (`.cmd-pill` / `.glass-pill`) float on
   constant `12px` Clear Crystal (`--glass-pill-blur`). (b) Long-form editorial prose (`> 65ch`),
   dense multi-column data tables, and multi-field forms sit inside calm optical wells
   (`.glass-well` / `.inset-well`) so sustained reading and data entry remain ultra-legible:
   top-level wells placed directly on Z0 render on `--glass-well` (calm dark obsidian
   `rgba(6, 7, 9, 0.68)` in Dark; luminous matte quartz `rgba(255, 255, 255, 0.88)` brighter than
   `#E6E7EA` in Light so active tables never read muted or disabled), while wells nested inside
   bright Z1/Z2 platters automatically recess on `--glass-well-nested` (`rgba(15, 16, 19, 0.055)`
   Light / `var(--glass-well)` Dark). All
   non-accent tokens and shadows obey a strict achromatic neutrality ceiling:
   `max(R,G,B) - min(R,G,B) <= 6`. Mandatory `@media (prefers-reduced-transparency: reduce)` and
   `[data-reduced-transparency="true"]` solid fallbacks replace translucent fills with
   `--glass-z1-solid`, `--glass-z2-solid`, `--surface` (`--glass-well`), and `--surface-2`
   (`--glass-well-nested`) and null `--z0-field`, `--glass-*-blur`, `--glass-gaze-glow`, and
   `--glass-grain` to `none`.) (Amended 2026-12-18, Studio Snow Light Calibration 3.3: lifts Light
   Z0 `--bg` from `#E6E7EA` Mineral Alabaster to `#F6F7F8` Studio Snow, `--surface-sunken` to
   `#ECEEF0`, and `--disabled-bg` to `#E8EAED`, paired with an airy overhead snow dome
   (`--z0-field` `0.96 -> 0.40`) and crisp neutral graphite glass hairlines so Light surfaces stay
   luminous and airy while preserving Dark `#070809`, top-level `--glass-well`
   (`rgba(255, 255, 255, 0.88)`), nested `--glass-well-nested` (`rgba(15, 16, 19, 0.055)`), and the
   achromatic neutrality ceiling `max(R,G,B) - min(R,G,B) <= 6`.)
2. **Color is a ladder system.** Canvas, hairline, and text ladders; roles, never ad-hoc grays.
   A surface needing a step between two ladder values is a design smell. (Amended 2026-12-17,
   Achromatic Optical Z-Plane Calibration: locks Dark Z0 to `#070809` and Light Z0 to `#E6E7EA`
   Mineral Alabaster so luminous frosted-white quartz Z1/Z2 platters separate cleanly without
   muddy gray fog; calibrates all non-accent canvas, glass, hairline, shadow, and text ladder
   tokens to neutral RGB channel delta `<= 5` with zero blue-slate shadows; preserves VERSEVA
   crimson unchanged at `#D92B24` Dark and `#C42B21` Light.) (Amended 2026-12-18, Studio Snow &
   Achromatic Tactile Optics 3.3: recalibrates Light Z0 `--bg` to `#F6F7F8` Studio Snow
   (`--surface-sunken: #ECEEF0`, `--disabled-bg: #E8EAED`) and adds strictly achromatic pointer
   contact caustics (`--tactile-caustic`: `rgba(255, 255, 255, 0.22)` Dark /
   `rgba(15, 16, 19, 0.09)` Light; zero chromatic ripple splash) while holding RGB channel spread
   `<= 5` across all neutral tokens and keeping VERSEVA crimson unchanged.)
3. **One accent, matte.** A single accent; its saturation is the brand's choice, its
   treatment is not. Accent-filled controls sit MATTE: flat low-contrast gradient body,
   whisper-thin top catch-light, NO colored outer glow, label held at AA. Named accent
   devices: the radial bloom behind the active nav item, the single-hue data-intensity
   ladder. (Amended 2026-08-31: "desaturated" dropped; the signature accent is an
   energetic red, and saturation is a theme axis.) (Amended 2026-09-12, operator ruling:
   the ACCENT FULL STOP IS RETIRED as a named device and must not be authored on new
   surfaces. A distinctive asset stops being distinctive once everyone owns it, and the
   accented terminal period is now the default move across the web, so it reads as
   template rather than as signature. Surfaces still carrying it are retrofitted at next
   touch, not swept.)
   **Budget (amended 2026-10-31, operator ruling):** per view the accent appears on the ONE primary action and on the
   active nav item or tab (the bloom, with no outer glow: `--accent-active-glow` is `none`). Content selection (filter chips,
   segmented pressed states), counts and info badges are neutral. Danger and status keep their own roles. The org mark in
   the switcher is identity, not spend. (Amended 2026-12-26: **Dropdown Focus Clarification**:
   content selection inside `.select-list`, `.menu-list`, and `.combo-list` remains strictly
   neutral with `--wash-hover`, `font-weight: 600`, and a `--text-1` trailing checkmark; no
   `--selected-bg` wash or accent tick is spent on resting, hovered, or committed options.
   Ephemeral keyboard roving focus (`[data-kb-active="true"]`) renders as a quiet 2px
   inline-start `--focus` rail paired with neutral `--wash-active`, never shown on pointer hover
   or mouse click-open.) (Amended 2026-12-16: matte button dimensionality is tokenized
   via `--accent-fill` / `--accent-fill-hover`, `--btn-inset`, `--btn-shadow`, `--sec-fill`, and
   `--sec-border` so opaque themes can null it cleanly; dark signature `--accent` is `#D92B24` with
   `#FFFFFF` `--accent-ink` holding both WCAG AA 4.86:1 and APCA Lc -77.4.)
4. **TYPE LAW: mono is for machines.** Mono only for machine artifacts (IDs, codes, SKUs,
   payloads, code inputs), live timers/stage displays, chart-internal microlabels ≤10px, and
   pure-number identity chips. Everything a human reads is body. Never uppercase tracked-out
   mono footnotes; footnotes are quiet sentence-case body.
5. **Display voice.** Tight negative tracking (-.01 to -.03em), heavy weight, short
   statements. Product type runs fine-grained (body 13–14px, meta 11–12.5px). (Amended
   2026-09-12: the accent full stop left this law with law 3.)
6. **SEAM LAW: sections must breathe.** Section→section ≥18px (32 standard, 20 tight); stacked
   cards in one pad ≥12px; a full-width button after a list ≥14px. Rhythm at class level, never
   per-screen inline margins.
7. **Radius posture: soft-large.** Standalone controls 10–14 (`--r-sm` to `--r-btn`); tabs
   inset in pill frames 16; product cards 14 (`--r-md`); modals and elevated surfaces 22
   (`--r-lg`); sheets 26–30; chips pill; decorative and data marks (skeletons, bar fills,
   heat cells, kbd) 4–8 and never on a control. One posture per brand; a theme re-postures
   consciously. (Amended 2026-08-31, tokens-win ruling: the shipped contract is canon; the
   former 9–13 controls / 20–26 cards band described the pre-package standard.) (Amended 2026-12-16:
   **Concentric Nested Corners**, ratified 2026-12-06: nested radii follow
   `inner = outer - border - padding` with a floor at `outer / 2`, easing back toward the
   element's natural radius as padding reaches `2 * outer`; tokenized via `--r-inner: max(calc(var(--r-outer) / 2), calc(var(--r-outer) - var(--bw-outer) - var(--pad-outer)))`.)
   (Amended 2026-12-17, Volumetric Bento Scaling: adds `--r-bento: 20px` paired with concentric
   nested `--r-inner: 12px` for volumetric Bento tiles while retaining `--r-md` (14px) for compact
   utility cards, `--r-lg` (22px) for modals, and `--r-pill` (999px) for floating capsules.)
   (Amended 2026-12-29, HTML Email Surface Exception: HTML email templates retain Law 7 soft-large
   radii (16px outer sheet, 10px recessed data/OTP wells, 12px matte primary/secondary buttons) in
   CSS-capable email clients, with two scoped permissions: (1) semantic security/error
   `<div role="alert">` callouts may use asymmetric `border-radius: 0 10px 10px 0` paired with a
   3px solid left status bar and pure HTML/CSS copy (zero inline `<svg>` inside email bodies);
   (2) Outlook Windows Word engines may degrade `border-radius` to 0px inside `<!--[if mso]>`
   600px ghost tables with `border-collapse: separate` rather than authoring VML rounded-rect
   hacks. Scoped strictly to HTML email templates; non-precedent for web, desktop, or native app
   surfaces. No `verseva-gate` relaxation for app builds.)
8. **Hierarchy comes from FILL, not size.** Primary/secondary pairs sit equal-sized;
   accent-filled vs surface-filled. Press feedback at `--dur-1`/`--ease-standard`: `.btn` and
   full-width bar controls sit down (`translateY(1px)`); navshell tabs and icon-only controls
   compress (scale .92–.97). (Amended 2026-08-31, tokens-win ruling: the shipped contract's
   press idioms are canon.) (Amended 2026-12-16: **Card & Compact Surface Hierarchy**, ratified
   2026-10-31: metrics stack label over value, media sits proportioned to text, text blocks are
   left-aligned, one clear primary label leads, body holds >=4.5:1 and earns its length, one
   primary action leads, and containers hug content with no dead space. **Confirmation Modals**,
   ratified 2026-10-31: verb + object sentence-case title, 1–2 line consequence body, left-aligned
   blocks, 44px top-right `×` close button, Cancel first with default focus on destructive
   dialogs, primary button repeats the title's verb, full-width primary-on-top stack on mobile,
   and Escape or scrim click cancels.) (Amended 2026-12-16, Split-End Action Grammar: dialog,
   drawer, sheet, popover, card, and form footers (`.ft`, `.drawer-ft`, `.popover-ft`, `.form-ft`)
   split Cancel/secondary escape to `inline-start` and Primary/destructive commit to `inline-end`
   via logical `margin-inline-end: auto` (explicit `.ft-start`/`.ft-end` for multi-action rows,
   `.ft-cluster` opt-out for non-cancel tool strips), standardize overlay Cancel buttons to
   `.btn-secondary`, and stack full-width `column-reverse` (primary on top, Cancel below) under
   `560px` or `@container (max-width: 360px)`.) (Amended 2026-12-16, Precision Spring: interactive
   transitions use physics-derived zero-overshoot `linear()` spring curves (`--ease-spring-snappy`
   for tactile controls and reveals, `--ease-spring-gentle` for large overlays and drawers, backed
   by `@supports` cubic-bezier fallbacks) with `--stagger-step: 40ms` capped at `--stagger-max: 240ms`.)
   (Amended 2026-12-17, Gaze-Awakened Fresnel Physics: focal Bento platters and floating spatial
   chrome couple pointer hover and keyboard `:focus-within` (plus `[data-gaze-active="true"]`) to
   live `--gx`/`--gy` Fresnel border awakening (`0.34` resting to `1.0` active in Dark; `0.40` to
   `1.0` in Light) and subtle `translateY(-1.5px)` zero-overshoot `linear()` spring lift;
   animating `backdrop-filter` blur radius on hover, focus, or active states (60fps GPU lock) and
   `:has()` sibling opacity dimming are explicitly forbidden; Split-End Action Grammar,
   Confirmation Modal rules, and `prefers-reduced-motion` transform locks remain intact.)
   (Amended 2026-12-18, 5-Layer Tactile Haptics 3.3: tactile feedback is governed as five
   composable layers without adding runtime physics dependencies: (1) physical press compression
   (`--tactile-press-scale: 0.972` on buttons, `--tactile-icon-scale: 0.92` on icon controls) plus
   pointer-origin achromatic optical contact caustics (`--tactile-caustic`, `260ms`, `--px`/`--py`)
   and SSR-safe `triggerHaptic()` patterns with strictly opt-in Web Audio micro-ticks (`sound: true`,
   off by default); (2) width-locked `ActionButton` (`.action-btn`) async lifecycle (pending shimmer
   -> animated `.tactile-check` -> auto-reset, or horizontal `--tactile-shake: 4px` error shake +
   retry); (3) high-stakes destructive `HoldButton` (`.hold-btn`, `900ms` progressive `--hold-p`
   fill with escalating 25/50/75% ticks and polite short-hold reset) and liquid-elongation `.switch`
   with async pending state; (4) optimistic list row transitions (`.is-pending` -> `.is-confirmed`
   or `.is-rejected` rollback); and (5) top-center Dynamic Spatial Glass `FeedbackPill` (`.fpill`)
   plus stacked `toast.promise()` in-place morphing with countdown drain. Tactile intensity scales
   via `[data-tactile="subtle"|"expressive"]`, and `prefers-reduced-motion: reduce` /
   `[data-reduced-motion="true"]` collapses press scales to `1`, shake to `0px`, and suppresses
   caustics, vibration, and audio while preserving `HoldButton`'s safety hold duration.) (Amended
   2026-12-26, **Table Alignment & Unified Grouping**: every table column declares logical alignment
   (`data-align="left|center|right"`, mapped to `start | center | end`) identically on both `<th>`
   and `<td>`; lead text/identity columns default left, numeric columns default right with
   `tabular-nums`, blanket centering across all columns is forbidden, and tables wrap collectively
   inside `.table-frame` + `.table-wrap`. Grouped rows sharing the same columns render as
   `<tbody class="table-group">` sections inside ONE `<DataTable>` with one `<thead>` and shared
   column widths rather than stacked separate tables.)
9. **Themes are one flip block; accent is a separate axis.** Light and dark re-value the SAME
   tokens in one scoped block; nothing per-screen. Consumer surfaces boot LIGHT by default
   (Studio Snow `#F6F7F8` in 3.3); consoles carry both. Appearance (`data-theme`), brand accent
   (`data-brand`), and tactile intensity (`data-tactile="subtle"|"expressive"`) are independent
   axes.
10. **Status is ambient.** Live dots, word-carrying chips, real counts, readiness rings. Small
    text on tints still clears 4.5:1 (lifted values, not raw hues). (Amended 2026-12-16:
    **Perceived Speed**, ratified 2026-10-31: `<100ms` responds instantaneously; `150–400ms`
    uses optimistic UI for likely, reversible actions with visible rollback and retry, or
    width-locked loading controls; `1–10s` shows real-layout skeletons and `.media`
    aspect-reserved blurred previews that fade in without layout shift; `>10s` shows honest
    determinate progress or live work instead of a bare spinner; start uploads, prefetches and
    validation early and discard silently on back-out; never optimistic on payments, sends,
    deletes, or any irreversible action.)
11. **Hairlines are decoration.** The hairline ladder sits near 1.3–1.6:1 by construction and
    never bounds a control or carries meaning in a diagram; contract-bearing boundaries come
    from the text ladder (`--text-3`+) or a fill.
12. **nav-tier-brightness is MODE-SPECIFIC.** Light: bright main pill leads on a recessed grey
    frame. Dark: INVERTED, lighter frame, darker recessed pill. Tiers separate by shade, never
    a hairline. (Navshell: copy, never approximate.) (Amended 2026-08-31, operator ruling:
    the navshell is SINGLE-tier with equal-width, always-labeled tabs and a constant height;
    the nav is the most stable object on screen. A tab's sub-sections live at the top of its
    own content as a segmented control or chip row, never as a second shell tier. Console
    navigation ships in two variants: flat grouped rows, and an accordion whose collapse is
    the hidden attribute with chevron-only motion and whose active group refuses to collapse.)
    (Amended 2026-10-26: console navigation gains the shell anatomy, an org switcher on top,
    grouped icon rows, a collapse row with the account capsule and the platform stamp in the
    foot, and a top bar carrying search, notifications and guides; the sidebar collapses to a
    72px icon rail whose labels show on hover and on keyboard focus.) (Amended 2026-12-18,
    Floating Morph-Capsule `.cdock` 3.3: replaces the 72px bare-canvas tenant dock column with a
    sticky `44px` slot holding two content-hugging floating Z2 `30px`-blur Spatial Glass capsules
    (`border-radius: 16px`, `1px` border + `4px` padding = `5px` inset: top capsule for `top` +
    divider + `main` tenants, detached `44px` bottom capsule for `bottom` utility tenants and
    optional `Pin`), a strictly concentric `34x34px` (`r=11px`) solid inverted active squircle,
    borderless high-contrast inactive initials, softened neutral `.cside .switcher .otile` when
    `.cdock` is present to avoid twin-square collision, and a zero-layout-shift `212px`
    hover/`:focus-within` Glass Bloom revealing full tenant names, optional live counts, and
    optional `Pin` lock.)
13. **Laws are dated and live with the tokens.** Incidents become named laws written into this
    file and enforced at the pipeline (the gate suite: hex, contrast, spacing, type); when a
    law generalizes, it lands here, not in one brand's theme. (Amended 2026-11-27: a fifth
    gate, recipe, runs in the suite as advisory: it reports and never fails the build.
    Promotion to enforcing is a later ruling.) (Amended 2026-12-16: a sixth gate,
    `verseva-a11y-craft-gate`, runs as advisory for static accessibility and craft checks
    (including `action-footer-order` for Split-End Action Grammar),
    `--strict-recipe` promotes recipe to enforcing, and all gates support `--json` structured
    diagnostics. **D12 Native Platform Boundary (ratified 2026-12-16):** craft laws (color
    ladders, contrast floors, accent budget, type hierarchy, seams, states, and confirmation
    rules) are platform-invariant across Web and Apple platforms (`bin/emit-swift-tokens.mjs`
    emits Swift 6 tokens from `bin/token-resolver.mjs`), while web CSS material mechanics
    (`--glass-*`, `--nav-*`, `--accent-bloom`, `--surface-body`) stay web-only so native Apple
    surfaces inherit system Liquid Glass chrome.) (Amended 2026-12-17, Spatial Glass Gates & D12:
    `verseva-contrast-gate` expands to verify worst-case composited WCAG AA contrast across peak
    Z0 `--z0-field` studio light, Z1/Z2 glass fills, live `--glass-gaze-glow`, and recessed
    `--glass-well` floors; `verseva-a11y-craft-gate` adds `achromatic-neutrality` (non-accent
    neutral RGB channel spread `<= 6`) and `hover-blur-jank` (forbidding `backdrop-filter` blur
    mutation on `:hover`, `:focus`, `:focus-within`, or `:active`); (Amended 2026-12-26: adds
   advisory rules `table-align-mismatch`, `table-blanket-center`, `table-stacked-ungrouped`,
   `table-unwrapped`, and `table-row-word-buttons`; trailing row actions use joined `.btn-group`
   icon buttons with an optional Top Layer floating triple-dot overflow `<Menu>`.) under D12, `--z0-*` and
    `--glass-*` remain web-only so Apple platforms inherit native system Liquid Glass while
    `--r-bento` is emitted to Swift 6 `VersevaRadius`.) (Amended 2026-12-19, Multi-Platform Native
    Ports 3.4: extends the D12 Native Platform Boundary across Apple SwiftUI (`VersevaDesign`,
    `bin/emit-swift-tokens.mjs`), React Native (`@verseva/design-native`, `bin/emit-rn-tokens.mjs`),
    and Android Jetpack Compose (`com.verseva:design`, `bin/emit-kotlin-tokens.mjs`), all emitted
    deterministically from `bin/token-resolver.mjs` and verified in CI via `npm run tokens:check:all`.
    Swift 6 and Kotlin exclude web CSS material mechanics (`--z0-*`, `--glass-*`, `--nav-*`,
    `--accent-bloom`, `--surface-body`, `--r-pill`) so Apple inherits Liquid Glass / `Capsule` and
    Android uses Compose `CircleShape` / elevation optics; React Native excludes web-only `--z0-*`,
    `--nav-*`, `--accent-bloom`, and `--surface-body` while emitting `VERSEVA_MATERIALS`
    solid/well/blur fallback tokens and `VERSEVA_RADIUS.pill` for `expo-glass-effect` / `expo-blur`
    with mandatory reduced-transparency and reduced-motion fallbacks; see `docs/native.md`.)
14. **Signature carriage.** Named engagements carry the credit line ("Built on VERSEVA
    Design.") by default; white-label surfaces carry the craft only, no credit, unless the
    contract says otherwise. Public naming of any client engagement still requires that
    client's sign-off. (2026-08-31.)

Also in force from the contract: takeaway captions label the meaning, not the axis;
no-eyebrow-above-content; a header divides content, nothing sits on top of it; no doctrine prose
on built surfaces (labels, counts, and data only).
