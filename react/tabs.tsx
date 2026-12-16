'use client';
import * as React from 'react';
import { cx } from './cx';
import { isRtl } from './inert';

export interface TabItem {
  value: string;
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  /**
   * id of the panel each tab controls, as `${panelId}-${value}`; wire your panels with
   * role="tabpanel" and aria-labelledby `${panelId}-${value}-tab` (the tab's id).
   */
  panelId?: string;
  /** 'automatic' (default): arrows move focus and select. 'manual': arrows move focus only; Enter/Space activates. */
  activation?: 'automatic' | 'manual';
  className?: string;
  'aria-label'?: string;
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
 * In-page section tabs with a GPU-composited sliding `.tabbar-indicator` underline
 * (falls back to static CSS on SSR/no-JS). The active underline is the accent, never a
 * hairline (law 11). Keyboard per the APG tabs pattern: roving tabindex (index 0 fallback
 * when unmatched), arrows wrap, Home/End jump, automatic or manual activation.
 */
export function Tabs({ items, value, onChange, panelId, activation = 'automatic', className, ...rest }: TabsProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  refs.current.length = items.length;
  const activeIndex = items.findIndex((i) => i.value === value);
  const tabStop = activeIndex >= 0 ? activeIndex : 0;
  const itemsKey = items.map((i) => `${i.value}\u0001${i.label}`).join('\0');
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
  }, [activeIndex, itemsKey]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const n = items.length;
    if (n === 0) return;
    const focused = refs.current.indexOf(document.activeElement as HTMLButtonElement);
    const current = focused >= 0 ? focused : tabStop;
    const rtl = isRtl(e.currentTarget);
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next = -1;
    if (e.key === fwd) next = (current + 1) % n;
    else if (e.key === back) next = (current - 1 + n) % n;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next === -1) return;
    e.preventDefault();
    const item = items[next];
    if (!item) return;
    if (activation === 'automatic') onChange(item.value);
    refs.current[next]?.focus();
  };

  return (
    <div
      ref={rootRef}
      className={cx('tabbar', className)}
      data-ready={indicator ? 'true' : undefined}
      role="tablist"
      onKeyDown={onKeyDown}
      {...rest}
    >
      <span
        className="tabbar-indicator"
        aria-hidden="true"
        style={indicator ? { transform: `translate3d(${indicator.offset}px, 0, 0) scaleX(${indicator.width})` } : undefined}
      />
      {items.map((item, i) => (
        <button
          key={item.value}
          ref={(el) => { refs.current[i] = el; }}
          type="button"
          role="tab"
          id={panelId ? `${panelId}-${item.value}-tab` : undefined}
          aria-selected={item.value === value}
          aria-controls={panelId ? `${panelId}-${item.value}` : undefined}
          tabIndex={i === tabStop ? 0 : -1}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
