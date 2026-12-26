import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import {
  ICON_CATEGORIES,
  ICON_DEFINITIONS,
  ICON_NAMES,
  exportIconSvg,
  type IconElement,
  type IconName,
} from '../../../../react/icon-data';
import { Select } from '../../../../react/select';
import type { SelectEntry } from '../../../../react/select-state';

const SIZES = [16, 20, 24, 32] as const;

function renderEl(el: IconElement, idx: number) {
  const props: Record<string, string | number> = { key: idx };
  for (const [k, v] of Object.entries(el.attrs)) {
    if (k === 'class') props.className = v;
    else props[k.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())] = v;
  }
  return createElement(el.tag, props);
}

function CatalogIcon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  const def = ICON_DEFINITIONS[name];
  const cls = ['vsv-icon', def.rtlFlip ? 'icon-dir' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <svg
      className={cls}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      data-compact={size <= 16 ? 'true' : undefined}
      aria-hidden="true"
      focusable="false"
    >
      {def.elements.map(renderEl)}
    </svg>
  );
}

const PROOF_OPTIONS: readonly SelectEntry[] = [
  {
    group: 'Production',
    items: [
      { value: 'prod-api', label: 'Production API', description: 'us-west-prod-01', hint: 'live', tone: 'ok', icon: <CatalogIcon name="shield" size={16} /> },
      { value: 'prod-jobs', label: 'Scheduled Jobs', description: 'cron-runner-02', hint: 'live', tone: 'ok', icon: <CatalogIcon name="calendar" size={16} /> },
    ],
  },
  {
    group: 'Staging',
    items: [
      { value: 'stg-preview', label: 'Preview Build', description: 'v3.4-rc2', hint: 'v3.4', tone: 'info', icon: <CatalogIcon name="sparkles" size={16} /> },
      { value: 'stg-rules', label: 'Filter Rules', description: 'eu-west-stg-02', hint: 'v3.4', tone: 'warn', icon: <CatalogIcon name="filter" size={16} /> },
    ],
  },
  {
    group: 'Archive',
    items: [
      { value: 'arc-snap', label: 'Snapshot Export', description: 's3-archive', hint: 'ro', tone: 'neutral', icon: <CatalogIcon name="layers" size={16} /> },
      { value: 'arc-purge', label: 'Purge Queue', description: 'maintenance', hint: 'ro', tone: 'neutral', disabled: true, icon: <CatalogIcon name="trash" size={16} /> },
    ],
  },
];

function KeylineOverlay() {
  return (
    <svg className="icp-keyline" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="0.14" strokeDasharray="0.6 0.6" />
      <rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="0.12" />
      <rect x="4" y="2" width="16" height="20" rx="2" fill="none" stroke="currentColor" strokeWidth="0.1" />
      <rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="0.1" />
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="0.12" />
      <line x1="12" y1="0" x2="12" y2="24" stroke="currentColor" strokeWidth="0.08" />
      <line x1="0" y1="12" x2="24" y2="12" stroke="currentColor" strokeWidth="0.08" />
    </svg>
  );
}

export function Page() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [size, setSize] = useState<(typeof SIZES)[number]>(24);
  const [selected, setSelected] = useState<IconName>('layers');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [copied, setCopied] = useState<'svg' | 'jsx' | null>(null);
  const [proofEnv, setProofEnv] = useState('prod-api');
  const [isNarrow, setIsNarrow] = useState(false);
  const [bounds, setBounds] = useState<{ w: string; h: string; margin: string } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1080px)');
    const sync = () => setIsNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ICON_NAMES.filter((name) => {
      const def = ICON_DEFINITIONS[name];
      if (category !== 'All' && def.category !== category) return false;
      if (!needle) return true;
      return (
        def.name.includes(needle)
        || def.category.toLowerCase().includes(needle)
        || def.tags.some((t) => t.toLowerCase().includes(needle))
      );
    });
  }, [query, category]);

  const activeDef = ICON_DEFINITIONS[selected];

  useEffect(() => {
    const svg = stageRef.current?.querySelector('svg.vsv-icon');
    if (!svg) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const child of Array.from(svg.children)) {
      if (!(child instanceof SVGGraphicsElement)) continue;
      try {
        const b = child.getBBox();
        const pad = child.classList.contains('vi-stroke') ? 0.875 : 0;
        minX = Math.min(minX, b.x - pad);
        minY = Math.min(minY, b.y - pad);
        maxX = Math.max(maxX, b.x + b.width + pad);
        maxY = Math.max(maxY, b.y + b.height + pad);
      } catch { /* skip */ }
    }
    if (!Number.isFinite(minX)) return;
    const margin = Math.min(minX, minY, 24 - maxX, 24 - maxY);
    setBounds({
      w: (maxX - minX).toFixed(1),
      h: (maxY - minY).toFixed(1),
      margin: Math.max(0, margin).toFixed(2),
    });
  }, [selected, drawerOpen]);

  const svgText = useMemo(() => exportIconSvg(selected, { size: 24 }), [selected]);
  const jsxText = `import { ${activeDef.component} } from '@verseva/design/react/icons';\n\n<${activeDef.component} size={${size}} />`;

  const copy = async (kind: 'svg' | 'jsx') => {
    const value = kind === 'svg' ? svgText : jsxText;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied((c) => (c === kind ? null : c)), 1400);
    } catch { /* ignore */ }
  };

  const downloadSvg = () => {
    const blob = new Blob([svgText], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selected}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const step = (delta: number) => {
    const list = filtered.length ? filtered : ICON_NAMES;
    const idx = list.indexOf(selected);
    const next = list[(idx + delta + list.length) % list.length];
    if (next) setSelected(next);
  };

  const inspectorHidden = isNarrow && !drawerOpen;

  return (
    <div data-chapter="icons">
      <div className="icp-page">
        <header className="icp-head" id="library">
        <div className="icp-title-wrap">
          <h1 className="icp-title">Icon library</h1>
        </div>
        <dl className="icp-stats">
          <div><dt>Set</dt><dd>{ICON_NAMES.length}</dd></div>
          <div><dt>Categories</dt><dd>{ICON_CATEGORIES.length}</dd></div>
          <div><dt>Frame</dt><dd>24 × 24</dd></div>
          <div><dt>Stroke</dt><dd>1.75 px</dd></div>
          <div><dt>Showing</dt><dd>{filtered.length}</dd></div>
        </dl>
      </header>

      <div className="icp-layout">
        <section className="icp-main" aria-label="Icon catalog">
          <div className="icp-toolbar">
            <div className="icp-search-wrap">
              <CatalogIcon name="search" size={16} className="icp-search-ico" />
              <input
                type="search"
                className="icp-search"
                aria-label="Search icons"
                placeholder="Search icons or tags"
                value={query}
                onChange={(e) => setQuery(e.currentTarget.value)}
              />
              {query && (
                <button
                  type="button"
                  className="btn btn-ghost sm icon icp-search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                >
                  <CatalogIcon name="close" size={14} />
                </button>
              )}
            </div>
            <div className="icp-sizes" role="group" aria-label="Preview size">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="icp-size-btn"
                  aria-pressed={size === s}
                  onClick={() => setSize(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="icp-cats" role="group" aria-label="Category filter">
            <button
              type="button"
              className="fchip"
              aria-pressed={category === 'All'}
              onClick={() => setCategory('All')}
            >
              All <span className="cnt">{ICON_NAMES.length}</span>
            </button>
            {ICON_CATEGORIES.map((cat) => {
              const count = ICON_NAMES.filter((n) => ICON_DEFINITIONS[n].category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  className="fchip"
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                >
                  {cat} <span className="cnt">{count}</span>
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="state-view" data-kind="empty" role="status">
              <div className="state-view-icon"><CatalogIcon name="search" size={20} /></div>
              <div className="state-view-title">No icons match</div>
              <div className="state-view-desc">{`No results for "${query.trim()}".`}</div>
              <div className="state-view-acts">
                <button type="button" className="btn btn-secondary sm" onClick={() => { setQuery(''); setCategory('All'); }}>
                  Reset filters
                </button>
              </div>
            </div>
          ) : (
            <div className="icp-grid" role="list">
              {filtered.map((name) => {
                const def = ICON_DEFINITIONS[name];
                return (
                  <button
                    key={name}
                    type="button"
                    className="icp-tile"
                    aria-pressed={selected === name}
                    aria-label={`${def.name} (${def.category})`}
                    onClick={() => {
                      setSelected(name);
                      if (isNarrow) setDrawerOpen(true);
                    }}
                  >
                    <span className="icp-tile-glyph">
                      <CatalogIcon name={name} size={size} />
                    </span>
                    <span className="icp-tile-name">{def.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* craft-ok: scrim click dismisses mobile inspector sheet; Close button handles keyboard */}
        <div className="icp-scrim" hidden={!isNarrow || !drawerOpen} onClick={() => setDrawerOpen(false)} aria-hidden="true" />
        <aside className="icp-inspector" aria-label="Icon inspector" hidden={inspectorHidden}>
          <div className="icp-insp-hd">
            <div className="icp-insp-title">
              <h2 className="icp-insp-name">{activeDef.name}</h2>
              <span className="icp-insp-cat">{activeDef.category} · {activeDef.component}</span>
            </div>
            <div className="icp-insp-nav">
              <button type="button" className="btn btn-secondary sm icon" aria-label="Previous icon" onClick={() => step(-1)}>
                <CatalogIcon name="chevron-left" size={14} />
              </button>
              <button type="button" className="btn btn-secondary sm icon" aria-label="Next icon" onClick={() => step(1)}>
                <CatalogIcon name="chevron-right" size={14} />
              </button>
              <button type="button" className="btn btn-ghost sm icon icp-insp-close" aria-label="Close inspector" onClick={() => setDrawerOpen(false)}>
                <CatalogIcon name="close" size={16} />
              </button>
            </div>
          </div>

          <div className="icp-stage">
            <div className="icp-stage-box" ref={stageRef}>
              {showGrid && <KeylineOverlay />}
              <CatalogIcon name={selected} size={96} />
            </div>
            <span className="icp-stage-tag">96 px</span>
            <button
              type="button"
              className="btn btn-secondary sm icp-stage-gridbtn"
              aria-pressed={showGrid}
              onClick={() => setShowGrid((g) => !g)}
            >
              Grid
            </button>
          </div>

          <div className="icp-swatches">
            <div className="icp-swatch dark">
              <span className="icp-swatch-lbl">Dark</span>
              <div className="icp-swatch-row">
                <CatalogIcon name={selected} size={24} />
                <CatalogIcon name={selected} size={16} />
                <CatalogIcon name={selected} size={14} />
              </div>
            </div>
            <div className="icp-swatch light">
              <span className="icp-swatch-lbl">Light</span>
              <div className="icp-swatch-row">
                <CatalogIcon name={selected} size={24} />
                <CatalogIcon name={selected} size={16} />
                <CatalogIcon name={selected} size={14} />
              </div>
            </div>
          </div>

          <dl className="icp-meta">
            <div><dt>Bounds</dt><dd>{bounds ? `${bounds.w}×${bounds.h}` : '24×24'}</dd></div>
            <div><dt>Margin</dt><dd>{bounds ? `${bounds.margin}px` : '2.0px'}</dd></div>
            <div><dt>Shapes</dt><dd>{activeDef.elements.length}</dd></div>
          </dl>

          <div className="icp-tags">
            {activeDef.tags.map((t) => <span key={t} className="badge">{t}</span>)}
          </div>

          <div className="icp-acts">
            <button type="button" className="btn btn-secondary btn-full" onClick={() => void copy('svg')}>
              <CatalogIcon name="copy" size={16} />
              {copied === 'svg' ? 'Copied SVG' : 'Copy SVG'}
            </button>
            <button type="button" className="btn btn-secondary sm" onClick={() => void copy('jsx')}>
              {copied === 'jsx' ? 'Copied JSX' : 'Copy JSX'}
            </button>
            <button type="button" className="btn btn-secondary sm" onClick={downloadSvg}>
              <CatalogIcon name="download" size={14} />
              Download
            </button>
          </div>
        </aside>
      </div>

      <section className="icp-proof" id="surface-proof" aria-labelledby="proof-h2">
        <h2 className="icp-proof-title" id="proof-h2">In interface</h2>
        <div className="icp-proof-grid">
          <div className="icp-proof-card">
            <div className="icp-proof-hd"><span>Actions</span><span className="metaline">40 px</span></div>
            <div className="icp-proof-btns">
              <button type="button" className="btn btn-primary"><CatalogIcon name="plus" size={16} />New item</button>
              <button type="button" className="btn btn-secondary"><CatalogIcon name="copy" size={16} />Duplicate</button>
              <button type="button" className="btn btn-destructive"><CatalogIcon name="trash" size={16} />Remove</button>
              <button type="button" className="btn btn-secondary icon" aria-label="Search"><CatalogIcon name="search" size={16} /></button>
              <button type="button" className="btn btn-secondary icon" aria-label="Filters"><CatalogIcon name="filter" size={16} /></button>
              <button type="button" className="btn btn-secondary icon" aria-label="Sliders"><CatalogIcon name="sliders" size={16} /></button>
              <button type="button" className="btn btn-secondary icon" aria-label="Alerts"><CatalogIcon name="bell" size={16} /></button>
              <button type="button" className="btn btn-secondary icon" aria-label="Settings"><CatalogIcon name="settings" size={16} /></button>
            </div>
          </div>

          <div className="icp-proof-card">
            <div className="icp-proof-hd"><span>Environment select</span><span className="metaline">{proofEnv}</span></div>
            <div className="field">
              <label htmlFor="icp-env-select">Target environment</label>
              <Select
                id="icp-env-select"
                title="Target environment"
                options={PROOF_OPTIONS}
                value={proofEnv}
                onChange={setProofEnv}
              />
            </div>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
