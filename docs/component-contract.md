# Component contract

What every interactive component owes the user, regardless of brand. Themes style these; they may
not remove states or shrink the accessibility floor. Rendered as specimens in the studio (`design.verseva.com/components`);
shipped as CSS in `components.css`.

## Global floor (every component)

- **States are contract:** default / hover / active / focus-visible / disabled, plus loading and
  error where the component can load or fail. A component missing a state is unfinished.
- **Focus & clearance:** `:focus-visible` ring, 2px `--focus`, 2px offset (or `--text-1` on active
  accent-bloom controls so the ring never blends into the bloom), visible on both themes. Never
  `outline: none` without a replacement. Pages with sticky headers or fixed bottom nav declare
  `--sticky-top` and `--sticky-bottom` so `scroll-padding` and `scroll-margin` keep focused controls
  unobscured (WCAG 2.4.11).
- **Target sizes & Fitts's separation:** `>= 24px` (`28px` floor in `components.css`) hit area for
  desktop controls and `>= 44×44px` on touch surfaces (`@media (pointer: coarse)`), with at least
  `8px` (`gap: var(--s-2)`) separating sibling actions. On narrow screens (`< 560px`), confirmation
  and sheet footers stack full-width (`column-reverse`, primary on top, Cancel below) so destructive
  and cancel taps never collide.
- **200% text scaling & 320px reflow:** all component `font-size` rules use `rem` (16px root) and
  text-bearing controls use `min-height` with `height: auto` so 200% zoom (`32px` root) and `320px`
  viewports hold without clipping or horizontal page scroll.
- **Contrast:** labels >= 4.5:1, large text and non-text meaningful parts >= 3:1.
- **Never color-alone:** state changes pair color with text, icon, or shape.
- **Assistive media:** `@media (prefers-reduced-transparency: reduce)` and
  `[data-reduced-transparency="true"]` null glass translucency and `backdrop-filter` to solid
  ladder fills (`--glass-z1-solid`, `--glass-z2-solid`, `--surface`); `@media (forced-colors: active)`
  restores `CanvasText` borders and indicators, `Highlight`/`HighlightText` selection states,
  `GrayText` disabled states at `opacity: 1`, and transparent outlines on shadow-ring focus controls.
- **Motion:** `--dur-1`/`--dur-2` + `--ease-standard` (enter on `--ease-entrance`, exit on
  `--dur-exit`/`--ease-exit`), transform/opacity (+ color) only; `prefers-reduced-motion: reduce`
  collapses travel and loops while keeping `--dur-fade: 120ms` opacity crossfades.
- **Keyboard:** every pointer interaction has a keyboard path; focus order follows visual order.
- **Headings:** panel, card, modal, and drawer titles decouple CSS from heading tags via `.hd-title`
  (`headingLevel?: 2 | 3 | 4` in React) so pages maintain monotonic heading outlines.
- **View first, edit on intent (ratified 2026-08-22):** a surface that shows a
  person their own data opens in a READING state, not an editing one. Fields render as
  values, and an explicit Edit turns the block into inputs with Save and Cancel. Reasons:
  a page of live text boxes reads as a form to be completed rather than a record to be
  read; it gives no signal about what is already saved; and it invites a stray keystroke
  into a field nobody meant to touch. Capture the intent to edit before offering the
  means. Applies to profile, settings, org and brand detail, and any single-record
  surface. It does NOT apply to controls whose whole purpose is immediate (search,
  filters, a theme switch), to genuine creation forms, or to a modal opened expressly to
  edit something, where the intent was captured by opening it.
- **Choice budgets (Hick's law):** hold sibling choices to tight scan ceilings: at most `5` tabs
  or segmented options, at most `7` primary navigation or menu items per group, and at most `6`
  filter chips before collapsing excess choices behind an overflow disclosure or combobox.

### RTL mirroring matrix

Components use CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline`,
`border-inline-start`) and read `--dir` (`1` in LTR, `-1` under `:dir(rtl), [dir="rtl"]`) so
layouts and horizontal slides mirror cleanly when `dir="rtl"` is set. Mark directional icons with
`.icon-dir` (`transform: scaleX(var(--dir))`).

| Mirrors in RTL | Never mirrors in RTL |
|---|---|
| Directional arrows, chevrons, back/forward controls (`.icon-dir`) | Data charts, sparklines, line graphs, bar plots (time and axes stay canonical) |
| Sidebar, tenant dock, drawer edge (`side="start"` / `"end"`) | Clocks, timers, countdown rings |
| Horizontal slide motion (`translateX(calc(... * var(--dir)))`) | Media playback transport (play, pause, fast-forward, scrub) |
| Breadcrumb separators, stepper flow, pagination Prev/Next | Checkmarks, brand marks, numeric signs, machine IDs and code |
| Linear progress fill direction | Phone numbers, URLs, semantic status icons |

### Split-end action footer grammar

Action footers across cards, modals, sheets, drawers, popovers, and inline forms (`.card .ft`,
`.modal .ft`, `.sheet .ft`, `.drawer-ft`, `.popover-ft`, `.form-ft`) separate Cancel/escape from
Primary/destructive commit to opposite inline ends so safe exit and irreversible action never sit
8px apart. Built purely on logical CSS (`margin-inline-end: auto` on `:first-child:not(:last-child)`),
with explicit multi-action wrappers `.ft-start` (leading group) and `.ft-end` (trailing group),
and `.ft-cluster` opt-out for non-cancel utility/download strips. In modals, confirm dialogs,
drawers, and sheets, Cancel uses `.btn.btn-secondary` (equal-sized to the primary/destructive CTA,
Law 8); reserve `.btn.btn-ghost` for low-gravity inline micro-actions. Enforced statically by
`action-footer-order` in `verseva-a11y-craft-gate`.

| Topology | DOM Order | LTR Desktop (`>= 560px`) | RTL Desktop (`dir="rtl"`) | Mobile (`< 560px` / `@container <= 360px`) | Tab Focus Order |
|---|---|---|---|---|---|
| **1-button** | `Done` | `[             Done]` | `[Done             ]` | `[      Done      ]` | `Done` |
| **2-button** | `Cancel`, `Save` | `[Cancel       Save]` | `[Save       Cancel]` | `Save` above `Cancel` (`column-reverse`, 44px) | `Cancel` -> `Save` (`Cancel` default on destructive) |
| **3-button (bare)** | `Cancel`, `Draft`, `Publish` | `[Cancel   Draft Publish]` | `[Publish Draft   Cancel]` | `Publish` -> `Draft` -> `Cancel` | `Cancel` -> `Draft` -> `Publish` |
| **3-button (danger + pair)** | `.ft-start` `Delete`, `.ft-end` `Cancel`, `Save` | `[Delete   Cancel Save]` | `[Save Cancel   Delete]` | `Save` -> `Cancel` -> `Delete` | `Delete` -> `Cancel` -> `Save` |
| **Wizard** | `.ft-start` `Back`, `.ft-end` `Save draft`, `Continue` | `[Back   Save draft Continue]` | `[Continue Save draft   Back]` | `Continue` -> `Save draft` -> `Back` | `Back` -> `Save draft` -> `Continue` |

React overlay primitives (`Modal`, `Drawer`, `Sheet`, `Popover`) keep `footer?: React.ReactNode`
backward-compatible (automatic split-ends for 2+ children) and accept optional
`footerStart?: React.ReactNode` for explicit 3-button / wizard / danger+pair layouts.

## Consumption note (the tokens-only foot-gun)

`tokens.css` carries values only. A consumer that imports tokens without `components.css`
(including the Tailwind bridges, which import tokens alone) inherits NONE of the contract
states: no `:disabled` treatment, no loading affordance, no state recipes. Either import
`components.css`, or own the full state set in the app's own component layer, copied
verbatim from it so the two cannot drift. An app-declared `.btn` with no `:disabled` rule is
the recorded failure mode (a dozen live-looking dead buttons).

## Button: `.btn`

- Variants: `primary` (`--accent-fill` matte body, `--accent-ink` label, `--btn-inset` +
  `--btn-shadow`), `secondary` (`--sec-fill` + 1px `--sec-border` clearing 3:1 on both themes),
  `ghost`, `destructive` (`--danger-bg` + `--danger` + `--danger-border`, confirm or undo
  downstream). Flat themes null matte tokens per `docs/theming.md`.
- Sizes sm (`min-height: 32px`) / md (`40px`) / lg (`48px`), `height: auto` for 200% text scaling;
  `justify-content: center; text-decoration: none;` (so `<a class="btn">` never underlines and
  width-locked loading spinners stay centered); label weight per `--btn-weight`; icon gap `--s-2`;
  `44px` on coarse pointers.
- States per the floor: `:disabled` on filled `.btn-primary` / `.btn-secondary` holds `opacity: 1`
  with semantic `--disabled-bg` / `--disabled-ink` / `--disabled-border` (non-filled buttons use
  `--disabled-opacity: 0.48`); `loading` preserves the label in an invisible span to lock button
  width (0px shift) with centered `.spinner` + `.sr-only` status and `aria-busy="true"`.
- One primary per view. Label is a verb. **Hierarchy comes from FILL, not size:** a
  primary/secondary pair sits equal-sized. Accent buttons carry no colored outer glow.

## Input / field: `.field`

Label above (placeholder is never the label), `min-height: 40px` (`height: auto`), `--r-sm`, 2px
`outline: 2px solid var(--focus); outline-offset: 1px` focus ring, disabled fields on
`--surface-sunken` with `--text-2` ink (visually distinct from `::placeholder` in `--text-3`).

- **Persistent help & dedicated error (`.help` + `.field-err`):** keep `.help` visible when an error
  fires; render the error in a dedicated `.field-err` (`role="alert"`) below it and wire BOTH IDs
  into `aria-describedby` alongside `aria-invalid="true"`. Format hints and constraints stay legible
  while the user fixes the value.
- **Validation timing ("Reward early, punish late"):** validate on blur or submit first, never on
  the first keystroke while typing a valid draft. Once a field is marked invalid, clear the error
  live as soon as the value becomes valid.
- **Auth inputs (WCAG 3.3.7 / 3.3.8):** standard login, signup, and password fields keep
  `autocomplete` enabled and never block paste so password managers work. Only write-only API key
  inputs (`SecretField` below) opt out.
- **Form error summary (`.field-summary`):** on submit failure across multi-field forms, place a
  focusable `.field-summary` (`role="alert"`, `tabindex="-1"`) at the top of the form with
  `.field-summary-title` and `.field-summary-list` anchor links pointing straight to each failing
  field's `#id`, while keeping inline `.field-err` messages on the individual fields.
- **Multi-step flows (`.stepper`):** horizontal `<ol class="stepper">` with `.stepper-item`
  (`data-state="done" | "current" | "upcoming"`), `.stepper-num`, `.stepper-label`, and connecting
  `.stepper-line` (`aria-current="step"` on the active item). Hold to 2–5 steps; never hide
  required steps until the end.

### Secret field: `SecretField` (write-only)

A field for keys and tokens. The value is written and never read back: once it is saved, no
screen shows it again, to anyone. It composes `.field`, `.badge`, `.btn`, `.chiprow` and
`.spinner`; it adds no CSS.

- **The part never receives the stored value, and never re-reads it.** Props: `label`,
  `isSet`, `onSave(value, signal)` returning a promise, `labels`, and optionally `name`, `id`,
  `className`. No prop carries a value in: there is no `value` and no `defaultValue`.
- **After a save the value is gone.** The typed value lives in the input element alone, never
  in state, a ref, an attribute, storage, a message or a log. When `onSave` resolves the input
  is cleared and unmounted. On Cancel it is cleared too.
- **States:** unset (an empty input and Save, disabled until something is typed), typing,
  saving (the input is disabled; Save holds `aria-busy`, a `.spinner` in place of its label and
  its width; Cancel is there and works), set (the `.badge.ok` with its check, reading "Set",
  beside the label, and a secondary Replace), replacing (an empty input in the same spot, with
  Cancel then Save; Cancel returns to set), error (`.field.error`, the message under the input,
  the typed value kept so the user can retry).
- **A save that never settles does not trap the value on screen.** Cancel works while saving,
  and Escape does the same: it clears the input, aborts the `AbortSignal` passed to `onSave`,
  and whatever the save returns later is ignored. Unmounting mid-save aborts it too. A second
  Save cannot start while one runs.
- **Cancel hides the save; only the host can stop it.** A host that ignores the signal may still
  store the value after Cancel, so the field can show unset while the host has stored it, until
  the host flips `isSet`. Hosts pass the signal to `fetch` or check it before writing.
- **A Server Action cannot take the signal.** An `AbortSignal` cannot cross into a Server Action, so the consumer wraps `onSave` in a client function that calls the action and handles the signal itself.
- **Input:** `type="password"`, `autocomplete="off"`, `autocapitalize="off"`,
  `spellcheck="false"`, no placeholder, no `<form>`. Browsers ignore `autocomplete="off"` on a
  password input, so it also carries `data-1p-ignore`, `data-lpignore="true"`, `data-bwignore`
  and `data-form-type="other"`, which ask the password managers directly. Not `new-password`:
  that invites a generated password. It carries a `name` only when the host passes one.
- **A host that passes `name` and wraps the field in its own form sends the value when that
  form submits,** including while the user is still typing. Never wrap it in a GET form: the
  value would land in the URL, the history and the server log.
- **Focus never drops to the page.** Replace puts it in the input. Save moves it to the Save
  button before the input is disabled. A landed save and Cancel put it on Replace. A failed
  save puts it back in the input. Enter saves; Escape cancels a replace or a running save. When the host changes
  `isSet` under the user, focus follows the control that replaced the one it was on, and text
  being typed is kept.
- **Announced:** the error is `role="alert"` and wired with `aria-invalid` and
  `aria-describedby`; a polite `role="status"` line says "Saving" while the save runs and
  "Saved" when it lands.
- **Two fields on one page stay apart.** Save, Cancel and Replace are `aria-describedby` the
  field label. `labels.noun` puts the thing in the visible text: "Save token", "Replace token".
- **`labels.error` is static text.** The part never renders a rejection reason, since a host
  error can carry the value, and the host must not build this label from the typed value or
  from a server message that echoes it. The part drops a label that contains the whole typed
  value and shows the built-in line; a partial echo it cannot catch.
- **One primary: Save.** Replace is secondary, Cancel is ghost.
- **Labels:** the built-in words are `SECRET_FIELD_LABELS` in `react/labels.ts`, the pure
  module server code can read. `npx verseva add secret-field`.
- **Host duties the part cannot do:** send the value over TLS, store it encrypted, return only
  whether it is set, and keep it out of logs and analytics.

## Selection controls: `.sel`, `.switch`

18px control (`--accent` selected; `.chk` stays neutral inside content per Law 3), `>= 28px`
desktop / `44px` touch hit area, `:focus-visible` ring. Checkbox = many-of, radio = one-of (2–5),
switch = instant effect (`role="switch"` on the checkbox input; `.switch-wrap[aria-busy="true"]`
during async saves). Label inside hit area.

## Card: `.card`

`--surface` + 1px `--hairline` + `--r-md` (or theme posture); `--e-1` at most resting. Whole-card
link: one overlay `<a>`, inner interactives reachable. Hover: hairline strengthens or `--e-2`.
Header titles accept `:is(h2, h3, h4, .hd-title)` (`headingLevel?: 2 | 3 | 4` in React).

- **Card & compact surface hierarchy (ratified 2026-10-31, law 8):**
  - **Proportioned media (`.card-media`, `.media`):** media supports text and never dwarfs it.
    Flush media takes the card's radius; inset media follows the concentric corner rule
    (`--r-inner`). `.media` reserves a fixed aspect ratio (`--ratio-wide` default) on
    `--surface-sunken`, displays a blurred `.media-preview` while loading, and fades it out on
    `[data-loaded]` without layout shift (optional `.media-vignette` protects overlaid text).
  - **Identity header (`.card-head`):** proportioned 44px `.avc` beside left-aligned `.tx` title
    and secondary line. Never center multi-line stacks of name, role, and bio.
  - **Label-over-value metrics (`.card-metrics`):** `<dl>` row of `<div>` pairs stacking small
    `--text-2` `<dt>` directly above larger `--text-1` `<dd>` (`tabular-nums`).
  - **Body & actions:** body copy uses `--text-1`/`--text-2` (`>= 4.5:1`) and is cut short; one
    primary action leads with equal-sized secondary in `.ft` (`.card .ft .btn` uses concentric
    `--r-sm`). Containers hug content with padding from `--s-*` and no fixed heights that leave
    dead space.

## Top navigation: `.topnav`

`min-height: 60px` (`height: auto`, wraps cleanly on narrow viewports); logo top-left links home;
active link `--text-1` + marker; `:focus-visible` ring and `>= 28px` (`44px` touch) link targets;
one CTA max. Sticky allowed (`backdrop-blur` allowed on fixed chrome). Mobile: disclosure menu,
focus trapped, Escape closes.

## Table: `.table`

Header `label` type (`0.75rem`/600 sentence-case sans in `--text-2`; never uppercase tracked mono,
law 4) + `--hairline` underline, rows >=44px (`36px` under `[data-density="compact"]`), hover
`--surface-2`, numerics right-aligned `tabular-nums`, pinned header on long tables (`.pin`,
below), states trio applies. Wrap every table collectively in `.table-frame` (`overflow: clip` so
`.pin` stays intact) + `.table-wrap` (`overflow-x: auto`), and add `.scroll-fade-x` when clipped
columns exist so `320px` viewports scroll cleanly with a subtle edge hint and never scroll the page
sideways.

- **Per-column logical alignment:** set `data-align="left" | "center" | "right"` (`start`/`end`
  aliases supported) identically on BOTH `<th>` and `<td>`. Lead text and identity columns stay
  left-aligned; numeric columns default right with `.num` (`tabular-nums`); short status/badge
  columns may opt into `center`; action columns sit `right` as icon-only buttons inside a joined
  button group (`.table-actions.btn-group` / `<TableActions>`, each icon button carrying
  `aria-label` and `title`, never repeated word buttons across rows). Put secondary row actions
  behind a trailing triple-dot overflow `<Menu>` (`<TableActions more={[...]} />` or
  `.btn-group > .menu` using `popover="manual"` Top Layer floating via `data-floating="true"` so
  bottom-row menus never clip inside `.table-wrap` or `.table-frame`). Blanket centering across all
  columns is forbidden.
- **Unified grouped tables:** when grouped sections share the same columns, render ONE `.table`
  with one `<thead>` and multiple `<tbody class="table-group">` blocks headed by
  `<tr class="table-group-row"><th scope="colgroup" colSpan={n}>...</th></tr>`. Do not stack
  separate auto-layout tables with identical headers unless `data-layout="fixed"` and explicit
  `<colgroup>` widths lock every column edge.
- **Sortable columns:** wrap sortable `<th>` labels in a `<button type="button">` (carrying
  contract button classes such as `.btn.btn-ghost.sm` or `.table-sort`) and set
  `aria-sort="ascending" | "descending" | "none"` on the `<th>`. Never bind click handlers directly
  to bare `<th>` cells.
- **Enforcement (`verseva-a11y-craft-gate`):** `table-align-mismatch`, `table-blanket-center`,
  `table-stacked-ungrouped`, `table-unwrapped`, and `table-row-word-buttons` flag regressions
  statically.

Selectable rows and the bulk bar: see Bulk selection.

## Pinned list header: `.pin` (long lists only)

A list that grows with its data (an index, a registry, an inbox, a log, an import) pins its
header row, so every column, dot and badge stays named while the reader scrolls. A list whose
length is fixed by design (a quote's cost lines, a spec sheet, a table inside a card, sheet or
modal, a band of the latest few) does NOT pin: a pinned header over five rows is chrome for
nothing. Pinning is decided per list when the list is built; a list that turns long later gains
`.pin` in the change that made it long.

- **Mechanism:** `.pin` on the list's wrapper. The header is `thead th` in a `.table`, or the row
  marked `.pin-head` in a non-table list (`.lrows`, grid lists).
- **Under the sticky chrome:** the header pins at `--sticky-top`, which the surface sets to its
  sticky bar's height (unset = 0). Header cells carry an opaque fill and draw the underline as
  an inset shadow: a translucent pinned row shows rows sliding under it, and a collapsed table
  border stays behind when the cell moves.
- **The overflow trap:** an ancestor with `overflow: hidden | auto | scroll` becomes the sticky
  container and the header silently stops pinning. `.pin` clips with `overflow: clip`, which
  keeps rounded corners without creating a scroller; nothing between `.pin` and the page may
  scroll.
- **Wide lists:** a list cannot pin to the page and scroll sideways at once. Below 1024px, and
  always with `.pin.box`, the wrapper becomes the scroll box in both axes, capped at the
  viewport under the chrome (`100dvh - --sticky-top - --sticky-bottom - --s-4`;
  `--sticky-bottom` is a floating bottom bar's height), and the header pins to the box's top.
  Use `.pin.box` for any list that can outgrow its column on a desktop.

## Bounded section: `.bounded` (every list, feed and table in a section)

**A section never grows with its data** (owner ruling 2026-11-12). A list, feed or table that
sits in a section of a page shows at most its cap of rows, a count of the rest, and a Show all
action that opens the scoped view (the full list on its own page, drawer or sheet, where `.pin`
applies). The section is the same height at 5 rows and at 5,000. The scoped view itself is not
bounded: it is the place the rows live.

- **Default cap: 5.** Override per instance with `data-cap="1"` to `data-cap="12"` on the
  wrapper. Any other value falls back to 5, so no value leaves a section unbounded.
- **Why 1 to 12:** `:nth-child` cannot read a variable, so every cap is a written rule and the
  range has to end somewhere. Twelve rows is already a full screen of a phone; a section that
  wants more is the scoped view, not a section.
- **Mechanism:** `.bounded` on the section; `.bounded-rows` on the element whose children are
  the rows (`.lrows`, a `tbody`, an `ol`). The CSS drops every row past the cap, whatever the
  host sends, so a host that forgets to slice still holds its height. Send only the first page
  anyway: dropped rows are still downloaded. Inside `.bounded-rows`, `.lrow` and table rows are
  divided on their top edge, so the last row on screen ends the same at the cap and past it,
  also inside `.glass`. A bounded table outside a glass panel closes with a `--hairline` line
  above the foot; inside one, whichever of the two wraps the other, the glass edge is the line.
- **Foot:** `.bounded-foot` holds the count and the action together on the trailing edge,
  `--s-3` apart, so the count reads with its own action.
  - **Count:** `.bounded-more`, reading "+N more", with `role="status"`. The element is always
    there when the section has rows, and holds text only when there are more rows than the cap,
    so the step from 5 rows to 6 is announced. Quiet body text on `--text-2`: never mono, never
    uppercase, never the accent. With CSS alone nothing computes N: the host writes it.
  - **Action:** `.bounded-all` on a neutral `.btn.btn-secondary.sm` reading "Show all", a link
    or a button the host wires; a section with nowhere to send it renders none. Its accessible
    name includes the section name (`aria-label="Show all Quotes"`). 44px tall on a coarse
    pointer. The accent is not spent here.
  - **When it shows:** at the cap and above, so the height at the cap equals the height past
    it. Below the cap nothing is hidden and the action is dropped (the CSS drops it too).
    `data-all="always"` on the wrapper keeps it below the cap, for a scoped view that adds
    filters or sorting. The CSS never drops it while the count has text: a first page shorter
    than the cap with more rows behind it (3 shown of 10) reads "+7 more" and keeps its action.
  - **Without `:has`:** the rows are still capped and the height still holds; the only
    difference is that Show all also shows below the cap.
- **Name:** `.bounded-name` on the section's heading, in the display face at the body step, so
  it leads its rows; the section is `aria-labelledby` it.
- **States:** empty = the states trio's empty block in place of the rows (at `--r-md`, the
  rows' radius), no foot; fewer than the cap = the rows and an empty count; exactly the cap =
  the rows, an empty count and the action; more than the cap = the cap, the count and the
  action. Loading = `.skel` rows, at most the cap.
- **Motion:** none. Rows do not animate in or out of a bounded section.
- **React:** `BoundedSection` (`npx verseva add bounded-section`) slices to the cap, counts from
  `total` when the host holds only the first page ("+N" is `total` minus the rows on screen), takes `href` or `onShowAll` (one is
  required), `showAllBelowCap` for `data-all="always"`, and `getKey` for stable row keys. A cap
  outside 1 to 12 falls back to 5 and warns in development. It renders lists; for a table, put
  the classes on by hand. Charts are bounded by their own contract, not this part.

## Badge: `.badge`

Caption type (`0.75rem`, `font-variant-numeric: tabular-nums`), tinted fg/bg pairs (`ok`, `warn`,
`err`, `info`, `neutral`, `bloom`), always paired with text (never a dot alone). Status text on
its tint clears 4.5:1 on every theme.

## Toast: `.toast`

Status feedback anchored in `.toastwrap` (fixed inline-end/bottom with `env(safe-area-inset-bottom)`
and `var(--z-toast)`). Each `.toast` floats on Z2 Spatial Glass (`--glass-z2-fill`, `--glass-z2-blur`,
`1px solid var(--glass-z2-border)`, `--glass-z2-shadow`, falling back to opaque `--glass-z2-solid`
under reduced transparency), exits via `--dur-exit` / `--ease-exit`, and supports tones `ok`, `err`, `info`, and `pending` (3.3).

- **Persistent live regions:** `ToastProvider` keeps dedicated polite (`role="status"
  aria-live="polite" aria-atomic="true"`) and assertive (`role="alert" aria-atomic="true"`) visually
  hidden live regions mounted at all times so screen readers announce the first toast and any
  `toast.promise()` state transition reliably.
- **Stacked depth, countdown drain & `toast.promise()` (3.3):** `.toastwrap` renders up to 3 active
  toasts stacked with `data-stack="0"`, `"1"`, and `"2"` (front toast at full scale, trailing toasts
  stepped back cleanly without layout jump). The front timed toast renders a GPU `.toast-drain`
  countdown rule (`--toast-dur`), and `ok` toasts render the animated `.tactile-check` icon.
  `toast.promise(work, { loading, success, error })` mounts a persistent `pending` toast with
  `.spinner` and morphs that same `data-toast-id` row in place to `ok` (`5000ms` auto-dismiss) or
  `err` (persistent until dismissed, `role="alert"`), re-throwing rejections to the caller.
- **Timing, hover/focus pause & queueing:** defaults are `5000ms` (`ok` / `info`), `7000ms` when an
  action button (`.toast-act`, e.g. Undo) is present, and `Infinity` for `err` and `pending`
  (persistent until resolved or dismissed). Timers pause on `pointerenter` and `focus` and resume on
  leave/blur; Escape dismisses the front toast; incoming toasts queue instead of clobbering an
  active error or Undo toast. Dismiss button holds `>= 28px` (`44px` on coarse pointers) and uses
  `TOAST_LABELS.dismiss`.
- **3-Tier Reversibility Ladder:**
  1. **Tier 1 (Reversible, low cost: archive, remove widget, dismiss, move):** act immediately and
     show an Undo toast (`7s`, hover/focus paused). Do not interrupt with a confirmation dialog.
  2. **Tier 2 (Hard to undo or multi-record side effects: delete draft, remove member, revoke
     token):** open `ConfirmDialog` following the Confirmation Modal standing rule, or use
     `HoldButton` (900ms hold-to-confirm) for inline destructive controls.
  3. **Tier 3 (Irreversible erasure of a named workspace, org, or account):** open `EraseDialog`
     (`.modal.erase`) requiring exact-phrase arming.

## Modal: `.modal`

Centered overlay (`width: 420px; max-width: 100%` so `container-type: inline-size` never collapses
in flex containers) on `--surface-3` + `--r-lg` + `--e-3` over a `--scrim` backdrop (`--z-scrim`),
entering on `--dur-2`/`--ease-entrance` and exiting on `--dur-exit`/`--ease-exit` via
`@starting-style` and `allow-discrete`. React `Modal` renders on native `<dialog className="modal">`
(`showModal()` / `close()`) and accepts `footer` plus optional `footerStart`; HTML hosts use `.ovl`
+ `.modal` shipped in `components.css`.

- **Focus, inertness & escape:** native `<dialog>` traps focus and makes the page inert (non-native
  overlays use `inertSiblings()`). Global shortcuts (`[`, `Cmd+K`, `?`) check `hasOpenModal()`
  (covering both `dialog[open]` and `[aria-modal="true"]:not([hidden])`). `aria-labelledby` points
  to the title (`headingLevel?: 2 | 3 | 4`, `.hd-title`); `destructive` switches to
  `role="alertdialog"`; `initialFocusRef` sets entry focus; closing restores focus to the invoker
  (`returnTo`).
- **Dismissal & dirty guard:** renders a default top-right 44x44px `.btn.btn-ghost.icon` Close (`×`,
  `aria-label="Close"`). Escape and scrim clicks call `onClose`. Pass `dirty` and `onBeforeClose`
  on edit modals or drawers to intercept dismissal when unsaved changes exist (pair with
  `beforeunload` on full-page edit flows).
- **Footer split-ends & mobile stack:** `.modal .ft` splits Cancel (`.btn-secondary`, leading) to
  `inline-start` and Primary/Destructive (trailing) to `inline-end`. Below `560px` (or
  `@container (max-width: 360px)`), `.modal .ft` stacks full-width in `column-reverse` (primary on
  top, Cancel below, `min-height: 44px`).

## Confirm dialog: `ConfirmDialog`, `EraseDialog`

Implements the **Confirmation Modals** standing rule (ratified 2026-10-31, law 8; no lazy "Are you
sure?").

1. **Title = verb + object:** sentence case stating what happens and to what ("Delete project?",
   "Remove 3 members?", "Archive invoice INV-204?"). Never "Are you sure?", "Confirm", or "Warning".
   Body states the consequence and reversibility in 1–2 lines.
2. **Left-aligned in two blocks:** title and body left-aligned; actions separated in `.ft`.
3. **Top-right dismiss icon:** 44x44px Close (`×`) button (`aria-label="Close"`). Escape and scrim
   click perform Cancel.
4. **Conventional button order:** Cancel leading, primary/destructive trailing repeating the title's
   verb ("Delete project", never "OK" or "Yes"). Mobile `< 560px` stacks full-width with primary on
   top. On `destructive` dialogs (`role="alertdialog"`), focus lands on Cancel by default.
5. **No all-caps labels:** sentence case for title, body, and buttons.

- **`ConfirmDialog`** (`npx verseva add confirm-dialog`): wraps `Modal` with `title`, `body`,
  `confirmLabel`, `cancelLabel` (`"Cancel"`), `destructive`, `loading`, `error` (`.callout.err`),
  `onConfirm`, and `onClose`.
- **`EraseDialog`** (`npx verseva add confirm-dialog`): Tier 3 typed confirmation (`.modal.erase`)
  requiring exact `confirmPhrase` input to arm the `--danger-solid` / `--danger-ink` button. See
  `Confirm-to-erase: .modal.erase` for full arming and error states.

## The states trio (every data surface)

Every data-bearing surface ships empty, loading, and error states. Never render bare "No data" or a
raw error code.

- **4-Type Empty State Matrix:**
  1. **First-use / unpopulated:** state what belongs here plus one primary creating action.
  2. **Filtered / zero-match search:** echo the active query or filter context and offer `Clear
     search` / `Reset filters`.
  3. **Cleared / inbox-zero** (notifications, release notes, activity feed): quiet confirmation
     ("No notifications", "All caught up") with no forced CTA.
  4. **Permission-denied / unavailable:** state why access is restricted and who or what grants it.
- **Perceived speed latency tiers (ratified 2026-10-31, law 10):**
  - **`< 100ms`:** respond instantaneously with no spinner or flash.
  - **`150–400ms`:** optimistic result for likely, reversible actions (like, save, toggle, reorder)
    with visible rollback and retry on failure; never optimistic for payments, sends, deletes, or
    anything irreversible. For non-optimistic buttons, lock width and swap the label to `.spinner` +
    `.sr-only`.
  - **`1–10s`:** skeletons (`.skel`, `.skelstack`) mirroring the real loaded layout (same grid,
    sizes, and seams) and `.media` fixed aspect-ratio boxes with blurred `.media-preview` fading
    out on `[data-loaded]` so nothing shifts.
  - **`> 10s`:** honest determinate `.progress` (GPU `scaleX(var(--progress, 1))`, easing cleanly
    without stalling or faking completion) or live work (`.lact` steps, counts, partial results),
    never a bare spinner. Start uploads, prefetches, and validation early; discard silently on
    back-out.
- **Error:** state what failed, why (when actionable), and a Retry button while preserving user
  input.

## Segmented: `.seg` · Filter chips: `.fchip` · Search: `.searchbox`

- **Segmented (`.seg`):** 2–5 options on `--surface-sunken`, one active pill on `--surface` +
  `--e-1` backed by a GPU transform-only spring-gliding `.seg-indicator` (`--dur-2` /
  `--ease-spring-snappy`, RTL-safe via `isRtl()`, zero-JS static fallback, instant reduced-motion
  snap). Supports `role="radiogroup"` (default, `aria-checked`) or `role="tablist"`
  (`aria-selected` when tied to a `tabpanel`), roving `tabIndex` (index 0 fallback when unmatched),
  and `ArrowLeft` / `ArrowRight` / `Home` / `End` navigation.
- **Filter chips (`.fchip`) vs read-only tags (`.tchip`):** interactive `.fchip` carries pill
  radius (`--r-pill`), `--sec-border` control boundary, `aria-pressed`, and neutral pressed state
  (Law 3 budget; filters never repaint chart series colors). Read-only `.tchip` uses flat borderless
  `--surface-2` with `--r-sm` so static tags never mimic clickable filters.
- **Search (`.searchbox`):** placeholder-as-hint is the one label exemption (`aria-label` required);
  `.searchbox:has(input:focus-visible)` renders a 2px `--focus` ring; shortcut chip in mono.

## Tabs: `.tabbar`

In-page section tabs (`npx verseva add tabs`). Horizontal flex row with `overflow-x: auto` so
narrow screens scroll within the bar rather than overflowing the page; active tab carries
`aria-selected="true"`, weight `600`, and an inset `2px` `--accent` underline (never a hairline)
with GPU transform-only spring-gliding `.tabbar-indicator` (`--dur-2` / `--ease-spring-snappy`,
RTL-safe, zero-JS static fallback, instant reduced-motion snap).

- **Keyboard & activation:** `role="tablist"` / `role="tab"`, roving `tabIndex` (falling back to
  index `0` when `value` is unmatched so the bar stays reachable), `ArrowLeft` / `ArrowRight`
  wrapping cleanly, `Home` / `End`. Supports `activation?: 'automatic' | 'manual'`.
- **States:** hover `--text-1`, `:focus-visible` inset 2px `--focus` ring, `44px` height on coarse
  pointers.

## Accordion: `.acc`

Content disclosure built on native `<details>` / `<summary>` (`npx verseva add accordion`). Instant
open/close with no height animation; indicator switches `+` / `–`.

- **States & accessibility:** `:focus-visible` inset 2px `--focus` ring on `summary`, `44px`
  `min-height` on coarse pointers, `text-wrap: pretty` in `.accbody`.

## Tooltip: `.tip`

Supplemental short label on the inverse ground (`--text-1` fill, `--bg` ink, `--z-tooltip`,
`npx verseva add tooltip`). Never place interactive controls, multi-line documentation, or
essential error copy in a tooltip.

- **WCAG 1.4.13 (Hoverable, Dismissible, Persistent):** `.tipbox` restores `pointer-events: auto`
  while shown and extends a transparent 10px `::after` bridge so moving the pointer onto the tip
  never closes it; `Escape` dismisses an open tooltip via `.tiphide` (bound on `document` while
  visible); React `Tooltip` merges any existing `aria-describedby` on the trigger instead of
  overwriting it.

## List row: `.lrow` + `.metaline`

Row ≥44px: leading avatar/icon, primary line body/600, metaline 12px sentence-case `--text-3`
(never mono; `--text-2` inside `.glass`), right slot tabular-nums or chevron. Whole row tappable
(`a.lrow`, focus ring inset), inner actions reachable.

## Sheet: `.sheet`

Mobile bottom sheet (`npx verseva add sheet`, `<dialog class="sheet">`), top corners 26–30px,
visible grabber, semantic `.hd` header with `44x44px` close button, focus trapped via native modal
dialog or focus-trap helper, backdrop scrim click and Escape dismiss, content scrolls cleanly inside
fixed header/footer chrome (`.sheet .ft` split-ends on desktop, `column-reverse` full-width stack
under `560px`). On desktop viewports (`>= 768px`), `.sheet` renders at `width: 400px; max-width: 100%`
as an end-aligned side sheet (`360–480px`) or bottom-anchored utility sheet. Supports `open`,
`onClose`, `title`, `footer`, `footerStart`, and `dirty` close protection. Navigation never lives
in a sheet.

## Date range: `.range-ctl`, `.range-fields` (1.8)

One control sets the period a page of charts covers. It composes existing parts and adds two
classes: the wrapper and the custom-date row. Presets are the host's (for example This week,
4 weeks, 13 weeks, each with its own dates); the part ships none.

- **Segmented (default):** `.range-ctl` is one wrapping row holding, in order, the presets on
  `.seg` as a radiogroup (`role="radiogroup"`, each button `role="radio"` with `aria-checked`,
  which carries the same pressed look as `aria-selected`), the custom dates (`.range-fields`,
  two `.field` date inputs, shown for Custom), an optional Compare toggle (`.fchip` with
  `aria-pressed`, named "Compare with previous period"), and a quiet range line (`.metaline`,
  `aria-live="polite"`).
- **Menu (compact, for a page header):** a plain `.menu` with `data-range`. One `.btn.btn-secondary`
  trigger shows the current preset and its dates; the list holds one `menuitemradio` per preset
  with its dates in a `.metaline`, then Custom and a `menuitemcheckbox` for Compare only when
  the host passes them. The presets and Custom sit in one `role="group"`, apart from the Compare
  on/off item. Custom opens `.range-fields` in a `.modal`, centred.
- **Phone (under 560px):** the presets share the row at full width, the inline fields are
  dropped, and Custom opens `.range-fields` in the `.sheet`, from either form, with Cancel and
  Apply. The sheet and the modal sit on a native `<dialog>` (`dialog.sheet`, `dialog.modal`):
  focus is trapped, the page is inert, and Escape or a press on the backdrop is Cancel.
- **Value:** controlled, one plain object, `{ range, from, to, compare }`, dates as
  `YYYY-MM-DD`. Every change is one `onChange` with the whole value. The part keeps no value
  and never reads or writes the URL; the host decides where the value lives.
- **What counts as chosen:** a preset is chosen only when the value carries its name and both
  its dates. Any other dates read as Custom, whatever name they came under (a link saved last
  week still says "This week", over last week's dates); with no Custom passed, nothing is
  chosen and the first preset is the tab stop. The menu trigger then reads the range itself.
  Two presets with one value: the first is the one chosen.
- **The range line:** day and month, then the full end date ("23 Nov to 29 Nov 2026"); the start
  carries its own year when it differs ("29 Dec 2025 to 4 Jan 2026").
- **Custom dates:** an optional `snap(date, edge)` from the host snaps a date (to a whole week,
  say) when its field loses focus or on Enter, never while typing. `min` and `max` bound the
  range; a malformed one is ignored. A date is a real day in a year from 1000 on, so a
  half-typed year is a missing date. A field shows the host's value except while it holds
  typed text that is not yet a valid range: a change the host refuses falls back to the value,
  and a change of the host's range or dates, or the custom fields closing, drops the typed text and its error. The part does no calendar or time zone math; `zone` is a label on the range line.
- **States:** default; custom open; compare on (chip pressed, "vs previous" on the range line);
  invalid custom range (`.field.error` on the field that is wrong, `aria-invalid`, the reason in
  `.help`: a missing date, a start after the end, a date outside `min` and `max`), which emits
  nothing and keeps the last valid value; disabled (every control `:disabled`, at .45).
- **Keyboard:** the presets are one tab stop; arrows, Home and End move and choose, wrapping.
  Under 560px an arrow onto Custom only moves focus, and Enter, Space or a tap opens the sheet.
  The menu opens on the checked preset (Enter, Space, ArrowDown; ArrowUp opens on the last
  item); arrows, Home and End move; Escape closes and returns focus to the trigger; choosing
  closes and returns focus. Closing the sheet or the modal returns focus to what opened it.
- **Touch:** every target is 44px tall on a coarse pointer.
- **Accent:** not spent. The checked preset and the pressed chip are neutral (law 3); only
  Apply in the sheet or modal is primary.
- **React:** `DateRange` (`npx verseva add date-range`), `variant="segmented" | "menu"`,
  `presets`, `value`, `onChange`, `custom`, `compare`, `snap`, `min`, `max`, `zone`,
  `formatRange`, `formatCustom` (what the menu trigger calls a custom range, default "Custom"),
  `labels`, `disabled`, `id`. The words, the value type and the range check live
  in the pure `date-range-state` module, so server code can read them.

## NAVSHELL: `.navshell` (the signature's most particular component)

**Copy it, never approximate it.** `components.css` carries the 1:1 port; the studio renders it
interactively.

- Frosted CONTAINER (blur `--glass-blur` + saturate `--glass-sat`, r30, glass border +
  shadow/glow/inset) FRAMING an inset main pill (r24, h62, `--surface-body` over `--nav-main`)
  with a consistent 6px `--nav-gap`. Tiers separate by SHADE, never a hairline.
- **nav-tier-brightness (MODE-SPECIFIC):** light = bright main pill on recessed grey frame;
  dark = INVERTED, lighter frame, darker recessed pill.
- Tabs ICON-ONLY; the ACTIVE tab opens its 9.5px/700 label inside the accent BLOOM
  (`--accent-on` ink, flex-grow 1.5, glow). Press = scale(.94). No hard pill, no ring.
- Sub-nav tier ONLY for tabs with real sub-sections (navigation-two-tier law; never invent one).
- 3–5 destinations, targets ≥44px, floats inset 14px sides / 18px bottom, never scrolls away.

## Console navigation: `.snav`, `.grouplabel`, `.switcher` (`.orgchip` deprecated)

Sidebar: org switcher top (`.switcher`, see Console shell), grouped tree with `label` headers
(`.grouplabel`: 12px/600 sentence-case sans in `--text-2`, never uppercase tracked mono), ONE
active item, counts as badges. Topbar: breadcrumb, search, notifications and guides (`.tbar`, see
Console shell); a header divides content.

- **Rows:** an optional icon, the label in `.nl` (one line, ellipsis), then a count. `.cnt` is a
  plain count; `.cnt.hot` is an urgent one: the accent bloom on an opaque `--surface-2` base with
  a `--text-1`/600 numeral (the base holds it at 4.5:1 on every theme over glass). In the rail a
  row with no icon shows its first letter in `.ni`; urgent counts become dots and plain counts
  hide, their numbers still in the link's name.
- **Active (the sidebar bloom):** `.active` or `aria-current="page"` puts the accent bloom behind
  the item, `.tab.on`'s `--accent-bloom` + `--accent-active-glow` verbatim (law 3 named device);
  label `--text-1`/600 for AA, icon `--accent-on`. Prefer `aria-current="page"` so the state is
  read, not only seen.
- **States:** hover `--surface-2` + `--text-1` (inside the glass sidebar the hover is a 6%
  `--text-1` wash instead, since `--surface-2` on glass reads as a hole); focus-visible 2px
  `--focus` ring at 2px offset; press sits down 1px (law 8); disabled `aria-disabled="true"` at
  .45, not focusable by pointer. Reduced motion drops the transitions and the press.
- **Deprecated:** `.orgchip`, the static org block, is deprecated in 1.3.0 for `.switcher` and is
  removed in 2.0. It stays in `components.css` until then so existing copies keep rendering.

## Console shell: `.cshell`, `.cside`, `.switcher`, `.capsule`, `.tbar`, `.drawer`

The desktop console frame (1.3.0): a floating glass sidebar beside a main column with a top bar.
Composable parts; the React copies (`npx verseva add console-shell ...`) render exactly this DOM.
Under 900px the sidebar hides and `.navshell` stays the phone nav.

**Anatomy**

| Region | Classes | Holds |
|---|---|---|
| Shell | `.cshell` (grid), `.skip`, `.cmain`, `main.cbody#main` | Skip link first in the DOM, the tenant dock when there is one (`nav.cdock`, see Tenant dock), the sidebar, the main column, one `.railtip` |
| Sidebar | `.cside` | Glass at `--r-lg`, inset `--s-3`, sticky under `--sticky-top`, 252px; head, `.cside-nav`, `.cside-ft`. Only `.cside-nav` scrolls, so head and foot stay put on short screens |
| Head | `.switcher` (`.word` for a wordmark), `.otile` (`.init` for initials), `.oword`, `.oname` + `small` | Org logo or initials, org name, your role, chevron; menu `.menu-list.full`: orgs as `menuitemradio` with role hints and a tick, then Organization settings, Members and roles, Billing, Invite people, New organization |
| Nav | `.cside-nav` > `.sgroup` > `.snav` | Grouped rows, see Console navigation |
| Foot | `.collapse-row`, `.capsule` (`.acct` + `.ibtn`), `.platform` (`.pmark`, `.v`) | Collapse row (`[`), account capsule (avatar, name, email; menu `.menu-list.up.full`: Profile, Appearance, Sign out) with the settings gear, platform mark + version (opens What's new) |
| Top bar | `.tbar` (`.tbar[data-scrolled]` lifts border/shadow on scroll), `.crumbs`, `.searchbox`, `.tbar-end`, `.ibtn` + `.num` / `.dot` | Breadcrumb, search with the K chord, notifications bell with a count, guides button with an unread dot; menu: What's new (`.mhint` with `.ver` + `.newdot`), Guides, Keyboard shortcuts, Documentation, Contact support |
| Notifications | `.menu-list.panel`, `.panel-hd`, `ul.notifs` > `.notif`, `.panel-empty`, `.panel-ft` | A non-modal dialog under the bell: title + Mark all read, rows (`.unread` + `.udot`), View all |
| What's new | `.scrim` + `.drawer`, `.drawer-hd` (`h4`, `.vchip`, close `.ibtn`), `.drawer-bd` > `section.rel` (`.rel.seen`), `.relhead` (`h5`, `time`), `ul.chgs` > `.chg` | Right sheet, 400px: releases newest first, each change tagged New (`.badge.bloom`), Improved (`.badge.neutral`) or Fixed (`.badge.ok`) |
| Rail | `.cside[data-collapsed]`, `.railtip` | 72px icon rail: org tile, row icons, collapse icon, avatar, gear, mark; labels in one fixed `.railtip`, 220px wide and three lines at most |

**Material and contrast**

- `.cside` restates `.glass`'s material (`--surface-body` over `--glass-fill-3`, `--glass-border`,
  `--glass-shadow` + `--glass-glow` + `--glass-inset`) at `--r-lg`; it does not compose `.glass`,
  whose descendant recolors and `--r-md` radius would fight the nav. No blur, and no `transform`,
  `filter` or `backdrop-filter` on `.cside` or any ancestor of the rail tip: each would become the
  containing block of the fixed `.railtip` and clip it.
- **No `--text-3` directly on glass.** The catch-light drops dark `--text-3` to about 4.1:1.
  `--text-3` sits only on opaque fills (the switcher role, the account email, kbd chips, the
  notifications panel, the drawer); bare-glass text is `--text-2` at least (rows, group labels,
  collapse row, version).
- **Lifts:** the org role and the account email lift to `--text-2` on the hover and open wash (6%
  `--text-1` over `--surface-2`, where `--text-3` falls below 4:1); unread notification meta lifts
  to `--text-2` on the 5% accent wash; the urgent count's bloom sits on an opaque `--surface-2`.
- **Measured (1.3.0, Chrome, computed styles, composited at the glyph box; lowest across the base
  and the four presets):**

| Text | Dark | Light |
|---|---|---|
| Nav row, group label | 6.66 | 5.76 |
| Active row (bloom) | 5.08 | 11.58 |
| Count / urgent count | 6.98 / 4.61 | 5.24 / 10.23 |
| Org name / role / role (menu open) | 16.25 / 4.52 / 6.01 | 16.90 / 4.51 / 4.63 |
| Collapse label / kbd | 7.54 / 4.52 | 5.72 / 4.51 |
| Account name / email / email (menu open) | 16.25 / 4.52 / 6.01 | 16.90 / 4.51 / 4.63 |
| Platform version | 7.55 | 5.72 |
| Breadcrumb link / current | 7.66 / 17.84 | 5.37 / 17.35 |
| Notification meta, unread / read | 6.80 / 4.74 | 5.40 / 5.05 |
| Release date / seen change / New badge | 4.74 / 7.32 / 4.76 | 5.05 / 5.86 / 11.24 |

**Sizes and stacking:** sidebar 252, rail 72, top bar 60, icon button 32 (44 on a coarse pointer,
where nav rows, the collapse row, the account button and the platform stamp also reach 44),
notifications panel 340, drawer 400, search 360. Layers ride the canonical `--z-*` scale
(`docs/tokens.md` §5): `.tbar` `--z-chrome` (20), `.cside` and `.cdock` `--z-rail` (30),
`.menu-list` `--z-popover` (50), `.railtip` `--z-tooltip` (60), `.scrim` `--z-scrim` (70),
`.drawer` and `.cmdk-ovl` `--z-overlay` (80), `.toastwrap` `--z-toast` (90), focused `.skip`
`--z-skip` (100). `ConsoleNav` wraps groups inside one `<nav>` landmark using `<div role="group">`.

**States**

| Part | Hover | Focus-visible | Press | Disabled | Other |
|---|---|---|---|---|---|
| Switcher, account | 6% `--text-1` wash on `--surface-2`; `aria-expanded="true"` holds it | 2px `--focus` at 2px | sits down 1px | switcher `:disabled` at .45 | role and email lift to `--text-2` while washed |
| Nav row | 6% `--text-1` wash on glass; the active row keeps its bloom | 2px ring | sits down 1px | `aria-disabled="true"` at .45 | active bloom; urgent count `.cnt.hot` |
| Collapse row | wash + `--text-1` | 2px ring | sits down 1px | none | in the rail the icon flips, instantly |
| Icon button | `--surface-2` + `--text-1` (in the capsule: wash on `--surface-2`) | 2px ring | scale .94 | `:disabled` or `aria-disabled` at .45 | `.num` count (99+ cap, `aria-hidden`; the label carries it), `.dot` unread |
| Platform stamp | `--text-1` | 2px ring | sits down 1px | none | opens What's new |
| Notification row | `--surface-2` (rows that act are buttons or links) | inset ring | none | none | unread: 5% accent wash + dot + visually hidden "Unread"; loading: three `.skel` rows; empty: `.panel-empty` "No notifications"; error: the app's message in `.panel-empty` with an optional Try again |
| Mark all read | `--text-1` | 2px ring | none | disabled at 0 unread | |
| What's new | close as icon button | close takes focus | | | releases newer than the last one seen render bright, older ones `.rel.seen` (neutral badges, `--text-2` text); loading: `.skel` rows; empty: `.empty` "No release notes"; error: the app's message in `.empty` with an optional Try again |
| Rail | as expanded | as expanded | as expanded | as expanded | collapse is a snap (252 to 72, no width animation); names visually hidden, never `display:none` |

Reduced motion drops every transition, every press transform, the scrim fade and the sheet slide.

**Accessibility**

| Part | Roles and names | Keyboard and focus | Rail |
|---|---|---|---|
| Shell | `.cside` `role="region"` + `aria-label="Sidebar"`; `main#main` `tabindex="-1"`; skip link first | Order: skip link, tenant dock tiles (when a dock is present), switcher, nav rows, collapse row, account, settings, platform, breadcrumb, search, bell, guides, page | Every name kept |
| Collapse row | `aria-label` "Collapse sidebar" / "Expand sidebar"; `aria-controls` the sidebar; `aria-keyshortcuts="["`; kbd `aria-hidden` | Enter, Space or `[` toggles; focus stays on the row | Tip "Expand sidebar"; icon flips instantly |
| Nav rows | `nav aria-label={group}` per group; active `aria-current="page"`; name = label + count | Tab through links; accordion heads (expanded only) keep `aria-expanded` / `aria-controls` | Label and plain counts visually hidden; urgent count a dot, its number still in the name; tip shows label and count on hover and on focus |
| Org switcher | Trigger `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`; list `role="menu"` `aria-label="Organizations"`; orgs `menuitemradio` + `aria-checked`; actions `menuitem` | Enter, Space or ArrowDown opens on the checked org; arrows, Home, End move; Enter picks and closes; Escape closes and returns focus to the trigger; Tab and an outside pointer close | Tile only, name visually hidden; tip = org name; menu 260px |
| Account capsule | `.acct` `aria-haspopup="menu"`, name = name + email; list `aria-label="Account"`; gear `aria-label="Settings"` | As the org switcher; the gear is its own tab stop | Stacked; tips = user name and "Settings"; menu opens upward, 220px |
| Platform stamp | `button`, `aria-label` "{label} v{version}, What's new"; mark `aria-hidden` | Enter opens the drawer; focus returns here on close | Version visually hidden; tip "{label} v{version}" |
| Top bar | `header`; breadcrumb `nav aria-label="Breadcrumb"`, current `aria-current="page"`; search `aria-label` + `aria-keyshortcuts` | Meta+K or Ctrl+K focuses and selects search | none |
| Notifications | Bell `aria-label` "Notifications, N unread", `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`; panel `role="dialog"` `aria-labelledby` its `h4`; rows in a `ul`; unread rows carry a visually hidden "Unread" | Opening focuses Mark all read when enabled, else the first row, else the panel; Escape closes and returns focus to the bell; tabbing out or an outside pointer closes | Count and dot `aria-hidden`; state never by color alone (wash + dot + word) |
| Guides | `aria-label` "Guides" or "Guides, What's new unread"; `role="menu"` `aria-label="Guides"`; What's new carries a visually hidden "Unread" | As a menu; picking What's new closes the menu, refocuses the guides button, then opens the drawer | Dot `aria-hidden` |
| What's new drawer | `role="dialog"` `aria-modal="true"` `aria-labelledby` its `h4`; close `aria-label="Close"`; each release a `section` named by its version; dates in `<time datetime>` | Opening focuses Close; the body `.drawer-bd` is a named region with `tabindex="0"` ("Release notes"), so Tab reaches it and arrows scroll it; Tab and Shift+Tab stay inside; Meta+K, Ctrl+K and `[` do nothing while it is open; Escape, Close or a scrim click closes; focus returns to what opened it | Scrim fades in `--dur-1`, sheet slides 16px in `--dur-2`; both off under reduced motion |
| Rail tip | `aria-hidden="true"` (the names live in the controls) | Shows on hover and on keyboard focus; Escape hides it; it stays while the pointer is on it; hides on blur, scroll and expand. Tenant dock tiles show it too, with the sidebar expanded or collapsed | No animation |

Titles inside these parts use `.hd-title` (`headingLevel?: 2 | 3 | 4` in React, default `h4` in
shell chrome and `h5` for release versions so document outlines stay monotonic). Every decorative
`svg` carries `aria-hidden="true"`.

**Rules: storage, unread, shortcuts**

- **Last seen:** `localStorage['verseva.whatsnew.seen']` holds the version last opened (as passed,
  e.g. `0.3.0`); an app may rename the key.
- **Unread:** while the last-seen version is missing, invalid or older than the platform version
  by SemVer. Never unread when the platform version is invalid.
- **Marked seen:** opening What's new, from the guides menu or the platform stamp, writes the
  platform version at once; the dot, the menu dot and the "unread" words go in the same render.
- **Bright and seen releases:** last-seen is read when the drawer opens. Newer releases render
  bright, older ones `.rel.seen`; on a first visit only the newest is bright.
- **Releases shown:** only versions at or below the platform version, newest first (notes staged
  ahead of a deploy never show).
- **Collapse:** `localStorage['verseva.shell.collapsed']` is `'1'` (rail) or `'0'`; absent means the
  app's default.
- **`[` toggles the rail.** Ignored while typing (inputs other than checkbox, radio and button
  types, `textarea`, `select`, contenteditable, `role` textbox, searchbox, combobox or
  spinbutton), with Meta, Ctrl or Alt held, on key repeat, during IME composition, or when the
  event is already handled.
- **Meta+K / Ctrl+K** focuses and selects search, also while typing elsewhere. The kbd chip reads
  `⌘K` on Apple platforms and `Ctrl K` elsewhere.
- **Storage failure** (private mode, blocked storage, server render) never throws; every read
  falls back to the default.
- The accordion's `verseva.nav.shut` key is unchanged.
- **Counts:** the badge floors first, so `0.5` shows no badge and `99.5` shows `99`; above 99 it
  reads `99+`.
- **Dates:** an impossible ISO date such as `2026-02-30` renders as given, never rolled into the
  next month.
- **Version:** What's new needs a valid SemVer platform version; an invalid one shows no releases
  and never the unread dot.
- **Placement:** render What's new as a sibling of the shell, never inside a transformed or
  filtered ancestor, which would trap the fixed drawer.
- **Long feeds:** pass the latest page of notifications (about 50) and use View all for the rest;
  the panel and the drawer render every item they are given.
- **Strings:** every built-in label is a `labels` prop with English defaults; the collapse row's
  name and rail tip follow `collapseLabel`.
- **Platform mark:** one `currentColor` SVG, or a pair `.on-dark` and `.on-light` (raster marks)
  swapped by `[data-theme="light"]`.
- **Scope:** release internals (`.rel`, `.relhead`, `.chgs`, `.chg`) apply inside `.drawer` only,
  and `.who` inside `.acct` only; the part roots (`.cshell`, `.cside`, `.switcher`, `.capsule`,
  `.platform`, `.tbar`, `.drawer`, `.scrim` and the rest) are global class names.
- **Direction:** the shell is left-to-right in 1.3.0; right-to-left layout is a stage 2 item.

## Tenant dock: `.cdock` (1.9)

A level-one switcher for products with two levels of tenancy, for example a group that owns
several companies: the dock switches the group, the org switcher in the sidebar head switches the
company. Amended in 3.3.0 to the **Floating Morph-Capsule** rail: a sticky `44px` resting slot at
the leading edge of `.cshell` holding two content-hugging floating Z2 (`30px` blur) Spatial Glass
capsules (top capsule for `top` + divider + `main` tenants, detached `44px` bottom capsule for
`bottom` utility tenants and optional `Pin`), with a strictly concentric `34x34px` (`r=11px`) solid
inverted active squircle, borderless high-contrast inactive codes, and a zero-layout-shift `212px`
hover/`:focus-within` Glass Bloom revealing full tenant names and optional live counts.

**The rule.** The dock exists if and only if the signed-in user can switch between two or more
top-level tenants. With none or one there is no dock and no reserved column: the shell is the
1.8.0 shell, down to the ids React generates in its server markup. `dockTenants()`
(`react/console-state.ts`, pure) is that rule: the first occurrence of each id, in order, an
entry with an empty id dropped, and an empty list below `DOCK_MIN` (2). `TenantDock` renders
`null` on an empty list, and `ConsoleShell` renders it only when the list is not empty.

**Access control.** Showing or hiding the dock is presentation, never access control. The host
decides which tenants a user may see and enforces every switch and every request server-side; the
list passed in is the output of that check, not a substitute for it. Never pass a tenant the user
may not enter and hide it with CSS or `className`: the list is sent to the browser. Treat the id
passed to `onSwitch` as untrusted and re-check membership on the server at the moment of the
switch.

**What a tenant is belongs to the host.** A tile is any top-level place the user can stand in: a
group that owns several companies, a company that belongs to no group, a personal space, an
operator console. The part does not care and has no `kind`; a tile reads differently through its
`logo` and its `name` (the tip and the accessible name).

**Ids and names.** List a tenant only after the user has accepted membership. Use opaque,
server-issued ids that cannot collide across kinds: the dock keeps the first of two entries that
share an id. Clean names server-side: lookalike characters and bidirectional control characters
can make one tile pass for another.

**Sections.** A tenant may carry `section`: `'top'`, `'main'` (the default) or `'bottom'`. It is
placement, not a kind. Top tiles come first, then a divider when main tiles follow, then the main
tiles, all in the top floating capsule's scroll list (`ul.cdock-list`); bottom tiles and the
optional `Pin` toggle sit in a detached bottom capsule (`ul.cdock-end`) aligned flush with `.cside`'s
bottom edge, leaving open Z0 canvas breathing between capsules. Each section keeps the order the
host passed. The rule above counts every section together: one tile, in any section, is no dock.

**Logos.** `logo` renders as given. A logo a tenant uploaded is untrusted input: render it as an
`<img>` from your own host or an allow-listed one, sanitize or rasterize SVG uploads server-side,
and never pass tenant markup through `dangerouslySetInnerHTML`.

**Markup**

```html
<div class="cshell">
  <a class="skip" href="#main">Skip to content</a>
  <nav class="cdock" aria-label="Groups">
    <ul class="cdock-list" role="list">
      <li><button type="button" class="cdock-tile" aria-label="Halden Group" aria-current="true" data-tip="Halden Group"><span class="otile" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true">...</svg></span><span class="cdock-name" aria-hidden="true">Halden Group</span><span class="cdock-cnt" aria-hidden="true">14</span></button></li>
      <li><button type="button" class="cdock-tile" aria-label="Meridian Holdings" data-tip="Meridian Holdings"><span class="otile init" aria-hidden="true">MH</span><span class="cdock-name" aria-hidden="true">Meridian Holdings</span></button></li>
    </ul>
  </nav>
  <div class="cside">...</div>
  <div class="cmain">...</div>
  <div class="railtip" aria-hidden="true" hidden></div>
</div>
```

A tenant's name lands in `aria-label`, `data-tip` and the initials text: escape it for each
context, or use a template engine that escapes by default. React does this for you. The inline
SVG above is a mark the host itself ships; a tenant's own logo goes in as an `<img>` (see Logos).

With sections and optional `pinnable` mode, the divider is an empty `li.cdock-sep` and the bottom
tiles plus pin toggle sit in the detached foot capsule (`ul.cdock-end`):

```html
<nav class="cdock" aria-label="Groups">
  <ul class="cdock-list" role="list">
    <li><button type="button" class="cdock-tile" aria-label="My brain" data-tip="My brain"><span class="otile init" aria-hidden="true">MB</span><span class="cdock-name" aria-hidden="true">My brain</span></button></li>
    <li class="cdock-sep" aria-hidden="true"></li>
    <li><button type="button" class="cdock-tile" aria-label="Halden Group" aria-current="true" data-tip="Halden Group"><span class="otile init" aria-hidden="true">HG</span><span class="cdock-name" aria-hidden="true">Halden Group</span><span class="cdock-cnt" aria-hidden="true">14</span></button></li>
  </ul>
  <ul class="cdock-end" role="list">
    <li><button type="button" class="cdock-tile" aria-label="Operator console" data-tip="Operator console"><span class="otile init" aria-hidden="true">OC</span><span class="cdock-name" aria-hidden="true">Operator console</span></button></li>
    <li class="cdock-pin-item"><button type="button" class="cdock-pin" aria-pressed="false" aria-label="Pin dock"><svg aria-hidden="true">...</svg><span class="cdock-pin-label" aria-hidden="true">Pin dock</span></button></li>
  </ul>
</nav>
```

`nav.cdock` is a direct child of `.cshell`, between `.skip` and `.cside`, with no wrapper. Its
presence is the only switch: `.cshell:has(>.cdock)` adds the sticky `44px` resting track (expanding
to `212px` when `data-pinned="true"`) and softens `.cside .switcher .otile` to a neutral frosted
plate (`--glass-well-nested` + `--hairline` + `--text-1`) so `.cdock`'s solid inverted emblem
remains the single active tenant anchor without twin-square collision.

| | Sidebar expanded | Sidebar collapsed |
|---|---|---|
| Dock absent (0 or 1 tenant) | 1.8.0, unchanged | 1.8.0, unchanged |
| Dock present (resting, 2+ tenants) | dock 44 (212 overlay bloom) + sidebar 252 | dock 44 (212 overlay bloom) + rail 72 |
| Dock present (`data-pinned="true"`) | dock 212 pinned + sidebar 252 | dock 212 pinned + rail 72 |

Collapse (`[` and the collapse row) changes only the sidebar. The dock ignores `data-collapsed`.

**React**

- `ConsoleShell` takes one optional prop, `dock?: TenantDockProps`, and places the dock itself.
  `npx verseva add tenant-dock` (it also comes with `console-shell`).
- Upgrading a project created before 1.9.0: re-add `console-state` and `console-shell` with it
  (`npx verseva add console-state console-shell tenant-dock --force`). `add` keeps files you
  already have, and the dock needs the 1.9.0 versions of both. `--force` rewrites those files and
  `cx`, so re-apply your local edits afterwards.
- `TenantDockProps`: `tenants` (`{ id, name, logo?, section?, count? }[]`, `section` one of `'top'`,
  `'main'`, `'bottom'`, optional tabular `count` shown when bloomed), `currentId` (`string | null`),
  `onSwitch(id)`, `labels?` (`{ nav?, pin?, unpin? }`, defaults `"Groups"`, `"Pin dock"`, `"Unpin dock"`
  in `TENANT_DOCK_LABELS`), `pinnable?` (renders `.cdock-pin` inside `.cdock-end`), `pinned?`,
  `defaultPinned?`, `onPinnedChange?(pinned)`, `className?`.
- Controlled and stateless for tenant selection. A click on another tile calls `onSwitch(id)` once
  and nothing else; a click on the current tile does nothing. The host switches, routes, persists
  and picks which company is current afterwards. `OrgSwitcher` is unchanged: after a switch the
  host passes it the new tenant's companies.
- A `currentId` that matches no tenant marks no tile. There is no fallback to the first.
- An unknown list renders as absent. There is no loading, disabled or busy state.
- When the active tile is outside the scroll box, on mount or when `currentId` changes, the list
  scrolls it into view. Only the list moves: the page and every other scroll container stay
  where they are.
- `onSwitch` is a function, so a server component wraps the shell in a client component to pass
  `dock`, as it already does for `onCollapsedChange`. `dockTenants` is pure, so server code can
  call it to decide early.

**Sizes & Floating Morph-Capsule Geometry (3.3)**

| Part | Value |
|---|---|
| Resting slot `.cdock` | Sticky `44px` wide slot under `--sticky-top` and viewport tall, aligned flush with `.cside`'s top and bottom edges; holds two content-hugging Z2 (`30px` blur, `--glass-z2-fill`, `--glass-z2-blur`, `--glass-z2-border`, `--glass-z2-shadow`) floating capsules with open Z0 canvas breathing between them |
| Capsule geometry | Outer `border-radius: 16px`, `1px` border + `4px` padding (`--s-1`) = exact `5px` inset; blooms to `212px` floating Z2 overlay (`z-index > .cside`) on hover or `:focus-within` with `0px` layout shift on `.cside` and `.cmain` |
| Top capsule `.cdock-list` | Content-hugging scroll list (`overflow-y: auto`, `overscroll-behavior: contain`, hidden scrollbar) holding `top` tiles, `.cdock-sep` hairline divider, and `main` tiles; aligned flush with `.cside`'s top edge |
| Divider `.cdock-sep` | `1px` `--hairline` rule between `top` and `main` tiles inside the top capsule. Decoration: it separates two groups and bounds no control |
| Bottom capsule `.cdock-end` | Detached `44px` floating capsule pinned to the foot for `bottom` utility tiles and the optional `.cdock-pin` toggle (`aria-pressed`), aligned flush with `.cside`'s bottom edge |
| Tile `.cdock-tile` & `.otile` | Strictly concentric `34px x 34px` emblem hit box (`border-radius: 11px`, computed as `16px outer - 1px border - 4px padding = 11px`; zero overhang, zero exterior rim dot) that stays motionless at its exact resting `(x, y)` coordinates during bloom |
| Active emblem | Solid inverted squircle on `.cdock-tile[aria-current="true"]`: `background: var(--text-1)` with `color: var(--bg)` (`#0C0D0F` / `#F6F7F8` in Light; `#F5F6F7` / `#070809` in Dark) |
| Inactive emblem | Borderless high-contrast initials or mark (`>= 7:1` contrast in both Light and Dark glass, full strength with no opacity dimming) |
| Bloom label `.cdock-name` & count `.cdock-cnt` | Inline `aria-hidden="true"` full tenant name and optional tabular count hidden at `44px` rest and revealed smoothly as the capsule blooms to `212px` |

**States**

| State | Treatment |
|---|---|
| Inactive | Borderless high-contrast mark/initials at full strength. No opacity dimming |
| Active | Concentric `34x34px` (`r=11px`) solid inverted squircle with `aria-current="true"`. Never color alone |
| Hover / `:focus-within` | Zero-layout-shift Z2 frosted overlay bloom (`44px -> 212px`) revealing `.cdock-name`, `.cdock-cnt`, and optional `.cdock-pin`; every `34x34` emblem holds exact resting `(x, y)` |
| Pinned (`data-pinned="true"`) | Locks both capsules open at `212px` and expands the sticky grid track so `.cside` shifts cleanly beside the rail |
| Focus-visible | `2px` `--focus` inset outline (`-2px` offset) plus high-contrast double halo (`--bg` inset + `--focus` outer) on inverted active tiles |
| Press | Emblem compresses via `--tactile-icon-scale` (`0.92`) |

**Fallbacks & Hard Floors (3.3)**

| Condition | Mandated Fallback Behavior |
|---|---|
| `prefers-reduced-motion: reduce` / `[data-reduced-motion="true"]` | Bloom switches width and opacity instantaneously (`transition: none`, `0ms`), zero spring overshoot, zero press scale. |
| `prefers-reduced-transparency: reduce` / `[data-reduced-transparency="true"]` | Capsules swap to opaque `var(--glass-z2-solid)`, `backdrop-filter: none`, `border-color: var(--hairline-strong)`, `box-shadow: var(--e-2)`. |
| `viewport < 900px` | `.cdock` and `.cside` hide cleanly (`display: none`); host top bar renders mobile org switcher opening a Z2 frosted sheet with `>= 44px` tap targets. |
| `forced-colors: active` | `1px` structural capsule border (`CanvasText`) and `2px` focus outline remain visible; active tile relies on inversion plus `aria-current="true"`. |
| Single-tenant host (`< 2` tenants) | `.cdock` omits completely from DOM; `.cshell` renders the 2-track sidebar + main layout unchanged. |

**Tip.** In legacy non-bloom markup or collapsed contexts where `.railtip` is active, a tile's
`data-tip` shows beside it on hover and on keyboard focus and hides on Escape, on blur, when the
dock list scrolls, and when the sidebar expands. In raw HTML the tip is an enhancement: `aria-label`
carries the name without script. The tip shows at most three lines inside its 220px cap, and a name
with no spaces breaks to fit; the rest of a longer name is cut, so cap the length of names
server-side. In forced colours the tip draws a 1px edge in the text colour.

**Accessibility**

| Part | Roles and names | Keyboard and focus |
|---|---|---|
| Dock | `nav` landmark named by `labels.nav` (default "Groups"); `ul role="list"` | After the skip link, before the org switcher |
| Tile | `button` named by `aria-label` (the tenant's name); the active tile `aria-current="true"` | Each tile is a Tab stop; `:focus-within` triggers the `212px` bloom; Enter or Space activates. Tiles are keyed by id, so focus survives the host's re-render |
| Mark, name, count | `.otile`, `.cdock-name`, and `.cdock-cnt` carry `aria-hidden="true"` so `aria-label` remains the single clean accessible name | none |
| Divider | `li.cdock-sep` `aria-hidden="true"`, no role: `role="separator"` is not an allowed child of a list (axe `aria-required-children`). The groups are visual; each tile's name carries its meaning | none |
| Bottom capsule & Pin | Second `ul.cdock-end role="list"` in the same `nav`; `.cdock-pin` carries `aria-pressed` and `aria-label` (`Pin dock` / `Unpin dock`) | Last Tab stops in the dock, after `.cdock-list`: Tab order runs top to bottom as drawn |

Contrast (base and the four presets, both modes): borderless inactive initials on Z2 glass and the
solid inverted active squircle (`#0C0D0F` / `#FFFFFF` Light, `#F5F6F7` / `#070809` Dark) hold
`>= 7:1` contrast across themes. The host owns the contrast of a raster logo.

**Known limits**

- **Under 900px the host may supply its own switching.** The dock is hidden with the sidebar. A
  host that offers switching in its top bar or phone nav at those widths is within the contract.
  A package phone path for both levels is a wanted follow-up.
- Hosts should resolve memberships before first paint: a dock that appears later shifts the
  layout by one column.
- Every tile is a Tab stop; there is no arrow-key roving.

## Live activity: `.lact`, `.lact-panel` (1.6.0)

A capsule for long jobs (deploys, agent runs, imports) in the top bar's `.tbar-end`, before the
notifications bell, with a panel listing every job. The React copy (`npx verseva add live-activity`)
renders exactly this DOM; its rules live in `activity-state` (pure, tested).

**Data:** products push `{ id, name, steps?, progress, done?, error? }[]`; `progress` is 0..1, and
`null` or missing means not known yet (the loading state). `error` is a message or `true`.

**Anatomy**

| Part | Classes | Holds |
|---|---|---|
| Wrapper | `.menu.end.lact-wrap` | Hidden while there are no jobs and the panel is shut |
| Capsule | `button.lact[data-state]`, `.lact-ring` (`.lact-track`, `.lact-arc`, `.lact-ti`), `.lact-tx` (`.lact-name`, `.lact-pc`), `.lact-more` | Glass pill, 34px: the lead job's ring, name and percent; `+n` running |
| Panel | `.menu-list.panel.lact-panel`, `.panel-hd` (`h4`, Clear done), `ul.lact-list` > `li.lact-item[data-state]` | Non-modal dialog, 360px; one row per job |
| Row | `.lact-top` (state icon, `b` name, `.lact-pc`), `.lact-bar` > `i`, `.lact-step` or `.lact-err`, `.lact-acts` | Name and percent, bar, current step or the failure line, Cancel (running) or Retry (error) |
| Empty | `.lact-panel .panel-empty` | "No activity" when the last job goes while the panel is open |

`data-state` is `pending`, `running`, `done` or `error` (`empty` on the capsule with no lead).

**Rules**

- **Lead:** the running job closest to done; a job with known progress beats a pending one; ties
  keep list order. With nothing running, the first failed job leads, then the first done job.
- **`+n`** counts running jobs other than the lead. Done and failed jobs never count.
- **Percent** is floored, so a running job never reads 100% before it is done.
- **Done leaves** the capsule 6 seconds after it finishes (`leaveDelay`), never while the panel is
  open; closing the panel restarts the delay, so nothing vanishes the instant it shuts. `onDone`
  fires once per job: write a notification there so the result can be found later. **Remove a done
  job only after `onLeave`**; a removal is never read as a cancel unless Cancel was pressed for it.
- **First render is silent:** the list a capsule mounts with is its baseline, so a remount
  announces nothing and fires no `onDone` (no duplicate notifications).
- **Ids are unique.** A duplicate id keeps the last job pushed (one row, one count) and logs a
  warning outside production.
- **Errors never auto-leave.** The row shows the failure line and Retry.
- **Rows update in place** (keyed by `id`): the bar scales, the step and percent change, nothing
  re-mounts.

**Material, color and contrast**

- The capsule restates the glass material (`--surface-body` over `--glass-fill-3`, `--glass-border`,
  `--glass-inset`, `--e-1`) at `--r-pill`. The panel is the notifications panel's `--surface`, rows on
  `--surface-2`.
- **No accent** (law 3 budget). Ring and bar draw `--text-1` while running, `--success` when done,
  `--danger` on error, on a `--data-0` track. Done and error also tint the capsule border and show a
  check or cross: state is never color alone.
- Capsule name `--text-1`, percent `--text-2`, both over the worst-case catch-light; row text
  `--text-1`, step, failure line and `+n` `--text-2`. No `--text-3` text anywhere in the part.
  `test/live-activity-css.test.mjs` measures every pair, both modes, base and the four presets.

**States**

| Part | Hover | Focus-visible | Press | Disabled | Loading | Done | Error | Empty |
|---|---|---|---|---|---|---|---|---|
| Capsule | `--hairline-strong` border; `aria-expanded="true"` holds it | 2px `--focus` at 2px | scale .97 | `:disabled` or `aria-disabled` at .45 | quarter arc turns, "Starting" | `--success` ring, border and check, "Done" | `--danger` ring, border and cross, "Failed" | hidden |
| Row | buttons as `.btn` | buttons as `.btn` | as `.btn` | as `.btn` | a 30% sliver slides, no `aria-valuenow` | full `--success` bar, check, "Done" | full `--danger` bar, cross, failure line, Retry | `.panel-empty` |

**Phone:** under 900px the panel is a bottom sheet (fixed to the bottom, top corners `--r-lg`, a grab
bar, safe-area padding, up to 70dvh) and the capsule caps at 180px; under 600px the job name is
visually hidden (the capsule's name still carries it). On a coarse pointer the capsule is 44px tall.

**Motion:** the arc eases its `stroke-dashoffset` (`--dur-3`), the bar scales on `transform`, the
check pops on `--ease-back`; no width animation. Reduced motion drops every transition, the press
and both loading animations.

**Accessibility**

| Part | Roles and names | Keyboard and focus |
|---|---|---|
| Capsule | `button`, `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`; name "Live activity: {job}, {n}%, {m} more running, {k} failed"; the visible text, ring and `+n` are `aria-hidden` | Enter or Space opens the panel |
| Panel | `role="dialog"` `aria-labelledby` its `h4`; each bar `role="progressbar"` named by its job with `aria-valuenow` (none while pending) | Opening focuses Clear done when enabled, else the first Cancel or Retry, else the panel; Escape closes and returns focus to the capsule (or the next top bar control when the capsule has gone); tabbing out or an outside pointer closes; after Cancel or Retry focus stays in the panel |
| Live regions | a polite `role="status"` and a `role="alert"`, both visually hidden, outside the wrapper so they outlive the capsule | Status: "{job} started", "{job} done", "{job} cancelled" (a running job removed after its Cancel) and "{job} 25%", 50%, 75% only; alert: "{job} failed: {message}". Any other removal is silent. Each message replaces the region's content node, so a repeat of the same words is read again |

Every built-in string is a `labels` prop with English defaults (`ACTIVITY_LABELS`).

## Command bar: `.cmdk` · three-column top bar (1.6.0)

Meta+K or Ctrl+K opens one bar for actions, go-to, recent items and questions. The React copy
(`npx verseva add command-bar`) renders exactly this DOM; `command-state` holds the rules.

**Contract:** `commands: { group, label, icon?, hint?, keywords?, disabled?, run }[]`, optional
`onAsk(question, { signal }) => AsyncIterable<string> | { text, widget? }` (or a promise of
either; a `widget` property on the iterable shows once the stream ends), optional
`onPin({ question, text, widget })`. `open`, `onOpenChange` or `defaultOpen`;
`shortcut` (default true); every word a `labels` prop.

**Anatomy**

| Region | Classes | Holds |
|---|---|---|
| Trigger | `button.searchbox.cmdk-trigger` | Search icon, label, K chord; sits in the top bar's search slot |
| Overlay | `.cmdk-ovl` > `.cmdk` | Scrim and a 620px glass panel at `--r-lg`, 12vh from the top |
| Field | `.cmdk-field`, `.cmdk-input`, `.cmdk-mode`, `.cmdk-kbd`, `.cmdk-close` | Combobox input, "Ask" chip while the Ask row shows, esc chip; on phone a 44px Close (`aria-label="Close"`) replaces the esc chip |
| Results | `ul.cmdk-list` > `.cmdk-group` + `ul[role=group]` > `.cmdk-opt` (`.ask`), `.cmdk-label`, `.cmdk-hint`; `.cmdk-empty` | Ask row first in its own group, then groups in the order they first appear |
| Answer | `.cmdk-ans` > `.cmdk-q`, `.cmdk-load` (`.skel` x3), `.cmdk-a` + `.cmdk-caret`, `.cmdk-err`, `.cmdk-widget`, `.cmdk-acts` | Question, loading lines, streamed text, error with Retry, widget preview, Pin to Home and Ask another |
| Footer | `.cmdk-ft` | Key hints; `aria-hidden`, gone on phone |

**Rules**

- **Filtering:** every word of the query must appear in the label, group or keywords; case,
  accents and curly apostrophes fold. Commands keep their order inside a group.
- **Ask row:** shows for a trailing `?`, a leading question word (what, how, why, when, where,
  which, who, is, are, do, does, did, can, could, should, will, would and kin), Tab, or no
  matches. Never without `onAsk` and never on an empty query. Without `onAsk`, no matches is the
  no-results state ("No results").
- **Selection** wraps at both ends and skips disabled options.
- **Running a command** closes the bar, returns focus, then calls `run`.
- **Answers:** an async iterable streams chunk by chunk; `{ text, widget? }` shows at once.
  Typing during an answer drops it and returns to the list (late chunks are ignored and the
  signal aborts). A throw or rejection is the error state.
- **Accent budget:** the Ask row's icon is the list view's one accent; in an answer it is the
  Pin to Home primary. The Ask chip is neutral.
- **No `--text-3` on the panel:** group labels, hints, placeholder, question, empty state, kbd
  chips and footer are `--text-2`.

**States**

| Part | Hover | Focus-visible | Press | Disabled | Other |
|---|---|---|---|---|---|
| Trigger | `--hairline-strong` border | 2px `--focus` at 2px | sits down 1px | `:disabled` at .45 | |
| Option | 6% `--text-1` wash | the active option takes a 2px inset `--focus` ring while the field has focus | sits down 1px | `aria-disabled="true"` at .45, no wash, never selected | active: `aria-selected="true"` on `--surface-2` |
| Answer | | | | | loading: three `.skel` lines + "Thinking" (read); streaming: `aria-busy="true"` + caret; error: `.cmdk-err` `role="alert"`, `--danger` icon, the words, Retry |
| List | | | | | empty: `.cmdk-empty` "No results" in `--text-2` |

Reduced motion: motion is opt-in under `prefers-reduced-motion:no-preference` (panel rise,
scrim fade, option and trigger transitions, caret blink); otherwise the bar appears in place and
the caret holds still. Phone (below 600px): a full-height sheet with no radius and no footer; Close in the field row closes it.
Options are at least 44px tall. `.cmdk-ovl` stacks at 19, above the drawer (17) and the skip
link (18).

**Accessibility**

| Part | Roles and names | Keyboard and focus |
|---|---|---|
| Trigger | `button`, name = its label, `aria-haspopup="dialog"`, `aria-keyshortcuts` | Click or Meta+K / Ctrl+K opens; the chord also closes, also while typing elsewhere, and stands down while another `aria-modal` dialog is open |
| Panel | `role="dialog"` `aria-modal="true"` `aria-label="Command bar"` | Opening focuses the field; Tab and Shift+Tab stay inside; Escape, Close or a scrim click closes; focus returns to what opened it; keys do nothing during IME composition |
| Field | `role="combobox"`, `aria-controls` the listbox, `aria-expanded`, `aria-autocomplete="list"`, `aria-activedescendant` the active option | Up and Down move; Enter runs; Tab (with text, before an answer) forces the Ask row |
| Results | `role="listbox"` named "Commands"; groups `role="group"` named by their heading; `role="option"` + `aria-selected`, `aria-disabled` | Pointer movement selects; a click runs; options never take focus |
| Status | one visually hidden `role="status"` | Reads the result count (commands only, never the Ask row) as you type, nothing while an answer streams, then the finished answer once |
| Answer | `section` named "Answer", `aria-busy` while loading or streaming; error `role="alert"` | Retry and Ask another return focus to the field |

**Top bar:** `.tbar` becomes a three-column grid only when it holds a `.searchbox` as a direct
child (`.tbar:has(>.searchbox)`): breadcrumb left, search centred at up to 360px, actions right
at their natural width. Under 900px the search takes the free track; under 600px the breadcrumb
hides and the search takes the first track. This applies to every top bar with a search,
shipped 1.3 consoles included. Every other top bar keeps the 1.3 flex row.

**Placement:** render `CommandBar` as a sibling of the shell, never inside `.tbar` (its sticky
stacking context would trap the overlay); put `CommandBarTrigger` in the top bar's `search`
slot. Mount one K-chord owner: pass `shortcut={false}` to `ConsoleSearch` if both are present.

## Glass panel: `.glass`

Law 1 on a content panel: `.navshell`'s container material verbatim (`--glass-fill-3`,
`--glass-border`, `--glass-shadow` + `--glass-glow` + `--glass-inset`) under `--surface-body`,
at `--r-md`. NO blur: panels scroll, and blur is reserved for fixed chrome.

- **Parts:** `.hd` header row (title left, counts or actions right, hairline under), `.bd`
  padded body, or a `.table` / `.lrows` / `.kv` / `.tline` placed directly so rows run edge to
  edge. Inside, tables pad 16px at the sides with 52px rows and lose the last hairline.
- **States:** row hover is a 4% `--text-1` wash (not `--surface-2`, which reads as a hole in
  glass); loading = `.skel` rows; empty = `.empty`, borderless inside the panel.
- **Contrast:** the catch-light brightens the top rows (dark `--text-3` drops to about 4.0:1
  under it), so meta text inside (`.metaline`, `.lbl`, `.sub`, `.help`, `.kv dt`) lifts to
  `--text-2`. `.glass` also dresses a `.stat` or `.chartcard` on the same element.
- `overflow` stays visible so row menus escape the panel; the last row rounds its own corners.
- One material per surface region: panels are glass or `.card`, never mixed in one column.
- **3.0 note:** `.glass` stays supported for legacy unblurred scrolling containers; new volumetric
  Bento workspaces, floating docks, command capsules, and recessed reading wells follow the
  **Spatial glass** contract below.

## Row menu: `.menu.inline` + checkable `.menu-item`

A ghost `.btn.sm` trigger wraps the cell's own value (a status badge, an owner) so the value IS
the control. It pulls left by `--s-2` so the value keeps its column edge.

- **Checked item:** `role="menuitemradio"` (one of a set) or `menuitemcheckbox`, with
  `aria-checked`; the checked item carries weight 600 + a trailing `.tick` icon (state never by
  color alone). Status options render as the same badges the cell shows.
- **States:** trigger hover `--surface-2`, `aria-expanded="true"` holds the fill; item hover /
  focus-visible per `.menu-item`; disabled item `:disabled` or `aria-disabled` at .45; saving =
  `aria-busy="true"` + `.spinner` in the item. `.menu.end` right-aligns the list.
- **Keyboard & grouping (`Menu`):** Enter, Space, or ArrowDown opens on the checked item (or first
  enabled item); ArrowUp opens on the last enabled item. Printable characters run 500ms typeahead;
  arrows, Home, and End move; Enter picks and closes; Escape closes and returns focus to the
  trigger. When `label` is omitted, the menu falls back to `aria-labelledby={triggerId}`. Supports
  `role="menuitem" | "menuitemradio" | "menuitemcheckbox"`, `busy` (`aria-busy="true"` +
  `.spinner`), and grouped `{ group, items }` sections. Picking applies at once (no Save); undo
  comes from the toast.

## Read-only field list: `.kv`

The reading state of view-first-edit-on-intent. A `<dl>`: each `<div>` holds `<dt>` (12px
`--text-3`) above `<dd>` (14px/600 `--text-1`, long values wrap anywhere). An empty value is a
quiet `.unset` word ("Not set"), never a blank row. Links underline on a hairline and fill on
hover. Loading: a `.skel` in the `dd`. Edit swaps the whole list for a `.field` form with Save
and Cancel; the list is never a disabled form.

## Timeline: `.tline`

A record's activity, newest first: `<ol class="lrows tline">` of `.lrow` items. The event type
is an icon inside the `.avc` slot (13px, quiet; no pill per row), the primary line says what
happened, the metaline says who · reference · `<time datetime>`. An optional right-slot badge
carries an outcome. A newly arrived item takes `.new` (one rise, reduced motion skips it). Empty
= `.empty` with the creating action; loading = skeleton rows.

## Confirm-to-erase: `.modal.erase`

For irreversible deletes of a named record (a contact, an org, a workspace). A
`role="alertdialog"` `.modal` whose body names exactly what goes (counts as data), then a field:
"Type `.phrase` to confirm". The phrase is the record's name as shown on the page.

- **Armed only on an exact match:** the erase `.btn-destructive` stays `disabled` until the
  input equals the phrase (trimmed, case-sensitive, paste allowed); armed, it fills solid
  `--danger-solid` with `--danger-ink` (4.5:1 gated). React: `EraseDialog` in
  `confirm-dialog`.
- **Focus:** Cancel takes default focus (destructive never default-focused); Escape cancels;
  Enter submits only while armed.
- **States:** erasing = the button gets `.spinner` + `aria-busy`, the input disables; failure =
  `.callout.err` in the body, the typed phrase kept.
- Use it for erasure only. Reversible deletes use undo, not a typed gate.

## Bulk selection: `.pick` + `.bulkbar`

- **Rows:** a leading `th.pick` / `td.pick` column of checkboxes, each inside a `<label>` that
  gives a 44px target, each with an `aria-label` naming its row. The header box selects all and
  shows `indeterminate` when some are picked. A picked row sets `aria-selected="true"` on its
  `tr` and takes an 8% accent wash.
- **Bar:** `.bulkbar` (`role="toolbar"`) appears while one or more rows are picked: count first
  (`.count`, live region, "3 selected"), then at most three actions, destructive last, then a
  clear (×) icon button. It is fixed chrome: sticky at the viewport bottom above any floating
  nav (`--sticky-bottom`), glass material WITH blur. It enters with one rise; reduced motion
  skips it.
- **States:** hidden at zero; disabled action when it cannot apply to every picked row; working
  = `aria-busy="true"` on the bar + `.spinner` in the acting button; result reported in a toast,
  selection cleared on success, kept on failure. Escape clears the selection.

## Stat tile: `.stat`

Column flex card stacking a quiet `--text-2` `.lbl` directly above a larger display-face `--text-1`
`.num` (`tabular-nums`), following the 2026-10-31 Card Hierarchy rule (DOM order places `.lbl`
before `.num`; `components.css` also holds `.lbl { order: -1 }` for legacy markup). Optional
`.delta` / `.trend` chip (never color-alone) or `.microbar`. Respect Law 3 accent budget on
`.num i`.

## Charts: `.chartcard`, `.bars`, `.heat` (the data contract)

- **Form follows the job:** magnitude = bars; change = line; share = ring ≤3 or stacked bar;
  one number = stat tile, not a chart; density = single-hue intensity cells.
- **Color by job:** sequential = the `--data-0..3` ladder, ONE hue; diverging = two hues +
  neutral midpoint; categorical = fixed order, max 5 then "Other"; status colors never become
  series colors.
- **Marks:** thin; bars gapped ≥2px, rounded at the data end only, ALWAYS from zero; lines 2px;
  grid recessive at `--hairline`; ONE axis.
- **A bar's length is a share of the plot (1.8):** a `.fill` height is a percentage of the plot,
  the `.bars` box less one label row and its gap at the foot (the name) and, when the chart prints
  values, one at the head (the value over the tallest bar). The label rows never squeeze a fill, so
  42 and 57 draw 42:57. Anything drawn against the scale (a goal line) sits on that plot.
- **Labels:** text tokens, never series color; selective direct labels; internals ≤10px mono.
- **Takeaway caption, mandatory:** label the MEANING, not the axis.
- **Hover:** per-mark tooltips; ≥2 series get a legend.
- **Withheld data is never zero (1.8.0).** A missing point and a suppressed count are not small
  numbers, and a chart that draws them as one is a defect.
  - **Suppressed item (`Bars`, `HBars`: `suppressed: true` with `display`).** A privacy floor. The
    item keeps its slot and draws the WITHHELD STUB on `[data-suppressed]`, with no fill, and prints
    `display` (the floor label, for example `<5`), never the value. The value stays out of the scale
    maximum, the bar length, the `title`, the hover text and every attribute: the same chart renders
    the same markup whatever the suppressed value is. `format` is never called with it. The kit does
    not sort; a consumer that sorts must not order suppressed items by their value.
  - **The stub is one fixed size,** never a bar length: `.vtrack` is `--s-3` tall with the label
    sitting on it; a suppressed `.htrack` carries a `--s-4` stub at the start of its track. Both are
    a 135deg hatch of `--text-3` over nothing: the text ladder, since a hairline cannot carry
    meaning (law 11). Never the accent, a status hue or a sign color; never full height (that reads
    as the largest value) and never a plain soft block (that reads as a loading skeleton). The
    `display` is set like the numbers beside it, on their baseline.
  - **`display` is required with `suppressed: true`** (the item types say so). If it is missing at
    run time the item prints no label, its `title` carries the withheld word, and development warns.
  - **`display` without `suppressed: true` is not a privacy floor:** it only replaces the printed
    value and the `title`; the bar still draws from the real value and counts toward the scale.
  - **Gap (`LineChart` series, `Sparkline`: `null`).** The line breaks at a null and resumes after
    it; the area fill breaks with it. No point is drawn there, it is never interpolated across, and
    it is left out of the scale. A hatched band marks the gap: `.vizgap`, `--s-1` tall, BELOW the zero
    baseline by 2 plot units or `--s-1`, whichever is larger, and never on it, the stub's own 135deg `--text-3` hatch. It is HTML over the
    plot (`.vizframe`), not part of the stretched svg, so the hatch keeps its angle; it is
    `aria-hidden` and carries no value. Its place and width come only from which indices are null:
    the null indices and half a step either side (the midpoint to the next known point), never
    under a known value; a gap at an end takes the half step there is. Bands mark an
    index, not a series: two series share one row, and stretches that touch are one band. A chart with a gap keeps that room under its
    plot; one without renders as before. Hover on a null index shows no value and no marker for that
    series, and names it with the withheld word in `--text-2`. The end dot marks the last index, so
    a series ending in a null has none. A value alone between two gaps is an r=3 dot. A real `0` is
    a value and draws on the baseline; `NaN` is a gap. A series or a chart that is ALL null is
    withheld, not empty: one band across the whole plot. A chart that is all null also says the
    withheld word, centred in the plot in `--text-2`. Only an empty array is the empty state. The dashed
    `--data-alt` second series is unchanged alongside gaps.
  - **The withheld word is copy:** `vizLabels={{ withheld }}` on `LineChart`, `Bars` and `HBars`,
    default `withheld`, lowercase since it follows a name (`react/labels.ts`).
  - **`Bars` and `HBars` hold no state and no hook:** they render without a client boundary.
- **Values reach every user, not only a pointer (1.8).** `title` is pointer-only, so `Sparkline`,
  `LineChart`, `Bars` and `HBars` each render their values as a visually hidden data table
  (`.sr-only` around a `<table>`): one row per item or x label with a `th scope="row"`, one
  column per drawn series (`LineChart`'s two; a one-series part has one column headed
  `vizLabels.value`, default `Value`; `Sparkline` rows are numbered from 1). The optional `label`
  prop is the table's `<caption>`; without it the caption is `vizLabels.table` (default `Chart
  data`), and a `LineChart` is named by its series ("A vs B"). `Sparkline` sits in phrasing
  content, so its table is spans with `role="table"`, `row`, `columnheader`, `rowheader` and
  `cell`, named by `aria-label`: a `<table>` inside a `<p>` would close the paragraph on parse. A cell holds what the chart prints: the formatted value, a
  suppressed item's `display` (the withheld word when it has none), the withheld word for a
  `LineChart` null (the word its hover shows), and an EMPTY cell for a `Sparkline` null or a
  missing point, never a value. With the table present the plot is `aria-hidden` (the
  `LineChart` svg drops `role="img"` and its legend and reference tag are hidden, the `.bars` group
  and each `.hbar` row are hidden) and the
  `title` attributes stay for pointer users. `table={false}` opts out, for a decorative sparkline
  in a stat tile that already states the number; the part then renders exactly the markup it
  did before the table existed. `Ring`, `ActivityStrip` and `Trend` already carry their value as
  an accessible name or text, and render no table.
- **A chart is bounded too (1.8): the Other fold and the time window.** The bounded-section rule
  reaches charts through one optional prop, `cap`, on `Bars`, `HBars` and `LineChart`. Without it
  every part renders exactly the markup it did before. A whole number from 1 applies, with no upper
  limit; any other value falls back to 5 (`chartCap` in `react/bounded-state.ts`).
  - **The Other fold (`Bars`, `HBars`).** With more items than `cap`, the first `cap` items stay, by
    input position (the kit never sorts), and every item past them folds into ONE Other mark, drawn
    last, on the alt fill (`--data-alt`: `.htrack i.alt`, and the same var on the `Bars` fill). So a
    folded chart draws `cap` + 1 marks: `cap` does not count Other, Other is extra (`cap={3}` draws 3 bars and Other, 4 rows). A chart that fits draws as before. Other is an ordinary
    counted mark: its value is the sum of the folded values, it counts toward the scale, prints
    as the raw sum on `Bars` (which has no `format`) and through `format` on `HBars`, and has its
    own row in the hidden table. The folded items' labels and values
    appear nowhere.
  - **Other is a privacy floor of its own.** A suppressed item is never read into Other: if any
    folded item is suppressed, Other is suppressed before anything is summed. Other is also
    suppressed when its own total is under 5 (`VIZ_FLOOR`), and fails closed: a total that is not
    a finite number (a `NaN` or infinite folded value) is suppressed too. A suppressed Other is a suppressed item
    in every way above: the withheld stub, no fill, `display` the floor label `<5`, out of the scale,
    never passed to `format` on `HBars`, and `<5` in its hidden table cell. The same chart renders the same
    markup whatever a folded suppressed value is, and whatever a sub-floor total is.
  - **The time window (`LineChart`).** With more x labels than `cap`, the newest `cap` points stay
    and the oldest drop, one index range for the labels and every series, so a short series stays
    aligned. The scale, the hover, the x labels and the hidden table come from the window only. The
    window shows: a note in `.vizlegend` (beside the series keys, or alone for one series) and the
    same note after the table caption.
  - **The words are copy:** `vizLabels={{ other, floor, window }}`, defaults `Other`, `<5` and
    `Last N` (`react/labels.ts`, with `VIZ_FLOOR`). No fold or window word lives in `viz.tsx`; a
    test holds it.

### Data storytelling framing and executive charts (3.1.0)

Executive charts state the takeaway up front, quiet supporting context to monochrome, and put
labels directly on marks instead of forcing eyes back and forth to a detached legend.

- **Framing & annotations (`.viz-story-hd`, `.viz-takeaway`, `.viz-callout`, `.viz-direct-lbl`,
  `.viz-annotation`, `.viz-guide`, `.viz-guide-row`):** `.viz-story-hd` pairs a display-face
  action title (stating the finding, never just the axis) with optional metadata or a `.viz-callout`
  inflection pill; `.viz-takeaway` carries the supporting subline; `.viz-direct-lbl` labels a
  series directly beside its endpoint (neutral `--text-3` dot by default, `--data-3` when
  `data-accent="true"`, `--data-alt` when `data-alt="true"`, text held at `--text-1`/`--text-2`
  for AA); `.viz-annotation` pins an event tag inline; `.viz-guide` / `.viz-guide-row` renders an
  interactive Question -> Chart selection matrix (`44px` coarse-pointer target floor).
- **`BulletChart` (`.vbullet`):** Stephen Few target-vs-actual bullet chart (`items: BulletItem[]`).
  Draws three stepped monochrome qualitative range bands (`.vbullet-band`), a horizontal actual bar
  (`.vbullet-bar`, neutral `--text-2` for context KPIs and `--data-3` ONLY on the single
  `accent: true` spotlight item), a crisp vertical target tick (`.vbullet-target` in `--text-1`),
  and a direct tabular actual / target readout in `.vbullet-hd`. Inside a non-focus widget tile
  (`.wtile:not([data-focus])`), `[data-accent="true"]` neutralizes to `--text-1` per Law 3.
- **`WaterfallChart` (`.vwaterfall`):** variance and bridge chart (`steps: WaterfallStep[]`,
  `format?`). Computes running bridge intervals from `kind: 'start'` (neutral `--text-2`), through
  `'delta'` steps colored by meaning (`--success` positive, `--danger` negative), to `'total'`
  (`--data-3` spotlight, neutralized in non-focus widget tiles), with direct value labels
  (`.vwf-val`) positioned cleanly above each mark and a continuous horizontal baseline (`.vwf-zero`).
- **`SlopeChart` (`.vslope`):** before-vs-after slopegraph (`series: SlopeSeries[]`, `startLabel`,
  `endLabel`). Direct left and right labels (`.vslope-row`, collision-resolved vertically) flank a
  non-scaling-stroke SVG canvas (`.vslope-svg`) with crisp circular endpoints (`.vslope-dot`),
  keeping peer lines muted monochrome (`--hairline-strong`) and elevating one optional
  `highlight: true` series to `--data-3` (neutralized in non-focus widget tiles).

## Step funnel: `.funnel` (1.8)

How many reach each step of a flow, the drop between steps, and the biggest drop. React:
`Funnel` (`npx verseva add funnel`), no state and no hook, so it renders without a client boundary.

- **Steps are bar items:** `{ label, value, display?, suppressed? }`, the `HBars` item shape; a
  suppressed step needs `display`. `display` on a known step only replaces its printed count, as on
  a bar; the bar, share and drops still come from `value`. In order, first step first. The kit does
  not sort.
- **Rows:** an `ol.funnel`; each step is an `.hbar` row on one fixed-column grid so every track has
  the same width: label, a bar scaled to the first step, the count (mono, tabular), the share of
  the first step (`.funnel-share`, panel form only), and the drop from the step before
  (`.funnel-drop`). The first step has no drop. A rise prints `+N%`; a fall prints `−N%`.
- **The biggest drop** carries `[data-biggest]` and a word chip, `.badge.neutral` with "Biggest
  drop" and its icon: neutral, never coloured by sign, never the accent. Only a fall is flagged;
  no fall, no chip.
- **A suppressed step is a privacy floor,** as for `HBars`: `.hbar[data-suppressed]` draws the
  withheld stub with no fill and prints `display`. Its value is never read: not for a bar length,
  the scale, a share, a drop, the flag, an attribute or a title. Its share is a dash; a drop next to
  it prints a dash, reads "drop not exact", and is never the biggest. When the first step is
  suppressed (or zero) the bars scale to the largest known step and every share is a dash. The same
  steps render the same markup whatever the suppressed value is.
- **Forms:** the panel form (`share`, `[data-share]`) adds the share column and a `.funnel-head`
  column-label row, `aria-hidden` (the rows and the table carry their own words). The tile form has
  neither. In a widget grid: M takes the tile form, L the panel form. Under 34rem of its own width
  the panel form puts the track on its own line and drops the head; under 26rem every form does
  and drops the share; under 26rem in a tile (a funnel directly in `.wtile-body`) the track drops out.
  A large tile spreads its steps evenly down its height, each row 32px at least while it keeps its
  tracks. **The tile rules apply when `Funnel` is a direct child of `.wtile-body`:** a product that wraps
  it in another element loses the tile density, the phone track rule and the large-tile spread.
- **States:** normal, a suppressed step, a single step (a full bar, no drop), empty (`.empty`, or
  the host's own `empty`, e.g. `.wtile-sub` in a tile), loading (five `.skel` rows of the same
  grid, `aria-hidden`; the host marks its panel `aria-busy`).
- **Accessibility:** a visually hidden data table (`.sr-only`) with a caption (`label`), one row
  per step, Step, Count, share and Drop columns; the visible list is then `aria-hidden`.
  `table={false}` drops the table and the list is read, named by `label`.
- **Copy:** `labels` (`react/labels.ts`, `FUNNEL_LABELS`): the column words, the chip, the empty
  line and the screen reader phrases. The share column defaults to "Of first"; a product names its
  first step ("Of landing").

## Widgets: `.wgrid`, `.wtile`, `.wstack`, `.wgal` (1.6.0)

An adaptive home: a grid of tiles, each picking its view from its size. React parts
(`npx verseva add widget-grid smart-stack`) render exactly this DOM; the rules live in
`react/widget-state.ts`, pure and tested.

**Grid and sizes**

| Columns | Viewport | Container mode: wrapper width | Largest size | Notes |
|---|---|---|---|---|
| 4 | 1100px and up | 688px and up | XL | |
| 2 | 560 to 1099px | 560 to 687px | L | XL shows its L view |
| 1 | under 560px | under 560px | M | L and XL show their M view |

By default the grid steps down on the viewport. **Container mode is opt-in**, for a grid beside a
sidebar: it steps down on the room the grid has. 688px is four 160px small tiles and three 16px
gaps, the narrowest a small tile holds its numeral. There is no 3 column step: spans are 1, 2
and 4.

- CSS: wrap the grid, `<div class="wgrid-wrap"><div class="wgrid">`. The wrapper is
  `container: wgrid / inline-size; width: 100%; min-width: 0` and holds the grid only: keep
  fixed parts (the undo toast, the gallery) outside it.
- React: `<WidgetGrid container>` renders that wrapper and counts columns from its width.
  `className` still lands on `.wgrid`, now one level below the part's root element.
- In container mode, placement (`grid-column`, `flex`), height and `position: sticky` go on a
  parent element you own, not on `.wgrid` or the wrapper. The parent must give the wrapper a
  width: shrink-to-fit parents (`inline-block`, an `auto` track, `width: max-content`) are not
  supported, because a size container cannot take its width from its content.
- A browser without container queries shows the viewport steps.
- `columns` on the React part, or `data-cols="4|2|1"` on `.wgrid`, pins the count in either mode.

In container mode a small tile narrower than 180px (4 columns in a wrapper under 768px) lays the
four-size pill out 2 by 2 beside Move, stacked.

S is 1x1, M 2x1, L 2x2, XL 4x2 on 180px rows with `--s-4` gaps (`--s-3` in one column). A size
that does not fit drops to the largest supported size that does (`fitSize`); the tile carries the
fitted size in `data-size`. Flow is sparse (`grid-auto-flow: row`, never dense), so DOM order,
focus order and visual order agree.

**Anatomy**

| Part | Classes | Holds |
|---|---|---|
| Container (opt-in) | `.wgrid-wrap` > `.wgrid` | Container mode: the grid's query container; nothing else |
| Grid | `.wgrid` (`[data-editing]`), a polite live region | `role="region"` named Widgets |
| Tile | `.wtile[data-size]` (`[data-focus]`, `[data-dragging]`, `aria-busy`, `aria-disabled`), `.wtile-body` | `role="group"` with `aria-roledescription="widget"`, named "Revenue, large"; glass at `--r-lg` |
| Content | `.wtile-hd` (+ `svg`), `.wtile-meta`, `.wtile-num`, `.wtile-sub`, `.wtile-rows` > `.wtile-row` (+ `b`, `.wtile-val`), `.wtile-foot` | Header, numeral, caption, rows, footer |
| Loading | `.wtile-skel` > `.skel`, `.wtile-skel-num`, `.wtile-skel-plot` | A copy of the widget's layout at its size |
| Error | `.wtile-err` > `.wtile-errline` (+ `svg`), Retry `.btn.btn-secondary.sm` | The failure line (`role="alert"`) and Retry |
| Empty grid | `.wgrid-empty` (`b` + `.btn.btn-secondary`) | "No widgets" and Add widget, labels only |
| Edit controls | `.wtile-x`, `.wtile-handle`, `.wtile-edit` > `.wtile-move` + `.wtile-sizes`, `.wgrid-add` | Remove, touch drag handle, Move up and down, size buttons, Add widget slot |
| Undo | `.wgrid-undo` > `.toast` + `.btn.btn-ghost.sm` | One toast after a remove; waits while hovered or focused |
| Smart stack | `.wstack` > `.wstack-pages` > `.wstack-page[data-pos]`, `.wstack-nav` > `.wstack-pause` + `.wstack-dot` | Several widgets in one slot |
| Gallery | `.scrim` + `.drawer` > `.drawer-bd` > `ul.wgal` > `.wgal-item` (`.wgal-icon`, `.wgal-name` + `small`, `.wgal-sizes`) | Every kind with its sizes as add buttons |

**Accent budget (law 3, one accent per view).** Charts in a tile draw on the text ladder: the viz
kit's accent marks (`.bar .fill` and its `data-l` rungs, `.hbar .htrack i`, `.ring .ringfill`, the heat and activity
levels, the legend, and any SVG `stroke`, `fill` or `stop-color` of `var(--data-3)`) are recoloured
to `--text-1`, `--text-2` and a 30% `--text-1` mix in every tile except the one the product marks
`focus`. The second series keeps `--data-alt`. An inline `style` that names an accent rung (for
example `Bars` with `level`) cannot be recoloured, so it spends the accent wherever it renders.
`test/widgets-css.test.mjs` fails a new accent rule without a neutraliser;
`studio/test/widget-grid.test.tsx` counts accent-bearing elements across a rendered grid (at most
one tile, the focus one) and across a whole console view, against the law 3 budget: the one primary
action, the active nav bloom, and at most one focus widget's data marks. Counts, badges and dots
(`.ibtn .num`, `.ibtn .dot`, `.notif .udot`, `.mhint .newdot`) and the What's new New tag (`.badge.bloom`) are
neutral on the text ladder.

**Edit mode** (an Edit button the product owns, a 550ms long-press on a tile, or the command bar).
Esc leaves when focus is in the grid, on the Edit toggle (`toggleRef`) or nowhere, never from another
part of the page or an open dialog, and focus moves to the toggle.

- Jiggle is rotation only (`wtile-jiggle`, `--dur-3`), off under reduced motion. Content goes to
  .4 and is `inert`; tiles become tab stops with `aria-keyshortcuts`.
- Remove badge top left; after a remove focus moves to the next widget (else the previous, else
  Add widget) and Undo lives in the toast.
- Size control: `aria-pressed` buttons (not a tablist). Sizes that do not fit stay visible with
  `aria-disabled` and do nothing.
- Reorder three ways: HTML drag on the tile (pointer devices); the handle (`pointer: coarse` only,
  `touch-action: none`, pointer capture) plus Move up and Move down (one slot); Alt+Arrow on a
  focused tile, Left and Right one slot, Up and Down swap with the tile one row above or below;
  the opposite key swaps back with the same partner, so Down then Up round-trips at any size.
  The Move buttons keep focus after the move.
- Every hit area is 44px: the 28px badges sit in 44px buttons, stack dots are 44px buttons.
- Announcements: "Revenue moved to position 3 of 8", "Revenue resized to large", "Revenue
  removed", "Revenue restored", "Revenue added".

**Smart stack.** A horizontal wheel (at least 24px and twice the vertical delta, 450ms step; only
then is the default prevented), a 40px horizontal swipe (`touch-action: pan-y`, so vertical
gestures scroll the page), the dots, or a timer
(6s) that pauses on hover, on focus inside, through the visible pause button, while the page is
hidden, and from outside (`paused`, e.g. in edit mode); no timer and no pause button under reduced
motion (WCAG 2.2.2). `aria-roledescription` carousel and slide; hidden pages are `inert`; the
pages announce politely only after a person moves them. The tile body drops its padding around a
stack. Up to three pages show dots; above three, Previous and Next replace them, so pause plus
the nav always fits a one-row tile.

**Material and contrast.** The tile restates the glass material at `--r-lg` (like `.cside`, it
does not compose `.glass`). No `--text-3` anywhere in the section: on glass the floor is
`--text-2`. Edit controls sit on opaque `--surface-2` pills; the remove hover is `--danger` on
`--danger-bg` over `--surface` (a gated pair).

**States**

| Part | Hover | Focus-visible | Press | Disabled | Other |
|---|---|---|---|---|---|
| Tile | `--hairline-strong` border | 2px `--focus` at 2px (edit mode) | scale .98, jiggle stops | `aria-disabled` at .45, body inert | `aria-busy` skeleton; error line + Retry |
| Remove, handle | danger wash / `--surface` | 2px `--focus` inset | badge scales .92 | .45 | |
| Size, move buttons | 6% `--text-1` wash | 2px `--focus` inset | sits down 1px | `aria-disabled` at .45, no wash | pressed: `--surface` + `--e-1` |
| Add slot | `--text-1`, `--text-2` border | 2px `--focus` at 2px | sits down 1px | .45 | |
| Stack dot, pause | dot to `--text-1` / `--text-1` | 2px `--focus` inset | dot .8 / scale .94 | .45 | current dot `--text-1`, taller (shape, not colour alone) |
| Gallery size buttons | `--surface-2` | 2px `--focus` inset | sits down 1px | `aria-disabled` at .45 | |

**React contract.** `WidgetDefinition { kind, name, icon?, sizes, render(size, state), skeleton? }`
where `state` is `{ size, focus, editing, columns }`; layout `{ id, kind, size }[]`, controlled
(`layout` + `onLayoutChange`) or uncontrolled (`defaultLayout`, stored under
`verseva.widgets.layout` after mount; `storageKey={null}` turns it off; a stored `[]` stays empty, a
stored list with no valid item falls back to `defaultLayout`). `columns` forces a column count and writes `data-cols`, which
the CSS follows over the breakpoints. Ids from `addWidget` are never reused. `status` maps an id to
`{ loading?, error?, disabled? }`; `onRetry(id)`. `parseLayout` drops items with an unknown kind,
an unsupported size or a duplicate id, and returns null for anything that is not a JSON array or for a non-empty list with no valid item.

## Motion kit: `Stagger`, `Reveal`, `Spotlight`, `Magnetic`, `NumberRoll`

Token-driven motion primitives (`npx verseva add motion`) backed by `components.css` classes:

- **Entrance & stagger (`.mo-rise`, `.mo-st` / `Stagger`):** fade + 10px rise on `--dur-3` /
  `--ease-entrance`; `.mo-st` staggers children `40ms` apart (`--stagger-step`), capped at
  `--stagger-max` (`240ms`, 6 children).
- **View transitions (`useViewTransition`):** SSR- and reduced-motion-safe helper wrapping
  `document.startViewTransition` with optional `{ durationMs?: number }`.
- **Masked line reveal (`.mo-lines` / `Reveal`):** interruptible CSS transitions (never keyframes)
  on `--dur-4` / `--ease-entrance` triggered by `.in`.
- **Spotlight (`.spot` / `Spotlight`):** pointer-tracked radial accent wash (`--mx`/`--my`),
  disabled on `@media (hover: none)` and bailing out cleanly under `prefers-reduced-motion: reduce`.
- **Magnetic (`.magnet` / `Magnetic`):** follows pointer while hovered and settles on `--ease-back`.
- **Rolling number (`.ticker` / `NumberRoll`):** digit columns translate on `transform` with
  `tabular-nums`, edge mask, and `.sr-only` text for assistive technology.
- **Utility choreography:** `.xswap` (sequenced out-then-in swap), `.attn` (pulse twice, hold, fade;
  never persists), `.grow-y` / `.grow-x` (`fr`-track expansion entering on `--ease-entrance` and
  exiting on `--dur-2`/`--ease-exit`; `.grow-y > *` flips visibility synchronously under reduced
  motion), `.beam` and `.marq` (ambient only, never on data surfaces).
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` collapses `--motion-dist: 0` and
  `--dur-1..4` / `--dur-exit` to `0ms`, keeps `--dur-fade: 120ms` opacity crossfades on overlays,
  and cancels travel, press transforms, and ambient loops.

## Combobox: `.combo`

Searchable single-select and multi-select autocomplete (`npx verseva add combobox`, state helpers in
`combobox-state.ts`). Built on `.combo`, `.combo-box`, `.combo-tags`, `.combo-input`,
`.combo-clear`, `.combo-list`, `.combo-opt`, and `.combo-empty`, sharing the Spatial Glass Z2
floating surface (`.select-list` / `.menu-list` / `.combo-list`).

## Select: `.select`

Custom VERSEVA Spatial Glass Z2 single-select and grouped listbox (`npx verseva add select`, pure
state helpers in `select-state.ts`, also backing `SelectField` by default in `react/field.tsx`).
Replaces raw OS `<select>` popups with a unified floating surface across `Select`, `Menu`, and
`Combobox`, plus `@supports (appearance: base-select)` progressive CSS enhancement for static HTML.

- **Portal & transparent group headers:** mounts `.select-list` in a body-root portal at
  `--z-popover` with automatic `getBoundingClientRect()` flip-up and `<560px` bottom-sheet mode
  (`[data-sheet="true"]`). `.select-group-label` is strictly `background: transparent` and
  non-sticky (no opaque slab over glass), separated by `border-top: 1px solid var(--hairline-soft)`
  on groups after the first.
- **Neutral Law 3 selection & calm keyboard rail:** pointer hover uses `--wash-hover`; selected
  options carry `font-weight: 600` + trailing bespoke `CheckIcon`. Mouse click-open shows zero
  loud focus rings; keyboard Arrow/Home/End/typeahead roving applies `[data-kb-active="true"]` with
  a quiet 2px inline-start `--focus` rail and `--wash-active`.
- **Form parity & states:** hidden `<input type="hidden" name={...}>` syncs for native HTML form
  submission. Full support for `loading`, `empty`, `loadError` (+ `onRetry`), `disabled`, and
  `error` states, plus `prefers-reduced-transparency` solid fallback and `>=44px` coarse targets.

## Icons: `.vsv-icon`

240 bespoke **Dual-Plane Volumetric Optical** icons (`npx verseva add icons`, pure data in
`react/icon-data.ts`, standalone SVGs in `icons/*.svg`, React exports in `react/icons.tsx`). Built
on a `24x24` grid with `1.75px` `currentColor` contours (`.vi-stroke`) paired with translucent
optical planes (`.vi-plane`, `.vi-plane-hi`, `.vi-plane-lo`, `.vi-mark`) driven by
`--icon-plane-opacity*`. Sizes `<= 16px` set `data-compact="true"` to drop `.vi-plane-compact`
backing fills for micro-legibility; `@media (forced-colors: active)` strips fills to pure outline.

- **ARIA & keyboard:** input carries `role="combobox"`, `aria-autocomplete="list"`,
  `aria-expanded`, `aria-controls`, and `aria-activedescendant` pointing to the highlighted option;
  popup carries `role="listbox"` (with `aria-multiselectable="true"` in multi mode) and options
  carry `role="option"` + `aria-selected`. `ArrowDown` / `ArrowUp` / `Home` / `End` move the active
  option, `Enter` toggles or commits, `Escape` closes (or clears when closed), and `Backspace` on an
  empty input removes the last selected tag in multi mode.
- **States:** default, open, filtered, empty (`.combo-empty` with clear explanation, never a blank
  box), loading (`aria-busy="true"`), disabled, and error (`.field.error` + `.field-err`). Selected
  tags render as removable pills inside `.combo-tags` with `>= 24px` (`44px` touch) remove targets.

## Popover: `.popover`

Anchored floating panel for rich controls, pickers, or secondary forms (`npx verseva add popover`).
Renders `.popover` (or `.popover.glass` for Whisper-Glass floating chrome with `--glass-rim`) at
`--z-popover`, supporting `[data-align="start" | "end"]`, `.popover-hd`, `.popover-bd`, and
split-end `.popover-ft` (with optional `footerStart`).

- **Scope boundary:** use `.popover` for interactive rich content (filters, account summaries, mini
  forms); use `.menu` for command lists and `.tip` for short non-interactive text hints.
- **Focus & dismiss:** trigger carries `aria-haspopup="dialog"`, `aria-expanded`, and
  `aria-controls`; Escape and outside pointer click close the panel and return focus to the trigger.
  Opening transitions enter on `--ease-spring-snappy` and exit on `--dur-exit` / `--ease-exit`.

## Drawer: `.drawer`

Standalone slide-over detail, inspector, or editor panel (`npx verseva add drawer`). Pairs `.scrim`
(`--z-scrim`) with native `<dialog class="drawer">` (`--z-overlay`, `360–480px` desktop width,
full-width on narrow phones), logical placement (`side="end"` default, `side="start"` optional,
automatically mirrored in RTL via `--dir`), `.drawer-hd` (title + `44x44px` close `.btn.icon`),
scrollable `.drawer-bd`, and optional sticky split-end `.drawer-ft` (`footer` + `footerStart`).

- **Interaction & safety:** traps focus while open, closes on Escape or scrim click, returns focus
  to the opener on close, and supports a `dirty` close guard when editing unsaved fields. Record
  inspectors follow "View first, edit on intent": open showing read-only `.kv` fields with an
  explicit Edit action that swaps to inputs + Save/Cancel.

## Callout: `.callout`

Inline contextual notice (`npx verseva add callout`) and page-level system banners (`.banner`,
`.netbar`). Variants: `info` (`--info` / `--info-bg` / `--info-border`), `ok` / `success`,
`warn`, and `danger`.

- **Never color-alone:** every callout pairs a semantic icon and concise text holding >= 4.5:1
  contrast on its tint. Use `role="status"` for informational notices and `role="alert"` for
  blocking errors or security warnings.
- **System banners (`.banner`, `.netbar`):** full-width top-of-surface strip with `.banner-tx` and
  `.banner-acts` for offline/reconnecting states, maintenance windows, or degraded-service alerts
  without hijacking modal focus.

## State view: `.state-view`

Structured full-surface state container (`npx verseva add state-view`) covering the canonical
system and data states via `data-kind="empty" | "filtered" | "error" | "denied" | "offline"`.
Composed of `.state-view-icon`, `.state-view-title`, `.state-view-desc`, and `.state-view-acts`.

- **Contract:** implements the 4-Type Empty State Matrix (first-use with one creating CTA,
  filtered zero-match with query context and `Clear search`, cleared inbox-zero with quiet closure,
  permission-denied naming who grants access) and the 3-part error formula (what happened, why,
  next recovery action). Never display raw HTTP codes or stack traces as primary copy.

## Data table: `DataTable`, `BulkBar`

Composed data-grid workflow (`npx verseva add data-table`, including `TableActions`) combining `.table-frame` collective
wrapping (`framed` defaults to `true`, with `title`, `meta`, `toolbar`, and `footer` slots),
`.table-wrap` / `.scroll-fade-x`, per-column logical alignment (`align`, `columns[].align`),
optional `<colgroup>` widths (`columns[].width`, `layout="fixed"`), unified grouped sections
(`groups={[{ key, label, count, rows }]}`), `.table-actions` row action alignment,
`.pin` sticky headers on long lists, sortable `<th>` `<button type="button">` headers with
`aria-sort`, row selection `.pick`, cross-page scope banner `.bulkscope` (`.bulkscope-btn`
toggling "N selected on this page" to "Select all M matching"), and floating Whisper-Glass
`.bulkbar` (`BulkBar`, `--z-chrome`). Pure alignment, width, and row-flattening helpers live in
`react/table-state.ts` (`@verseva/design/react/table-state`).

- **Density & states:** honors `[data-density="compact"]` (`--row-h: 36px`, `--pad-cell-y: var(--s-2)`),
  renders skeleton rows while loading (`aria-busy="true"`), falls back to `.state-view` for empty,
  filtered, or error states, and confirms reversible bulk actions with an Undo `.toast` (Tier 1)
  while escalating irreversible bulk deletes to `ConfirmDialog` or `EraseDialog`.

## Copy button: `.copy-btn`

One-click clipboard control (`npx verseva add copy-button`) styled with `.copy-btn` and
`[data-copied="true"]`.

- **Feedback & accessibility:** clicking writes the target value to the clipboard (with a safe
  fallback when `navigator.clipboard` is unavailable), swaps the icon and visible label to a
  transient "Copied" confirmation (`~1800ms`), and announces the confirmation via an
  `aria-live="polite"` region without shifting button width. Holds `>= 28px` desktop and `44px`
  touch targets.

## Pagination: `.pager`

Page-based navigation bar (`npx verseva add pagination`) rendered as `<nav class="pager"
aria-label="Pagination">`.

- **Budget & semantics:** shows Previous/Next buttons (using `disabled` / `aria-disabled` at bounds
  with `.icon-dir` directional arrows), numbered page buttons with `aria-current="page"` on the
  active page, and ellipsis truncation keeping visible controls within the `<= 7` choice budget.
  Includes a quiet tabular range readout ("Showing 1–25 of 142") and `44px` coarse-pointer targets.

## Progress: `.progress`

Linear progress indicator (`npx verseva add progress`) on `--surface-sunken` track with GPU
`transform: scaleX(var(--progress, 1))` fill (respecting `--dir` in RTL).

- **Determinate vs indeterminate:** determinate bars set `role="progressbar"`, `aria-valuenow`,
  `aria-valuemin="0"`, `aria-valuemax="100"`, and a visible label or `aria-label` (required for
  `> 10s` tasks under Law 10 Perceived Speed). Indeterminate bars set `data-indeterminate` and omit
  `aria-valuenow`; `@media (prefers-reduced-motion: reduce)` replaces sweeping motion with a calm
  static or opacity pulse.

## Spatial glass: `.z0-stage`, `.bento-grid`, `.bento-tile`, `.glass-z1`, `.glass-z2`, `.cmd-pill`, `.glass-well`

Three-plane Monochrome Volumetric Glass surfaces and modular Bento primitives (3.0.0, Law 1,
Law 2, Law 7, Law 8, Law 13). React source: `@verseva/design/react/spatial-glass`
(`npx verseva add spatial-glass`).

### Surface classes and constant frost strata

| Class / Primitive | Plane | Frost & geometry | Role |
|---|---|---|---|
| `.z0-stage` (`SpatialStage`) | Z0 Studio Field | `--bg` + `--z0-field` (calm single-dome overhead ambient light on Dark `#070809` / Light `#F6F7F8` Studio Snow; zero grid lines, zero diagonal ribbons) | Viewport or workspace ground giving `backdrop-filter` serene monochrome studio light to refract |
| `.bento-grid` (`BentoGrid`) | Layout | Sparse CSS Grid (`grid-auto-flow: row`, `--s-4` gap) | Modular Bento workspace holding Z1 platters in canonical DOM and keyboard focus order |
| `.glass-z1` / `.bento-tile` (`BentoTile`) | Z1 Platter | Constant `20px` Medium Optical Frost (`--glass-z1-blur`), `--r-bento` (`20px`) outer / concentric `--r-inner` (`12px`) inner, double-edge meniscus (`--glass-z1-shadow`), static 120px `--glass-grain` | Volumetric Bento tiles, KPI cards, featured summaries, and interactive module platters |
| `.glass-z2` / `.spatial-dock` / `.modal-sheet` (`SpatialDock`) | Z2 Floating Chrome | Constant `30px` Heavy Spatial Frost (`--glass-z2-blur`), amplified meniscus and levitation shadow (`--glass-z2-shadow`) | Elevated navigation rails, persistent floating docks, Split-End modal sheets, and `.navshell` chrome |
| `.cmd-pill` / `.glass-pill` (`CommandPill`) | Tier 3 Clear Crystal | Constant `12px` Clear Crystal (`--glass-pill-blur`), `--r-pill` (`999px`), `[data-frost-tier="clear"]` | Floating command capsules, live status pills, and compact floating controls |
| `.glass-well` / `.inset-well` (`GlassWell`) | Recessed Well | `--glass-well` + `--glass-well-border` + `--glass-well-shadow`, `--r-inner` (`12px`) | Mandatory calm recessed container for long-form editorial prose (`> 65ch`), dense multi-column data tables, charts, and multi-field forms |

### Gaze physics, focus, and 60fps locks

- **Pointer and keyboard gaze (`--gx`, `--gy`):** Z1 platters and Z2 chrome carry two composited
  optical pseudo-layers: a contrast-capped 360px radial specular glow (`--glass-gaze-glow`) plus
  static 120px sandblast micro-grain (`--glass-grain`), and a masked 1.25px Fresnel perimeter ring
  (`--glass-fresnel-ring`). Coordinates default to `50% 0%` overhead so static and SSR renders hold
  calibrated rim craft. On pointer hover, keyboard `:focus-within`, or `[data-gaze-active="true"]`,
  the Fresnel border awakens (`0.34 -> 1.0` Dark; `0.40 -> 1.0` Light) and focal Bento platters
  execute a zero-overshoot `linear()` spring lift (`translateY(-1.5px)`).
- **Press & KPI legibility:** interactive `.bento-tile` elements compress to `scale(0.985)` on press;
  `.cmd-pill` / `.glass-pill` compress to `scale(0.96)`. Metric figures carry `font-variant-numeric:
  tabular-nums` (`.kpi-value` / `[data-tabular]`). Split-End Action Grammar (`.ft`) remains unchanged
  inside `.bento-tile` and `.modal-sheet`.
- **Hard bans (enforced statically):**
  - Never mutate `backdrop-filter` blur radius inside `:hover`, `:focus`, `:focus-within`, or
    `:active` rules (causes per-frame GPU re-rasterization jank; enforced by `hover-blur-jank` in
    `verseva-a11y-craft-gate`).
  - Never dim sibling Bento tiles via `:has()` opacity rules (degrades side-by-side KPI comparison).
  - Never introduce non-achromatic color drift (`max(R,G,B) - min(R,G,B) > 6`) into non-accent
    glass, backdrop, or shadow tokens (`achromatic-neutrality` in `verseva-a11y-craft-gate`).
  - Never place long-form prose (`> 65ch`), dense tables, or multi-field forms directly on
    translucent Z1 glass without wrapping them in `.glass-well`.

### Assistive media and runtime toggles

- **Reduced transparency:** `@media (prefers-reduced-transparency: reduce)`,
  `[data-reduced-transparency="true"]`, and `[data-sim-transparency="reduce"]` clear
  `backdrop-filter` to `none` and swap Z1/Z2 surfaces to opaque `--glass-z1-solid` (`#131417` Dark
  / `#F8F9FA` Light) and `--glass-z2-solid` (`#1A1B1F` Dark / `#FFFFFF` Light).
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` locks `transform` lift/press to
  `none` while preserving full Fresnel border illumination on `:focus-within` and `:focus-visible`.
- **Gaze opt-out:** `[data-gaze="off"]` disables live specular `--glass-gaze-glow` while preserving
  static `--glass-grain` and calm meniscus edges.

### React API (`@verseva/design/react/spatial-glass`)

- **`SpatialStage`:** renders `.z0-stage` ground wrapping a Spatial Glass workspace; supports
  optional `reducedTransparency` (`data-reduced-transparency`) and `gaze` (`data-gaze="off"`) flags.
- **`BentoGrid`:** renders `.bento-grid` sparse modular grid for Z1 platters.
- **`BentoTile`:** renders `.bento-tile.glass-z1` with optional `span` (`1 | 2 | 3 | 'full'`),
  `interactive` focus/lift states, and live `useSpatialGaze` tracking (`gazeTarget` default `true`).
- **`SpatialDock`:** renders `.spatial-dock.glass-z2` floating Z2 spatial navigation or command rail
  with landmark semantics.
- **`CommandPill`:** renders a `<button>` (`.cmd-pill.glass-pill`, `data-frost-tier="clear"`,
  optional `active` toggle setting `aria-pressed`) Tier 3 Clear Crystal floating capsule with a
  `44px` coarse-pointer target floor.
- **`GlassWell`:** renders `.glass-well` recessed optical well for prose, tables, charts, and forms.
- **`useSpatialGaze`:** lightweight client hook binding pointer-move and keyboard focus handlers
  that write `--gx`, `--gy`, and `data-gaze-active` directly to the target DOM node (zero React
  state re-renders per frame; bails out cleanly on `prefers-reduced-motion` and coarse pointers).

## Tactile feedback: `ActionButton`, `HoldButton`, `FeedbackPill`, `haptics` (3.3)

Five composable tactile feedback layers built on pure CSS tokens, GPU-only transforms/opacity,
SSR-safe vibration, and opt-in Web Audio micro-ticks (Law 2, Law 8, Law 10). Install individually
via `npx verseva add haptics`, `npx verseva add action-button`, `npx verseva add hold-button`,
and `npx verseva add feedback-pill`.

### The 5 Tactile Layers

| Layer | Primitives & classes | Behavior |
|---|---|---|
| **Layer 1: Press & optical contact** | `react/haptics.ts`, `--tactile-press-scale` (`0.972`), `--tactile-icon-scale` (`0.92`), `--tactile-caustic` | Spring press compression, pointer-origin achromatic caustic flash (`--px`, `--py`, `data-caustic="on"`, `260ms`), and `triggerHaptic(pattern, { sound?, weight?, pitchBoost? })` (`tap`, `detent`, `tick`, `success`, `error`, `warning`). Web Audio synthesis is strictly opt-in (`sound: true`, off by default). |
| **Layer 2: Morphing async button** | `ActionButton` (`.action-btn`, `.action-btn-grid`, `.action-btn-slot`, `.tactile-check`, `.tactile-err`) | Passing an async `onClick` Promise automatically transitions `idle -> pending -> success -> idle` (after `resetMs`, default `1400ms`) or `idle -> pending -> error` (horizontal `--tactile-shake` `4px` shake + retry). Inline `1 / 1` CSS grid locks button width across every state so siblings never jitter; separated polite (`role="status"`) and assertive (`role="alert"`) live regions announce outcomes. |
| **Layer 3: High-stakes hold & liquid switch** | `HoldButton` (`.hold-btn`, `.hold-fill`, `.hold-label`), `Switch` (`.sw`, `.switch`, `.is-pending`) | Pointer or keyboard (`Space` / `Enter`) press drives `--hold-p` (`0..1`) via `requestAnimationFrame` without per-frame React re-renders across `duration` (default `900ms`), firing escalating `tick` milestones at `25%`, `50%`, and `75%`, committing `onConfirm()` + `success` haptic at `100%`, and showing polite `shortHoldLabel` (`"Hold longer"`) on early release. `.switch` supports liquid thumb elongation and async pending feedback. |
| **Layer 4: Optimistic rows** | `.lrow.is-pending`, `.lrow.is-confirmed`, `.lrow.is-rejected` | Likely reversible row actions apply `.is-pending` immediately, resolve to `.is-confirmed` on commit, or run `.is-rejected` horizontal `--tactile-shake` rollback when the server rejects. Never use optimistic commits on payments, sends, or irreversible deletes (Law 10). |
| **Layer 5: Ambient acknowledgement** | `FeedbackPill` + `useFeedbackPill()` (`.fpill`, `.fpill-label`, `.fpill-dismiss`), `toast.promise()` | Top-center Dynamic Spatial Glass pill paired with permanently mounted separated polite (`role="status"`) and assertive (`role="alert"`) visually hidden live regions, rendering `.spinner`, animated `.tactile-check`, or `.tactile-warn`. Pairs with stacked `toast.promise()` for queued background jobs. |

### Intensity, Labels & Hard Floors

- **Intensity axis (`[data-tactile]`):** omit for crisp default (`0.972 / 0.92 / 4px`), set
  `data-tactile="subtle"` (`0.986 / 0.96 / 2.5px`) for dense institutional tables, or
  `data-tactile="expressive"` (`0.955 / 0.89 / 5.5px`) for touch-forward consumer flows.
- **Pure label exports (`react/labels.ts`):** `ACTION_BUTTON_LABELS` (`pending: "Working..."`,
  `success: "Saved"`, `error: "Failed · Retry"`), `HOLD_BUTTON_LABELS` (`holding: "Keep holding..."`,
  `shortHold: "Hold longer"`, `confirmed: "Confirmed"`), and `FEEDBACK_PILL_LABELS`
  (`dismiss: "Dismiss"`) stay server-importable.
- **SSR & assistive safety:** `react/haptics.ts` accesses `document`, `navigator`, `matchMedia`, and
  `AudioContext` strictly via `globalThis` so server imports never throw. Under
  `prefers-reduced-motion: reduce` or `[data-reduced-motion="true"]`, `isReducedMotion()` returns
  `true`, `triggerHaptic()` and `stampOpticalContact()` become no-ops, press scales lock to `1`,
  and shake locks to `0px`, while `HoldButton` preserves its full `duration` safety hold before
  committing. Under `prefers-reduced-transparency: reduce` / `[data-reduced-transparency="true"]`,
  `.fpill` swaps cleanly to opaque `--glass-z2-solid`. Never tint `--tactile-caustic` with chromatic
  hues (achromatic neutrality ceiling `<= 6`).

## High-craft interactions: `GooeyMelt`, `VoiceGlow`, `ImageAccordion`, `BorderBeam`, `CreateMenu`, `LiquidMetalButton`, `VoiceRing`, `FollowThroughSlider`, `ThinkingOrbs`, `ConfirmDistort`

Ten zero-dependency, Spatial Glass native interaction primitives (`npx verseva add high-craft`, pure
geometry and spring helpers in `react/high-craft-state.ts`, accessible strings in
`HIGH_CRAFT_LABELS` inside `react/labels.ts`). Every glow, beam, particle, and refraction wave tints
strictly to brand tokens (`--accent`, `--text-1..3`, `--surface*`, `--glass-*`) with zero rainbow
fills, zero runtime physics libraries, and automatic pauses when offscreen or when the tab is
hidden.

| Primitive | Class | Intended surface | Reduced-motion posture |
|---|---|---|---|
| `GooeyMelt` | `.hc-goo` | Drag-to-cluster trays and node grouping | Drops SVG metaball filter; crisp drag and static merge count |
| `VoiceGlow` | `.hc-vglow` | Voice-active prompt boxes (mic live) | Static hairline edge glow; status announced via `role="status"` |
| `ImageAccordion` | `.hc-accord` | Short 3 to 6 slice galleries | Equal widths; border/label emphasis without `flex-grow` animation |
| `BorderBeam` | `.hc-beam` | Active agent or compute prompt boxes | Static `--accent` perimeter ring while `active` is true |
| `CreateMenu` | `.hc-morph` | Compact `+ Create` action pills | Instant swap to `.hc-morph-panel` with full menu keyboard roving |
| `LiquidMetalButton` | `.hc-metal` | One primary or hero CTA per view | Static conic metallic border; click/focus ring preserved |
| `VoiceRing` | `.hc-vring` | Voice playback while assistant speaks | Static dual-contour ring with `aria-label="Speaking"` |
| `FollowThroughSlider` | `.hc-split` | Before/after visual comparison stages | Straight vertical divider locked to slider value with zero lag |
| `ThinkingOrbs` | `.hc-orbs` | Agent status (`working`, `searching`, `listening`) | Static ring or Fibonacci globe matching the current state |
| `ConfirmDistort` | `.hc-distort` | High-stakes confirms (payments, approvals, quotes) | Skips SVG displacement wave; resolves straight to committed state |

- **One signature per screen:** `BorderBeam` and `ThinkingOrbs` may coexist in an active agent
  working view because they occupy distinct regions (prompt perimeter vs status badge). Keep other
  combinations to one high-craft primitive per viewport.
- **Accessible pairing:** visual motion never carries state alone. Every working, listening,
  speaking, merged, and confirmed transition exposes text via `role="status"`, `role="alert"`,
  `aria-live="polite"`, or `role="img"` labels.
- **Motion scale & reduced transparency:** components read `--motion-scale` and honor
  `prefers-reduced-motion: reduce`, `[data-reduced-motion="true"]`, `[data-motion="paused"]`, and
  `[data-motion-sim="reduced"]`. Floating `.hc-morph-panel` swaps to opaque `--glass-z2-solid`
  under `prefers-reduced-transparency: reduce` and `[data-sim-transparency="reduce"]`.

## AI and agent ergonomics: `SuggestedPrompts`, `AgentSteps`, `ReasoningScroll`, `ApprovalCard`, `CitationPopover`, `DotMatrixLoader`

Six zero-dependency Spatial Glass primitives (`npx verseva add ai-ux`, pure helpers in
`react/ai-ux-state.ts`, strings in `AI_UX_LABELS`). Built strictly on `--glass-z1-*`, `--glass-z2-*`,
`--glass-pill-*`, `--glass-well`, `--glass-well-nested`, and single matte `--accent` (no rainbow
glows).

| Primitive | Class | Intended surface | Reduced-motion posture |
|---|---|---|---|
| `SuggestedPrompts` | `.ai-prompts` | Empty composer starter chips | Instant display; Arrow/Home/End roving intact |
| `AgentSteps` | `.ai-steps` | Truthful event-driven step progress | Instant status updates; polite `role="status"` readout |
| `ReasoningScroll` | `.ai-reason` | Bounded masked reasoning trace | Static latest lines; zero scroll animation |
| `ApprovalCard` | `.ai-approve` | Human-in-the-loop gate before AI mutation | Strictly awaits `onApprove()` before success (Law 10) |
| `CitationPopover` | `.ai-cite` | Trigger-anchored inline citations | Fades in at `--popover-origin`; Escape restores focus |
| `DotMatrixLoader` | `.ai-matrix` | Compact 3x3 patterned busy indicator | Static deterministic dot pattern + visible label |

## Craft controls: `OtpInput`, `PasswordStrengthField`, `TextMorph`, `IconSwap`, `SearchMorph`, `MagneticSlider`, `OptimisticLike`, `TravelingTooltipGroup`, `MiddleTruncate`

Zero-dependency Spatial Glass micro-controls (`npx verseva add craft-controls`, pure helpers in
`react/craft-controls-state.ts`, strings in `CRAFT_CONTROLS_LABELS`).

| Primitive | Class | Intended surface | Reduced-motion posture |
|---|---|---|---|
| `OtpInput` | `.cc-otp` | Numeric `one-time-code` auth entry | Drops error shake; preserves color, alert, check |
| `PasswordStrengthField` | `.cc-pw` | Monospace strength meter ("reward early, punish late") | Instant meter fill; errors wait for blur/submit |
| `TextMorph` | `.cc-tmorph` | Occurrence-keyed shared-letter transitions | Instant label update; `.sr-only` text always current |
| `IconSwap` | `.cc-iswap` | Dual-slot blur/scale icon toggles | Instant swap with zero blur animation |
| `SearchMorph` | `.cc-smorph` | Clear Crystal button morphing to search input | Instant expand/collapse; Escape restores focus |
| `MagneticSlider` | `.cc-mslider` | Snap-stop slider with `0.5x` pull & exact edit | Snaps cleanly with zero rubber-band pull |
| `OptimisticLike` | `.cc-like` | Immediate count roll with rollback on failure | Drops pop/roll; keeps instant state & rollback alert |
| `TravelingTooltipGroup` | `.cc-ttip` | One shared tooltip gliding across toolbar items | Jumps cleanly between anchors; Escape dismisses |
| `MiddleTruncate` | `.trunc-mid` | Preserves file extensions and trailing IDs | Static flex layout; full text on `title` |

## UX writing and microcopy

Words are interface material: cut until clear, state facts over politeness, and match risk to verbs.

- **3-part error formula:** every error message states (1) **what happened**, (2) **why** (when
  actionable, never a raw status code or stack), and (3) **the next action** to recover ("Could not
  save webhook. Endpoint returned 403; check the signing secret and retry."). Never blame the user
  ("Invalid input").
- **Reversible vs irreversible verbs:** reversible actions use reversible verbs ("Archive quote",
  "Remove widget", "Hide column"); irreversible actions name the permanent consequence and the
  object ("Delete project", "Revoke API key", "Erase Northline workspace"). Confirmation primary
  buttons repeat the title's verb; never use "OK", "Yes", or bare "Delete".
- **4-type empty state matrix:** match the empty state to its cause (first-use with one creating
  CTA; filtered/zero-match with query context and `Clear search`; cleared/inbox-zero with quiet
  closure and no CTA; permission-denied with who or what unlocks access).
- **House copy rules:**
  - Sentence case for all titles, labels, badges, and buttons (never all-caps).
  - Zero em dashes in UI copy or package docs (use colons, commas, parentheses, or short sentences).
  - **No doctrine prose in built UIs:** built surfaces render labels, counts, and data only, never
    design-system explanations.

## Specimen rule

Every component appears in the studio in every contract state, per theme. A theme that styles a
component updates its studio specimen in the same change (sync rule).
