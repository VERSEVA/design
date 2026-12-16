'use client';
import * as React from 'react';
import { cx } from './cx';

/**
 * VERSEVA Spatial Glass (3.0.0) React primitives and live gaze hook.
 * Three physically separated achromatic Z-planes (Z0 studio light field,
 * Z1 20px medium optical frost Bento platters, Z2 30px heavy spatial chrome
 * plus 12px clear crystal command pills), recessed inset wells for prose,
 * dense tables and forms, and zero-re-render pointer/focus gaze tracking.
 */

const GAZE_TARGET_SELECTOR = '[data-gaze-target], .bento-tile, .glass-z1, .wtile';
const GAZE_OPTOUT_SELECTOR = '[data-gaze="off"], [data-reduced-transparency="true"], [data-sim-transparency="reduce"]';

function isGazeDisabled(container: HTMLElement): boolean {
  if (typeof matchMedia === 'function') {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    if (matchMedia('(prefers-reduced-transparency: reduce)').matches) return true;
    if (matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches) return true;
  }
  return Boolean(container.closest(GAZE_OPTOUT_SELECTOR));
}

function resolveGazeTarget(container: HTMLElement, rawTarget: EventTarget | null): HTMLElement | null {
  if (!(rawTarget instanceof Element)) return null;
  const candidate = rawTarget.closest<HTMLElement>(GAZE_TARGET_SELECTOR);
  if (!candidate || !container.contains(candidate)) return null;
  if (candidate.getAttribute('data-gaze-target') === 'false') return null;
  if (candidate.closest(GAZE_OPTOUT_SELECTOR)) return null;
  return candidate;
}

/**
 * Tracks pointer movement and keyboard focus within the referenced container,
 * writing live `--gx`, `--gy`, and `data-gaze-active="true"` directly to the
 * active Z1 platter without triggering React state re-renders. Respects
 * `prefers-reduced-motion`, `prefers-reduced-transparency`, coarse-only touch
 * pointers, `[data-gaze="off"]`, and `[data-reduced-transparency="true"]`.
 */
export function useSpatialGaze<T extends HTMLElement = HTMLElement>(enabled = true) {
  const ref = React.useRef<T>(null);

  React.useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') return;
    const container = ref.current;
    if (!container) return;

    let activeTile: HTMLElement | null = null;
    let frame = 0;
    let pending: { tile: HTMLElement; clientX: number; clientY: number } | null = null;

    const clearActive = () => {
      if (activeTile) {
        activeTile.removeAttribute('data-gaze-active');
        activeTile = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || isGazeDisabled(container)) {
        pending = null;
        clearActive();
        return;
      }
      const tile = resolveGazeTarget(container, e.target);
      if (!tile) {
        pending = null;
        clearActive();
        return;
      }
      if (activeTile && activeTile !== tile) {
        activeTile.removeAttribute('data-gaze-active');
      }
      activeTile = tile;
      pending = { tile, clientX: e.clientX, clientY: e.clientY };
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = pending;
        pending = null;
        if (!next || isGazeDisabled(container)) {
          clearActive();
          return;
        }
        const rect = next.tile.getBoundingClientRect();
        next.tile.style.setProperty('--gx', `${Math.round(next.clientX - rect.left)}px`);
        next.tile.style.setProperty('--gy', `${Math.round(next.clientY - rect.top)}px`);
        next.tile.setAttribute('data-gaze-active', 'true');
      });
    };

    const onPointerLeave = () => {
      pending = null;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      clearActive();
    };

    const onFocusIn = (e: FocusEvent) => {
      if (isGazeDisabled(container)) return;
      const tile = resolveGazeTarget(container, e.target);
      if (!tile) return;
      if (activeTile && activeTile !== tile) {
        activeTile.removeAttribute('data-gaze-active');
      }
      activeTile = tile;
      tile.style.setProperty('--gx', '50%');
      tile.style.setProperty('--gy', '0%');
      tile.setAttribute('data-gaze-active', 'true');
    };

    const onFocusOut = (e: FocusEvent) => {
      if (!activeTile) return;
      if (e.relatedTarget instanceof Node && activeTile.contains(e.relatedTarget)) return;
      clearActive();
    };

    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('focusin', onFocusIn);
    container.addEventListener('focusout', onFocusOut);

    return () => {
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('focusin', onFocusIn);
      container.removeEventListener('focusout', onFocusOut);
      if (frame) cancelAnimationFrame(frame);
      clearActive();
    };
  }, [enabled]);

  return ref;
}

export interface SpatialStageProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Enables live pointer/focus gaze tracking across descendant platters. Default true. */
  gaze?: boolean;
  /** Forces opaque reduced-transparency fallback inside this workspace stage. */
  reducedTransparency?: boolean;
}

/** Z0 monochrome studio light field stage hosting Spatial Glass workspaces. */
export function SpatialStage({ gaze = true, reducedTransparency, className, ...rest }: SpatialStageProps) {
  const stageRef = useSpatialGaze<HTMLDivElement>(gaze && !reducedTransparency);
  const dataProps: Record<string, string> = {};
  if (!gaze) dataProps['data-gaze'] = 'off';
  if (reducedTransparency) dataProps['data-reduced-transparency'] = 'true';
  return <div {...rest} {...dataProps} ref={stageRef} className={cx('z0-stage', className)} />;
}

export interface BentoGridProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional explicit column count (2, 3, or 4); defaults to the responsive 12-column Bento grid. */
  columns?: 2 | 3 | 4;
}

/** Sparse modular CSS Grid hosting Z1 Bento platters in canonical DOM and keyboard focus order. */
export function BentoGrid({ columns, className, ...rest }: BentoGridProps) {
  return <div {...rest} className={cx('bento-grid', className)} data-cols={columns !== undefined ? String(columns) : undefined} />;
}

export interface BentoTileProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Grid column span (1, 2, 3, or 'full'). */
  span?: 1 | 2 | 3 | 'full';
  /** Marks the platter interactive for focus lift and tactile press compression. */
  interactive?: boolean;
  /** Opts the platter into or out of live --gx/--gy gaze tracking. Default true. */
  gazeTarget?: boolean;
}

/** Z1 Medium Optical Frost (20px) Bento platter with double-edge meniscus and Fresnel rim. */
export function BentoTile({ span, interactive, gazeTarget = true, className, ...rest }: BentoTileProps) {
  return (
    <div
      {...rest}
      className={cx('bento-tile', 'glass-z1', className)}
      data-span={span !== undefined ? String(span) : undefined}
      data-interactive={interactive ? 'true' : undefined}
      data-gaze-target={gazeTarget ? '' : 'false'}
    />
  );
}

export interface SpatialDockProps extends React.HTMLAttributes<HTMLElement> {
  /** Semantic element rendered for the floating Z2 dock. Default 'nav'. */
  as?: 'div' | 'nav' | 'header' | 'aside';
}

/** Z2 Heavy Spatial Frost (30px) floating navigation rail, dock, or persistent chrome bar. */
export function SpatialDock({ as = 'nav', className, ...rest }: SpatialDockProps) {
  const Tag = as;
  return <Tag {...rest} className={cx('spatial-dock', 'glass-z2', className)} />;
}

export interface CommandPillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Highlights the capsule as active and sets aria-pressed when provided. */
  active?: boolean;
}

/** Tier 3 Clear Crystal (12px) floating command capsule with 44px coarse-pointer target floor. */
export function CommandPill({ active, type = 'button', className, 'aria-pressed': ariaPressed, ...rest }: CommandPillProps) {
  return (
    <button
      {...rest}
      type={type}
      className={cx('cmd-pill', 'glass-pill', className)}
      data-frost-tier="clear"
      data-active={active ? 'true' : undefined}
      aria-pressed={active !== undefined ? active : ariaPressed}
    />
  );
}

export interface GlassWellProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Applies prose measure (65ch) and reading padding for long-form text inside a platter. */
  reading?: boolean;
}

/** Calm recessed optical well for long-form prose (>65ch), dense data tables, charts, and forms. */
export function GlassWell({ reading, className, ...rest }: GlassWellProps) {
  return <div {...rest} className={cx('glass-well', reading && 'glass-well-reading', className)} />;
}
