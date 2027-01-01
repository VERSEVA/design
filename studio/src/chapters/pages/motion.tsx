// Interactive Motion Lab (/motion, v3.2): sticky Spatial Glass playback control bar
// (1x / 0.25x Slow-Mo / Reduced Motion) cascading --motion-scale, --dur-*, --stagger-*,
// and --motion-dist across CSS and JS demos in 4 grouped, hole-free bento sections.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ActionButton, type ActionState } from '../../../../react/action-button';
import { FeedbackPill, useFeedbackPill } from '../../../../react/feedback-pill';
import { stampOpticalContact, triggerHaptic, type TactileWeight } from '../../../../react/haptics';
import { HoldButton } from '../../../../react/hold-button';
import {
  BorderBeam,
  ConfirmDistort,
  CreateMenu,
  FollowThroughSlider,
  GooeyMelt,
  ImageAccordion,
  LiquidMetalButton,
  ThinkingOrbs,
  VoiceGlow,
  VoiceRing,
  levelToDb,
  type ThinkingOrbsState,
} from '../../../../react/high-craft';
import {
  AgentSteps,
  ApprovalCard,
  CitationPopover,
  DotMatrixLoader,
  ReasoningScroll,
  SuggestedPrompts,
  type AgentStepItem,
  type DotMatrixPattern,
} from '../../../../react/ai-ux';
import {
  IconSwap,
  MagneticSlider,
  OptimisticLike,
  OtpInput,
  PasswordStrengthField,
  SearchMorph,
  TextMorph,
  TravelingTooltipGroup,
  TravelingTooltipItem,
  type OtpStatus,
} from '../../../../react/craft-controls';
import { Magnetic, NumberRoll, Reveal, Spotlight, Stagger, useViewTransition } from '../../../../react/motion';
import { Modal } from '../../../../react/modal';
import { Segmented } from '../../../../react/segmented';
import { Switch } from '../../../../react/switch';
import { Tabs, type TabItem } from '../../../../react/tabs';
import { ToastProvider, useToast } from '../../../../react/toast';
import { isRtl } from '../../../../react/inert';
import { cx } from '../../../../react/cx';
import { NativeChapter } from '../NativeChapter';
import { chapterThemeWipe } from '../themeWipe';
import { usePauseMotion } from '../../theme';
import { SpecimenGrid, SpecimenTile as BaseSpecimenTile, tileIcon, type SpecimenInspect, type SpecimenTileProps } from '../../tiles/SpecimenTile';
import './motion.css';

export const SAMPLED = [
  'curves',
  'interruptible',
  'overlays',
  'toasts',
  'selection',
  'tactile',
  'disclosure',
  'transitions',
  'numbers',
  'pointer',
  'tactile-haptics',
  'voice-glow',
  'image-accordion',
  'gooey-melt',
  'border-beam',
  'create-menu',
  'liquid-metal',
  'voice-ring',
  'follow-through',
  'thinking-orbs',
  'confirm-distort',
  'suggested-prompts',
  'agent-steps',
  'reasoning-scroll',
  'approval-card',
  'citation-popover',
  'dot-matrix',
  'otp-input',
  'password-strength',
  'text-morph',
  'icon-swap',
  'search-morph',
  'magnetic-slider',
  'optimistic-like',
  'traveling-tooltip',
] as const;

let inspectCache: Promise<Record<string, SpecimenInspect>> | undefined;
const inspectFor = (id: string) => () =>
  (inspectCache ??= import('./motion.inspect').then(
    (m) => m.MOTION_INSPECT,
    (err) => { inspectCache = undefined; throw err; },
  )).then((all) => all[id]);

const SpecimenTile = (props: SpecimenTileProps) => (
  <BaseSpecimenTile level={props.level ?? 3} inspect={props.id ? inspectFor(props.id) : undefined} brief {...props} />
);

const ICON = tileIcon(<path d="M4 19c6 0 6-14 16-14" />);
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/* ---- Motion simulation context (shared across all 10 lab tiles) ---- */
type SimMode = 'normal' | 'slow' | 'reduced';
interface MotionSimState {
  mode: SimMode;
  scale: number;
  reduced: boolean;
}

const MotionSimContext = createContext<MotionSimState>({ mode: 'normal', scale: 1, reduced: false });
const useMotionSim = () => useContext(MotionSimContext);

const SIM_OPTIONS = ['1x', '0.25x Slow-Mo', 'Reduced Motion'];
const LABEL_TO_MODE: Record<string, SimMode> = {
  '1x': 'normal',
  '0.25x Slow-Mo': 'slow',
  'Reduced Motion': 'reduced',
};
const MODE_TO_LABEL: Record<SimMode, string> = {
  normal: '1x',
  slow: '0.25x Slow-Mo',
  reduced: 'Reduced Motion',
};

const SIM_VARS_SLOW: ReadonlyArray<readonly [string, string]> = [
  ['--motion-scale', '4'],
  ['--dur-1', '480ms'],
  ['--dur-2', '800ms'],
  ['--dur-3', '1280ms'],
  ['--dur-4', '1920ms'],
  ['--dur-exit', '600ms'],
  ['--dur-fade', '480ms'],
  ['--stagger-step', '160ms'],
  ['--stagger-max', '960ms'],
  ['--motion-dist', '1'],
];

const SIM_VARS_REDUCED: ReadonlyArray<readonly [string, string]> = [
  ['--motion-scale', '0'],
  ['--motion-dist', '0'],
  ['--dur-1', '0ms'],
  ['--dur-2', '0ms'],
  ['--dur-3', '0ms'],
  ['--dur-4', '0ms'],
  ['--dur-exit', '0ms'],
  ['--dur-fade', '0ms'],
  ['--stagger-step', '0ms'],
  ['--stagger-max', '0ms'],
];

const SIM_PROP_NAMES = SIM_VARS_SLOW.map(([k]) => k);

function formatMs(ms: number): string {
  const n = Math.round(ms);
  return `${n.toLocaleString('en-US')}ms`;
}

/* ---- Curve definitions & mathematical evaluators (exact tokens.css parity) ---- */
interface CurveDef {
  token: string;
  feel: string;
  core: boolean;
  kind: 'bezier' | 'linear';
  bezier?: readonly [number, number, number, number];
  stops?: ReadonlyArray<readonly [number, number]>;
  cssValue: string;
  fallback?: string;
}

const CURVES: ReadonlyArray<CurveDef> = [
  {
    token: '--ease-standard',
    feel: 'Default',
    core: true,
    kind: 'bezier',
    bezier: [0.2, 0, 0, 1],
    cssValue: 'cubic-bezier(.2, 0, 0, 1)',
  },
  {
    token: '--ease-entrance',
    feel: 'Decelerate',
    core: true,
    kind: 'bezier',
    bezier: [0.16, 1, 0.3, 1],
    cssValue: 'cubic-bezier(.16, 1, .3, 1)',
  },
  {
    token: '--ease-exit',
    feel: 'Accelerate',
    core: true,
    kind: 'bezier',
    bezier: [0.3, 0, 1, 1],
    cssValue: 'cubic-bezier(.3, 0, 1, 1)',
  },
  {
    token: '--ease-spring-snappy',
    feel: 'Zero overshoot',
    core: true,
    kind: 'linear',
    stops: [
      [0, 0], [0.075, 0.246], [0.165, 0.525], [0.26, 0.728], [0.36, 0.858],
      [0.47, 0.934], [0.59, 0.973], [0.72, 0.991], [0.86, 0.998], [1, 1],
    ],
    cssValue: 'linear(0, 0.246 7.5%, 0.525 16.5%, 0.728 26%, 0.858 36%, 0.934 47%, 0.973 59%, 0.991 72%, 0.998 86%, 1)',
    fallback: 'cubic-bezier(.22, 1, .36, 1)',
  },
  {
    token: '--ease-spring-gentle',
    feel: 'Soft settle',
    core: true,
    kind: 'linear',
    stops: [
      [0, 0], [0.08, 0.165], [0.175, 0.398], [0.275, 0.608], [0.38, 0.765],
      [0.49, 0.871], [0.605, 0.936], [0.725, 0.972], [0.85, 0.99], [1, 1],
    ],
    cssValue: 'linear(0, 0.165 8%, 0.398 17.5%, 0.608 27.5%, 0.765 38%, 0.871 49%, 0.936 60.5%, 0.972 72.5%, 0.99 85%, 1)',
    fallback: 'cubic-bezier(.16, 1, .3, 1)',
  },
  {
    token: '--ease-emph',
    feel: 'Emphasis',
    core: false,
    kind: 'bezier',
    bezier: [0.3, 0, 0.1, 1],
    cssValue: 'cubic-bezier(.3, 0, .1, 1)',
  },
  {
    token: '--ease-spring',
    feel: 'Playful',
    core: false,
    kind: 'bezier',
    bezier: [0.22, 1, 0.36, 1],
    cssValue: 'cubic-bezier(.22, 1, .36, 1)',
  },
  {
    token: '--ease-back',
    feel: 'Snap-back',
    core: false,
    kind: 'bezier',
    bezier: [0.34, 1.56, 0.64, 1],
    cssValue: 'cubic-bezier(.34, 1.56, .64, 1)',
  },
];

interface LedgerToken {
  name: string;
  baseMs?: number;
  dist?: boolean;
  value?: string;
  job: string;
}

const LEDGER_TOKENS: ReadonlyArray<LedgerToken> = [
  { name: '--dur-1', baseMs: 120, job: 'Press, hover, color shifts' },
  { name: '--dur-2', baseMs: 200, job: 'Toggles, indicators, toasts' },
  { name: '--dur-3', baseMs: 320, job: 'Entrances, overlays, disclosure' },
  { name: '--dur-4', baseMs: 480, job: 'Orchestrated reveals, theme wipe' },
  { name: '--dur-exit', baseMs: 150, job: 'Asymmetric overlay and toast exit' },
  { name: '--dur-fade', baseMs: 120, job: 'Reduced-motion opacity crossfade' },
  { name: '--stagger-step', baseMs: 40, job: 'Delay between staggered siblings' },
  { name: '--stagger-max', baseMs: 240, job: 'Upper bound on list stagger delay' },
  { name: '--motion-dist', dist: true, job: 'Travel scalar (1 active, 0 reduced)' },
  { name: '--ease-standard', value: 'cubic-bezier(.2, 0, 0, 1)', job: 'Default press and state transitions' },
  { name: '--ease-emph', value: 'cubic-bezier(.3, 0, .1, 1)', job: 'Rolling numbers and modal emphasis' },
  { name: '--ease-spring', value: 'cubic-bezier(.22, 1, .36, 1)', job: 'Sparing cubic-bezier spring settle' },
  { name: '--ease-spring-snappy', value: 'linear(0, 0.246 7.5%, ... 1)', job: 'Critically damped snappy spring' },
  { name: '--ease-spring-gentle', value: 'linear(0, 0.165 8%, ... 1)', job: 'Critically damped gentle spring' },
  { name: '--ease-entrance', value: 'cubic-bezier(.16, 1, .3, 1)', job: 'Elements arriving into view' },
  { name: '--ease-exit', value: 'cubic-bezier(.3, 0, 1, 1)', job: 'Elements leaving for good' },
  { name: '--ease-back', value: 'cubic-bezier(.34, 1.56, .64, 1)', job: 'Magnetic snap-back overshoot' },
];

function evalBezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleDx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;

  let u = t;
  for (let i = 0; i < 8; i++) {
    const err = sampleX(u) - t;
    if (Math.abs(err) < 1e-5) break;
    const dx = sampleDx(u);
    if (Math.abs(dx) < 1e-6) break;
    u = Math.min(1, Math.max(0, u - err / dx));
  }
  return sampleY(u);
}

function evalCurve(curve: CurveDef, t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  if (curve.kind === 'bezier' && curve.bezier) {
    const [x1, y1, x2, y2] = curve.bezier;
    return evalBezier(x1, y1, x2, y2, clamped);
  }
  const stops = curve.stops ?? [[0, 0], [1, 1]];
  if (clamped <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [x0, y0] = stops[i - 1];
    const [x1, y1] = stops[i];
    if (clamped <= x1) {
      const span = x1 - x0 || 1;
      return y0 + ((clamped - x0) / span) * (y1 - y0);
    }
  }
  return stops[stops.length - 1][1];
}

function curveSvgPath(curve: CurveDef): string {
  const pt = (x: number, y: number) => `${+(x * 100).toFixed(2)} ${+(100 - y * 100).toFixed(2)}`;
  if (curve.kind === 'bezier' && curve.bezier) {
    const [x1, y1, x2, y2] = curve.bezier;
    return `M${pt(0, 0)} C${pt(x1, y1)} ${pt(x2, y2)} ${pt(1, 1)}`;
  }
  const stops = curve.stops ?? [[0, 0], [1, 1]];
  return stops.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${pt(x, y)}`).join(' ');
}

const DURATION_CHIPS = [120, 200, 320, 480] as const;

/* ---- Tile 1: Spring & curve lab (#curves) ---- */
function SpringCurveLab() {
  const { scale, reduced, mode } = useMotionSim();
  const [filter, setFilter] = useState<'core' | 'all'>('core');
  const [baseDur, setBaseDur] = useState<number>(320);
  const [focused, setFocused] = useState<string>('--ease-spring-snappy');
  const [progress, setProgress] = useState<number>(0);
  const [scrubbing, setScrubbing] = useState<boolean>(false);
  const [raceGen, setRaceGen] = useState<number>(0);
  const [raceActive, setRaceActive] = useState<boolean>(false);
  const [trackTravel, setTrackTravel] = useState<number>(180);
  const gridRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const rafNestedRef = useRef<number>(0);

  const visibleCurves = filter === 'core' ? CURVES.filter((c) => c.core) : CURVES;
  const selectedCurve = CURVES.find((c) => c.token === focused) ?? CURVES[3];
  const effectiveMs = reduced ? 0 : baseDur * scale;

  useEffect(() => {
    const host = gridRef.current;
    if (!host) return;
    const measure = () => {
      const track = host.querySelector<HTMLElement>('.mo-rtrack');
      if (track && track.clientWidth > 20) setTrackTravel(Math.max(24, track.clientWidth - 18));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, [filter]);

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    cancelAnimationFrame(rafNestedRef.current);
  }, []);

  const playRace = useCallback((overrideToken?: string) => {
    if (overrideToken) setFocused(overrideToken);
    cancelAnimationFrame(rafRef.current);
    cancelAnimationFrame(rafNestedRef.current);
    setScrubbing(false);
    setRaceActive(false);
    setRaceGen((g) => g + 1);
    if (reduced || effectiveMs <= 0) {
      setProgress(1);
      setRaceActive(true);
      return;
    }
    setProgress(0);
    const dur = effectiveMs;
    /* Double-rAF guarantees the remounted 0px frame paints before CSS transition and SVG playhead start together. */
    rafRef.current = requestAnimationFrame(() => {
      rafNestedRef.current = requestAnimationFrame(() => {
        setRaceActive(true);
        const startAt = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - startAt) / dur);
          setProgress(p);
          if (p < 1) rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      });
    });
  }, [reduced, effectiveMs]);

  const onScrub = (pct: number) => {
    cancelAnimationFrame(rafRef.current);
    cancelAnimationFrame(rafNestedRef.current);
    setScrubbing(true);
    setRaceActive(false);
    setProgress(pct / 100);
  };

  return (
    <div className="mo-stack">
        <div className="mo-curve-bar">
          <div className="mo-curve-groups">
            <button type="button" className="btn btn-primary sm" onClick={() => playRace()}>
              Play race
            </button>
            <div className="chiprow" role="group" aria-label="Curve set">
              <button
                type="button"
                className="fchip"
                aria-pressed={filter === 'core'}
                onClick={() => setFilter('core')}
              >
                Core 5
              </button>
              <button
                type="button"
                className="fchip"
                aria-pressed={filter === 'all'}
                onClick={() => setFilter('all')}
              >
                All 8
              </button>
            </div>
            <div className="chiprow" role="group" aria-label="Race duration">
              {DURATION_CHIPS.map((ms) => (
                <button
                  key={ms}
                  type="button"
                  className="fchip"
                  aria-pressed={baseDur === ms}
                  onClick={() => setBaseDur(ms)}
                >
                  {formatMs(reduced ? 0 : ms * scale)}
                </button>
              ))}
            </div>
          </div>
          <span className="badge neutral">0 kB JS runtime</span>
        </div>

        <div className="field mo-scrub">
          <label htmlFor="mo-curve-scrubber">Scrub t</label>
          <input
            id="mo-curve-scrubber"
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(progress * 100)}
            onChange={(e) => onScrub(Number(e.target.value))}
          />
          <span className="mo-scrub-val">
            {Math.round(progress * 100)}% · {formatMs(progress * effectiveMs)}
          </span>
        </div>

        <div ref={gridRef} className="mo-curve-grid">
          {visibleCurves.map((c) => {
            const y = evalCurve(c, progress);
            const headX = +(progress * 100).toFixed(2);
            const headY = +(100 - y * 100).toFixed(2);
            const isSelected = c.token === selectedCurve.token;
            const puckPx = scrubbing
              ? +(Math.max(0, Math.min(1.18, y)) * trackTravel).toFixed(1)
              : raceActive
                ? trackTravel
                : 0;
            const puckStyle: CSSProperties = {
              transform: `translateX(calc(${puckPx}px * var(--dir, 1)))`,
              transitionDuration: scrubbing || reduced ? '0ms' : `${effectiveMs}ms`,
              transitionTimingFunction: `var(${c.token})`,
            };
            return (
              // recipe-ok: interactive curve visualizer card button
              <button
                key={c.token}
                type="button"
                className="mo-ccard"
                aria-pressed={isSelected}
                onClick={() => playRace(c.token)}
              >
                <span className="mo-ccard-hd">
                  <span className="mo-ccard-tok">{c.token}</span>
                  <span className="mo-ccard-feel">{c.feel}</span>
                </span>
                <svg className="mo-svg" viewBox="-8 -52 116 164" aria-hidden="true">
                  <line className="mo-svg-axis" x1="0" y1="100" x2="100" y2="100" />
                  <line className="mo-svg-axis" x1="0" y1="0" x2="100" y2="0" />
                  <path className="mo-svg-guide" d="M0 100 L100 0" />
                  <path className="mo-svg-path" d={curveSvgPath(c)} />
                  <line className="mo-svg-head-line" x1={headX} y1="-44" x2={headX} y2="106" />
                  <circle className="mo-svg-dot" cx={headX} cy={headY} r="4.2" />
                </svg>
                <span className="mo-rtrack" aria-hidden="true">
                  <span key={`${c.token}-${raceGen}`} className="mo-rpuck" style={puckStyle} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mo-formula">
          <code>{selectedCurve.token}: {selectedCurve.cssValue};</code>
          <span className="mo-caption">
            {selectedCurve.fallback
              ? `@supports (transition-timing-function: linear(0, 1)) fallback: ${selectedCurve.fallback}`
              : 'Native CSS timing function'}
          </span>
        </div>

        <details className="mo-ledger" open>
          <summary>
            <span>All 17 motion tokens</span>
            <span className="badge neutral">{MODE_TO_LABEL[mode]}</span>
          </summary>
          <div className="mo-ledger-list">
            {LEDGER_TOKENS.map((t) => {
              const liveVal = t.baseMs != null
                ? formatMs(reduced ? 0 : t.baseMs * scale)
                : t.dist
                  ? (reduced ? '0' : '1')
                  : (t.value ?? '');
              return (
                <div className="mo-ledger-row" key={t.name}>
                  <span className="mo-ledger-name">{t.name}</span>
                  <span className="mo-ledger-val">{liveVal}</span>
                  <span className="mo-ledger-job">{t.job}</span>
                </div>
              );
            })}
          </div>
        </details>
      </div>
  );
}

/* ---- Tile 2: Mid-Flight Interruptible Stress Tester (#interruptible) ---- */
type Waypoint = 'a' | 'b' | 'c';
const WAYPOINTS: ReadonlyArray<{ id: Waypoint; label: string; ratio: number }> = [
  { id: 'a', label: 'Position A', ratio: 0 },
  { id: 'b', label: 'Position B', ratio: 0.5 },
  { id: 'c', label: 'Position C', ratio: 1 },
];

function InterruptibleLab() {
  const { scale, reduced } = useMotionSim();
  const [target, setTarget] = useState<Waypoint>('a');
  const [pingPong, setPingPong] = useState<boolean>(false);
  const [reversals, setReversals] = useState<number>(0);
  const [travel, setTravel] = useState<number>(400);
  const railRef = useRef<HTMLDivElement>(null);
  const kfPuckRef = useRef<HTMLSpanElement>(null);
  const kfAnimRef = useRef<Animation | null>(null);
  const flightUntilRef = useRef<number>(0);
  const targetRef = useRef<Waypoint>('a');

  const moveMs = reduced ? 0 : 520 * scale;

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const measure = () => {
      if (rail.clientWidth > 40) setTravel(Math.max(40, rail.clientWidth - 36));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(rail);
    return () => ro.disconnect();
  }, []);

  const ratioFor = (w: Waypoint) => (w === 'a' ? 0 : w === 'b' ? 0.5 : 1);

  const goTo = useCallback((next: Waypoint) => {
    const now = performance.now();
    if (!reduced && next !== targetRef.current && now < flightUntilRef.current) {
      setReversals((n) => n + 1);
    }
    targetRef.current = next;
    setTarget(next);
    flightUntilRef.current = reduced ? 0 : now + moveMs;

    const kfEl = kfPuckRef.current;
    const rail = railRef.current;
    if (!kfEl) return;
    kfAnimRef.current?.cancel();
    kfAnimRef.current = null;
    const px = +(ratioFor(next) * travel).toFixed(1);
    const signed = rail && isRtl(rail) ? -px : px;
    if (reduced || moveMs <= 0 || typeof kfEl.animate !== 'function') {
      kfEl.style.transform = `translateX(${signed}px)`;
      return;
    }
    /* Anti-pattern contrast: re-triggering @keyframes starts from origin (0px), discarding current velocity. */
    kfAnimRef.current = kfEl.animate(
      [
        { transform: 'translateX(0px)' },
        { transform: `translateX(${signed}px)` },
      ],
      { duration: moveMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
    );
  }, [reduced, moveMs, travel]);

  useEffect(() => {
    if (!pingPong || reduced) return;
    const seq: Waypoint[] = ['c', 'a', 'b', 'c', 'a'];
    let idx = 0;
    const stepMs = Math.max(180, Math.round(250 * scale));
    const timer = window.setInterval(() => {
      idx = (idx + 1) % seq.length;
      goTo(seq[idx]);
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [pingPong, reduced, scale, goTo]);

  useEffect(() => {
    if (reduced && pingPong) setPingPong(false);
  }, [reduced, pingPong]);

  useEffect(() => () => { kfAnimRef.current?.cancel(); }, []);

  const targetPx = +(ratioFor(target) * travel).toFixed(1);

  return (
    <div className="mo-stack">
      <div className="mo-row-between">
        <div className="mo-row">
          {WAYPOINTS.map((w) => (
              <button
                key={w.id}
                type="button"
                className="fchip"
                aria-pressed={target === w.id}
                onClick={() => goTo(w.id)}
              >
                {w.label}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-secondary sm"
              aria-pressed={pingPong}
              disabled={reduced}
              onClick={() => setPingPong((v) => !v)}
            >
              {pingPong ? 'Stop ping-pong' : 'Ping-pong'}
            </button>
          </div>
          <span className="badge neutral" aria-live="polite">
            Mid-flight reversals: {reversals}
          </span>
        </div>

        <div className="mo-lanes">
          <div className="mo-lane">
            <div className="mo-lane-hd">
              <span className="mo-lane-title">
                <span>CSS transition</span>
                <span className="badge ok">Interruptible</span>
              </span>
              <span className="mo-caption">Retargets from current velocity</span>
            </div>
            <div ref={railRef} className="mo-rail" aria-hidden="true">
              <div className="mo-rail-ticks">
                <span>A</span>
                <span>B</span>
                <span>C</span>
              </div>
              <span
                className="mo-puck mo-puck-trans"
                style={{
                  transform: `translateX(calc(${targetPx}px * var(--dir, 1)))`,
                  transitionDuration: `${moveMs}ms`,
                }}
              />
            </div>
          </div>

          <div className="mo-lane">
            <div className="mo-lane-hd">
              <span className="mo-lane-title">
                <span>CSS @keyframes</span>
                <span className="badge err">Snaps to origin</span>
              </span>
              <span className="mo-caption">Restarts from 0% on retarget</span>
            </div>
            <div className="mo-rail" aria-hidden="true">
              <div className="mo-rail-ticks">
                <span>A</span>
                <span>B</span>
                <span>C</span>
              </div>
              <span ref={kfPuckRef} className="mo-puck mo-puck-kf" />
            </div>
          </div>
        </div>
      </div>
  );
}

/* ---- Tile 3: Overlays & sheets (#overlays) ---- */
function OverlaysLab() {
  const { scale, reduced } = useMotionSim();
  const [kind, setKind] = useState<'Modal' | 'Drawer' | 'Sheet'>('Modal');
  const [previewOpen, setPreviewOpen] = useState<boolean>(true);
  const [liveOpen, setLiveOpen] = useState<boolean>(false);

  const enterMs = reduced ? 0 : 320 * scale;
  const exitMs = reduced ? 0 : 150 * scale;

  const titles: Record<'Modal' | 'Drawer' | 'Sheet', { title: string; body: string; cta: string }> = {
    Modal: {
      title: 'Archive release?',
      body: 'Moves v3.0.0-rc1 out of active tags.',
      cta: 'Archive release',
    },
    Drawer: {
      title: 'Edit deployment',
      body: 'Spatial Glass drawer from inline-end.',
      cta: 'Save changes',
    },
    Sheet: {
      title: 'Filter runs',
      body: 'Bottom sheet with grab handle.',
      cta: 'Apply filters',
    },
  };
  const copy = titles[kind];
  const panelClass = kind === 'Modal' ? 'mo-ovl-modal' : kind === 'Drawer' ? 'mo-ovl-drawer' : 'mo-ovl-sheet';

  return (
    <>
      <div className="mo-stack">
        <div className="mo-row-between">
          <Segmented
            options={['Modal', 'Drawer', 'Sheet']}
            value={kind}
            onChange={(v) => { setKind(v as 'Modal' | 'Drawer' | 'Sheet'); setPreviewOpen(true); }}
            aria-label="Overlay choreography type"
          />
          <div className="mo-row">
            <button
              type="button"
              className="btn btn-secondary sm"
              aria-pressed={previewOpen}
              onClick={() => setPreviewOpen((v) => !v)}
            >
              {previewOpen ? 'Hide' : 'Show'}
            </button>
            <button
              type="button"
              className="btn btn-primary sm"
              onClick={() => setLiveOpen(true)}
            >
              Live dialog
            </button>
          </div>
        </div>

        <div className="mo-ovl-stage" data-open={previewOpen ? 'true' : 'false'}>
          <div className="mo-ovl-bg" aria-hidden="true">
            <span className="mo-ovl-bar mo-ovl-bar-short" />
            <span className="mo-ovl-bar" />
            <span className="mo-ovl-bar mo-ovl-bar-mid" />
          </div>
          <div className="mo-ovl-scrim" aria-hidden="true" />
          <div className={`mo-ovl-panel ${panelClass}`}>
            {kind === 'Sheet' && <div className="mo-mini-grab" aria-hidden="true" />}
            <div className="mo-mini-hd">
              <b>{copy.title}</b>
              <button
                type="button"
                className="btn btn-ghost sm icon"
                aria-label="Close preview"
                onClick={() => setPreviewOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="mo-mini-bd">{copy.body}</div>
            <div className="mo-mini-ft">
              <button type="button" className="btn btn-secondary sm" onClick={() => setPreviewOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary sm" onClick={() => setPreviewOpen(false)}>
                {copy.cta}
              </button>
            </div>
          </div>
        </div>

        <div className="mo-row">
          <span className="badge neutral">Enter: {formatMs(enterMs)} spring-gentle</span>
          <span className="badge neutral">Exit: {formatMs(exitMs)} ease-exit</span>
        </div>
      </div>

      <Modal
        open={liveOpen}
        onClose={() => setLiveOpen(false)}
        title="Archive release?"
        footerStart={
          <button type="button" className="btn btn-secondary" onClick={() => setLiveOpen(false)}>
            Cancel
          </button>
        }
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setLiveOpen(false)}>
            Archive release
          </button>
        }
      >
        <p>Moves v3.0.0-rc1 to the release archive. Existing production deployments stay intact.</p>
      </Modal>
    </>
  );
}

/* ---- Tile 4: Toast stack (#toasts) ---- */
interface DemoToast {
  id: number;
  tone: 'ok' | 'info' | 'err';
  text: string;
  durationMs: number;
  remainingMs: number;
  paused: boolean;
  undo?: boolean;
}

const INITIAL_TOASTS: DemoToast[] = [
  { id: 1, tone: 'ok', text: 'Release published', durationMs: 5000, remainingMs: 5000, paused: false },
  { id: 2, tone: 'info', text: 'Draft archived', durationMs: 7000, remainingMs: 7000, paused: false, undo: true },
];

function ToastsLab() {
  const { scale, reduced } = useMotionSim();
  const [toasts, setToasts] = useState<DemoToast[]>(INITIAL_TOASTS);
  const nextId = useRef<number>(3);
  const scaleRef = useRef<number>(scale);
  scaleRef.current = scale;

  const pushToast = useCallback((tone: 'ok' | 'info' | 'err', customText?: string) => {
    const id = nextId.current++;
    const item: DemoToast = tone === 'ok'
      ? { id, tone, text: customText ?? 'Release published', durationMs: 5000, remainingMs: 5000, paused: false }
      : tone === 'info'
        ? { id, tone, text: customText ?? 'Draft archived', durationMs: 7000, remainingMs: 7000, paused: false, undo: true }
        : { id, tone, text: customText ?? 'Webhook delivery failed', durationMs: Number.POSITIVE_INFINITY, remainingMs: Number.POSITIVE_INFINITY, paused: false };
    setToasts((prev) => [...prev.slice(-2), item]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setPaused = useCallback((id: number, paused: boolean) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, paused } : t)));
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const factor = scaleRef.current === 0 ? 1 : scaleRef.current;
      const step = dt / factor;
      setToasts((prev) => {
        let changed = false;
        const next: DemoToast[] = [];
        for (const t of prev) {
          if (!Number.isFinite(t.durationMs) || t.paused) {
            next.push(t);
            continue;
          }
          const rem = t.remainingMs - step;
          changed = true;
          if (rem > 0) next.push({ ...t, remainingMs: rem });
        }
        return changed ? next : prev;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [toasts.length > 0]);

  return (
    <div className="mo-stack">
      <div className="mo-row">
        <button type="button" className="btn btn-secondary sm" onClick={() => pushToast('ok')}>
            Success
          </button>
          <button type="button" className="btn btn-secondary sm" onClick={() => pushToast('info')}>
            With Undo
          </button>
          <button type="button" className="btn btn-secondary sm" onClick={() => pushToast('err')}>
            Error
          </button>
        </div>

        <div
          className="mo-toast-stage"
          onKeyDown={(e) => {
            if (e.key === 'Escape' && toasts.length > 0) {
              e.stopPropagation();
              dismiss(toasts[toasts.length - 1].id);
            }
          }}
        >
          {toasts.length === 0 ? (
            <div className="mo-toast-empty">
              <span>No active toasts.</span>
              <button
                type="button"
                className="btn btn-secondary sm"
                onClick={() => { pushToast('ok'); pushToast('info'); }}
              >
                Refill
              </button>
            </div>
          ) : (
            toasts.map((t) => {
              const timed = Number.isFinite(t.durationMs);
              const pct = timed ? Math.max(0, Math.min(1, t.remainingMs / t.durationMs)) : 1;
              return (
                <div
                  key={t.id}
                  className={`toast ${t.tone} mo-toast-item`}
                  role={t.tone === 'err' ? 'alert' : 'status'}
                  onPointerEnter={() => setPaused(t.id, true)}
                  onPointerLeave={() => setPaused(t.id, false)}
                  onFocus={() => setPaused(t.id, true)}
                  onBlur={(e) => {
                    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
                    setPaused(t.id, false);
                  }}
                >
                  <span className="dot" aria-hidden="true" />
                  <span>{t.text}</span>
                  {t.paused && timed && <span className="badge neutral">Paused</span>}
                  {!timed && <span className="badge err">Persistent</span>}
                  {t.undo && (
                    <button
                      type="button"
                      className="toast-act"
                      onClick={() => {
                        dismiss(t.id);
                        pushToast('ok', 'Draft restored');
                      }}
                    >
                      Undo
                    </button>
                  )}
                  <button type="button" aria-label={`Dismiss ${t.text}`} onClick={() => dismiss(t.id)}>
                    ×
                  </button>
                  {timed && !reduced && (
                    <span
                      className="mo-toast-bar"
                      aria-hidden="true"
                      style={{ transform: `scaleX(${pct.toFixed(4)})` }}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
  );
}

/* ---- Tile 5: Gliding selection (#selection) ---- */
const SEL_WINDOWS = ['Day', 'Week', 'Month', 'Year'];
const SEL_WINDOW_META: Record<string, string> = {
  Day: '24 hourly buckets',
  Week: '7 daily buckets',
  Month: '30 daily buckets',
  Year: '12 monthly buckets',
};
const SEL_TABS: TabItem[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'tokens', label: 'Tokens' },
  { value: 'specs', label: 'Specs' },
  { value: 'history', label: 'History' },
];
const SEL_TAB_COPY: Record<string, string> = {
  overview: 'GPU transform-only indicator via ResizeObserver and useLayoutEffect.',
  tokens: 'Glides on var(--dur-2) var(--ease-spring-snappy) with zero JS spring loop.',
  specs: 'Supports RTL mirroring via --dir and snaps instantaneously under reduced motion.',
  history: 'Falls back cleanly to static CSS active fill before client hydration.',
};

function SelectionLab() {
  const [win, setWin] = useState<string>('Week');
  const [tab, setTab] = useState<string>('overview');

  return (
    <div className="mo-stack">
      <div className="mo-sel-group">
        <div className="mo-row-between">
            <span className="mo-caption">Segmented (.seg-indicator)</span>
            <span className="mo-meta">{SEL_WINDOW_META[win]}</span>
          </div>
          <Segmented
            options={SEL_WINDOWS}
            value={win}
            onChange={setWin}
            aria-label="Reporting window"
          />
        </div>

        <div className="mo-sel-group">
          <span className="mo-caption">Tabs (.tabbar-indicator)</span>
          <Tabs
            items={SEL_TABS}
            value={tab}
            onChange={setTab}
            panelId="mo-sel"
            aria-label="Motion specification tabs"
          />
          <div
            id={`mo-sel-${tab}`}
            role="tabpanel"
            aria-labelledby={`mo-sel-${tab}-tab`}
            className="mo-sel-panel"
          >
            {SEL_TAB_COPY[tab]}
          </div>
        </div>
      </div>
  );
}

/* ---- Tile 6: Stateful button & tactile press (#tactile) ---- */
type SavePhase = 'idle' | 'saving' | 'saved' | 'error';

function TactileLab() {
  const { scale, reduced } = useMotionSim();
  const [phase, setPhase] = useState<SavePhase>('idle');
  const [simulateError, setSimulateError] = useState<boolean>(false);
  const [pressNote, setPressNote] = useState<string>('Press any control below');
  const t1 = useRef<ReturnType<typeof setTimeout>>(undefined);
  const t2 = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => { clearTimeout(t1.current); clearTimeout(t2.current); }, []);

  const triggerSave = () => {
    if (phase === 'saving') return;
    clearTimeout(t1.current);
    clearTimeout(t2.current);
    setPhase('saving');
    const waitMs = reduced ? 280 : Math.round(900 * scale);
    const holdMs = reduced ? 700 : Math.round(1300 * scale);
    t1.current = setTimeout(() => {
      if (simulateError) {
        setPhase('error');
        return;
      }
      setPhase('saved');
      t2.current = setTimeout(() => setPhase('idle'), holdMs);
    }, waitMs);
  };

  const pressMs = formatMs(reduced ? 0 : 120 * scale);
  const btnClass = phase === 'error' ? 'btn btn-destructive' : 'btn btn-primary';

  return (
    <div className="mo-stack">
      <div className="mo-card mo-stack">
        <div className="mo-row-between">
            <button
              type="button"
              className={btnClass}
              aria-busy={phase === 'saving' || undefined}
              onClick={triggerSave}
            >
              <span className="mo-lock-grid">
                <span className="mo-lock-slot mo-lock-ghost" aria-hidden="true">Save changes</span>
                {phase === 'idle' && <span className="mo-lock-slot">Save changes</span>}
                {phase === 'saving' && (
                  <span className="mo-lock-slot">
                    <span className="spinner" aria-hidden="true" />
                    <span className="sr-only">Saving changes</span>
                  </span>
                )}
                {phase === 'saved' && (
                  <span className="mo-lock-slot">
                    <svg className="mo-check-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3.5 8.5l3 3 6-6.5" />
                    </svg>
                    <span>Saved</span>
                  </span>
                )}
                {phase === 'error' && <span className="mo-lock-slot">Retry</span>}
              </span>
            </button>

            <button
              type="button"
              className="fchip"
              aria-pressed={simulateError}
              onClick={() => {
                setSimulateError((v) => !v);
                if (phase === 'error') setPhase('idle');
              }}
            >
              Error rollback
            </button>
          </div>
          <span className="mo-caption" aria-live="polite">
            {phase === 'idle' && 'Width-locked inline-grid prevents button jitter across states.'}
            {phase === 'saving' && 'Syncing changes (aria-busy="true", fixed width).'}
            {phase === 'saved' && 'Saved cleanly with spring check.'}
            {phase === 'error' && 'Optimistic save rolled back; retry ready.'}
          </span>
        </div>

        <div className="mo-row">
          <button
            type="button"
            className="btn btn-primary sm"
            onPointerDown={() => setPressNote(`Primary: translateY(${reduced ? '0px' : '1px'}) · ${pressMs}`)}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setPressNote(`Primary: translateY(${reduced ? '0px' : '1px'}) · ${pressMs}`); }}
          >
            Primary
          </button>
          <button
            type="button"
            className="ibtn mo-press-icon"
            aria-label="Pin item"
            onPointerDown={() => setPressNote(`Icon: scale(${reduced ? '1' : '0.94'}) · ${pressMs}`)}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setPressNote(`Icon: scale(${reduced ? '1' : '0.94'}) · ${pressMs}`); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a1 1 0 0 1 1-1h1V3H7v2h1a1 1 0 0 1 1 1z" />
            </svg>
          </button>
          <button type="button" className="btn btn-primary sm" disabled>
            Disabled
          </button>
        </div>

        <div className="mo-press-readout" aria-live="polite">
          <span>{pressNote}</span>
          <span>Disabled: 0px</span>
        </div>
      </div>
  );
}

/* ---- Tile 7: Disclosure & stagger (#disclosure) ---- */
const STAGGER_ITEMS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel'];

function DisclosureLab() {
  const { scale, reduced } = useMotionSim();
  const [open, setOpen] = useState<boolean>(true);
  const [count, setCount] = useState<4 | 6 | 8>(6);
  const [stagGen, setStagGen] = useState<number>(0);

  const visible = STAGGER_ITEMS.slice(0, count);

  return (
    <div className="mo-stack">
      <div>
        <div className="mo-row-between">
          <button
            type="button"
            className="btn btn-secondary sm"
            aria-expanded={open}
              aria-controls="mo-grow-body"
              onClick={() => setOpen((v) => !v)}
            >
              <span>Release notes · 3 items</span>
              <svg
                className={open ? 'mo-chev mo-chev-open' : 'mo-chev'}
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 6l4 4 4-4" />
              </svg>
            </button>
            <span className="mo-meta">grid-template-rows: {open ? '1fr' : '0fr'}</span>
          </div>

          <div id="mo-grow-body" className={open ? 'grow-y open' : 'grow-y'}>
            <div>
              <div className="mo-grow-inner">
                <div className="mo-grow-row">
                  <b>Precision linear() springs</b>
                  <span className="mo-meta">0 kB JS</span>
                </div>
                <div className="mo-grow-row">
                  <b>Split-End action footers</b>
                  <span className="mo-meta">LTR + RTL</span>
                </div>
                <div className="mo-grow-row">
                  <b>Gliding selection indicators</b>
                  <span className="mo-meta">GPU transform</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mo-row-between">
          <div className="chiprow" role="group" aria-label="Stagger item count">
            {([4, 6, 8] as const).map((n) => (
              <button
                key={n}
                type="button"
                className="fchip"
                aria-pressed={count === n}
                onClick={() => { setCount(n); setStagGen((g) => g + 1); }}
              >
                {n} items
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-secondary sm" onClick={() => setStagGen((g) => g + 1)}>
            Replay
          </button>
        </div>

        <Stagger key={`${count}-${stagGen}`} className="mo-st-grid">
          {visible.map((label, i) => {
            const rawMs = Math.min(i * 40, 240);
            const effMs = reduced ? 0 : rawMs * scale;
            const capped = i >= 6 && !reduced;
            return (
              <div className="mo-st-item" key={label}>
                <b>{label}</b>
                <span className="mo-st-delay">
                  {effMs === 0 ? '0ms' : capped ? `${effMs}ms cap` : `+${effMs}ms`}
                </span>
              </div>
            );
          })}
        </Stagger>
      </div>
  );
}

/* ---- Tile 8: View transitions (#transitions) ---- */
function TransitionsLab() {
  const { scale, reduced } = useMotionSim();
  const vt = useViewTransition();
  const [expanded, setExpanded] = useState<boolean>(false);
  const [origin, setOrigin] = useState<string>('Click anywhere to wipe theme');

  const wipeMs = reduced ? 0 : 480 * scale;
  const morphMs = reduced ? 0 : 320 * scale;

  const onWipe = (e: MouseEvent<HTMLButtonElement>) => {
    const x = Math.round(e.clientX);
    const y = Math.round(e.clientY);
    setOrigin(x || y ? `Origin (${x}, ${y}) · ${formatMs(wipeMs)}` : `Keyboard origin · ${formatMs(wipeMs)}`);
    chapterThemeWipe(e, wipeMs);
  };

  const toggleMorph = () => {
    void vt.start(() => setExpanded((v) => !v), { durationMs: morphMs });
  };

  const vtActive = vt.supported && !reduced;

  return (
    <div className="mo-stack">
      <div className="mo-row-between">
        <span className={vtActive ? 'badge ok' : 'badge neutral'}>
            {vtActive ? 'View Transitions API' : 'Instant fallback'}
          </span>
          <span className="mo-meta">wipe {formatMs(wipeMs)}</span>
        </div>

        <button type="button" className="btn btn-secondary mo-wipe-pad" onClick={onWipe}>
          <span>Radial theme wipe</span>
          <span className="mo-meta">{origin}</span>
        </button>

        <div
          className="mo-vt-card"
          style={vtActive ? ({ viewTransitionName: 'vsv-mo-card' } as CSSProperties) : undefined}
        >
          <div className="mo-row-between">
            <div>
              <b>Edge latency</b>
              <div className="mo-meta">42ms p50</div>
            </div>
            <button
              type="button"
              className="btn btn-secondary sm"
              aria-expanded={expanded}
              onClick={toggleMorph}
            >
              {expanded ? 'Collapse card' : 'Expand card'}
            </button>
          </div>
          {expanded && (
            <div className="mo-vt-metrics">
              <div className="mo-vt-metric">
                <span>p50</span>
                <b>42ms</b>
              </div>
              <div className="mo-vt-metric">
                <span>p95</span>
                <b>118ms</b>
              </div>
              <div className="mo-vt-metric">
                <span>p99</span>
                <b>194ms</b>
              </div>
            </div>
          )}
        </div>
      </div>
  );
}

/* ---- Tile 9: Numbers & text swap (#numbers) ---- */
const ROLL_PRESETS = [112, 148, 93, 127];

function NumbersLab() {
  const [val, setVal] = useState<number>(112);
  const [presetIdx, setPresetIdx] = useState<number>(0);
  const [swapped, setSwapped] = useState<boolean>(false);
  const [lineGen, setLineGen] = useState<number>(0);

  const stepBy = (delta: number) => setVal((v) => Math.max(0, Math.min(999, v + delta)));
  const rollNext = () => {
    const next = (presetIdx + 1) % ROLL_PRESETS.length;
    setPresetIdx(next);
    setVal(ROLL_PRESETS[next]);
  };

  return (
    <div className="mo-stack">
      <div className="mo-card mo-row-between">
        <span className="mo-statline">
            <NumberRoll value={String(val).padStart(3, '0')} />
            <span className="mo-statunit">/wk</span>
          </span>
          <div className="mo-row">
            <button type="button" className="btn btn-secondary sm" onClick={() => stepBy(-10)}>
              -10
            </button>
            <button type="button" className="btn btn-secondary sm" onClick={() => stepBy(10)}>
              +10
            </button>
            <button type="button" className="btn btn-secondary sm" onClick={rollNext}>
              Roll
            </button>
          </div>
        </div>

        <div className="mo-card mo-row-between">
          <button
            type="button"
            className="btn btn-secondary sm mo-swap-btn"
            aria-pressed={swapped}
            onClick={() => setSwapped((v) => !v)}
          >
            <span className={swapped ? 'xswap on' : 'xswap'}>
              <span className="xa">v3.0.0 · stable</span>
              <span className="xb" aria-hidden="true">494a5f5 · signed</span>
            </span>
          </button>
          <span className="mo-caption">Hover or tap to swap</span>
        </div>

        <div className="mo-card mo-row-between">
          <Reveal
            key={lineGen}
            className="mo-heroline"
            lines={['Motion explains,', 'never performs.']}
            onView={false}
          />
          <button type="button" className="btn btn-secondary sm" onClick={() => setLineGen((g) => g + 1)}>
            Replay
          </button>
        </div>
      </div>
  );
}

/* ---- Tile 10: Pointer & loading (#pointer) ---- */
function PointerLab() {
  const { reduced } = useMotionSim();
  const [vec, setVec] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [resolved, setResolved] = useState<boolean>(false);
  const magHome = useRef<{ cx: number; cy: number } | null>(null);

  return (
    <div className="mo-quad">
      <div className="mo-quad-card">
          <div className="mo-quad-hd">
            <b>Spotlight</b>
            <span className="mo-meta">{reduced ? 'Off' : '10%'}</span>
          </div>
          <Spotlight className="mo-spot-pair">
            <div className="mo-spot-cell spot">Card A</div>
            <div className="mo-spot-cell spot">Card B</div>
          </Spotlight>
        </div>

        <div className="mo-quad-card">
          <div className="mo-quad-hd">
            <b>Magnetic</b>
            <span className="mo-meta">
              ({vec.dx.toFixed(1)}, {vec.dy.toFixed(1)})
            </span>
          </div>
          <div className="mo-mag-stage">
            <Magnetic
              strength={reduced ? 0 : 0.3}
              onPointerEnter={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                magHome.current = { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
              }}
              onPointerMove={(e) => {
                if (reduced || !magHome.current) return;
                setVec({
                  dx: +((e.clientX - magHome.current.cx) * 0.3).toFixed(1),
                  dy: +((e.clientY - magHome.current.cy) * 0.3).toFixed(1),
                });
              }}
              onPointerLeave={() => {
                magHome.current = null;
                setVec({ dx: 0, dy: 0 });
              }}
            >
              <button type="button" className="btn btn-primary sm">
                Come closer
              </button>
            </Magnetic>
          </div>
        </div>

        <div className="mo-quad-card">
          <div className="mo-quad-hd">
            <b>Skeleton</b>
            <button
              type="button"
              className="btn btn-secondary sm"
              onClick={() => setResolved((v) => !v)}
            >
              {resolved ? 'Reload' : 'Resolve'}
            </button>
          </div>
          <div className="mo-skel-box" aria-busy={!resolved || undefined}>
            {resolved ? (
              <div className="mo-rise mo-resolved-row">
                <b>Q-2081 · Northline</b>
                <span className="mo-caption">Resolved without layout shift</span>
              </div>
            ) : (
              <>
                <span className="skel mo-skel-w60" aria-hidden="true" />
                <span className="skel" aria-hidden="true" />
                <span className="skel mo-skel-w84" aria-hidden="true" />
              </>
            )}
          </div>
        </div>

        <div className="mo-quad-card">
          <div className="mo-quad-hd">
            <b>Ambient</b>
            <span className={reduced ? 'badge neutral' : 'badge ok'}>
              {reduced ? 'Paused' : 'Running'}
            </span>
          </div>
          <div className="mo-beam-pad beam">
            <b>Border beam</b>
            <span className="mo-meta">{reduced ? 'Static under reduced' : 'Conic mask · 4s'}</span>
          </div>
        </div>
      </div>
  );
}

/* ---- Tile 11: 5-Layer Tactile Haptics (#tactile-haptics) ---- */
type IntensityLabel = 'Subtle' | 'Standard' | 'Expressive';
type OptimisticState = 'idle' | 'pending' | 'confirmed' | 'rejected';

const INTENSITY_OPTIONS: ReadonlyArray<IntensityLabel> = ['Subtle', 'Standard', 'Expressive'];
const INTENSITY_META: Record<IntensityLabel, { attr?: 'subtle' | 'expressive'; weight: TactileWeight; scale: string; shake: string }> = {
  Subtle: { attr: 'subtle', weight: 'subtle', scale: '0.986', shake: '2.5px' },
  Standard: { weight: 'crisp', scale: '0.972', shake: '4px' },
  Expressive: { attr: 'expressive', weight: 'expressive', scale: '0.955', shake: '5.5px' },
};

function TactileHapticsLabInner() {
  const { scale, reduced } = useMotionSim();
  const toast = useToast();
  const pill = useFeedbackPill(1800);

  const [intensity, setIntensity] = useState<IntensityLabel>('Standard');
  const [soundOn, setSoundOn] = useState<boolean>(false);
  const [actionOutcome, setActionOutcome] = useState<'Resolve' | 'Reject'>('Resolve');
  const [actionState, setActionState] = useState<ActionState>('idle');
  const [holdGen, setHoldGen] = useState<number>(0);
  const [holdDone, setHoldDone] = useState<boolean>(false);
  const [switchOn, setSwitchOn] = useState<boolean>(true);
  const [switchPending, setSwitchPending] = useState<boolean>(false);
  const [rowState, setRowState] = useState<OptimisticState>('idle');
  const [rowValue, setRowValue] = useState<string>('42,100.00');

  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  useEffect(() => () => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current.clear();
  }, []);

  const meta = INTENSITY_META[intensity];
  const waitMs = (base: number) => (reduced ? 180 : Math.round(base * scale));

  const toggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      if (next) triggerHaptic('detent', { sound: true, weight: meta.weight });
      return next;
    });
  };

  const runAction = () =>
    new Promise<void>((resolve, reject) => {
      schedule(() => {
        if (actionOutcome === 'Reject') reject(new Error('Gateway rejected update'));
        else resolve();
      }, waitMs(650));
    });

  const resetHold = () => {
    setHoldDone(false);
    setHoldGen((g) => g + 1);
  };

  const toggleAsyncSwitch = () => {
    if (switchPending) return;
    const next = !switchOn;
    setSwitchPending(true);
    triggerHaptic('detent', { sound: soundOn, weight: meta.weight });
    schedule(() => {
      setSwitchOn(next);
      setSwitchPending(false);
      triggerHaptic('success', { sound: soundOn, weight: meta.weight });
    }, waitMs(440));
  };

  const runRow = (outcome: 'confirm' | 'reject') => {
    if (rowState === 'pending') return;
    const prevValue = rowValue;
    const nextValue = prevValue === '42,100.00' ? '44,600.00' : '42,100.00';
    setRowState('pending');
    setRowValue(nextValue);
    triggerHaptic('tap', { sound: soundOn, weight: meta.weight });
    schedule(() => {
      if (outcome === 'confirm') {
        setRowState('confirmed');
        triggerHaptic('success', { sound: soundOn, weight: meta.weight });
      } else {
        setRowValue(prevValue);
        setRowState('rejected');
        triggerHaptic('error', { sound: soundOn, weight: meta.weight });
      }
      schedule(() => setRowState('idle'), waitMs(1300));
    }, waitMs(560));
  };

  const runPill = (outcome: 'success' | 'error') => {
    pill.pending('Syncing batch...');
    triggerHaptic('tap', { sound: soundOn, weight: meta.weight });
    schedule(() => {
      if (outcome === 'success') {
        pill.success('Batch synced');
        triggerHaptic('success', { sound: soundOn, weight: meta.weight });
      } else {
        pill.error('Sync failed · Retry');
        triggerHaptic('error', { sound: soundOn, weight: meta.weight });
      }
    }, waitMs(600));
  };

  const runPromiseToast = (outcome: 'success' | 'error') => {
    triggerHaptic('tap', { sound: soundOn, weight: meta.weight });
    const job = new Promise<string>((resolve, reject) => {
      schedule(() => {
        if (outcome === 'success') {
          triggerHaptic('success', { sound: soundOn, weight: meta.weight });
          resolve('Release v3.3.0 live');
        } else {
          triggerHaptic('error', { sound: soundOn, weight: meta.weight });
          reject(new Error('HTTP 503'));
        }
      }, waitMs(700));
    });
    void toast
      .promise(job, {
        loading: 'Deploying release...',
        success: (msg) => msg,
        error: (err) => `Deploy failed: ${err instanceof Error ? err.message : 'retry'}`,
      })
      .catch(() => {});
  };

  const rowBadge =
    rowState === 'pending'
      ? { cls: 'badge neutral', text: 'Pending' }
      : rowState === 'confirmed'
        ? { cls: 'badge ok', text: 'Confirmed' }
        : rowState === 'rejected'
          ? { cls: 'badge err', text: 'Rolled back' }
          : { cls: 'badge neutral', text: 'Idle' };

  return (
    <div
      className="mo-stack mo-th-stage"
      data-tactile={meta.attr}
      data-reduced-motion={reduced ? 'true' : undefined}
    >
      <div className="mo-th-bar">
        <div className="mo-row">
          <span className="mo-caption">Intensity</span>
          <Segmented
            options={[...INTENSITY_OPTIONS]}
            value={intensity}
            onChange={(v) => setIntensity(v as IntensityLabel)}
            aria-label="Tactile intensity"
          />
          <button
            type="button"
            className="fchip"
            aria-pressed={soundOn}
            onClick={toggleSound}
          >
            {soundOn ? 'Sound: On' : 'Sound: Off'}
          </button>
        </div>
        <span className="badge neutral" aria-live="polite">
          {reduced ? 'scale 1 · shake 0px' : `scale ${meta.scale} · shake ${meta.shake}`}
        </span>
      </div>

      <div className="mo-th-grid">
        <div className="mo-quad-card">
          <div className="mo-quad-hd">
            <b>Layer 1 + 2 · ActionButton</b>
            <span className={actionState === 'success' ? 'badge ok' : actionState === 'error' ? 'badge err' : 'badge neutral'}>
              {actionState}
            </span>
          </div>
          <div className="mo-row-between">
            <Segmented
              options={['Resolve', 'Reject']}
              value={actionOutcome}
              onChange={(v) => setActionOutcome(v as 'Resolve' | 'Reject')}
              aria-label="ActionButton outcome"
            />
            <button
              type="button"
              className="btn btn-secondary sm"
              data-caustic=""
              onPointerDown={(e) => {
                stampOpticalContact(e.currentTarget, e.clientX, e.clientY);
                triggerHaptic('tap', { sound: soundOn, weight: meta.weight });
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  stampOpticalContact(e.currentTarget);
                  triggerHaptic('tap', { sound: soundOn, weight: meta.weight });
                }
              }}
            >
              Caustic tap
            </button>
          </div>
          <div className="mo-row">
            <ActionButton
              variant="primary"
              sound={soundOn}
              weight={meta.weight}
              pendingLabel="Saving..."
              successLabel="Saved"
              errorLabel="Failed · Retry"
              onStateChange={setActionState}
              onClick={runAction}
            >
              Save changes
            </ActionButton>
          </div>
        </div>

        <div className="mo-quad-card">
          <div className="mo-quad-hd">
            <b>Layer 3 · HoldButton &amp; Switch</b>
            <span className={holdDone ? 'badge ok' : 'badge neutral'}>
              {holdDone ? 'Confirmed' : '900ms'}
            </span>
          </div>
          <div className="mo-row">
            <HoldButton
              key={holdGen}
              duration={900}
              sound={soundOn}
              weight={meta.weight}
              holdingLabel="Keep holding..."
              shortHoldLabel="Hold longer"
              confirmedLabel="Deleted"
              onConfirm={() => setHoldDone(true)}
            >
              Hold to delete
            </HoldButton>
            <button
              type="button"
              className="btn btn-secondary sm"
              disabled={!holdDone}
              onClick={resetHold}
            >
              Reset
            </button>
          </div>
          <div className="mo-th-switch-row">
            <Switch
              label={switchPending ? 'Syncing...' : switchOn ? 'Auto-sync on' : 'Auto-sync off'}
              checked={switchOn}
              disabled={switchPending}
              aria-busy={switchPending || undefined}
              onChange={toggleAsyncSwitch}
            />
          </div>
        </div>

        <div className="mo-quad-card">
          <div className="mo-quad-hd">
            <b>Layer 4 · Optimistic row</b>
            <span className={rowBadge.cls}>{rowBadge.text}</span>
          </div>
          <div className="lrows">
            <div
              className={cx(
                'lrow',
                rowState === 'pending' && 'is-pending',
                rowState === 'confirmed' && 'is-confirmed',
                rowState === 'rejected' && 'is-rejected',
              )}
            >
              <span className="tx">
                <b>Q-2084</b>
                <span className="metaline">Harbor Botanics</span>
              </span>
              <span className="val">{rowValue}</span>
            </div>
          </div>
          <div className="mo-row">
            <button
              type="button"
              className="btn btn-secondary sm"
              disabled={rowState === 'pending'}
              onClick={() => runRow('confirm')}
            >
              Save
            </button>
            <button
              type="button"
              className="btn btn-ghost sm"
              disabled={rowState === 'pending'}
              onClick={() => runRow('reject')}
            >
              Reject
            </button>
          </div>
        </div>

        <div className="mo-quad-card">
          <div className="mo-quad-hd">
            <b>Layer 5 · FeedbackPill &amp; toast.promise()</b>
            <span className="badge neutral">{pill.state}</span>
          </div>
          <div className="mo-th-pill-slot">
            <FeedbackPill {...pill.props} className="mo-th-fpill" />
            {pill.state === 'idle' && <span className="mo-meta">Pill idle</span>}
          </div>
          <div className="mo-row">
            <button type="button" className="btn btn-secondary sm" onClick={() => runPill('success')}>
              Pill · Resolve
            </button>
            <button type="button" className="btn btn-ghost sm" onClick={() => runPill('error')}>
              Pill · Error
            </button>
            <button type="button" className="btn btn-secondary sm" onClick={() => runPromiseToast('success')}>
              Promise · OK
            </button>
            <button type="button" className="btn btn-ghost sm" onClick={() => runPromiseToast('error')}>
              Promise · Fail
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TactileHapticsLab() {
  return (
    <ToastProvider>
      <TactileHapticsLabInner />
    </ToastProvider>
  );
}

/* ---- Section 6: 10 High-Craft Interactions (#mo-high-craft) ---- */
const HC_GOO_ITEMS = [
  {
    id: 'alpha',
    label: 'Layers node',
    x: 18,
    y: 38,
    icon: (
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 2.5 13.5 5.5 8 8.5 2.5 5.5 8 2.5Z" />
        <path d="M2.5 8.5 8 11.5 13.5 8.5" />
        <path d="M2.5 11.5 8 14.5 13.5 11.5" />
      </svg>
    ),
  },
  {
    id: 'beta',
    label: 'Settings node',
    x: 96,
    y: 38,
    icon: (
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8" cy="8" r="2.2" />
        <circle cx="8" cy="8" r="5.5" strokeDasharray="2 2.2" />
      </svg>
    ),
  },
  {
    id: 'gamma',
    label: 'Focus node',
    x: 174,
    y: 38,
    icon: (
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 2.5v11M2.5 8h11" />
      </svg>
    ),
  },
];

const HC_ACCORD_ITEMS = [
  { id: 'snow', title: 'Snow', meta: 'Light Z0', tone: 'surface' as const },
  { id: 'carbon', title: 'Carbon', meta: 'Dark Z0', tone: 'sunken' as const },
  { id: 'frost', title: 'Frost', meta: 'Z1 20px', tone: 'elevated' as const },
  { id: 'accent', title: 'Accent', meta: 'Matte', tone: 'accent' as const },
];

const HC_CREATE_ITEMS = [
  { id: 'project', label: 'New project', hint: 'P' },
  { id: 'quote', label: 'New quote', hint: 'Q' },
  { id: 'note', label: 'New note', hint: 'N' },
];

function GooeyMeltDemo() {
  const [clusters, setClusters] = useState(3);
  const [resetKey, setResetKey] = useState(0);
  return (
    <div className="mo-hc-stage">
      <GooeyMelt
        key={resetKey}
        items={HC_GOO_ITEMS}
        onClusterChange={(count) => setClusters(count)}
        aria-label="Draggable cluster nodes"
      />
      <div className="mo-hc-bar">
        <span className="badge neutral">{clusters} {clusters === 1 ? 'cluster' : 'clusters'}</span>
        <button type="button" className="btn btn-ghost sm" onClick={() => setResetKey((k) => k + 1)}>
          Reset
        </button>
      </div>
    </div>
  );
}

function VoiceGlowDemo() {
  const [listening, setListening] = useState(true);
  const [level, setLevel] = useState<number | undefined>(0.68);
  const [sampledAuto, setSampledAuto] = useState(0.68);
  const glowHostRef = useRef<HTMLDivElement>(null);
  const waveBars = [0.42, 0.78, 1, 0.64, 0.88];

  useEffect(() => {
    if (!listening || level !== undefined) return;
    const sample = () => {
      const box = glowHostRef.current?.querySelector<HTMLElement>('.hc-vglow');
      if (!box) return;
      const raw = Number.parseFloat(box.style.getPropertyValue('--hc-level') || '0.45');
      if (Number.isFinite(raw)) setSampledAuto(raw);
    };
    sample();
    const id = setInterval(sample, 120);
    return () => clearInterval(id);
  }, [listening, level]);

  const activeLevel = listening ? (level ?? sampledAuto) : 0;
  return (
    <div ref={glowHostRef} className="mo-hc-stage">
      <VoiceGlow listening={listening} level={level}>
        <div className="mo-hc-prompt">
          <div className="mo-hc-vhead">
            <span className="mo-hc-vmic" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="6" y="2" width="4" height="7" rx="2" />
                <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2" />
              </svg>
            </span>
            <div className="mo-hc-vmeta">
              <div className="mo-hc-vtitle">
                <b>{listening ? 'Listening' : 'Muted'}</b>
                <span className="hc-vwave" aria-hidden="true">
                  {waveBars.map((w, idx) => (
                    <span
                      key={idx}
                      className="hc-vwave-bar"
                      style={{ ['--hc-vwave-w' as string]: String(w) }}
                    />
                  ))}
                </span>
              </div>
              <span className="mo-hc-vdb" data-tabular>{listening ? levelToDb(activeLevel) : '-60.0 dB'}</span>
            </div>
          </div>
          <button type="button" className="btn btn-secondary sm" aria-pressed={listening} onClick={() => setListening((v) => !v)}>
            {listening ? 'Mute' : 'Listen'}
          </button>
        </div>
      </VoiceGlow>
      <div className="mo-hc-bar">
        <div className="chiprow" role="group" aria-label="Mic level">
          <button type="button" className="fchip" aria-pressed={level === undefined} onClick={() => { setListening(true); setLevel(undefined); }}>
            Auto
          </button>
          {[0.3, 0.68, 0.95].map((v) => (
            <button key={v} type="button" className="fchip" aria-pressed={level === v} onClick={() => { setListening(true); setLevel(v); }}>
              {Math.round(v * 100)}%
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ImageAccordionDemo() {
  const [active, setActive] = useState('snow');
  return (
    <div className="mo-hc-stage">
      <ImageAccordion
        items={HC_ACCORD_ITEMS}
        activeId={active}
        onSelect={setActive}
        aria-label="Surface slice selector"
      />
      <div className="mo-hc-bar">
        <span className="badge neutral">{HC_ACCORD_ITEMS.find((i) => i.id === active)?.title ?? active}</span>
      </div>
    </div>
  );
}

function BorderBeamDemo() {
  const [active, setActive] = useState(true);
  return (
    <div className="mo-hc-stage">
      <BorderBeam active={active}>
        <div className="mo-hc-prompt">
          <b>Agent prompt</b>
          <span className="badge neutral">{active ? 'Working' : 'Idle'}</span>
        </div>
      </BorderBeam>
      <div className="mo-hc-bar">
        <button type="button" className="btn btn-secondary sm" aria-pressed={active} onClick={() => setActive((v) => !v)}>
          {active ? 'Stop' : 'Run'}
        </button>
      </div>
    </div>
  );
}

function CreateMenuDemo() {
  const [last, setLast] = useState('Ready');
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center mo-hc-menu-box">
        <CreateMenu
          label="Create"
          items={HC_CREATE_ITEMS}
          onSelect={(id) => {
            const match = HC_CREATE_ITEMS.find((item) => item.id === id);
            setLast(match ? match.label : id);
          }}
        />
      </div>
      <div className="mo-hc-bar">
        <span className="badge neutral">{last}</span>
      </div>
    </div>
  );
}

function LiquidMetalDemo() {
  const [count, setCount] = useState(0);
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center mo-hc-pad">
        <LiquidMetalButton onClick={() => setCount((c) => c + 1)}>
          Start workspace
        </LiquidMetalButton>
      </div>
      <div className="mo-hc-bar">
        <span className="badge neutral">{count} {count === 1 ? 'click' : 'clicks'}</span>
      </div>
    </div>
  );
}

function VoiceRingDemo() {
  const [speaking, setSpeaking] = useState(true);
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center">
        <VoiceRing speaking={speaking} size={124} />
      </div>
      <div className="mo-hc-bar">
        <button type="button" className="btn btn-secondary sm" aria-pressed={speaking} onClick={() => setSpeaking((v) => !v)}>
          {speaking ? 'Pause' : 'Speak'}
        </button>
        <span className="badge neutral">{speaking ? 'Speaking' : 'Idle'}</span>
      </div>
    </div>
  );
}

function FollowThroughDemo() {
  const [val, setVal] = useState(0.5);
  return (
    <div className="mo-hc-stage">
      <FollowThroughSlider
        value={val}
        onValueChange={setVal}
        before={(
          <div className="mo-hc-pane mo-hc-pane-a">
            <div className="mo-hc-mini mo-hc-mini-flat" aria-hidden="true">
              <span className="mo-hc-mini-bar" />
              <span className="mo-hc-mini-bar mo-hc-mini-short" />
              <span className="mo-hc-mini-pill">Flat</span>
            </div>
          </div>
        )}
        after={(
          <div className="mo-hc-pane mo-hc-pane-b">
            <div className="mo-hc-mini mo-hc-mini-glass" aria-hidden="true">
              <span className="mo-hc-mini-bar" />
              <span className="mo-hc-mini-bar mo-hc-mini-short" />
              <span className="mo-hc-mini-pill mo-hc-mini-accent">Glass</span>
            </div>
          </div>
        )}
      />
      <div className="mo-hc-bar">
        <span className="badge neutral">{Math.round(val * 100)}%</span>
        <div className="chiprow" role="group" aria-label="Split presets">
          {[0.22, 0.5, 0.78].map((preset) => (
            <button key={preset} type="button" className="fchip" aria-pressed={Math.abs(val - preset) < 0.02} onClick={() => setVal(preset)}>
              {Math.round(preset * 100)}%
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const HC_ORB_STATES: ReadonlyArray<ThinkingOrbsState> = ['working', 'searching', 'listening', 'idle'];

function ThinkingOrbsDemo() {
  const [state, setState] = useState<ThinkingOrbsState>('working');
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center">
        <ThinkingOrbs state={state} size={120} />
      </div>
      <div className="mo-hc-bar">
        <div className="chiprow" role="group" aria-label="Agent state">
          {HC_ORB_STATES.map((s) => (
            <button key={s} type="button" className="fchip" aria-pressed={state === s} onClick={() => setState(s)}>
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ConfirmDistortDemo() {
  const [resetKey, setResetKey] = useState(0);
  const [committed, setCommitted] = useState(false);
  return (
    <div className="mo-hc-stage">
      <ConfirmDistort
        key={resetKey}
        confirmLabel="Archive quote"
        doneTitle="Quote archived."
        onConfirm={() => { setCommitted(true); }}
      >
        <div className="mo-hc-prompt">
          <b>Q-2048</b>
          <span className="badge neutral">4,200.00</span>
        </div>
      </ConfirmDistort>
      <div className="mo-hc-bar">
        <span className="badge neutral">{committed ? 'Archived' : 'Pending'}</span>
        <button type="button" className="btn btn-ghost sm" onClick={() => { setCommitted(false); setResetKey((k) => k + 1); }}>
          Reset
        </button>
      </div>
    </div>
  );
}

/* ---- AI & agent ergonomics demos (#mo-ai-ux) ---- */
const AI_PROMPTS = ['Audit contrast', 'Summarize Q4', 'Draft release notes'];

function SuggestedPromptsDemo() {
  const [picked, setPicked] = useState('None');
  return (
    <div className="mo-hc-stage">
      <SuggestedPrompts prompts={AI_PROMPTS} onSelect={setPicked} />
      <div className="mo-hc-bar">
        <span className="badge neutral">{picked}</span>
      </div>
    </div>
  );
}

function AgentStepsDemo() {
  const [cursor, setCursor] = useState(1);
  const labels = ['Read tokens', 'Run gates', 'Verify contrast', 'Build bundle'];
  const steps: AgentStepItem[] = labels.map((label, i) => ({
    id: String(i),
    label,
    status: i < cursor ? 'done' : i === cursor ? 'active' : 'pending',
  }));
  return (
    <div className="mo-hc-stage">
      <AgentSteps steps={steps} />
      <div className="mo-hc-bar">
        <button type="button" className="btn btn-secondary sm" onClick={() => setCursor((c) => (c >= labels.length ? 0 : c + 1))}>
          {cursor >= labels.length ? 'Restart' : 'Advance'}
        </button>
        <span className="badge neutral">{cursor}/{labels.length}</span>
      </div>
    </div>
  );
}

const REASON_POOL = [
  'Scanning token definitions',
  'Measuring 330 contrast pairs',
  'Checking reduced-motion rules',
  'Verifying keyboard focus order',
  'Preparing concise summary',
];

function ReasoningScrollDemo() {
  const [count, setCount] = useState(3);
  return (
    <div className="mo-hc-stage">
      <ReasoningScroll lines={REASON_POOL.slice(0, count)} maxVisible={3} />
      <div className="mo-hc-bar">
        <button type="button" className="btn btn-secondary sm" onClick={() => setCount((c) => (c >= REASON_POOL.length ? 2 : c + 1))}>
          Next line
        </button>
        <span className="badge neutral">{count} lines</span>
      </div>
    </div>
  );
}

function ApprovalCardDemo() {
  const [resetKey, setResetKey] = useState(0);
  const [outcome, setOutcome] = useState('Awaiting');
  return (
    <div className="mo-hc-stage">
      <ApprovalCard
        key={resetKey}
        title="Publish digest?"
        description="Sends weekly metrics to 4 team members."
        actionLabel="Publish digest"
        changes={[
          { label: 'Recipients', value: '4' },
          { label: 'Channel', value: 'Email' },
        ]}
        onApprove={() => { setOutcome('Published'); }}
        onDismiss={() => { setOutcome('Dismissed'); }}
      />
      <div className="mo-hc-bar">
        <span className="badge neutral">{outcome}</span>
        <button type="button" className="btn btn-ghost sm" onClick={() => { setOutcome('Awaiting'); setResetKey((k) => k + 1); }}>
          Reset
        </button>
      </div>
    </div>
  );
}

function CitationPopoverDemo() {
  return (
    <div className="mo-hc-stage">
      <div className="mo-ai-cite-line">
        <span>Median response time held at 112ms</span>
        <CitationPopover
          index={1}
          title="Latency report"
          excerpt="Measured across 50,000 requests at p50 over 14 days."
          meta="p. 4"
        />
      </div>
      <div className="mo-hc-bar">
        <span className="badge neutral">Origin-aware</span>
      </div>
    </div>
  );
}

const MATRIX_PATTERNS: ReadonlyArray<DotMatrixPattern> = ['pulse', 'wave', 'spiral', 'scan'];

function DotMatrixDemo() {
  const [pattern, setPattern] = useState<DotMatrixPattern>('wave');
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center">
        <DotMatrixLoader pattern={pattern} label="Checking sources" />
      </div>
      <div className="mo-hc-bar">
        <div className="chiprow" role="group" aria-label="Matrix pattern">
          {MATRIX_PATTERNS.map((p) => (
            <button key={p} type="button" className="fchip" aria-pressed={pattern === p} onClick={() => setPattern(p)}>
              {p[0].toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---- Craft controls & morph demos (#mo-craft-controls) ---- */
function OtpInputDemo() {
  const [status, setStatus] = useState<OtpStatus>('idle');
  const [resetKey, setResetKey] = useState(0);
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center">
        <OtpInput
          key={resetKey}
          length={6}
          status={status}
          onComplete={(code) => setStatus(code === '000000' ? 'error' : 'verified')}
        />
      </div>
      <div className="mo-hc-bar">
        <button type="button" className="btn btn-secondary sm" onClick={() => setStatus('error')}>
          Error state
        </button>
        <button type="button" className="btn btn-ghost sm" onClick={() => { setStatus('idle'); setResetKey((k) => k + 1); }}>
          Reset
        </button>
      </div>
    </div>
  );
}

function PasswordStrengthDemo() {
  return (
    <div className="mo-hc-stage">
      <PasswordStrengthField id="mo-pw-demo" label="New password" placeholder="Enter password" />
    </div>
  );
}

function TextMorphDemo() {
  const states = ['Save changes', 'Saving...', 'Saved'];
  const [idx, setIdx] = useState(0);
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center">
        <span className="mo-cc-morph-box">
          <TextMorph text={states[idx]} />
        </span>
      </div>
      <div className="mo-hc-bar">
        <button type="button" className="btn btn-secondary sm" onClick={() => setIdx((i) => (i + 1) % states.length)}>
          Cycle label
        </button>
        <span className="badge neutral">{idx + 1}/3</span>
      </div>
    </div>
  );
}

function IconSwapDemo() {
  const [swapped, setSwapped] = useState(false);
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center">
        <button type="button" className="btn btn-secondary" aria-pressed={swapped} onClick={() => setSwapped((v) => !v)}>
          <IconSwap
            swapped={swapped}
            inactiveIcon={(
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
            activeIcon={(
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            )}
          />
          <span>{swapped ? 'Close' : 'Menu'}</span>
        </button>
      </div>
    </div>
  );
}

function SearchMorphDemo() {
  const [query, setQuery] = useState('');
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-start">
        <SearchMorph value={query} onValueChange={setQuery} />
      </div>
      <div className="mo-hc-bar">
        <span className="badge neutral">{query ? query : 'Idle'}</span>
      </div>
    </div>
  );
}

function MagneticSliderDemo() {
  const [val, setVal] = useState(50);
  return (
    <div className="mo-hc-stage">
      <MagneticSlider
        label="Duration"
        min={0}
        max={100}
        stops={[0, 25, 50, 75, 100]}
        unit="ms"
        value={val}
        onValueChange={setVal}
      />
    </div>
  );
}

function OptimisticLikeDemo() {
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center">
        <OptimisticLike count={128} />
      </div>
    </div>
  );
}

function TravelingTooltipDemo() {
  return (
    <div className="mo-hc-stage">
      <div className="mo-hc-center">
        <TravelingTooltipGroup delayMs={120}>
          <TravelingTooltipItem label="Align start">L</TravelingTooltipItem>
          <TravelingTooltipItem label="Align center">C</TravelingTooltipItem>
          <TravelingTooltipItem label="Align end">R</TravelingTooltipItem>
        </TravelingTooltipGroup>
      </div>
    </div>
  );
}

/* ---- Chapter Page ---- */
export function Page() {
  const shellPaused = usePauseMotion();
  const [userMode, setUserMode] = useState<SimMode>('normal');
  const barRef = useRef<HTMLDivElement>(null);

  const effectiveMode: SimMode = shellPaused ? 'reduced' : userMode;
  const scale = effectiveMode === 'slow' ? 4 : effectiveMode === 'reduced' ? 0 : 1;
  const reduced = effectiveMode === 'reduced';

  useIsoLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const chapter = bar.closest<HTMLElement>('[data-chapter="motion"]');
    const chap = bar.closest<HTMLElement>('.chap');
    if (chapter) {
      chapter.dataset.motionSim = effectiveMode;
      if (effectiveMode === 'slow') {
        for (const [k, v] of SIM_VARS_SLOW) chapter.style.setProperty(k, v);
      } else if (effectiveMode === 'reduced') {
        for (const [k, v] of SIM_VARS_REDUCED) chapter.style.setProperty(k, v);
      } else {
        for (const k of SIM_PROP_NAMES) chapter.style.removeProperty(k);
        chapter.style.setProperty('--motion-scale', '1');
      }
    }
    if (chap) chap.dataset.motionSim = effectiveMode;
    return () => {
      if (chapter) {
        delete chapter.dataset.motionSim;
        for (const k of SIM_PROP_NAMES) chapter.style.removeProperty(k);
      }
      if (chap) delete chap.dataset.motionSim;
    };
  }, [effectiveMode]);

  const dur2Text = reduced ? '0ms' : effectiveMode === 'slow' ? '800ms' : '200ms';
  const staggerText = reduced ? '0ms' : effectiveMode === 'slow' ? '160ms' : '40ms';
  const distText = reduced ? '0px' : '8px';

  return (
    <NativeChapter slug="motion">
      <MotionSimContext.Provider value={{ mode: effectiveMode, scale, reduced }}>
        <section className="hero">
          <h1>Motion</h1>
        </section>

        <div ref={barRef} className="motion-bar" role="region" aria-label="Motion lab playback controls">
          <div className="motion-bar-ctl">
            <Segmented
              options={SIM_OPTIONS}
              value={MODE_TO_LABEL[effectiveMode]}
              onChange={(label) => {
                const next = LABEL_TO_MODE[label] ?? 'normal';
                setUserMode(next);
              }}
              aria-label="Motion playback speed"
            />
          </div>
          <div className="motion-telemetry" aria-live="polite">
            <span className="mo-readout">dur-2 <b>{dur2Text}</b></span>
            <span className="mo-readout">stagger <b>{staggerText}</b></span>
            <span className="mo-readout">dist <b>{distText}</b></span>
          </div>
        </div>

        <section className="ch mo-section" id="mo-physics" data-icon="mo-physics">
          <header className="cwb-sec-hd">
            <h2>Physics &amp; springs<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
            <span className="cwb-sec-rule" aria-hidden="true" />
          </header>
          <SpecimenGrid>
            <SpecimenTile id="curves" name="Spring & curve lab" icon={ICON} size="xl" meta="17 tokens" cli="npx verseva add motion" stage>
              <SpringCurveLab />
            </SpecimenTile>
            <SpecimenTile id="interruptible" name="Interruptible motion" icon={ICON} size="xl" meta="2 tracks" cli="npx verseva add motion" stage>
              <InterruptibleLab />
            </SpecimenTile>
          </SpecimenGrid>
        </section>

        <section className="ch mo-section" id="mo-surfaces" data-icon="mo-surfaces">
          <header className="cwb-sec-hd">
            <h2>Surfaces &amp; overlays<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
            <span className="cwb-sec-rule" aria-hidden="true" />
          </header>
          <SpecimenGrid>
            <SpecimenTile id="overlays" name="Overlays & sheets" icon={ICON} size="m" meta="3 overlays" cli="npx verseva add modal drawer sheet" stage>
              <OverlaysLab />
            </SpecimenTile>
            <SpecimenTile id="toasts" name="Toast stack" icon={ICON} size="m" meta="3 tones" cli="npx verseva add toast" stage>
              <ToastsLab />
            </SpecimenTile>
          </SpecimenGrid>
        </section>

        <section className="ch mo-section" id="mo-controls" data-icon="mo-controls">
          <header className="cwb-sec-hd">
            <h2>Controls &amp; state<span className="sr-only"> · </span><span className="badge neutral">3</span></h2>
            <span className="cwb-sec-rule" aria-hidden="true" />
          </header>
          <SpecimenGrid>
            <SpecimenTile id="selection" name="Gliding selection" icon={ICON} size="m" meta="2 controls" cli="npx verseva add segmented tabs" stage>
              <SelectionLab />
            </SpecimenTile>
            <SpecimenTile id="tactile" name="Stateful button & press" icon={ICON} size="m" meta="4 states" cli="npx verseva add button" stage>
              <TactileLab />
            </SpecimenTile>
            <SpecimenTile id="disclosure" name="Disclosure & stagger" icon={ICON} size="xl" meta="40ms step" cli="npx verseva add motion" stage>
              <DisclosureLab />
            </SpecimenTile>
          </SpecimenGrid>
        </section>

        <section className="ch mo-section" id="mo-transitions" data-icon="mo-transitions">
          <header className="cwb-sec-hd">
            <h2>Transitions &amp; feedback<span className="sr-only"> · </span><span className="badge neutral">3</span></h2>
            <span className="cwb-sec-rule" aria-hidden="true" />
          </header>
          <SpecimenGrid>
            <SpecimenTile id="transitions" name="View transitions" icon={ICON} size="m" meta="2 demos" cli="npx verseva add motion" stage>
              <TransitionsLab />
            </SpecimenTile>
            <SpecimenTile id="numbers" name="Numbers & text swap" icon={ICON} size="m" meta="3 primitives" cli="npx verseva add motion" stage>
              <NumbersLab />
            </SpecimenTile>
            <SpecimenTile id="pointer" name="Pointer & loading" icon={ICON} size="xl" meta="4 primitives" cli="npx verseva add motion skeleton" stage>
              <PointerLab />
            </SpecimenTile>
          </SpecimenGrid>
        </section>

        <section className="ch mo-section" id="mo-tactile" data-icon="mo-tactile">
          <header className="cwb-sec-hd">
            <h2>Tactile Haptics<span className="sr-only"> · </span><span className="badge neutral">1</span></h2>
            <span className="cwb-sec-rule" aria-hidden="true" />
          </header>
          <SpecimenGrid>
            <SpecimenTile
              id="tactile-haptics"
              name="Tactile haptics"
              icon={ICON}
              size="xl"
              meta="5 layers"
              cli="npx verseva add action-button hold-button feedback-pill haptics"
              stage
            >
              <TactileHapticsLab />
            </SpecimenTile>
          </SpecimenGrid>
        </section>

        <section className="ch mo-section" id="mo-high-craft" data-icon="mo-high-craft">
          <header className="cwb-sec-hd">
            <h2>High-craft interactions<span className="sr-only"> · </span><span className="badge neutral">10</span></h2>
            <span className="cwb-sec-rule" aria-hidden="true" />
          </header>
          <SpecimenGrid>
            <SpecimenTile id="voice-glow" name="Voice glow" icon={ICON} size="xl" meta="4 levels" cli="npx verseva add high-craft" stage>
              <VoiceGlowDemo />
            </SpecimenTile>
            <SpecimenTile id="image-accordion" name="Image accordion" icon={ICON} size="xl" meta="4 slices" cli="npx verseva add high-craft" stage>
              <ImageAccordionDemo />
            </SpecimenTile>
            <SpecimenTile id="gooey-melt" name="Gooey melt" icon={ICON} size="m" meta="3 nodes" cli="npx verseva add high-craft" stage>
              <GooeyMeltDemo />
            </SpecimenTile>
            <SpecimenTile id="border-beam" name="Border beam" icon={ICON} size="m" meta="2 layers" cli="npx verseva add high-craft" stage>
              <BorderBeamDemo />
            </SpecimenTile>
            <SpecimenTile id="create-menu" name="Create menu" icon={ICON} size="m" meta="3 actions" cli="npx verseva add high-craft" stage>
              <CreateMenuDemo />
            </SpecimenTile>
            <SpecimenTile id="liquid-metal" name="Liquid metal" icon={ICON} size="m" meta="1 button" cli="npx verseva add high-craft" stage>
              <LiquidMetalDemo />
            </SpecimenTile>
            <SpecimenTile id="voice-ring" name="Voice ring" icon={ICON} size="m" meta="64 bins" cli="npx verseva add high-craft" stage>
              <VoiceRingDemo />
            </SpecimenTile>
            <SpecimenTile id="follow-through" name="Follow-through" icon={ICON} size="m" meta="2 springs" cli="npx verseva add high-craft" stage>
              <FollowThroughDemo />
            </SpecimenTile>
            <SpecimenTile id="thinking-orbs" name="Thinking orbs" icon={ICON} size="m" meta="48 particles" cli="npx verseva add high-craft" stage>
              <ThinkingOrbsDemo />
            </SpecimenTile>
            <SpecimenTile id="confirm-distort" name="Distortion wave" icon={ICON} size="m" meta="700ms wave" cli="npx verseva add high-craft" stage>
              <ConfirmDistortDemo />
            </SpecimenTile>
          </SpecimenGrid>
        </section>

        <section className="ch mo-section" id="mo-ai-ux" data-icon="mo-ai-ux">
          <header className="cwb-sec-hd">
            <h2>AI &amp; agent ergonomics<span className="sr-only"> · </span><span className="badge neutral">6</span></h2>
            <span className="cwb-sec-rule" aria-hidden="true" />
          </header>
          <SpecimenGrid>
            <SpecimenTile id="suggested-prompts" name="Suggested prompts" icon={ICON} size="m" meta="3 chips" cli="npx verseva add ai-ux" stage>
              <SuggestedPromptsDemo />
            </SpecimenTile>
            <SpecimenTile id="agent-steps" name="Agent steps" icon={ICON} size="m" meta="4 steps" cli="npx verseva add ai-ux" stage>
              <AgentStepsDemo />
            </SpecimenTile>
            <SpecimenTile id="reasoning-scroll" name="Reasoning scroll" icon={ICON} size="m" meta="3 lines" cli="npx verseva add ai-ux" stage>
              <ReasoningScrollDemo />
            </SpecimenTile>
            <SpecimenTile id="approval-card" name="Approval card" icon={ICON} size="m" meta="2 actions" cli="npx verseva add ai-ux" stage>
              <ApprovalCardDemo />
            </SpecimenTile>
            <SpecimenTile id="citation-popover" name="Citation popover" icon={ICON} size="m" meta="1 anchor" cli="npx verseva add ai-ux" stage>
              <CitationPopoverDemo />
            </SpecimenTile>
            <SpecimenTile id="dot-matrix" name="Dot-matrix loader" icon={ICON} size="m" meta="4 patterns" cli="npx verseva add ai-ux" stage>
              <DotMatrixDemo />
            </SpecimenTile>
          </SpecimenGrid>
        </section>

        <section className="ch mo-section" id="mo-craft-controls" data-icon="mo-craft-controls">
          <header className="cwb-sec-hd">
            <h2>Craft controls &amp; morphs<span className="sr-only"> · </span><span className="badge neutral">8</span></h2>
            <span className="cwb-sec-rule" aria-hidden="true" />
          </header>
          <SpecimenGrid>
            <SpecimenTile id="otp-input" name="OTP input" icon={ICON} size="m" meta="6 digits" cli="npx verseva add craft-controls" stage>
              <OtpInputDemo />
            </SpecimenTile>
            <SpecimenTile id="password-strength" name="Password strength" icon={ICON} size="m" meta="4 checks" cli="npx verseva add craft-controls" stage>
              <PasswordStrengthDemo />
            </SpecimenTile>
            <SpecimenTile id="text-morph" name="Text morph" icon={ICON} size="m" meta="3 labels" cli="npx verseva add craft-controls" stage>
              <TextMorphDemo />
            </SpecimenTile>
            <SpecimenTile id="icon-swap" name="Icon swap" icon={ICON} size="m" meta="2 slots" cli="npx verseva add craft-controls" stage>
              <IconSwapDemo />
            </SpecimenTile>
            <SpecimenTile id="search-morph" name="Search morph" icon={ICON} size="m" meta="2 states" cli="npx verseva add craft-controls" stage>
              <SearchMorphDemo />
            </SpecimenTile>
            <SpecimenTile id="magnetic-slider" name="Magnetic slider" icon={ICON} size="m" meta="5 stops" cli="npx verseva add craft-controls" stage>
              <MagneticSliderDemo />
            </SpecimenTile>
            <SpecimenTile id="optimistic-like" name="Optimistic like" icon={ICON} size="m" meta="1 toggle" cli="npx verseva add craft-controls" stage>
              <OptimisticLikeDemo />
            </SpecimenTile>
            <SpecimenTile id="traveling-tooltip" name="Traveling tooltip" icon={ICON} size="m" meta="3 anchors" cli="npx verseva add craft-controls" stage>
              <TravelingTooltipDemo />
            </SpecimenTile>
          </SpecimenGrid>
        </section>

        <footer className="site">
          <span>VERSEVA · open source · MIT</span>
          {' '}
          <span className="badge-line">Built on VERSEVA Design</span>
        </footer>
      </MotionSimContext.Provider>
    </NativeChapter>
  );
}
