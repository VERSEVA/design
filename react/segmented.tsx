'use client';
import * as React from 'react';
import { cx } from './cx';
import { isRtl } from './inert';

export interface SegmentedProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  /** APG container role. Defaults to 'tablist' when panelId is given, else 'radiogroup'. */
  role?: 'radiogroup' | 'tablist';
  /** When controlling tabpanels, wires each tab id (`${panelId}-${opt}-tab`) and aria-controls (`${panelId}-${opt}`). */
  panelId?: string;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

const useIsoLayoutEffect = typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

interface IndicatorRect {
  offset: number;
  width: number;
}

function measureIndicator(container: HTMLElement, btn: HTMLElement, rtl: boolean): IndicatorRect | null {
  const ow = btn.offsetWidth;
  if (ow > 0 && btn.offsetParent === container) {
    const raw = rtl ? -(container.clientWidth - (btn.offsetLeft + ow)) : btn.offsetLeft;
    return { offset: raw === 0 ? 0 : raw, width: ow };
  }
  const cRect = container.getBoundingClientRect();
  const bRect = btn.getBoundingClientRect();
  if (bRect.width <= 0) return null;
  const rightBorder = cRect.width - container.clientWidth - container.clientLeft;
  const raw = rtl
    ? (bRect.right - (cRect.right - rightBorder)) + container.scrollLeft
    : (bRect.left - (cRect.left + container.clientLeft)) + container.scrollLeft;
  return { offset: raw === 0 ? 0 : raw, width: bRect.width };
}

/**
 * Segmented control with roving tabindex, Arrow/Home/End keyboard navigation, and a
 * GPU-composited sliding `.seg-indicator` pill (falls back to static CSS on SSR/no-JS).
 * Defaults to a radiogroup (role="radio" + aria-checked); pass role="tablist" or panelId
 * when the options switch tabpanels (role="tab" + aria-selected).
 */
export function Segmented({ options, value, onChange, role, panelId, className, ...rest }: SegmentedProps) {
  const containerRole = role ?? (panelId ? 'tablist' : 'radiogroup');
  const isTabs = containerRole === 'tablist';
  const rootRef = React.useRef<HTMLDivElement>(null);
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  refs.current.length = options.length;
  const activeIndex = options.indexOf(value);
  const tabStop = activeIndex >= 0 ? activeIndex : 0;
  const optionsKey = options.join('\0');
  const [indicator, setIndicator] = React.useState<IndicatorRect | null>(null);

  useIsoLayoutEffect(() => {
    const container = rootRef.current;
    const btn = activeIndex >= 0 ? refs.current[activeIndex] ?? null : null;
    if (!container || !btn) {
      setIndicator(null);
      return;
    }
    const measure = () => {
      const next = measureIndicator(container, btn, isRtl(container));
      setIndicator((prev) => {
        if (!next) return null;
        if (prev && prev.offset === next.offset && prev.width === next.width) return prev;
        return next;
      });
    };
    measure();

    let cancelled = false;
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (fonts && typeof fonts.ready?.then === 'function') {
      fonts.ready.then(() => { if (!cancelled) measure(); }, () => {});
    }

    let mo: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(measure);
      let anc: Element | null = container;
      while (anc) {
        mo.observe(anc, { attributes: true, attributeFilter: ['dir'] });
        anc = anc.parentElement;
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(container);
      ro.observe(btn);
      return () => {
        cancelled = true;
        mo?.disconnect();
        ro.disconnect();
      };
    }
    window.addEventListener('resize', measure);
    return () => {
      cancelled = true;
      mo?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [activeIndex, optionsKey]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const n = options.length;
    if (n === 0) return;
    const focused = refs.current.indexOf(document.activeElement as HTMLButtonElement);
    const current = focused >= 0 ? focused : tabStop;
    const rtl = isRtl(e.currentTarget);
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next = -1;
    if (e.key === fwd || (!isTabs && e.key === 'ArrowDown')) next = (current + 1) % n;
    else if (e.key === back || (!isTabs && e.key === 'ArrowUp')) next = (current - 1 + n) % n;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next === -1) return;
    e.preventDefault();
    e.stopPropagation();
    const opt = options[next];
    if (opt === undefined) return;
    onChange(opt);
    refs.current[next]?.focus();
  };

  return (
    <div
      ref={rootRef}
      className={cx('seg', className)}
      data-ready={indicator ? 'true' : undefined}
      role={containerRole}
      onKeyDown={onKeyDown}
      {...rest}
    >
      <span
        className="seg-indicator"
        aria-hidden="true"
        style={indicator ? { width: `${indicator.width}px`, transform: `translate3d(${indicator.offset}px, 0, 0)` } : undefined}
      />
      {options.map((opt, i) => (
        <button
          key={opt}
          ref={(el) => { refs.current[i] = el; }}
          type="button"
          role={isTabs ? 'tab' : 'radio'}
          id={isTabs && panelId ? `${panelId}-${opt}-tab` : undefined}
          aria-controls={isTabs && panelId ? `${panelId}-${opt}` : undefined}
          aria-selected={isTabs ? opt === value : undefined}
          aria-checked={isTabs ? undefined : opt === value}
          tabIndex={i === tabStop ? 0 : -1}
          onClick={() => onChange(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
