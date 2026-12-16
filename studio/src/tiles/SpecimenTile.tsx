// The studio specimen tile: one tile language for every studio page, in the /widgets
// anatomy. It reuses the package's .wgrid and .wtile parts (glass surface at --r-lg,
// S/M/L/XL spans, header, skeleton, error); tiles.css adds only what a specimen needs
// on top: a heading in the header, content-sized rows, and the code footer.
// Render-safe: nothing touches window, document or storage until a click.
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { isRtl } from '../../../react/inert';
import './tiles.css';

export type TileSize = 's' | 'm' | 'l' | 'xl';
export type InspectTab = 'html' | 'react' | 'a11y' | 'states' | 'ai';

/** Structured zero-prose inspect metadata shown behind Show code tabs (VD-22, A3). */
export interface SpecimenInspect {
  /** Compact React usage snippet. */
  react?: string;
  /** Keyboard bindings as [key, action] pairs. */
  keys?: ReadonlyArray<readonly [string, string]>;
  /** ARIA roles and attributes carried by the part. */
  aria?: ReadonlyArray<string>;
  /** Supported visual and interactive states. */
  states?: ReadonlyArray<string>;
  /** Compact machine-readable AI spec (CLI install, CSS classes, tokens, constraints). */
  aiSpec?: string;
}

/** A tile that is not showing its specimen. One at a time; loading wins, then error, then empty. */
export interface TileStatus {
  /** Shows the skeleton and marks the tile aria-busy. */
  loading?: boolean;
  /** Shows the message as an alert, with Retry when onRetry is given. */
  error?: string;
  /** Shows the label in place of the specimen, e.g. "No tokens". */
  empty?: string;
}

export interface SpecimenTileProps {
  /** Anchor id on the tile, so a deep link (/components#button) and the On this page rail land on it. */
  id?: string;
  /** The name in the header, the tile's primary label. */
  name: ReactNode;
  /** Heading level of the name: h2 when each tile is a page section, h3 when tiles sit under one. Default h2. */
  level?: 2 | 3;
  /** Header icon, 24-unit stroke SVG, aria-hidden. One icon per category, not per tile. */
  icon?: ReactNode;
  /** Header meta, neutral: a count or a short data label ("8 variants"). Never the accent. */
  meta?: ReactNode;
  /** Bento span: S 1 column, M 2, L 2 by 2 rows, XL the full row. Under 1100px XL takes the 2 columns M does, under 560px every tile takes the one. Default m. */
  size?: TileSize;
  /** The code sample behind Show code, shown exactly as given. A loader keeps large sample sets out of the
      page chunk: it starts on hover or focus of Show code, and the panel shows a skeleton, then the text or Retry.
      Omit for no code footer. */
  code?: string | (() => Promise<string>);
  /** Optional structured inspect tabs (React, Keys & ARIA, States, AI Spec), loaded on first intent when passed as a loader. */
  inspect?: SpecimenInspect | (() => Promise<SpecimenInspect | undefined>);
  /** Extra footer controls before Show code, e.g. a Replay button. */
  actions?: ReactNode;
  status?: TileStatus;
  /** The tile that owns the view's data accent (law 3): its viz kit keeps the --data ladder. Every other tile on a
      page of charts sets false, and the package recolours its charts to the text ladder. Default true: a specimen
      page that is not about charts shows each component as it ships. */
  focus?: boolean;
  onRetry?: () => void;
  /** Labels, for translation. */
  labels?: Partial<typeof LABELS>;
  className?: string;
  /** The live specimen. */
  children?: ReactNode;
}

export const LABELS = {
  show: 'Show code',
  hide: 'Hide code',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Select + copy',
  retry: 'Retry',
  code: 'Code sample',
  codeError: 'Code did not load.',
  inspect: 'Inspect',
  html: 'HTML',
  react: 'React',
  a11y: 'Keys & ARIA',
  states: 'States',
  aiSpec: 'AI Spec',
  keys: 'Keys',
  aria: 'ARIA',
};

const ALERT = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>;

/** A header icon from path children, in the tile's stroke style. */
export const tileIcon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

function Copy({ code, panel, labels }: { code: string; panel: RefObject<HTMLElement | null>; labels: typeof LABELS }) {
  const [said, setSaid] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setSaid(labels.copied);
    } catch {
      /* No clipboard (permissions, http): select the sample so the keyboard copy works. */
      const sel = window.getSelection();
      if (panel.current && sel) { sel.selectAllChildren(panel.current); }
      setSaid(labels.copyFailed);
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(null), 1400);
  };
  return (
    <button type="button" className="btn btn-secondary sm stile-copy" onClick={copy}>
      <span aria-live="polite">{said ?? labels.copy}</span>
    </button>
  );
}

/** A sample given as text, or loaded once on first intent; a failed load can be retried. */
function useCode(code: SpecimenTileProps['code']) {
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const load = () => {
    if (typeof code !== 'function' || loaded != null || pending.current) return;
    pending.current = true;
    setFailed(false);
    code().then(setLoaded, () => setFailed(true)).finally(() => { pending.current = false; });
  };
  return { text: typeof code === 'string' ? code : loaded, failed, load };
}

/** Optional inspect data given inline or loaded once on first intent. */
function useInspect(inspect: SpecimenTileProps['inspect']) {
  const [loaded, setLoaded] = useState<SpecimenInspect | null>(null);
  const pending = useRef(false);
  const done = useRef(false);
  const load = () => {
    if (typeof inspect !== 'function' || done.current || pending.current) return;
    pending.current = true;
    inspect().then(
      (d) => { done.current = true; setLoaded(d ?? null); },
      () => { /* optional metadata failure never blocks HTML sample */ },
    ).finally(() => { pending.current = false; });
  };
  return { data: typeof inspect === 'function' ? loaded : (inspect ?? null), load };
}

function tabsFor(data: SpecimenInspect | null, L: typeof LABELS): ReadonlyArray<{ id: InspectTab; label: string }> {
  if (!data) return [];
  const out: Array<{ id: InspectTab; label: string }> = [{ id: 'html', label: L.html }];
  if (data.react) out.push({ id: 'react', label: L.react });
  if (data.keys?.length || data.aria?.length) out.push({ id: 'a11y', label: L.a11y });
  if (data.states?.length) out.push({ id: 'states', label: L.states });
  if (data.aiSpec) out.push({ id: 'ai', label: L.aiSpec });
  return out.length > 1 ? out : [];
}

function copyTextFor(tab: InspectTab, html: string | null, data: SpecimenInspect | null): string | null {
  if (tab === 'html') return html;
  if (!data) return html;
  if (tab === 'react') return data.react ?? null;
  if (tab === 'ai') return data.aiSpec ?? null;
  if (tab === 'states') return data.states?.length ? data.states.join(', ') : null;
  const lines: string[] = [];
  if (data.keys?.length) lines.push(...data.keys.map(([k, v]) => `${k}: ${v}`));
  if (data.aria?.length) lines.push(...data.aria);
  return lines.length ? lines.join('\n') : null;
}

export function SpecimenTile({ id, name, level = 2, icon, meta, size = 'm', code, inspect, actions, status, focus = true, onRetry, labels, className, children }: SpecimenTileProps) {
  const L = { ...LABELS, ...labels };
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<InspectTab>('html');
  const panel = useRef<HTMLElement>(null);
  const tablist = useRef<HTMLDivElement>(null);
  const uid = useId();
  const sample = useCode(code);
  const spec = useInspect(inspect);
  const H = level === 2 ? 'h2' : 'h3';
  const codeId = id ? `${id}-code` : undefined;
  const state = status?.loading ? 'loading' : status?.error ? 'error' : status?.empty ? 'empty' : null;
  const tabs = tabsFor(spec.data, L);
  const activeTab: InspectTab = tabs.some((t) => t.id === tab) ? tab : 'html';
  const copyText = copyTextFor(activeTab, sample.text, spec.data);

  const warm = () => { sample.load(); spec.load(); };
  const toggleOpen = () => {
    warm();
    setOpen((o) => {
      if (o) setTab('html');
      return !o;
    });
  };

  const onTabKey = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const dir = isRtl(e.currentTarget) ? -1 : 1;
    const step = e.key === 'ArrowRight' ? dir : e.key === 'ArrowLeft' ? -dir : 0;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : step ? (i + step + tabs.length) % tabs.length : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(tabs[next].id);
    tablist.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  let body: ReactNode = children;
  if (state === 'loading') {
    body = (
      <div className="wtile-skel" aria-hidden="true">
        <span className="skel wtile-skel-num" />
        {size !== 's' && <span className="skel wtile-skel-plot" />}
      </div>
    );
  } else if (state === 'error') {
    body = (
      <div className="wtile-err" role="alert">
        <span className="wtile-errline">{ALERT}{status!.error}</span>
        {onRetry && <button type="button" className="btn btn-secondary sm" onClick={onRetry}>{L.retry}</button>}
      </div>
    );
  } else if (state === 'empty') {
    body = <div className="stile-empty">{status!.empty}</div>;
  }

  let inspectPanel: ReactNode = null;
  if (code != null && open && !state) {
    if (activeTab === 'html') {
      inspectPanel = sample.text != null
        ? <pre ref={panel as RefObject<HTMLPreElement>} id={codeId} className="stile-code" tabIndex={0} role={tabs.length ? 'tabpanel' : undefined} aria-labelledby={tabs.length ? `${uid}-tab-html` : undefined} aria-label={tabs.length ? undefined : L.code}><code>{sample.text}</code></pre>
        : sample.failed
          ? (
            <div id={codeId} className="wtile-err stile-code-err" role="alert">
              <span className="wtile-errline">{ALERT}{L.codeError}</span>
              <button type="button" className="btn btn-secondary sm" onClick={sample.load}>{L.retry}</button>
            </div>
          )
          : <div id={codeId} className="stile-code stile-code-wait" aria-busy="true" aria-label={L.code}><span className="skel" /><span className="skel" /><span className="skel" /></div>;
    } else if (activeTab === 'react' && spec.data?.react) {
      inspectPanel = <pre ref={panel as RefObject<HTMLPreElement>} id={codeId} className="stile-code" tabIndex={0} role="tabpanel" aria-labelledby={`${uid}-tab-react`}><code>{spec.data.react}</code></pre>;
    } else if (activeTab === 'ai' && spec.data?.aiSpec) {
      inspectPanel = <pre ref={panel as RefObject<HTMLPreElement>} id={codeId} className="stile-code" tabIndex={0} role="tabpanel" aria-labelledby={`${uid}-tab-ai`}><code>{spec.data.aiSpec}</code></pre>;
    } else if (activeTab === 'a11y' && spec.data) {
      inspectPanel = (
        <div ref={panel as RefObject<HTMLDivElement>} id={codeId} className="stile-panel" tabIndex={0} role="tabpanel" aria-labelledby={`${uid}-tab-a11y`}>
          {spec.data.keys && spec.data.keys.length > 0 && (
            <div className="stile-group">
              <span className="grouplabel">{L.keys}</span>
              <dl className="stile-kv">
                {spec.data.keys.map(([k, v]) => (
                  <div className="stile-kv-row" key={k}>
                    <dt><kbd className="kbd">{k}</kbd></dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {spec.data.aria && spec.data.aria.length > 0 && (
            <div className="stile-group">
              <span className="grouplabel">{L.aria}</span>
              <div className="stile-chips">
                {spec.data.aria.map((a) => <code className="stile-chip" key={a}>{a}</code>)}
              </div>
            </div>
          )}
        </div>
      );
    } else if (activeTab === 'states' && spec.data?.states) {
      inspectPanel = (
        <div ref={panel as RefObject<HTMLDivElement>} id={codeId} className="stile-panel" tabIndex={0} role="tabpanel" aria-labelledby={`${uid}-tab-states`}>
          <div className="stile-chips">
            {spec.data.states.map((s) => <span className="badge neutral" key={s}>{s}</span>)}
          </div>
        </div>
      );
    }
  }

  return (
    /* data-focus: a specimen shows its component as it ships, so the viz kit keeps its accent
       here; on a page of charts only the focus tile does (the .wtile neutraliser, law 3). */
    <section id={id} className={['wtile stile', className].filter(Boolean).join(' ')} data-size={size} data-focus={focus ? '' : undefined} data-state={state ?? undefined} aria-busy={state === 'loading' ? true : undefined}>
      <div className="wtile-body">
        <div className="wtile-hd">
          {icon}
          <H className="stile-name">{name}</H>
          {meta != null && <span className="wtile-meta">{meta}</span>}
        </div>
        <div className="stile-spec">{body}</div>
        {(code != null || actions) && !state && (
          <div className="wtile-foot stile-foot">
            {actions}
            {code != null && (
              <button type="button" className="btn btn-ghost sm stile-toggle" aria-expanded={open} aria-controls={open ? codeId : undefined} onPointerEnter={warm} onFocus={warm} onClick={toggleOpen}>
                {open ? L.hide : L.show}
              </button>
            )}
            {open && copyText != null && <Copy code={copyText} panel={panel} labels={L} />}
          </div>
        )}
        {code != null && open && !state && tabs.length > 0 && (
          <div ref={tablist} className="stile-tabs" role="tablist" aria-label={L.inspect}>
            {tabs.map((t, i) => (
              <button
                // recipe-ok: tile inspect tablist item
                key={t.id}
                id={`${uid}-tab-${t.id}`}
                type="button"
                role="tab"
                className="stile-tab"
                aria-selected={activeTab === t.id}
                aria-controls={codeId}
                tabIndex={activeTab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onTabKey(e, i)}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
        {inspectPanel}
      </div>
    </section>
  );
}

/** The bento grid tiles sit on: the package's .wgrid columns, rows sized to their specimens. */
export function SpecimenGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={['wgrid sgrid', className].filter(Boolean).join(' ')}>{children}</div>;
}
