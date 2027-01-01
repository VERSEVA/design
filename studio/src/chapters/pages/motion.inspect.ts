// Lazy-loaded structured inspect specs for the /motion Interactive Motion Lab (v3.0).
// Loaded on first intent behind Show code / Copy AI so zero bytes enter the main entry chunk.
// Every React import, CSS class, token, and CLI slug matches react/*.tsx, components.css,
// tokens.css, and registry.json verbatim.
import type { SpecimenInspect } from '../../tiles/SpecimenTile';

export const MOTION_INSPECT: Record<string, SpecimenInspect> = {
  curves: {
    cli: 'npx verseva add motion',
    css: `/* Zero-runtime CSS motion tokens (tokens.css) */
:root {
  --dur-1: 120ms; --dur-2: 200ms; --dur-3: 320ms; --dur-4: 480ms;
  --dur-exit: 150ms; --dur-fade: 120ms;
  --stagger-step: 40ms; --stagger-max: 240ms; --motion-dist: 1;
  --ease-standard: cubic-bezier(.2, 0, 0, 1);
  --ease-entrance: cubic-bezier(.16, 1, .3, 1);
  --ease-exit: cubic-bezier(.3, 0, 1, 1);
  --ease-spring-snappy: cubic-bezier(.22, 1, .36, 1);
  --ease-spring-gentle: cubic-bezier(.16, 1, .3, 1);
}

/* Progressive critically damped linear() springs (0 kB JS) */
@supports (transition-timing-function: linear(0, 1)) {
  :root:root {
    --ease-spring-snappy: linear(0, 0.246 7.5%, 0.525 16.5%, 0.728 26%, 0.858 36%, 0.934 47%, 0.973 59%, 0.991 72%, 0.998 86%, 1);
    --ease-spring-gentle: linear(0, 0.165 8%, 0.398 17.5%, 0.608 27.5%, 0.765 38%, 0.871 49%, 0.936 60.5%, 0.972 72.5%, 0.99 85%, 1);
  }
}`,
    react: `import { Stagger, Reveal, NumberRoll } from '@verseva/design/react/motion';

/* CSS tokens drive every transition with zero JS physics runtime */
<button type="button" className="btn btn-primary">
  Uses --dur-1 and --ease-standard
</button>`,
    keys: [
      ['Tab', 'Move across filter chips, scrubber, and curve cards'],
      ['ArrowLeft / ArrowRight', 'Scrub curve progress 0 to 100%'],
      ['Enter / Space', 'Play race or solo-focus a curve card'],
    ],
    aria: [
      'role="slider" via native <input type="range">',
      'aria-pressed on filter and duration chips',
      'prefers-reduced-motion zeroes --dur-* and --motion-dist',
    ],
    states: ['1x normal', '0.25x slow-mo', 'reduced-motion', 'scrubbing', 'solo-focus'],
    aiSpec: `part: motion (curves & 17 tokens)
install: npx verseva add motion
classes: .mo-rise .mo-st .mo-lines
tokens: --dur-1 --dur-2 --dur-3 --dur-4 --dur-exit --dur-fade --stagger-step --stagger-max --motion-dist --motion-scale --ease-standard --ease-emph --ease-spring --ease-spring-snappy --ease-spring-gentle --ease-entrance --ease-exit --ease-back
rule: transform and opacity only; 0 kB JS spring physics via @supports linear(); reduced-motion zeroes durations and travel`,
  },

  interruptible: {
    cli: 'npx verseva add motion',
    css: `/* Interruptible: CSS transitions retarget smoothly from mid-flight velocity */
.puck-transition {
  transform: translateX(var(--target-x, 0px));
  transition: transform var(--dur-3) var(--ease-spring-snappy);
}

/* Avoid for interactive retargeting: re-triggered keyframes restart from origin */
@media (prefers-reduced-motion: reduce) {
  .puck-transition { transition: none; }
}`,
    react: `const [pos, setPos] = useState<'a' | 'b' | 'c'>('a');
const offset = pos === 'a' ? 0 : pos === 'b' ? travel / 2 : travel;

<div
  className="puck-transition"
  style={{ transform: \`translateX(\${offset}px)\` }}
/>`,
    keys: [
      ['Tab', 'Move between Position A, B, C and Ping-pong'],
      ['Enter / Space', 'Retarget mid-flight or toggle rapid ping-pong'],
    ],
    aria: [
      'aria-pressed on active waypoint and ping-pong toggle',
      'aria-live="polite" on mid-flight reversal counter',
    ],
    states: ['idle', 'in-flight', 'retargeted', 'ping-pong', 'reduced-motion'],
    aiSpec: `part: motion (interruptible transitions)
install: npx verseva add motion
classes: .btn .btn-secondary .badge .ok .err
tokens: --dur-3 --ease-spring-snappy --motion-dist
rule: prefer CSS transitions over keyframes for any state a user can interrupt mid-flight`,
  },

  overlays: {
    cli: 'npx verseva add modal drawer sheet',
    css: `/* Asymmetric overlay choreography: gentle spring in, fast accelerated exit */
.drawer {
  transition: opacity var(--dur-2) var(--ease-entrance),
              transform var(--dur-2) var(--ease-spring-gentle),
              display var(--dur-2) allow-discrete;
}
.drawer[hidden] {
  opacity: 0;
  transform: translateX(calc(16px * var(--dir) * var(--motion-dist)));
  transition: opacity var(--dur-exit) var(--ease-exit),
              transform var(--dur-exit) var(--ease-exit),
              display var(--dur-exit) allow-discrete;
}`,
    react: `import { Modal } from '@verseva/design/react/modal';
import { Drawer } from '@verseva/design/react/drawer';
import { Sheet } from '@verseva/design/react/sheet';

<Modal
  open={open}
  onClose={() => setOpen(false)}
  title="Archive release?"
  footerStart={<button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>}
  footer={<button type="button" className="btn btn-primary" onClick={archive}>Archive release</button>}
>
  <p>Moves v3.0.0-rc1 to the archive. Deployments stay intact.</p>
</Modal>`,
    keys: [
      ['Escape', 'Close live dialog and restore trigger focus'],
      ['Tab / Shift+Tab', 'Trap focus inside native top-layer <dialog>'],
      ['ArrowLeft / ArrowRight', 'Switch preview between Modal, Drawer, Sheet'],
    ],
    aria: [
      'native <dialog> (showModal top layer)',
      'aria-labelledby title',
      '44x44px top-end Close button',
      'Split-End footer: Cancel (.btn-secondary) inline-start, primary inline-end',
    ],
    states: ['closed', 'entering', 'open', 'exiting', 'reduced-motion'],
    aiSpec: `part: modal / drawer / sheet choreography
install: npx verseva add modal drawer sheet
classes: .ovl .modal .drawer .sheet .glass .hd .bd .ft .ft-start .ft-end .drawer-hd .drawer-bd .drawer-ft .grab .btn .btn-secondary .btn-primary
tokens: --dur-1 --dur-2 --dur-3 --dur-exit --ease-standard --ease-spring-gentle --ease-exit --motion-dist --z-scrim --z-overlay --r-lg
rule: enter on --ease-spring-gentle, exit faster on --dur-exit --ease-exit; Cancel (.btn-secondary) first in .ft/.drawer-ft`,
  },

  toasts: {
    cli: 'npx verseva add toast',
    css: `/* Toast enter/exit with @starting-style and GPU countdown scaleX */
.toast {
  transition: opacity var(--dur-2) var(--ease-entrance),
              transform var(--dur-2) var(--ease-spring-gentle),
              display var(--dur-2) allow-discrete;
}
.toast[hidden] {
  opacity: 0;
  transform: translateY(calc(8px * var(--motion-dist)));
  transition: opacity var(--dur-exit) var(--ease-exit),
              transform var(--dur-exit) var(--ease-exit),
              display var(--dur-exit) allow-discrete;
}
@starting-style {
  .toast:not([hidden]) { opacity: 0; transform: translateY(calc(8px * var(--motion-dist))); }
}`,
    react: `import { ToastProvider, useToast } from '@verseva/design/react/toast';

const toast = useToast();
toast({ tone: 'ok', text: 'Release published' });
toast({ tone: 'info', text: 'Draft archived', action: { label: 'Undo', onClick: restore } });
toast({ tone: 'err', text: 'Webhook delivery failed' });`,
    keys: [
      ['Escape', 'Dismiss active toast'],
      ['Tab', 'Focus Undo action or dismiss button (pauses countdown)'],
    ],
    aria: [
      'role="status" aria-live="polite" (ok / info)',
      'role="alert" (err, persistent until dismissed)',
      'Countdown pauses on pointer hover and keyboard focus',
    ],
    states: ['ok (timed)', 'info + Undo (timed)', 'err (persistent)', 'paused', 'dismissed'],
    aiSpec: `part: toast choreography
install: npx verseva add toast
classes: .toastwrap .toast .toast-act .dot .ok .info .err
tokens: --dur-2 --dur-exit --ease-entrance --ease-spring-gentle --ease-exit --motion-dist --z-toast --r-md
rule: pause timers on hover/focus; err toasts persist until dismissed; Escape dismisses`,
  },

  selection: {
    cli: 'npx verseva add segmented tabs',
    css: `/* GPU spring-gliding indicators inside .seg and .tabbar (zero deps, RTL-safe) */
.seg-indicator {
  inset-inline-start: 0;
  transition: transform var(--dur-2) var(--ease-spring-snappy),
              width var(--dur-2) var(--ease-spring-snappy);
}
.tabbar-indicator {
  inset-inline-start: 0;
  background: var(--accent);
  transition: transform var(--dur-2) var(--ease-spring-snappy);
}`,
    react: `import { Segmented } from '@verseva/design/react/segmented';
import { Tabs } from '@verseva/design/react/tabs';

<Segmented options={['Day', 'Week', 'Month', 'Year']} value={win} onChange={setWin} aria-label="Window" />
<Tabs
  items={[
    { value: 'overview', label: 'Overview' },
    { value: 'tokens', label: 'Tokens' },
    { value: 'specs', label: 'Specs' },
    { value: 'history', label: 'History' },
  ]}
  value={tab}
  onChange={setTab}
  panelId="spec-panel"
/>`,
    keys: [
      ['ArrowLeft / ArrowRight', 'Move selection (RTL-aware)'],
      ['Home / End', 'Jump to first or last item'],
    ],
    aria: [
      'role="radiogroup" + aria-checked (Segmented)',
      'role="tablist" + aria-selected + aria-controls (Tabs)',
      'aria-hidden="true" on gliding indicator span',
    ],
    states: ['SSR static fallback', 'measured glide', 'focus-visible', 'rtl', 'reduced-motion'],
    aiSpec: `part: segmented / tabs gliding indicators
install: npx verseva add segmented tabs
classes: .seg .seg-indicator .tabbar .tabbar-indicator
tokens: --dur-1 --dur-2 --ease-standard --ease-spring-snappy --accent --r-pill --dir
rule: GPU transform-only glide on --ease-spring-snappy; static CSS fallback before hydration; instant snap under reduced motion`,
  },

  tactile: {
    cli: 'npx verseva add button',
    css: `/* Two tactile press idioms (Law 8) + width-locked loading state */
.btn:active { transform: translateY(calc(1px * var(--motion-dist))); }
.ibtn:active { transform: scale(.94); }
.btn:disabled { transform: none; cursor: not-allowed; }`,
    react: `import { Button } from '@verseva/design/react/button';

<Button variant="primary" loading={saving} loadingLabel="Saving changes" onClick={save}>
  Save changes
</Button>
<Button variant="primary" disabled>Disabled</Button>`,
    keys: [
      ['Enter / Space', 'Trigger save cycle or press control'],
      ['Tab', 'Move between stateful CTA, rollback toggle, and press pad'],
    ],
    aria: [
      'aria-busy="true" while saving',
      'aria-live="polite" status announcement for Saved / Rolled back',
      'aria-label on icon-only .ibtn control',
    ],
    states: ['idle', 'saving (width-locked)', 'saved', 'error-rollback', 'pressed', 'disabled'],
    aiSpec: `part: stateful button & tactile press
install: npx verseva add button
classes: .btn .btn-primary .btn-secondary .btn-destructive .ibtn .spinner .sm
tokens: --dur-1 --dur-2 --ease-standard --ease-spring-snappy --motion-dist --control-h --r-btn
rule: lock button width during loading via inline-grid; .btn sits down 1px, .ibtn compresses scale(.94), disabled stays still`,
  },

  disclosure: {
    cli: 'npx verseva add motion',
    css: `/* Auto-height disclosure via fr track + 40ms capped stagger */
.grow-y { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--dur-2) var(--ease-exit); }
.grow-y.open { grid-template-rows: 1fr; transition: grid-template-rows var(--dur-3) var(--ease-entrance); }
.grow-y > * { min-height: 0; overflow: hidden; }

.mo-st > * { animation: dc-rise var(--dur-3) var(--ease-entrance) backwards; }
.mo-st > *:nth-child(2) { animation-delay: min(calc(var(--stagger-step) * 1), var(--stagger-max)); }
.mo-st > *:nth-child(n+7) { animation-delay: var(--stagger-max); }`,
    react: `import { Stagger } from '@verseva/design/react/motion';

<div className={open ? 'grow-y open' : 'grow-y'}>
  <div>{content}</div>
</div>

<Stagger key={replayGen}>
  {items.map((item) => <div className="card" key={item.id}>{item.label}</div>)}
</Stagger>`,
    keys: [
      ['Enter / Space', 'Toggle disclosure or replay staggered list'],
      ['Tab', 'Move between disclosure trigger, item count chips, and Replay'],
    ],
    aria: [
      'aria-expanded + aria-controls on disclosure trigger',
      'hidden children receive visibility: hidden while collapsed',
    ],
    states: ['open (default)', 'collapsed', '4 / 6 / 8 items', 'capped at 240ms', 'reduced-motion'],
    aiSpec: `part: disclosure (.grow-y) & stagger (.mo-st)
install: npx verseva add motion
classes: .grow-y .open .mo-st .mo-rise
tokens: --dur-2 --dur-3 --ease-entrance --ease-exit --stagger-step --stagger-max --motion-dist
rule: animate grid-template-rows 0fr to 1fr (never max-height); stagger step 40ms capped at 240ms`,
  },

  transitions: {
    cli: 'npx verseva add motion',
    css: `/* Scoped view-transition-name for shared-surface morphs */
.shared-card { view-transition-name: vsv-mo-card; }

@media (prefers-reduced-motion: reduce) {
  .shared-card { view-transition-name: none; }
}`,
    react: `import { useViewTransition } from '@verseva/design/react/motion';

const vt = useViewTransition({ durationMs: 320 });
const toggle = () => {
  void vt.start(() => setExpanded((v) => !v));
};`,
    keys: [
      ['Enter / Space', 'Trigger theme wipe from button center or morph shared card'],
      ['Tab', 'Move between wipe pad and layout morph toggle'],
    ],
    aria: [
      'aria-expanded on card morph toggle',
      'Bypasses document.startViewTransition under reduced motion or unsupported browsers',
    ],
    states: ['supported', 'fallback', 'compact', 'expanded', 'reduced-motion'],
    aiSpec: `part: view transitions (useViewTransition)
install: npx verseva add motion
classes: .btn .btn-secondary .card .badge
tokens: --dur-3 --dur-4 --ease-entrance
rule: wrap state updates in useViewTransition().start() with durationMs option; fallback cleanly when unsupported or reduced`,
  },

  numbers: {
    cli: 'npx verseva add motion',
    css: `/* Digit-column roll, sequenced text swap, and masked line reveal */
.ticker .td { transform: translateY(calc(var(--d, 0) * -1em)); transition: transform var(--dur-4) var(--ease-emph); }
.xswap > span { grid-area: 1 / 1; transition: opacity var(--dur-1) var(--ease-standard); }
.xswap .xa { transition-delay: var(--dur-1); }
.xswap.on .xa { opacity: 0; transition-delay: 0ms; }
.xswap.on .xb { opacity: 1; transition-delay: var(--dur-1); }`,
    react: `import { NumberRoll, Reveal } from '@verseva/design/react/motion';

<NumberRoll value={112} />

<button type="button" className="btn btn-secondary sm" aria-pressed={swapped} onClick={() => setSwapped((v) => !v)}>
  <span className={swapped ? 'xswap on' : 'xswap'}>
    <span className="xa">v3.0.0 · stable</span>
    <span className="xb" aria-hidden="true">494a5f5 · signed</span>
  </span>
</button>

<Reveal lines={['Motion explains,', 'never performs.']} onView={false} />`,
    keys: [
      ['Enter / Space', 'Step NumberRoll, toggle text swap, or replay line reveal'],
    ],
    aria: [
      '.sr-only live numeric value alongside aria-hidden digit columns',
      'aria-pressed on interactive text swap button (works on touch and keyboard)',
    ],
    states: ['rolling', 'swapped', 'masked-in', 'reduced-motion'],
    aiSpec: `part: NumberRoll, .xswap, Reveal
install: npx verseva add motion
classes: .ticker .td .xswap .xa .xb .on .mo-lines .in
tokens: --dur-1 --dur-4 --stagger-step --stagger-max --ease-standard --ease-emph --ease-entrance
rule: pair aria-hidden digit wheels with .sr-only text; support both hover and tap/keyboard on .xswap`,
  },

  pointer: {
    cli: 'npx verseva add motion skeleton',
    css: `/* Pointer tracking writes --mx/--my and transform only; CSS owns the light and settle */
.spot::after {
  background: radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%),
    color-mix(in srgb, var(--accent) 10%, transparent), transparent 65%);
  transition: opacity var(--dur-3) var(--ease-standard);
}
.magnet { display: inline-block; }
.beam::before { animation: dc-beam 4s linear infinite; }`,
    react: `import { Spotlight, Magnetic } from '@verseva/design/react/motion';
import { Skeleton } from '@verseva/design/react/skeleton';

<Spotlight className="spot-grid">
  <div className="spot">Card A</div>
  <div className="spot">Card B</div>
</Spotlight>

<Magnetic strength={0.3}>
  <button type="button" className="btn btn-primary sm">Come closer</button>
</Magnetic>

<Skeleton width="68%" />`,
    keys: [
      ['Enter / Space', 'Toggle Skeleton Resolve / Reload'],
      ['Tab', 'Move between Magnetic button and Skeleton toggle'],
    ],
    aria: [
      'aria-busy="true" while skeleton is loading',
      'Spotlight halo and ambient beam disable cleanly under prefers-reduced-motion',
    ],
    states: ['pointer-tracking', 'settling (--ease-back)', 'skeleton', 'resolved', 'ambient-paused'],
    aiSpec: `part: Spotlight, Magnetic, Skeleton, Ambient beam
install: npx verseva add motion skeleton
classes: .spot .magnet .skel .mo-rise .beam
tokens: --dur-3 --dur-4 --ease-standard --ease-back --accent --surface-2 --r-md
rule: coalesce pointer rect reads to one rAF per frame; cache Magnetic home rect on pointerenter; pause ambient loops under reduced motion`,
  },

  'tactile-haptics': {
    cli: 'npx verseva add action-button hold-button feedback-pill haptics',
    css: `/* 5-Layer Tactile Haptics tokens + intensity axis (tokens.css, 3.3.0) */
:root {
  --tactile-press-scale: 0.972;
  --tactile-icon-scale: 0.92;
  --tactile-caustic: rgba(255, 255, 255, 0.22);
  --tactile-shake: 4px;
}
[data-tactile="subtle"] { --tactile-press-scale: 0.986; --tactile-icon-scale: 0.96; --tactile-shake: 2.5px; }
[data-tactile="expressive"] { --tactile-press-scale: 0.955; --tactile-icon-scale: 0.89; --tactile-shake: 5.5px; }`,
    react: `import { ActionButton } from '@verseva/design/react/action-button';
import { HoldButton } from '@verseva/design/react/hold-button';
import { FeedbackPill, useFeedbackPill } from '@verseva/design/react/feedback-pill';
import { useToast } from '@verseva/design/react/toast';

const pill = useFeedbackPill();
const toast = useToast();

<ActionButton onClick={saveChanges}>Save changes</ActionButton>
<HoldButton duration={900} onConfirm={deleteItem}>Hold to delete</HoldButton>
<FeedbackPill {...pill.props} />`,
    keys: [
      ['Enter / Space', 'Activate ActionButton or hold HoldButton for 900ms'],
      ['ArrowLeft / ArrowRight', 'Switch intensity (Subtle / Standard / Expressive)'],
      ['Escape', 'Dismiss active stacked toast'],
    ],
    aria: [
      'aria-busy="true" and separated polite/alert live regions on ActionButton',
      '900ms hold duration preserved under prefers-reduced-motion on HoldButton',
      'role="status" polite switching to role="alert" on error in FeedbackPill',
      'opt-in Web Audio synthesis (sound: true, off by default)',
    ],
    states: ['subtle', 'standard', 'expressive', 'pending', 'success', 'error', 'holding', 'reduced-motion'],
    aiSpec: `part: tactile-haptics (5 layers)
install: npx verseva add action-button hold-button feedback-pill haptics toast switch
classes: .action-btn .hold-btn .hold-fill .hold-label .fpill .tactile-check .tactile-err .tactile-warn .is-pending .is-confirmed .is-rejected .toast-drain
tokens: --tactile-press-scale --tactile-icon-scale --tactile-caustic --tactile-shake --dur-1 --dur-2 --ease-spring-snappy --glass-z2-fill --glass-z2-blur --z-toast
rule: strictly achromatic optical caustics; width-locked async buttons; opt-in Web Audio off by default; zero motion/audio under prefers-reduced-motion`,
  },

  'gooey-melt': {
    cli: 'npx verseva add high-craft',
    css: `.hc-goo { border-radius: var(--r-bento); background: var(--glass-well); border: 1px solid var(--glass-well-border); }`,
    react: `import { GooeyMelt } from '@verseva/design/react/high-craft';

<GooeyMelt items={items} mergeThreshold={74} aria-label="Draggable cluster nodes" />`,
    keys: [['ArrowLeft / ArrowRight / ArrowUp / ArrowDown', 'Nudge the focused node by 20px']],
    aria: ['role="status" live region announces cluster merge count', 'unfiltered button layer keeps labels and focus rings crisp'],
    states: ['separate', 'merging', 'merged', 'reduced-motion'],
    aiSpec: `part: GooeyMelt
install: npx verseva add high-craft
classes: .hc-goo .hc-goo-layer .hc-goo-blob .hc-goo-item
tokens: --accent --accent-ink --focus --glass-well --glass-well-border --r-bento --r-pill --dur-1
rule: isolate SVG metaball filter on background blob layer only; omit filter under prefers-reduced-motion`,
  },

  'voice-glow': {
    cli: 'npx verseva add high-craft',
    css: `.hc-vglow-edge { opacity: calc(var(--hc-level, 0) * 0.92); transform: scaleY(calc(0.22 + var(--hc-level, 0) * 0.78)); }`,
    react: `import { VoiceGlow } from '@verseva/design/react/high-craft';

<VoiceGlow listening={listening} level={level}>
  <span>Ask anything</span>
</VoiceGlow>`,
    keys: [['Tab', 'Focus prompt box controls']],
    aria: ['role="status" announces Listening while active', 'brand-tinted bottom glow only, never rainbow'],
    states: ['idle', 'listening', 'reduced-motion'],
    aiSpec: `part: VoiceGlow
install: npx verseva add high-craft
classes: .hc-vglow .hc-vglow-body .hc-vglow-edge
tokens: --accent --surface --hairline-strong --r-bento --r-inner --dur-1
rule: drive bottom-edge glow with opacity and scaleY only; static hairline glow under prefers-reduced-motion`,
  },

  'image-accordion': {
    cli: 'npx verseva add high-craft',
    css: `.hc-accord-slice { flex: 1 1 0%; transition: flex-grow var(--dur-4) var(--ease-spring-snappy); }`,
    react: `import { ImageAccordion } from '@verseva/design/react/high-craft';

<ImageAccordion items={items} defaultActiveId="snow" aria-label="Surface slices" />`,
    keys: [['ArrowLeft / ArrowRight', 'Move and expand adjacent slice'], ['Home / End', 'Jump to first or last slice']],
    aria: ['role="group" container', 'aria-pressed on the active slice button'],
    states: ['rest', 'hover/focus', 'active', 'reduced-motion'],
    aiSpec: `part: ImageAccordion
install: npx verseva add high-craft
classes: .hc-accord .hc-accord-slice .hc-accord-img .hc-accord-label
tokens: --surface --surface-sunken --surface-2 --accent-fill --accent-ink --r-bento --r-inner --dur-4 --ease-spring-snappy
rule: keep gallery rows short (3 to 6 slices); neutralize flex-grow transitions under prefers-reduced-motion`,
  },

  'border-beam': {
    cli: 'npx verseva add high-craft',
    css: `.hc-beam-rotor { animation: dc-hc-beam var(--hc-beam-dur) linear infinite; }`,
    react: `import { BorderBeam } from '@verseva/design/react/high-craft';

<BorderBeam active={working}>
  <div>Agent prompt</div>
</BorderBeam>`,
    keys: [['Tab', 'Focus prompt box controls']],
    aria: ['role="status" aria-live="polite" announces Working while active'],
    states: ['idle', 'working', 'reduced-motion'],
    aiSpec: `part: BorderBeam
install: npx verseva add high-craft
classes: .hc-beam .hc-beam-ring .hc-beam-rotor .hc-beam-body
tokens: --accent --surface --hairline --hairline-strong --r-bento
rule: animate transform rotate only; stop immediately when idle; static accent ring under prefers-reduced-motion`,
  },

  'create-menu': {
    cli: 'npx verseva add high-craft',
    css: `.hc-morph-panel { background: var(--glass-z2-fill); backdrop-filter: var(--glass-z2-blur); border-radius: var(--r-bento); }`,
    react: `import { CreateMenu } from '@verseva/design/react/high-craft';

<CreateMenu label="Create" items={items} onSelect={handleSelect} />`,
    keys: [['Enter / Space', 'Open menu or select item'], ['ArrowDown / ArrowUp / Home / End', 'Rove menu items'], ['Escape', 'Close menu and restore trigger focus']],
    aria: ['aria-haspopup="menu" and aria-expanded on pill trigger', 'role="menu" and role="menuitem" items', 'quiet 2px inline-start --focus rail on keyboard navigation'],
    states: ['closed', 'open', 'kb-active', 'reduced-motion', 'reduced-transparency'],
    aiSpec: `part: CreateMenu
install: npx verseva add high-craft
classes: .hc-morph .hc-morph-shell .hc-morph-pill .hc-morph-panel .hc-morph-item .hc-morph-hint
tokens: --glass-z2-fill --glass-z2-blur --glass-z2-border --glass-z2-shadow --focus --wash-hover --wash-active --r-pill --r-bento --r-inner
rule: neutral Law 3 menu selection; solid --glass-z2-solid fallback under reduced transparency`,
  },

  'liquid-metal': {
    cli: 'npx verseva add high-craft',
    css: `.hc-metal-ring { will-change: transform; border-radius: var(--r-pill); }`,
    react: `import { LiquidMetalButton } from '@verseva/design/react/high-craft';

<LiquidMetalButton onClick={launch}>Start workspace</LiquidMetalButton>`,
    keys: [['Enter / Space', 'Activate primary CTA']],
    aria: ['native <button type="button">', 'focus-visible outline ring preserved'],
    states: ['rest', 'pointer-near', 'pressed', 'reduced-motion'],
    aiSpec: `part: LiquidMetalButton
install: npx verseva add high-craft
classes: .hc-metal .hc-metal-ring .hc-metal-label
tokens: --text-1 --text-2 --accent --surface --surface-3 --r-pill --tactile-press-scale
rule: reserve for one primary or hero CTA per view; skip magnetic bend on touch and reduced motion`,
  },

  'voice-ring': {
    cli: 'npx verseva add high-craft',
    css: `.hc-vring { border-radius: var(--r-pill); background: var(--glass-well); border: 1px solid var(--glass-well-border); }`,
    react: `import { VoiceRing } from '@verseva/design/react/high-craft';

<VoiceRing speaking={speaking} audio={audioEl} size={124} />`,
    keys: [['Tab', 'Focus playback controls']],
    aria: ['role="img" with dynamic Idle / Speaking label', 'polite live region announces Speaking'],
    states: ['idle', 'speaking', 'reduced-motion'],
    aiSpec: `part: VoiceRing
install: npx verseva add high-craft
classes: .hc-vring .hc-vring-canvas
tokens: --accent --text-3 --glass-well --glass-well-border --r-pill
rule: cache MediaElementAudioSourceNode via WeakMap per audio element; pause rAF when offscreen or hidden`,
  },

  'follow-through': {
    cli: 'npx verseva add high-craft',
    css: `.hc-split-handle { inset-inline-start: var(--hc-split-x); min-width: 44px; min-height: 44px; }`,
    react: `import { FollowThroughSlider } from '@verseva/design/react/high-craft';

<FollowThroughSlider before={beforeNode} after={afterNode} />`,
    keys: [['ArrowLeft / ArrowRight', 'Adjust split by 5%'], ['Home / End', 'Jump to 4% or 96%']],
    aria: ['role="slider" with aria-valuemin, aria-valuemax, aria-valuenow', '44px touch handle target'],
    states: ['idle', 'dragging', 'settling', 'reduced-motion'],
    aiSpec: `part: FollowThroughSlider
install: npx verseva add high-craft
classes: .hc-split .hc-split-pane .hc-split-before .hc-split-after .hc-split-svg .hc-split-line .hc-split-handle .hc-split-grip
tokens: --text-1 --bg --surface-sunken --surface-2 --glass-well-border --r-bento --r-pill --e-2
rule: clip the after layer to the same lagged quadratic path as the divider stroke; straight line under reduced motion`,
  },

  'thinking-orbs': {
    cli: 'npx verseva add high-craft',
    css: `.hc-orbs { border-radius: var(--r-bento); background: var(--glass-well); border: 1px solid var(--glass-well-border); }`,
    react: `import { ThinkingOrbs } from '@verseva/design/react/high-craft';

<ThinkingOrbs state="working" size={120} />`,
    keys: [['Tab', 'Focus state switchers']],
    aria: ['role="img" label matches Working, Searching, or Listening', 'canvas omitted in idle state'],
    states: ['working', 'searching', 'listening', 'idle', 'reduced-motion'],
    aiSpec: `part: ThinkingOrbs
install: npx verseva add high-craft
classes: .hc-orbs .hc-orbs-canvas
tokens: --accent --glass-well --glass-well-border --r-bento
rule: cap particles at 48; ring for working, Fibonacci globe for searching/listening; pause offscreen or hidden`,
  },

  'confirm-distort': {
    cli: 'npx verseva add high-craft',
    css: `.hc-distort { border-radius: var(--r-bento); background: var(--glass-well); border: 1px solid var(--glass-well-border); }`,
    react: `import { ConfirmDistort } from '@verseva/design/react/high-craft';

<ConfirmDistort confirmLabel="Submit quote" doneTitle="Quote submitted." onConfirm={submit}>
  <p>Quote total</p>
</ConfirmDistort>`,
    keys: [['Enter / Space', 'Trigger high-stakes confirmation']],
    aria: ['role="status" announces completion', 'role="alert" exposes failure recovery message'],
    states: ['idle', 'wave', 'done', 'error', 'reduced-motion'],
    aiSpec: `part: ConfirmDistort
install: npx verseva add high-craft
classes: .hc-distort .hc-distort-stage .hc-distort-done .hc-distort-mark .hc-distort-err .hc-distort-acts
tokens: --glass-well --glass-well-border --text-1 --success --danger --r-bento --r-pill
rule: reserve for high-stakes confirms only (payments, approvals, quotes); skip SVG wave under prefers-reduced-motion`,
  },
};
