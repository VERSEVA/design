// One gallery example inside the studio shell: the example file in a frame, in a studio
// tile, with a Whisper-Glass Example Preview Toolbar (Desktop / Tablet / Mobile presets,
// draggable right-edge resize handle + live px readout, isolated per-frame Dark/Light +
// 5-dot accent switcher via syncFrame, one-click Copy CLI / Copy AI brief / Code / Open full).
import { useEffect, useMemo, useRef, useState } from 'react';
import { CopyButton } from '../../../react/copy-button';
import { isRtl } from '../../../react/inert';
import tokens from '../data/tokens.json';
import { navigate, onStudioLink } from '../shell/router';
import { syncFrame } from '../front/frameSync';
import { BRANDS, getTheme, resolveMode, useHydrated, useTheme, type Brand, type ThemeState } from '../theme';
import { exampleLink, GALLERY } from './examples';
import { fitToDocument } from './fitFrame';
import { META, REPO_ONLY, blockInstallCmd } from './meta';
import { SpecimenTile, compileAgentBrief } from '../tiles/SpecimenTile';
import './gallery.css';

type TokenRow = { name: string; dark: string; light: string; brands?: Record<string, { dark: string; light: string }> };
const ACCENT_ROW = (tokens as ReadonlyArray<TokenRow>).find((t) => t.name === '--accent')!;
const swatchColor = (brand: Brand, mode: 'dark' | 'light') =>
  (brand && ACCENT_ROW.brands?.[brand] ? ACCENT_ROW.brands[brand][mode] : ACCENT_ROW[mode]);

type ViewportPreset = 'desktop' | 'tablet' | 'mobile' | 'custom';
const MIN_WIDTH = 320;
const TABLET_WIDTH = 768;
const MOBILE_WIDTH = 375;

const EXT_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 3h7v7M13 3 6.5 9.5M11 9.5v3.5H3V5h3.5" />
  </svg>
);

export function GalleryExamplePage({ slug }: { slug: string }) {
  const label = GALLERY.find((g) => g.slug === slug)?.label ?? slug;
  const meta = META[slug];
  const frame = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);

  const studioTheme = useTheme();
  const hydrated = useHydrated();
  const [localTheme, setLocalTheme] = useState<ThemeState | null>(null);
  const localRef = useRef<ThemeState | null>(null);
  localRef.current = localTheme;

  const [preset, setPreset] = useState<ViewportPreset>('desktop');
  const [customWidth, setCustomWidth] = useState<number | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number>(1440);
  const [dragging, setDragging] = useState(false);
  const dragState = useRef<{ pointerId: number; startX: number; startW: number; maxW: number; dir: number } | null>(null);

  /* Reset viewport and isolated theme override when switching examples. */
  useEffect(() => {
    setLocalTheme(null);
    setPreset('desktop');
    setCustomWidth(null);
  }, [slug]);

  const effectiveState: ThemeState = localTheme ?? studioTheme;
  const effectiveMode: 'dark' | 'light' = hydrated ? resolveMode(effectiveState.mode) : 'dark';
  const effectiveBrand: Brand = effectiveState.brand;

  const installCmd = blockInstallCmd(slug);
  const briefText = useMemo(() => compileAgentBrief(
    label,
    {
      cli: REPO_ONLY.has(slug) ? undefined : installCmd,
      aiSpec: [
        `example: ${slug}`,
        `file: site/examples/${slug}.html`,
        `install: ${installCmd}`,
        meta ? `capabilities: ${meta.tags.join(', ')}` : null,
        'tokens: tokens.css + components.css',
        'rule: keep Whisper-Glass on floating chrome/overlays and matte --surface on content cards',
      ].filter(Boolean).join('\n'),
    },
    installCmd,
  ), [slug, label, installCmd, meta]);

  /* Sync frame links, isolated/studio theme, motion pause, and auto-fit document height. */
  useEffect(() => {
    const f = frame.current;
    if (!f) return;
    let doc: Document | null = null;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const href = a.getAttribute('href');
      if (!href) return;
      const here = f.contentWindow?.location.href;
      const base = here && here !== 'about:blank' ? here : new URL(f.getAttribute('src')!, window.location.origin).href;
      const to = exampleLink(href, base, window.location.origin);
      if (to) { e.preventDefault(); navigate(to); }
    };
    const syncCurrent = () => {
      syncFrame(f, localRef.current ?? getTheme());
    };
    const attach = () => {
      doc?.removeEventListener('click', onClick);
      try { doc = f.contentDocument; } catch { doc = null; }
      doc?.addEventListener('click', onClick);
      syncCurrent();
    };
    f.addEventListener('load', attach);
    window.addEventListener('vsv-theme', syncCurrent);
    window.addEventListener('vsv-motion', syncCurrent);
    attach();
    const unfit = fitToDocument(f);
    return () => {
      f.removeEventListener('load', attach);
      window.removeEventListener('vsv-theme', syncCurrent);
      window.removeEventListener('vsv-motion', syncCurrent);
      doc?.removeEventListener('click', onClick);
      unfit();
    };
  }, [slug]);

  /* Immediately sync the preview iframe whenever localTheme changes (never mutating global Studio state). */
  useEffect(() => {
    const f = frame.current;
    if (!f) return;
    syncFrame(f, localTheme ?? getTheme());
  }, [localTheme]);

  /* Track rendered preview width for the live px readout. */
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const w = Math.round(box.getBoundingClientRect().width);
      if (w > 0) setMeasuredWidth(w);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [slug, customWidth, preset]);

  const selectViewport = (next: 'desktop' | 'tablet' | 'mobile') => {
    setPreset(next);
    if (next === 'desktop') setCustomWidth(null);
    else if (next === 'tablet') setCustomWidth(TABLET_WIDTH);
    else setCustomWidth(MOBILE_WIDTH);
  };

  const setLocalMode = (nextMode: 'dark' | 'light') => {
    setLocalTheme({ brand: effectiveBrand, mode: nextMode });
  };

  const setLocalBrand = (nextBrand: Brand) => {
    setLocalTheme({ brand: nextBrand, mode: effectiveMode });
  };

  const onHandleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const box = boxRef.current;
    if (!stage || !box) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startW: box.getBoundingClientRect().width,
      maxW: stage.clientWidth || 1440,
      dir: isRtl(stage) ? -1 : 1,
    };
    setDragging(true);
  };

  const onHandleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragState.current;
    if (!ds || ds.pointerId !== e.pointerId) return;
    const delta = (e.clientX - ds.startX) * 2 * ds.dir;
    const next = Math.round(Math.max(MIN_WIDTH, Math.min(ds.maxW, ds.startW + delta)));
    if (ds.maxW - next <= 8) {
      setPreset('desktop');
      setCustomWidth(null);
    } else {
      setPreset('custom');
      setCustomWidth(next);
    }
  };

  const onHandleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current?.pointerId === e.pointerId) {
      dragState.current = null;
      setDragging(false);
    }
  };

  const onHandleKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const maxW = stageRef.current?.clientWidth || 1440;
    const cur = customWidth ?? measuredWidth;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = Math.max(MIN_WIDTH, cur - 24);
      setPreset('custom');
      setCustomWidth(next);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = Math.min(maxW, cur + 24);
      if (maxW - next <= 8) { setPreset('desktop'); setCustomWidth(null); }
      else { setPreset('custom'); setCustomWidth(next); }
    } else if (e.key === 'Home') {
      e.preventDefault();
      selectViewport('mobile');
    } else if (e.key === 'End') {
      e.preventDefault();
      selectViewport('desktop');
    }
  };

  const shownWidth = customWidth ?? measuredWidth;

  return (
    <section ref={root} className="page gex" data-gallery={slug}>
      <nav className="crumbs pb-3" aria-label="Breadcrumb">
        <a href="/gallery" onClick={onStudioLink}>Gallery</a>
        <span className="sep" aria-hidden="true">/</span>
        <span aria-current="page">{label}</span>
      </nav>
      <div className="gex-head">
        <h1>{label}</h1>
      </div>
      <SpecimenTile
        className="gex-tile"
        name={`examples/${slug}.html`}
        meta={meta && <span className="gtags">{meta.tags.map((t) => <span key={t} className="badge neutral">{t}</span>)}</span>}
        size="xl"
        actions={<a className="btn btn-secondary sm" href={`/gallery/${slug}/code`} onClick={onStudioLink}>Code</a>}
      >
        <div className="gex-bar" role="toolbar" aria-label="Example preview controls">
          <div className="gex-group">
            <div className="seg" role="radiogroup" aria-label="Preview viewport">
              <button
                type="button"
                role="radio"
                aria-checked={preset === 'desktop'}
                onClick={() => selectViewport('desktop')}
              >
                Desktop 1440
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={preset === 'tablet'}
                onClick={() => selectViewport('tablet')}
              >
                Tablet 768
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={preset === 'mobile'}
                onClick={() => selectViewport('mobile')}
              >
                Mobile 375
              </button>
            </div>
            <span className="gex-px" aria-live="polite">{`${shownWidth} px`}</span>
          </div>

          <div className="gex-group">
            <div className="seg" role="radiogroup" aria-label="Preview mode">
              <button
                type="button"
                role="radio"
                aria-checked={effectiveMode === 'dark'}
                onClick={() => setLocalMode('dark')}
              >
                Dark
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={effectiveMode === 'light'}
                onClick={() => setLocalMode('light')}
              >
                Light
              </button>
            </div>
            <div className="gex-swatches" role="radiogroup" aria-label="Preview accent">
              {BRANDS.map((b) => {
                const active = effectiveBrand === b.value;
                return (
                  <button
                    // recipe-ok: per-frame accent swatch dot button
                    key={b.value || 'signature'}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`${b.label} accent`}
                    title={b.label}
                    className="gex-swatch"
                    onClick={() => setLocalBrand(b.value)}
                  >
                    <i style={{ background: swatchColor(b.value, effectiveMode) }} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            {localTheme !== null && (
              <button
                type="button"
                className="btn btn-ghost sm"
                onClick={() => setLocalTheme(null)}
              >
                Sync
              </button>
            )}
          </div>

          <div className="gex-group gex-acts">
            <CopyButton
              value={installCmd}
              label={REPO_ONLY.has(slug) ? 'Copy path' : 'Copy CLI'}
              aria-label={`Copy ${installCmd}`}
            />
            <CopyButton
              value={briefText}
              label="Copy AI"
              aria-label={`Copy AI brief for ${label}`}
            />
            <a className="btn btn-secondary sm" href={`/gallery/${slug}/code`} onClick={onStudioLink}>Code</a>
            <a className="btn btn-ghost sm" href={`/examples/${slug}.html`} target="_blank" rel="noopener">
              Open full
              {EXT_ICON}
            </a>
          </div>
        </div>

        <div ref={stageRef} className="gex-stage" data-dragging={dragging ? 'true' : undefined}>
          <div
            ref={boxRef}
            className="gex-frame-box"
            data-constrained={customWidth != null ? 'true' : undefined}
            style={customWidth != null ? { width: `${customWidth}px` } : undefined}
          >
            <iframe ref={frame} className="gex-frame" src={`/examples/${slug}.html`} title={label} scrolling="no" />
            <div
              className="gex-handle"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize preview width"
              aria-valuemin={MIN_WIDTH}
              aria-valuemax={1440}
              aria-valuenow={shownWidth}
              tabIndex={0}
              title="Drag to resize · Double-click to reset"
              onPointerDown={onHandleDown}
              onPointerMove={onHandleMove}
              onPointerUp={onHandleUp}
              onPointerCancel={onHandleUp}
              onDoubleClick={() => selectViewport('desktop')}
              onKeyDown={onHandleKey}
            >
              <span className="gex-grip" aria-hidden="true" />
            </div>
          </div>
        </div>
      </SpecimenTile>
    </section>
  );
}
