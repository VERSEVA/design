// Home (/): centered editorial apex framed inside the 3D Horizon Light-Arc Cinema stage,
// floating Z2 30px Spatial Dock command bar (Get started + Browse + copyable install pill),
// horizontal 3-platter Z1 telemetry strip on the real WidgetGrid (L1) straddling the horizon
// rim, neutral ambient drift (L2), and four below-the-fold entry tiles.
// Pre-render: everything renders still; motion and ticking start after mount, and stop under
// Pause motion (WCAG 2.2.2) and reduced motion.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { WidgetGrid } from '../../../react/widget-grid';
import type { WidgetDefinition } from '../../../react/widget-grid';
import type { LayoutItem } from '../../../react/widget-state';
import { LiveActivity } from '../../../react/live-activity';
import type { Activity } from '../../../react/live-activity';
import { useSpatialGaze } from '../../../react/spatial-glass';
import { DEFINITIONS } from '../widgets/WidgetsPage';
import { onStudioLink } from '../shell/router';
import { BookIcon, FramesIcon, GridIcon, SwatchIcon } from '../shell/icons';
import { useHydrated, usePauseMotion } from '../theme';
import { GALLERY } from '../gallery/examples';
import tokens from '../data/tokens.json';
import chapters from '../data/chapters.json';
import { HorizonArcStage } from './HorizonArcStage';
import './front.css';

export const SECTIONS: ReadonlyArray<{ id: string; label: string }> = [];

export const INSTALL = 'npm i @verseva/design';
export const INSTALL_INIT = 'npx verseva init';
export const INSTALL_HREF = '/distribute';
export const JOB_TICK_MS = 450;
const JOB_STEP = 0.035;
const JOB_HOLD_MS = 2400;
/* The demo job loops a few times, then rests done; Restart in its panel runs it again. */
export const JOB_CYCLES = 5;
const JOB_NAMES = ['Deploy studio', 'Import clients', 'Export ledger', 'Sync invoices', 'Agent run #419'];
const STEPS = ['Queue', 'Build', 'Upload', 'Promote'];

const jobIcon = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12h4l3-7 4 14 3-7h4" /></svg>;

const newJob = (k: number, progress = 0): Activity => ({ id: `job-${k}`, name: JOB_NAMES[k % JOB_NAMES.length], steps: STEPS, progress });

/** One demo job: ticks while `live`, holds done, then the next one starts; rests after JOB_CYCLES.
    Cancel stops it (null); Restart starts a fresh run of cycles. */
function useDemoJob(live: boolean) {
  const [run, setRun] = useState({ k: 0, n: 0 });
  const [job, setJob] = useState<Activity | null>(() => newJob(0, 0.24));
  useEffect(() => {
    if (!live || !job) return;
    if (job.done) {
      if (run.n + 1 >= JOB_CYCLES) return;
      const t = setTimeout(() => { setRun({ k: run.k + 1, n: run.n + 1 }); setJob(newJob(run.k + 1)); }, JOB_HOLD_MS);
      return () => clearTimeout(t);
    }
    const t = setInterval(() => setJob((j) => {
      if (!j || j.done) return j;
      const p = Math.min(1, (j.progress ?? 0) + JOB_STEP);
      return p >= 1 ? { ...j, progress: 1, done: true } : { ...j, progress: p };
    }), JOB_TICK_MS);
    return () => clearInterval(t);
  }, [live, job?.done, job === null, run]);
  const restart = () => { setRun({ k: run.k + 1, n: 0 }); setJob(newJob(run.k + 1)); };
  const cancel = () => setJob(null);
  return { job, restart, cancel };
}

/* Until the visitor opens the capsule panel, the demo job announces nothing. */
const SILENT = { started: () => '', progress: () => '', finished: () => '', cancelled: () => '', failure: () => '' };
const SPOKEN = { clearDone: 'Restart' };
const QUIET = { ...SPOKEN, ...SILENT };

const LAYOUT: LayoutItem[] = [
  { id: 'revenue', kind: 'revenue', size: 'l' },
  { id: 'live', kind: 'live', size: 'm' },
  { id: 'job', kind: 'job', size: 'm' },
];
const PICK = new Set(['revenue', 'live']);

function LiveHome({ live }: { live: boolean }) {
  const { job, restart, cancel } = useDemoJob(live);
  const [engaged, setEngaged] = useState(false);
  const [panel, setPanel] = useState(false);
  const onOpenChange = (o: boolean) => { setPanel(o); if (o) setEngaged(true); };
  const again = <button type="button" className="btn btn-secondary sm" onClick={restart}>Restart</button>;
  const tileRestart = useRef<HTMLButtonElement>(null);
  const escaped = useRef(false);
  useEffect(() => {
    if (panel || !escaped.current) return;
    escaped.current = false;
    if (!job) tileRestart.current?.focus();
  }, [panel, job]);
  const p = job?.progress ?? 0;
  const activeIdx = job?.done ? STEPS.length : Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
  const step = STEPS[Math.min(STEPS.length - 1, activeIdx)];
  const defs: WidgetDefinition[] = [
    ...DEFINITIONS.filter((d) => PICK.has(d.kind)),
    {
      kind: 'job', name: 'Jobs', icon: jobIcon, sizes: ['m'],
      render: () => (
        <>
          <div className="wtile-hd">{jobIcon}Jobs<span className="wtile-meta">{!job ? 'Cancelled' : job.done ? 'Done' : step}</span></div>
          <div className="jobcap" onKeyDownCapture={(e) => { if (e.key === 'Escape' && panel) escaped.current = true; }}>
            <LiveActivity activities={job ? [job] : []} onCancel={cancel} onClearDone={job ? restart : undefined} emptyAction={again} onOpenChange={onOpenChange} leaveDelay={1e9} labels={engaged ? SPOKEN : QUIET} />
            {!job && !panel && <button ref={tileRestart} type="button" className="btn btn-secondary sm" onClick={restart}>Restart</button>}
          </div>
          {job && (
            <div className="job-foot">
              <div className="job-steps" aria-hidden="true">
                {STEPS.map((s, idx) => (
                  <i key={s} className={idx < activeIdx ? 'done' : idx === activeIdx ? 'cur' : undefined} />
                ))}
              </div>
              <div className="wtile-sub">{`${Math.min(STEPS.length, Math.floor(p * STEPS.length) + 1)} of ${STEPS.length} steps`}</div>
            </div>
          )}
        </>
      ),
    },
  ];
  return (
    <WidgetGrid
      definitions={defs}
      layout={LAYOUT}
      focus="revenue"
      storageKey={null}
      longPress={0}
      labels={{ region: 'Live home' }}
    />
  );
}

/** Interactive neutral terminal pill: toggles npm i / npx verseva init and copies on click. */
function InstallPill() {
  const [kind, setKind] = useState<'npm' | 'init'>('npm');
  const [said, setSaid] = useState<'' | 'Copied' | 'Copy failed'>('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const cmd = kind === 'npm' ? INSTALL : INSTALL_INIT;

  const setNotice = (msg: 'Copied' | 'Copy failed') => {
    setSaid(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(''), 1600);
  };

  const onCopy = () => {
    let p: Promise<void> | undefined;
    try { p = navigator.clipboard?.writeText(cmd); } catch { p = undefined; }
    if (!p) { setNotice('Copy failed'); return; }
    p.then(() => setNotice('Copied'), () => setNotice('Copy failed'));
  };

  return (
    <div className="cta-cmd-row">
      <button
        // recipe-ok: copyable terminal command pill with neutral surface chrome
        type="button"
        className="cta-cmd"
        data-copied={said === 'Copied' ? 'true' : undefined}
        onClick={onCopy}
        aria-label={`Copy ${cmd}`}
      >
        <span className="cta-cmd-code">
          <span className="cta-cmd-prompt" aria-hidden="true">$</span>
          <code>{cmd}</code>
        </span>
        <span className="cta-cmd-state">{said || 'Copy'}</span>
      </button>
      <div className="seg cta-cmd-seg" role="group" aria-label="Install command">
        <button type="button" className={kind === 'npm' ? 'on' : undefined} aria-pressed={kind === 'npm'} onClick={() => { setKind('npm'); setSaid(''); }}>npm</button>
        <button type="button" className={kind === 'init' ? 'on' : undefined} aria-pressed={kind === 'init'} onClick={() => { setKind('init'); setSaid(''); }}>CLI</button>
      </div>
      <span className="sr-only" aria-live="polite">{said}</span>
    </div>
  );
}

const componentsChapter = chapters.find((c) => c.slug === 'components');
const componentCount = (componentsChapter && 'tiles' in componentsChapter && typeof componentsChapter.tiles === 'number'
  ? componentsChapter.tiles
  : (componentsChapter?.sections ?? []).filter((s) => s.id !== 'install').length);
const ENTRIES: ReadonlyArray<{ href: string; label: string; n: number; sub: string; tag: string; icon: () => ReactNode }> = [
  { href: '/components', label: 'Components', n: componentCount, sub: 'parts', tag: 'States, overlays, console', icon: BookIcon },
  { href: '/widgets', label: 'Widgets', n: DEFINITIONS.length, sub: 'widgets', tag: 'S, M, L, XL grids', icon: GridIcon },
  { href: '/foundations', label: 'Foundations', n: tokens.length, sub: 'tokens', tag: 'Color, type, APCA', icon: SwatchIcon },
  { href: '/gallery', label: 'Gallery', n: GALLERY.length, sub: 'examples', tag: 'Live apps and source', icon: FramesIcon },
];

export function FrontDoorPage() {
  const hydrated = useHydrated();
  const still = usePauseMotion();
  const live = hydrated && !still;
  const gazeRef = useSpatialGaze<HTMLDivElement>();
  return (
    <div className="page front" ref={gazeRef}>
      <section className="hero" data-live={live ? '' : undefined}>
        <div className="horizon-bg" aria-hidden="true">
          <HorizonArcStage live={live} />
          <div className="aurora" aria-hidden="true"><i /><i /></div>
          <div className="horizon-scrim" />
        </div>
        <div className="hero-copy">
          <h1 className="display">One source. Every surface</h1>
          <div className="hero-dock spatial-dock glass-z2" role="region" aria-label="Quick start">
            <div className="cta">
              <a className="btn btn-primary lg cta-go" href={INSTALL_HREF} onClick={onStudioLink}>Get started</a>
              <a className="btn btn-secondary lg" href="/components" onClick={onStudioLink}>Browse</a>
            </div>
            <span className="dock-sep" aria-hidden="true" />
            <InstallPill />
          </div>
        </div>
        <div className="hero-live">
          <LiveHome live={live} />
        </div>
      </section>
      <nav className="entry wgrid" aria-label="Sections">
        {ENTRIES.map((e) => (
          <a key={e.href} className="wtile" data-size="s" data-gaze-target="" href={e.href} onClick={onStudioLink}>
            <div className="wtile-body">
              <div className="wtile-hd">{e.icon()}{e.label}</div>
              <span className="entry-tag">{e.tag}</span>
              <div className="wtile-foot">
                <span className="wtile-num">{e.n}</span>
                <span className="wtile-sub">{e.sub}</span>
              </div>
            </div>
          </a>
        ))}
      </nav>
    </div>
  );
}
