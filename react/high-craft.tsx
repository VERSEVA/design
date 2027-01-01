'use client';
import * as React from 'react';
import { cx } from './cx';
import { isReducedMotion, triggerHaptic } from './haptics';
import { HIGH_CRAFT_LABELS, type HighCraftLabels } from './labels';
import {
  clamp01,
  computeRmsLevel,
  createSpring1D,
  distortionScaleAt,
  followThroughClipPath,
  followThroughPath,
  gooeyClusters,
  levelToDb,
  stepSpring,
  syntheticSpeechBins,
  thinkingOrbTarget,
  type GooeyPoint,
  type ThinkingOrbsState,
} from './high-craft-state';

export { HIGH_CRAFT_LABELS, type HighCraftLabels } from './labels';
export { levelToDb } from './high-craft-state';
export type {
  GooeyClusterSummary,
  GooeyPoint,
  OrbProjectedPoint,
  RingPoint,
  Spring1D,
  ThinkingOrbsState,
} from './high-craft-state';

/* Shared runtime motion helpers: respect OS reduced-motion, data-reduced-motion,
   Studio [data-motion="paused"], and /motion [data-motion-sim="reduced"|"slow"]. */
function isMotionHalted(el: Element | null): boolean {
  if (isReducedMotion(el)) return true;
  const g = globalThis as { document?: Document };
  if (g.document?.documentElement?.dataset.motion === 'paused') return true;
  if (el?.closest('[data-motion-sim="reduced"]')) return true;
  return false;
}

function readMotionScale(el: Element | null): number {
  if (!el || isMotionHalted(el)) return 0;
  const g = globalThis as { getComputedStyle?: typeof getComputedStyle };
  if (typeof g.getComputedStyle !== 'function') return 1;
  const raw = g.getComputedStyle(el).getPropertyValue('--motion-scale').trim();
  const parsed = Number.parseFloat(raw);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  return 1;
}

function resolveCanvasColor(el: Element, token: string): string {
  const g = globalThis as { getComputedStyle?: typeof getComputedStyle };
  if (typeof g.getComputedStyle !== 'function') return 'currentColor';
  const style = g.getComputedStyle(el);
  const val = style.getPropertyValue(token).trim();
  if (val) return val;
  return style.color || 'currentColor';
}

function syncCanvasDpr(canvas: HTMLCanvasElement, g: CanvasRenderingContext2D, cssSize: number): number {
  const win = globalThis as { devicePixelRatio?: number };
  const raw = typeof win.devicePixelRatio === 'number' && Number.isFinite(win.devicePixelRatio) ? win.devicePixelRatio : 1;
  const dpr = Math.min(3, Math.max(1, raw));
  const backing = Math.round(cssSize * dpr);
  if (canvas.width !== backing) canvas.width = backing;
  if (canvas.height !== backing) canvas.height = backing;
  if (typeof g.setTransform === 'function') {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return dpr;
}

function useInViewVisible(ref: React.RefObject<Element | null>): boolean {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const el = ref.current;
    const g = globalThis as { IntersectionObserver?: typeof IntersectionObserver };
    if (!el || typeof g.IntersectionObserver !== 'function') return;
    const io = new g.IntersectionObserver(
      (entries) => setVisible(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return visible;
}

function useTabVisible(): boolean {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const g = globalThis as { document?: Document };
    const doc = g.document;
    if (!doc) return;
    const sync = () => setVisible(!doc.hidden);
    sync();
    doc.addEventListener('visibilitychange', sync);
    return () => doc.removeEventListener('visibilitychange', sync);
  }, []);
  return visible;
}

/* =========================================================================
   1. GooeyMelt (.hc-goo): isolated SVG metaball layer + crisp control layer
   ========================================================================= */
export interface GooeyMeltItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  x?: number;
  y?: number;
}

export interface GooeyMeltProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  items: ReadonlyArray<GooeyMeltItem>;
  /** Center-to-center distance in px where items merge into one cluster. */
  mergeThreshold?: number;
  /** Called whenever cluster topology changes after drag or Arrow nudge. */
  onClusterChange?: (clusters: number, groups: string[][]) => void;
  labels?: Partial<HighCraftLabels>;
}

const GOO_SIZE = 52;
const GOO_STEP = 20;

export function GooeyMelt({
  items,
  mergeThreshold = 74,
  onClusterChange,
  labels,
  className,
  ...rest
}: GooeyMeltProps) {
  const filterId = React.useId().replace(/:/g, '');
  const stageRef = React.useRef<HTMLDivElement>(null);
  const copy = { ...HIGH_CRAFT_LABELS, ...labels };

  const [positions, setPositions] = React.useState<GooeyPoint[]>(() =>
    items.map((item, idx) => ({
      id: item.id,
      x: item.x ?? 24 + idx * 86,
      y: item.y ?? 32,
    })),
  );
  const [reduced, setReduced] = React.useState(false);
  const dragRef = React.useRef<{ id: string; startX: number; startY: number; ox: number; oy: number } | null>(null);
  const [activeId, setActiveId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setPositions((prev) => {
      const byId = new Map(prev.map((p) => [p.id, p]));
      return items.map((item, idx) => byId.get(item.id) ?? {
        id: item.id,
        x: item.x ?? 24 + idx * 86,
        y: item.y ?? 32,
      });
    });
  }, [items]);

  React.useEffect(() => {
    const sync = () => setReduced(isMotionHalted(stageRef.current));
    sync();
    const g = globalThis as {
      matchMedia?: typeof matchMedia;
      MutationObserver?: typeof MutationObserver;
      document?: Document;
    };
    const mq = typeof g.matchMedia === 'function'
      ? g.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    mq?.addEventListener?.('change', sync);
    const mo = typeof g.MutationObserver === 'function' ? new g.MutationObserver(sync) : null;
    if (mo && g.document?.documentElement) {
      const attrs = ['data-reduced-motion', 'data-motion', 'data-motion-sim'];
      mo.observe(g.document.documentElement, { attributes: true, attributeFilter: attrs });
      const simHost = stageRef.current?.closest('[data-motion-sim]');
      if (simHost && simHost !== g.document.documentElement) {
        mo.observe(simHost, { attributes: true, attributeFilter: ['data-motion-sim'] });
      }
    }
    return () => {
      mq?.removeEventListener?.('change', sync);
      mo?.disconnect();
    };
  }, []);

  const summary = React.useMemo(
    () => gooeyClusters(positions, mergeThreshold),
    [positions, mergeThreshold],
  );
  const prevMergedRef = React.useRef(summary.mergedPairs);
  const onClusterChangeRef = React.useRef(onClusterChange);
  onClusterChangeRef.current = onClusterChange;
  const topologyKey = summary.groups.map((g) => g.join(',')).join('|');
  const prevTopologyRef = React.useRef('');

  React.useEffect(() => {
    if (summary.mergedPairs > prevMergedRef.current) {
      triggerHaptic('detent');
    }
    prevMergedRef.current = summary.mergedPairs;
  }, [summary.mergedPairs]);

  React.useEffect(() => {
    if (topologyKey !== prevTopologyRef.current) {
      prevTopologyRef.current = topologyKey;
      onClusterChangeRef.current?.(summary.clusters, summary.groups);
    }
  }, [topologyKey, summary.clusters, summary.groups]);

  const clampPoint = (x: number, y: number): { x: number; y: number } => {
    const rect = stageRef.current?.getBoundingClientRect();
    const maxW = rect && rect.width > GOO_SIZE ? rect.width - GOO_SIZE - 8 : 260;
    const maxH = rect && rect.height > GOO_SIZE ? rect.height - GOO_SIZE - 8 : 112;
    return {
      x: Math.max(8, Math.min(maxW, x)),
      y: Math.max(8, Math.min(maxH, y)),
    };
  };

  const moveBy = (id: string, dx: number, dy: number) => {
    setPositions((prev) => prev.map((p) => {
      if (p.id !== id) return p;
      const next = clampPoint(p.x + dx, p.y + dy);
      return { id: p.id, x: next.x, y: next.y };
    }));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, pt: GooeyPoint) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setActiveId(pt.id);
    dragRef.current = {
      id: pt.id,
      startX: e.clientX,
      startY: e.clientY,
      ox: pt.x,
      oy: pt.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== id) return;
    const next = clampPoint(drag.ox + (e.clientX - drag.startX), drag.oy + (e.clientY - drag.startY));
    setPositions((prev) => prev.map((p) => (p.id === id ? { id: p.id, x: next.x, y: next.y } : p)));
  };

  const endDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragRef.current) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      dragRef.current = null;
    }
    setActiveId(null);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, id: string) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); moveBy(id, GOO_STEP, 0); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); moveBy(id, -GOO_STEP, 0); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); moveBy(id, 0, GOO_STEP); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveBy(id, 0, -GOO_STEP); }
  };

  const posMap = new Map(positions.map((p) => [p.id, p]));
  const statusText = copy.mergedClusters(summary.clusters, items.length);

  return (
    <div
      {...rest}
      ref={stageRef}
      role={rest.role ?? 'group'}
      className={cx('hc-goo', className)}
      data-clusters={String(summary.clusters)}
      data-merged={summary.mergedPairs > 0 ? 'true' : 'false'}
      data-reduced={reduced ? 'true' : undefined}
    >
      <svg aria-hidden="true" className="hc-goo-defs" width="0" height="0">
        <defs>
          <filter id={`hc-goo-${filterId}`}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>

      {/* Visual metaball layer: isolated filter only affects solid blobs */}
      <div
        className="hc-goo-layer"
        aria-hidden="true"
        style={reduced ? undefined : { filter: `url(#hc-goo-${filterId})` }}
      >
        {items.map((item) => {
          const p = posMap.get(item.id) ?? { id: item.id, x: 0, y: 0 };
          return (
            <span
              key={item.id}
              className="hc-goo-blob"
              data-active={activeId === item.id ? 'true' : undefined}
              style={{ transform: `translate3d(${p.x}px, ${p.y}px, 0)` }}
            />
          );
        })}
      </div>

      {/* Synchronized unfiltered control layer: sharp labels, focus rings, keyboard nudging */}
      {items.map((item) => {
        const p = posMap.get(item.id) ?? { id: item.id, x: 0, y: 0 };
        return (
          <button
            key={item.id}
            type="button"
            className="hc-goo-item"
            data-active={activeId === item.id ? 'true' : undefined}
            aria-label={item.label}
            style={{ transform: `translate3d(${p.x}px, ${p.y}px, 0)` }}
            onPointerDown={(e) => onPointerDown(e, p)}
            onPointerMove={(e) => onPointerMove(e, item.id)}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={(e) => onKeyDown(e, item.id)}
          >
            {item.icon ?? <span>{item.label}</span>}
          </button>
        );
      })}

      <span className="sr-only" role="status" aria-live="polite">
        {statusText}
      </span>
    </div>
  );
}

/* =========================================================================
   2. VoiceGlow (.hc-vglow): bottom-edge brand glow reacting to RMS mic level
   ========================================================================= */
export interface VoiceGlowProps extends React.HTMLAttributes<HTMLDivElement> {
  listening: boolean;
  /** Deterministic input level in [0, 1]; skips getUserMedia when supplied. */
  level?: number;
  /** Opt-in live microphone capture when listening is true and level is omitted. */
  useMicrophone?: boolean;
  labels?: Partial<HighCraftLabels>;
  children?: React.ReactNode;
}

export function VoiceGlow({
  listening,
  level,
  useMicrophone = false,
  labels,
  className,
  children,
  ...rest
}: VoiceGlowProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const tabVisible = useTabVisible();
  const inView = useInViewVisible(rootRef);
  const copy = { ...HIGH_CRAFT_LABELS, ...labels };

  const controlledLevel = listening && level !== undefined ? clamp01(level) : 0;

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (!listening) {
      el.style.setProperty('--hc-level', '0');
      return;
    }
    if (level !== undefined) {
      el.style.setProperty('--hc-level', clamp01(level).toFixed(3));
      return;
    }
    if (isMotionHalted(el) || !tabVisible || !inView) {
      el.style.setProperty('--hc-level', '0.450');
      return;
    }

    let cancelled = false;
    let raf = 0;
    let ctx: AudioContext | null = null;
    let stream: MediaStream | null = null;
    const g = globalThis as {
      navigator?: Navigator;
      AudioContext?: typeof AudioContext;
    };

    const startSimulated = () => {
      let last = performance.now();
      const t0 = last;
      let levelSpr = createSpring1D(0.28);
      const tick = (now: number) => {
        if (cancelled) return;
        const scale = readMotionScale(el);
        const reduced = isMotionHalted(el);
        if (scale === 0 || reduced) {
          el.style.setProperty('--hc-level', '0.450');
          return;
        }
        const dt = ((now - last) / 1000) / scale;
        last = now;
        const t = ((now - t0) / 1000) / scale;
        const target = clamp01(0.32 + 0.34 * Math.sin(t * 4.2) + 0.22 * Math.sin(t * 9.7) + 0.12 * Math.cos(t * 13.1));
        levelSpr = stepSpring(levelSpr, target, 160, 18, dt, false);
        el.style.setProperty('--hc-level', clamp01(levelSpr.value).toFixed(3));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    if (useMicrophone && g.navigator?.mediaDevices?.getUserMedia && typeof g.AudioContext === 'function') {
      void g.navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((media) => {
          if (cancelled) {
            media.getTracks().forEach((tr) => tr.stop());
            return;
          }
          stream = media;
          ctx = new g.AudioContext!();
          const source = ctx.createMediaStreamSource(media);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const samples = new Uint8Array(analyser.fftSize);
          let last = performance.now();
          let levelSpr = createSpring1D(0);
          const tick = (now: number) => {
            if (cancelled) return;
            const dt = (now - last) / 1000;
            last = now;
            analyser.getByteTimeDomainData(samples);
            levelSpr = stepSpring(levelSpr, computeRmsLevel(samples), 180, 20, dt, isMotionHalted(el));
            el.style.setProperty('--hc-level', clamp01(levelSpr.value).toFixed(3));
            raf = requestAnimationFrame(tick);
          };
          raf = requestAnimationFrame(tick);
        })
        .catch(() => {
          stream?.getTracks().forEach((tr) => tr.stop());
          stream = null;
          if (ctx) {
            void ctx.close().catch(() => {});
            ctx = null;
          }
          if (!cancelled) startSimulated();
        });
    } else {
      startSimulated();
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((tr) => tr.stop());
      if (ctx) void ctx.close().catch(() => {});
      el.style.setProperty('--hc-level', '0');
    };
  }, [listening, level, useMicrophone, tabVisible, inView]);

  return (
    <div
      {...rest}
      ref={rootRef}
      className={cx('hc-vglow', className)}
      data-listening={listening ? 'true' : 'false'}
      style={{
        ...rest.style,
        ['--hc-level' as string]: listening && level !== undefined ? controlledLevel.toFixed(3) : '0',
      }}
    >
      <span className="hc-vglow-sweep" aria-hidden="true" />
      <span className="hc-vglow-edge" aria-hidden="true" />
      <div className="hc-vglow-body">{children}</div>
      <span className="sr-only" role="status" aria-live="polite">
        {listening ? copy.listening : ''}
      </span>
    </div>
  );
}

/* =========================================================================
   3. ImageAccordion (.hc-accord): expanding flex slices with keyboard roving
   ========================================================================= */
export type AccordionTone = 'surface' | 'sunken' | 'elevated' | 'accent';

export interface ImageAccordionItem {
  id: string;
  title: string;
  meta?: string;
  src?: string;
  alt?: string;
  tone?: AccordionTone;
  icon?: React.ReactNode;
}

const DEFAULT_SLICE_MOTIF = (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2.5 13.5 5.5 8 8.5 2.5 5.5 8 2.5Z" />
    <path d="M2.5 8.5 8 11.5 13.5 8.5" />
    <path d="M2.5 11.5 8 14.5 13.5 11.5" />
  </svg>
);

export interface ImageAccordionProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  items: ReadonlyArray<ImageAccordionItem>;
  activeId?: string;
  defaultActiveId?: string;
  onSelect?: (id: string) => void;
}

export function ImageAccordion({
  items,
  activeId,
  defaultActiveId,
  onSelect,
  className,
  ...rest
}: ImageAccordionProps) {
  const [innerId, setInnerId] = React.useState<string>(() => defaultActiveId ?? items[0]?.id ?? '');
  const sliceRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const currentId = activeId ?? innerId;

  const activate = (id: string, focusIdx?: number) => {
    if (activeId === undefined) setInnerId(id);
    onSelect?.(id);
    if (focusIdx !== undefined) sliceRefs.current[focusIdx]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (items.length === 0) return;
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % items.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    if (next >= 0) {
      const target = items[next];
      if (!target) return;
      e.preventDefault();
      activate(target.id, next);
    }
  };

  return (
    <div {...rest} className={cx('hc-accord', className)} role="group">
      {items.map((item, idx) => {
        const active = item.id === currentId;
        return (
          <button
            key={item.id}
            ref={(node) => { sliceRefs.current[idx] = node; }}
            type="button"
            className="hc-accord-slice"
            data-active={active ? 'true' : undefined}
            data-tone={item.tone ?? 'surface'}
            aria-pressed={active}
            onClick={() => activate(item.id)}
            onKeyDown={(e) => onKeyDown(e, idx)}
          >
            {item.src ? (
              <img className="hc-accord-img" src={item.src} alt={item.alt ?? item.title} />
            ) : (
              <span className="hc-accord-art" aria-hidden="true" />
            )}
            {(item.icon !== undefined ? item.icon : !item.src ? DEFAULT_SLICE_MOTIF : null) && (
              <span className="hc-accord-motif" aria-hidden="true">
                {item.icon ?? DEFAULT_SLICE_MOTIF}
              </span>
            )}
            <span className="hc-accord-label">
              <b>{item.title}</b>
              {item.meta && <span>{item.meta}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* =========================================================================
   4. BorderBeam (.hc-beam): GPU-rotated perimeter light while AI is working
   ========================================================================= */
export interface BorderBeamProps extends React.HTMLAttributes<HTMLDivElement> {
  active: boolean;
  /** Optional perimeter sweep duration in seconds (default 2.4). */
  durationSec?: number;
  labels?: Partial<HighCraftLabels>;
  children?: React.ReactNode;
}

export function BorderBeam({
  active,
  durationSec = 2.4,
  labels,
  className,
  style,
  children,
  ...rest
}: BorderBeamProps) {
  const copy = { ...HIGH_CRAFT_LABELS, ...labels };
  return (
    <div
      {...rest}
      className={cx('hc-beam', className)}
      data-active={active ? 'true' : 'false'}
      style={{
        ...style,
        ['--hc-beam-dur' as string]: `${Math.max(0.4, durationSec)}s`,
      }}
    >
      {active && (
        <span className="hc-beam-ring" aria-hidden="true">
          <span className="hc-beam-aura" />
          <span className="hc-beam-rotor" />
        </span>
      )}
      <div className="hc-beam-body">{children}</div>
      <span className="sr-only" role="status" aria-live="polite">
        {active ? copy.working : ''}
      </span>
    </div>
  );
}

/* =========================================================================
   5. CreateMenu (.hc-morph): pill morphs into a Spatial Glass Z2 action menu
   ========================================================================= */
export interface CreateMenuItem {
  id: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

export interface CreateMenuProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  label?: string;
  items: ReadonlyArray<CreateMenuItem>;
  onSelect?: (id: string) => void;
  defaultOpen?: boolean;
}

export function CreateMenu({
  label = HIGH_CRAFT_LABELS.create,
  items,
  onSelect,
  defaultOpen = false,
  className,
  ...rest
}: CreateMenuProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [kbIdx, setKbIdx] = React.useState(-1);
  const hostRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = React.useId();

  const enabledIndices = items.map((item, i) => (item.disabled ? -1 : i)).filter((i) => i >= 0);

  const closeMenu = React.useCallback((restoreFocus: boolean) => {
    setOpen(false);
    setKbIdx(-1);
    if (restoreFocus) {
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (hostRef.current && e.target instanceof Node && !hostRef.current.contains(e.target)) {
        closeMenu(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, closeMenu]);

  React.useEffect(() => {
    if (!open) return;
    const first = enabledIndices[0] ?? -1;
    setKbIdx(first);
    if (first >= 0) itemRefs.current[first]?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu(true);
      return;
    }
    if (enabledIndices.length === 0) return;
    const curPos = enabledIndices.indexOf(kbIdx);
    let nextIdx = -1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = enabledIndices[(curPos + 1) % enabledIndices.length] ?? -1;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx = enabledIndices[(curPos - 1 + enabledIndices.length) % enabledIndices.length] ?? -1;
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIdx = enabledIndices[0] ?? -1;
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIdx = enabledIndices[enabledIndices.length - 1] ?? -1;
    }
    if (nextIdx >= 0) {
      setKbIdx(nextIdx);
      itemRefs.current[nextIdx]?.focus({ preventScroll: true });
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    rest.onBlur?.(e);
    if (open && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
      closeMenu(false);
    }
  };

  return (
    <div {...rest} ref={hostRef} className={cx('hc-morph', className)} data-open={open ? 'true' : 'false'} onBlur={handleBlur}>
      <div className="hc-morph-shell" data-open={open ? 'true' : 'false'}>
        <button
          ref={triggerRef}
          type="button"
          className="hc-morph-pill"
          tabIndex={open ? -1 : undefined}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => (open ? closeMenu(false) : setOpen(true))}
        >
          <span className="hc-morph-plus" aria-hidden="true">+</span>
          <span>{label}</span>
        </button>

        {open && (
          <div
            ref={menuRef}
            id={menuId}
            className="hc-morph-panel"
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKeyDown}
          >
            {items.map((item, idx) => (
              <button
                key={item.id}
                ref={(node) => { itemRefs.current[idx] = node; }}
                type="button"
                role="menuitem"
                className="hc-morph-item"
                disabled={item.disabled}
                data-kb-active={kbIdx === idx ? 'true' : undefined}
                onPointerEnter={() => setKbIdx(-1)}
                onClick={() => {
                  onSelect?.(item.id);
                  closeMenu(true);
                }}
              >
                <span>{item.label}</span>
                {item.hint && <span className="hc-morph-hint">{item.hint}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   6. LiquidMetalButton (.hc-metal): magnetic metallic rim bends to pointer
   ========================================================================= */
export interface LiquidMetalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Maximum ring deflection in px (default 5). */
  pull?: number;
}

export const LiquidMetalButton = React.forwardRef<HTMLButtonElement, LiquidMetalButtonProps>(
  function LiquidMetalButton({ pull = 5, className, type = 'button', children, onPointerMove, onPointerLeave, ...rest }, ref) {
    const innerRef = React.useRef<HTMLButtonElement | null>(null);
    const ringRef = React.useRef<HTMLSpanElement>(null);
    const springRef = React.useRef({
      x: createSpring1D(0),
      y: createSpring1D(0),
      bx: createSpring1D(0),
      by: createSpring1D(0),
      tx: 0,
      ty: 0,
      raf: 0,
      last: 0,
    });

    const assignRef = (node: HTMLButtonElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const runLoop = React.useCallback(() => {
      const s = springRef.current;
      if (s.raf) return;
      s.last = performance.now();
      const tick = (now: number) => {
        const btn = innerRef.current;
        const ring = ringRef.current;
        if (!btn || !ring) { s.raf = 0; return; }
        const reduced = isMotionHalted(btn);
        const dt = (now - s.last) / 1000;
        s.last = now;
        const scale = readMotionScale(btn);
        const scaledDt = scale > 0 ? dt / scale : dt;
        const targetX = reduced ? 0 : s.tx;
        const targetY = reduced ? 0 : s.ty;
        s.x = stepSpring(s.x, targetX, 220, 22, scaledDt, reduced);
        s.y = stepSpring(s.y, targetY, 220, 22, scaledDt, reduced);
        s.bx = stepSpring(s.bx, targetX * 0.35, 260, 22, scaledDt, reduced);
        s.by = stepSpring(s.by, targetY * 0.35, 260, 22, scaledDt, reduced);
        const skew = (s.x.value * 1.15).toFixed(2);
        ring.style.transform = `translate3d(${s.x.value.toFixed(2)}px, ${s.y.value.toFixed(2)}px, 0) skewX(${skew}deg)`;
        btn.style.translate = reduced ? '' : `${s.bx.value.toFixed(2)}px ${s.by.value.toFixed(2)}px`;
        const settled = Math.abs(s.x.value - targetX) < 0.04
          && Math.abs(s.y.value - targetY) < 0.04
          && Math.abs(s.bx.value - targetX * 0.35) < 0.04
          && Math.abs(s.by.value - targetY * 0.35) < 0.04
          && Math.abs(s.x.velocity) < 0.05
          && Math.abs(s.y.velocity) < 0.05;
        if (settled) {
          if (targetX === 0 && targetY === 0) btn.style.translate = '';
          s.raf = 0;
        } else {
          s.raf = requestAnimationFrame(tick);
        }
      };
      s.raf = requestAnimationFrame(tick);
    }, []);

    React.useEffect(() => {
      if (rest.disabled) {
        cancelAnimationFrame(springRef.current.raf);
        springRef.current.raf = 0;
        springRef.current.tx = 0;
        springRef.current.ty = 0;
        springRef.current.x = createSpring1D(0);
        springRef.current.y = createSpring1D(0);
        springRef.current.bx = createSpring1D(0);
        springRef.current.by = createSpring1D(0);
        if (ringRef.current) ringRef.current.style.transform = '';
        if (innerRef.current) innerRef.current.style.translate = '';
      }
    }, [rest.disabled]);

    React.useEffect(() => () => {
      cancelAnimationFrame(springRef.current.raf);
    }, []);

    const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerMove?.(e);
      if (rest.disabled || e.pointerType === 'touch' || !innerRef.current || isMotionHalted(innerRef.current)) return;
      const rect = innerRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = rect.width > 0 ? Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width / 2))) : 0;
      const dy = rect.height > 0 ? Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height / 2))) : 0;
      springRef.current.tx = dx * pull;
      springRef.current.ty = dy * pull;
      runLoop();
    };

    const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(e);
      springRef.current.tx = 0;
      springRef.current.ty = 0;
      runLoop();
    };

    return (
      <button
        {...rest}
        ref={assignRef}
        type={type}
        className={cx('hc-metal', className)}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
      >
        <span ref={ringRef} className="hc-metal-ring" aria-hidden="true" />
        <span className="hc-metal-label">{children}</span>
      </button>
    );
  },
);

/* =========================================================================
   7. VoiceRing (.hc-vring): dual-contour canvas ring warped by speech audio
   ========================================================================= */
interface CachedMediaGraph {
  ctx: AudioContext;
  source: MediaElementAudioSourceNode;
  analyser: AnalyserNode;
}

const AUDIO_GRAPH_CACHE = new WeakMap<HTMLMediaElement, CachedMediaGraph>();

export interface VoiceRingProps extends React.HTMLAttributes<HTMLDivElement> {
  speaking: boolean;
  /** Optional HTMLAudioElement; source node is cached in a WeakMap per element. */
  audio?: HTMLMediaElement | null;
  size?: number;
  labels?: Partial<HighCraftLabels>;
}

export function VoiceRing({
  speaking,
  audio = null,
  size = 136,
  labels,
  className,
  ...rest
}: VoiceRingProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const ampSprRef = React.useRef(createSpring1D(speaking ? 1 : 0));
  const inView = useInViewVisible(hostRef);
  const tabVisible = useTabVisible();
  const copy = { ...HIGH_CRAFT_LABELS, ...labels };

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;

    const w = size;
    const h = size;
    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.min(w, h) * 0.30;
    const amp = Math.min(w, h) * 0.13;
    syncCanvasDpr(canvas, g, size);

    let analyser: AnalyserNode | null = null;
    if (audio && speaking) {
      let cached = AUDIO_GRAPH_CACHE.get(audio);
      if (!cached) {
        const AudioCtor = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext;
        if (typeof AudioCtor === 'function') {
          try {
            const ctx = new AudioCtor();
            const source = ctx.createMediaElementSource(audio);
            const node = ctx.createAnalyser();
            node.fftSize = 256;
            source.connect(node);
            node.connect(ctx.destination);
            cached = { ctx, source, analyser: node };
            AUDIO_GRAPH_CACHE.set(audio, cached);
          } catch {
            analyser = null;
          }
        }
      }
      if (cached) {
        analyser = cached.analyser;
        if (cached.ctx.state === 'suspended') {
          void cached.ctx.resume().catch(() => {});
        }
      }
    }

    const bins = new Uint8Array(64);
    let raf = 0;
    const start = performance.now();
    let last = start;

    const drawRing = (pts: ReadonlyArray<{ x: number; y: number }>, color: string, width: number, alpha: number) => {
      const first = pts[0];
      if (!first) return;
      g.save();
      g.globalAlpha = alpha;
      g.beginPath();
      g.moveTo(first.x, first.y);
      for (let i = 1; i < pts.length; i++) {
        const pt = pts[i];
        if (pt) g.lineTo(pt.x, pt.y);
      }
      g.closePath();
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
      g.restore();
    };

    const renderFrame = (now: number) => {
      const reduced = isMotionHalted(canvas);
      const scale = readMotionScale(canvas);
      const dt = scale > 0 ? ((now - last) / 1000) / scale : 0;
      last = now;
      const t = reduced || scale === 0 ? 0 : ((now - start) / 1000) / scale;
      syncCanvasDpr(canvas, g, size);
      g.clearRect(0, 0, w, h);

      const accent = resolveCanvasColor(canvas, '--accent');
      const ink = resolveCanvasColor(canvas, '--text-3');
      ampSprRef.current = stepSpring(ampSprRef.current, speaking ? 1 : 0, 140, 16, dt, reduced);
      const gain = clamp01(ampSprRef.current.value);

      g.save();
      g.globalAlpha = 0.28 + gain * 0.42;
      g.fillStyle = speaking ? accent : ink;
      g.beginPath();
      g.arc(cx, cy, 2.2 + gain * 0.8, 0, Math.PI * 2);
      g.fill();
      g.restore();

      if (!speaking && gain < 0.02) {
        ampSprRef.current = createSpring1D(0);
        const idlePts = Array.from({ length: 64 }, (_, i) => {
          const a = (i / 64) * Math.PI * 2;
          return { x: cx + Math.cos(a) * baseR, y: cy + Math.sin(a) * baseR };
        });
        drawRing(idlePts, ink, 1.5, 0.55);
        return;
      }

      if (analyser && !reduced) {
        analyser.getByteFrequencyData(bins);
      } else {
        const synth = reduced ? new Uint8Array(64).fill(92) : syntheticSpeechBins(t, 64);
        bins.set(synth);
      }

      const outer = Array.from({ length: 64 }, (_, i) => {
        const a = (i / 64) * Math.PI * 2 - Math.PI / 2;
        const r = baseR + ((bins[i] ?? 0) / 255) * amp * gain;
        return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
      });
      const inner = Array.from({ length: 64 }, (_, i) => {
        const a = (i / 64) * Math.PI * 2 - Math.PI / 2;
        const r = baseR * 0.84 + ((bins[(i + 16) % 64] ?? 0) / 255) * (amp * 0.52 * gain);
        return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
      });

      drawRing(inner, ink, 1.25, 0.45);
      drawRing(outer, accent, 2.25, 0.5 + gain * 0.45);

      if (!reduced && tabVisible && inView) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(performance.now());
    return () => {
      cancelAnimationFrame(raf);
      if (audio) {
        const cached = AUDIO_GRAPH_CACHE.get(audio);
        if (cached && cached.ctx.state === 'running' && typeof cached.ctx.suspend === 'function') {
          void cached.ctx.suspend().catch(() => {});
        }
      }
    };
  }, [speaking, audio, size, tabVisible, inView]);

  return (
    <div
      {...rest}
      ref={hostRef}
      className={cx('hc-vring', className)}
      data-speaking={speaking ? 'true' : 'false'}
    >
      <canvas
        ref={canvasRef}
        className="hc-vring-canvas"
        width={size}
        height={size}
        style={{ width: `${size}px`, height: `${size}px` }}
        role="img"
        aria-label={speaking ? copy.speaking : copy.idle}
      />
      <span className="sr-only" aria-live="polite">
        {speaking ? copy.speaking : ''}
      </span>
    </div>
  );
}

/* =========================================================================
   8. FollowThroughSlider (.hc-split): elastic lagged before/after divider
   ========================================================================= */
export interface FollowThroughSliderProps extends React.HTMLAttributes<HTMLDivElement> {
  before: React.ReactNode;
  after: React.ReactNode;
  defaultValue?: number;
  value?: number;
  onValueChange?: (next: number) => void;
  labels?: Partial<HighCraftLabels>;
}

const SPLIT_MIN = 0.04;
const SPLIT_MAX = 0.96;

export function FollowThroughSlider({
  before,
  after,
  defaultValue = 0.5,
  value,
  onValueChange,
  labels,
  className,
  ...rest
}: FollowThroughSliderProps) {
  const clipId = React.useId().replace(/:/g, '');
  const stageRef = React.useRef<HTMLDivElement>(null);
  const clipPathRef = React.useRef<SVGPathElement>(null);
  const linePathRef = React.useRef<SVGPathElement>(null);
  const handleRef = React.useRef<HTMLButtonElement>(null);
  const draggingRef = React.useRef(false);
  const copy = { ...HIGH_CRAFT_LABELS, ...labels };

  const [innerVal, setInnerVal] = React.useState(() => Math.max(SPLIT_MIN, Math.min(SPLIT_MAX, defaultValue)));
  const current = Math.max(SPLIT_MIN, Math.min(SPLIT_MAX, value ?? innerVal));

  const physRef = React.useRef({
    target: current,
    top: createSpring1D(current),
    bot: createSpring1D(current),
    raf: 0,
    last: 0,
  });

  const paintSplit = React.useCallback((top: number, mid: number, bot: number) => {
    clipPathRef.current?.setAttribute('d', followThroughClipPath(top, mid, bot));
    linePathRef.current?.setAttribute('d', followThroughPath(top, mid, bot));
    if (handleRef.current) {
      handleRef.current.style.setProperty('--hc-split-x', `${(mid * 100).toFixed(2)}%`);
    }
  }, []);

  const ensureSpring = React.useCallback(() => {
    const p = physRef.current;
    if (p.raf) return;
    p.last = performance.now();
    const tick = (now: number) => {
      const stage = stageRef.current;
      if (!stage) { p.raf = 0; return; }
      const reduced = isMotionHalted(stage);
      const dt = (now - p.last) / 1000;
      p.last = now;
      const scale = readMotionScale(stage);
      const scaledDt = scale > 0 ? dt / scale : dt;
      p.top = stepSpring(p.top, p.target, 140, 18, scaledDt, reduced);
      p.bot = stepSpring(p.bot, p.target, 90, 16, scaledDt, reduced);
      paintSplit(p.top.value, p.target, p.bot.value);

      const done = reduced || (
        Math.abs(p.top.value - p.target) < 0.001
        && Math.abs(p.bot.value - p.target) < 0.001
        && Math.abs(p.top.velocity) < 0.002
        && Math.abs(p.bot.velocity) < 0.002
      );
      if (done) {
        p.top = createSpring1D(p.target);
        p.bot = createSpring1D(p.target);
        paintSplit(p.target, p.target, p.target);
        p.raf = 0;
      } else {
        p.raf = requestAnimationFrame(tick);
      }
    };
    p.raf = requestAnimationFrame(tick);
  }, [paintSplit]);

  React.useEffect(() => {
    physRef.current.target = current;
    ensureSpring();
  }, [current, ensureSpring]);

  React.useEffect(() => () => cancelAnimationFrame(physRef.current.raf), []);

  const setRatio = (next: number) => {
    const clamped = Math.max(SPLIT_MIN, Math.min(SPLIT_MAX, next));
    if (value === undefined) setInnerVal(clamped);
    physRef.current.target = clamped;
    onValueChange?.(clamped);
    ensureSpring();
  };

  const ratioFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || !Number.isFinite(clientX)) return current;
    return (clientX - rect.left) / rect.width;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setRatio(ratioFromClientX(e.clientX));
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    setRatio(ratioFromClientX(e.clientX));
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const onHandleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); setRatio(current + 0.05); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setRatio(current - 0.05); }
    else if (e.key === 'Home') { e.preventDefault(); setRatio(SPLIT_MIN); }
    else if (e.key === 'End') { e.preventDefault(); setRatio(SPLIT_MAX); }
  };

  return (
    <div
      {...rest}
      ref={stageRef}
      className={cx('hc-split', className)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      <div className="hc-split-pane hc-split-before">
        {before}
        <span className="hc-split-tag hc-split-tag-start">{copy.before}</span>
      </div>

      <div
        className="hc-split-pane hc-split-after"
        style={{ clipPath: `url(#hc-clip-${clipId})` }}
      >
        {after}
        <span className="hc-split-tag hc-split-tag-end">{copy.after}</span>
      </div>

      <svg className="hc-split-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id={`hc-clip-${clipId}`} clipPathUnits="objectBoundingBox">
            <path
              ref={clipPathRef}
              d={followThroughClipPath(current, current, current)}
              transform="scale(0.01 0.01)"
            />
          </clipPath>
        </defs>
        <path
          ref={linePathRef}
          className="hc-split-line"
          d={followThroughPath(current, current, current)}
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <button
        ref={handleRef}
        type="button"
        role="slider"
        className="hc-split-handle"
        aria-label={copy.comparison}
        aria-valuemin={Math.round(SPLIT_MIN * 100)}
        aria-valuemax={Math.round(SPLIT_MAX * 100)}
        aria-valuenow={Math.round(current * 100)}
        style={{ ['--hc-split-x' as string]: `${(current * 100).toFixed(2)}%` }}
        onKeyDown={onHandleKeyDown}
      >
        <span className="hc-split-grip" aria-hidden="true" />
      </button>
    </div>
  );
}

/* =========================================================================
   9. ThinkingOrbs (.hc-orbs): 48-particle ring / 3D Fibonacci globe formation
   ========================================================================= */
export interface ThinkingOrbsProps extends React.HTMLAttributes<HTMLDivElement> {
  state: ThinkingOrbsState;
  count?: number;
  size?: number;
  labels?: Partial<HighCraftLabels>;
}

export function ThinkingOrbs({
  state,
  count = 48,
  size = 120,
  labels,
  className,
  ...rest
}: ThinkingOrbsProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const inView = useInViewVisible(hostRef);
  const tabVisible = useTabVisible();
  const copy = { ...HIGH_CRAFT_LABELS, ...labels };

  const particleCount = Math.max(8, Math.min(48, Math.floor(count)));
  const dotsRef = React.useRef<Array<{ x: number; y: number }>>([]);
  if (dotsRef.current.length !== particleCount) {
    dotsRef.current = Array.from({ length: particleCount }, () => ({ x: 0, y: 0 }));
  }

  React.useEffect(() => {
    if (state === 'idle') return;
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;

    const w = size;
    const h = size;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.34;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const reduced = isMotionHalted(canvas);
      const scale = readMotionScale(canvas);
      const t = reduced || scale === 0 ? 0 : ((now - start) / 1000) / scale;
      const accent = resolveCanvasColor(canvas, '--accent');
      syncCanvasDpr(canvas, g, size);
      g.clearRect(0, 0, w, h);

      const dots = dotsRef.current;
      for (let i = 0; i < particleCount; i++) {
        const dot = dots[i];
        if (!dot) continue;
        const target = thinkingOrbTarget(i, particleCount, state, t, radius);
        const lerp = reduced ? 1 : 0.14;
        dot.x += (target.x - dot.x) * lerp;
        dot.y += (target.y - dot.y) * lerp;
        g.globalAlpha = target.alpha;
        g.fillStyle = accent;
        g.beginPath();
        g.arc(cx + dot.x, cy + dot.y, 2 * target.scale, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;

      if (!reduced && tabVisible && inView) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [state, particleCount, size, tabVisible, inView]);

  const ariaLabel = state === 'working'
    ? copy.working
    : state === 'searching'
      ? copy.searching
      : state === 'listening'
        ? copy.listening
        : copy.idle;

  return (
    <div {...rest} ref={hostRef} className={cx('hc-orbs', className)} data-state={state}>
      {state !== 'idle' && (
        <canvas
          ref={canvasRef}
          className="hc-orbs-canvas"
          width={size}
          height={size}
          style={{ width: `${size}px`, height: `${size}px` }}
          role="img"
          aria-label={ariaLabel}
        />
      )}
    </div>
  );
}

/* =========================================================================
   10. ConfirmDistort (.hc-distort): 700ms refraction wave on high-stakes confirm
   ========================================================================= */
export interface ConfirmDistortProps extends React.HTMLAttributes<HTMLDivElement> {
  confirmLabel: string;
  doneTitle: string;
  onConfirm?: () => void | Promise<void>;
  /** Peak SVG displacement scale during wave midpoint (default 26). */
  maxScale?: number;
  /** Duration of the refraction wave in ms (default 700). */
  durationMs?: number;
  labels?: Partial<HighCraftLabels>;
  children: React.ReactNode;
}

export function ConfirmDistort({
  confirmLabel,
  doneTitle,
  onConfirm,
  maxScale = 26,
  durationMs = 700,
  labels,
  className,
  children,
  ...rest
}: ConfirmDistortProps) {
  const filterId = React.useId().replace(/:/g, '');
  const hostRef = React.useRef<HTMLDivElement>(null);
  const doneRef = React.useRef<HTMLDivElement>(null);
  const dispRef = React.useRef<SVGFEDisplacementMapElement>(null);
  const rafRef = React.useRef(0);
  const mountedRef = React.useRef(true);
  const copy = { ...HIGH_CRAFT_LABELS, ...labels };

  const [phase, setPhase] = React.useState<'idle' | 'pending' | 'wave' | 'done' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  React.useEffect(() => {
    if (phase === 'done') {
      doneRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const handleConfirm = async () => {
    if (phase === 'pending' || phase === 'wave' || phase === 'done') return;
    setErrorMsg('');
    setPhase('pending');

    try {
      await onConfirm?.();
    } catch {
      if (mountedRef.current) {
        setErrorMsg(copy.confirmFailed);
        setPhase('error');
      }
      return;
    }

    if (!mountedRef.current) return;

    const el = hostRef.current;
    const reduced = isMotionHalted(el);
    if (!reduced) {
      setPhase('wave');
      const scale = Math.max(1, readMotionScale(el));
      const dur = Math.max(120, durationMs * scale);
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          if (!mountedRef.current || isMotionHalted(el)) {
            resolve();
            return;
          }
          const p = Math.min(1, (now - start) / dur);
          dispRef.current?.setAttribute('scale', distortionScaleAt(p, maxScale).toFixed(2));
          if (p < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            resolve();
          }
        };
        rafRef.current = requestAnimationFrame(tick);
      });
      dispRef.current?.setAttribute('scale', '0');
    }

    if (!mountedRef.current) return;
    triggerHaptic('success');
    setPhase('done');
  };

  const busy = phase === 'pending' || phase === 'wave';

  return (
    <div {...rest} ref={hostRef} className={cx('hc-distort', className)} data-phase={phase}>
      <svg aria-hidden="true" className="hc-distort-defs" width="0" height="0">
        <defs>
          <filter id={`hc-distort-${filterId}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="2" result="noise" />
            <feDisplacementMap ref={dispRef} in="SourceGraphic" in2="noise" scale="0" />
          </filter>
        </defs>
      </svg>

      <div
        className="hc-distort-stage"
        style={phase === 'wave' ? { filter: `url(#hc-distort-${filterId})` } : undefined}
      >
        {phase === 'done' ? (
          <div ref={doneRef} tabIndex={-1} className="hc-distort-done" role="status" aria-live="polite">
            <span className="hc-distort-mark" aria-hidden="true" />
            <b>{doneTitle}</b>
          </div>
        ) : (
          children
        )}
      </div>

      {phase === 'error' && errorMsg && (
        <p className="hc-distort-err" role="alert">
          {errorMsg}
        </p>
      )}

      {phase !== 'done' && (
        <div className="hc-distort-acts">
          <button
            type="button"
            className="btn btn-primary sm"
            disabled={busy}
            aria-busy={busy ? 'true' : undefined}
            onClick={() => void handleConfirm()}
          >
            {busy ? copy.confirming : confirmLabel}
          </button>
        </div>
      )}
    </div>
  );
}
