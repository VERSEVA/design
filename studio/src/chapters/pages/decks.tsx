// Decks: interactive 16:9 Spatial Glass presentation stage with 8 consulting-grade SCR
// slide archetypes, Slide | Dot-Dash Storyline mode toggle, Dark | Light stage preview,
// 8-card miniature Archetypes switcher, synchronized 8-beat Structure table, and Deck template.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CopyButton } from '../../../../react/copy-button';
import { Segmented } from '../../../../react/segmented';
import { NativeChapter } from '../NativeChapter';
import { SpecimenGrid, SpecimenTile, tileIcon } from '../../tiles/SpecimenTile';
import './decks.css';

/* One header icon per category. */
const ICON = {
  slide: tileIcon(<><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M12 17v3M8 20h8" /></>),
  grid: tileIcon(<><rect x="3" y="4" width="8" height="7" rx="1.5" /><rect x="13" y="4" width="8" height="7" rx="1.5" /><rect x="3" y="13" width="8" height="7" rx="1.5" /><rect x="13" y="13" width="8" height="7" rx="1.5" /></>),
  table: tileIcon(<><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 10h16M10 10v9" /></>),
};

const PREV_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 6l-6 6 6 6" />
  </svg>
);
const NEXT_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);
const EXT_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 3h7v7M13 3 6.5 9.5M11 9.5v3.5H3V5h3.5" />
  </svg>
);

type ArchetypeId =
  | 'cover'
  | 'exec-summary'
  | 'situation'
  | 'complication'
  | 'bridge'
  | 'resolution'
  | 'roadmap'
  | 'ask';

interface PreviewSlide {
  id: ArchetypeId;
  beat: string;
  archetype: string;
  job: string;
  kicker: string;
  title: string;
  sub: string;
  bullets: ReadonlyArray<string>;
  sources: ReadonlyArray<string>;
  body?: ReactNode;
}

const SLIDES: ReadonlyArray<PreviewSlide> = [
  {
    id: 'cover',
    beat: 'Open',
    archetype: 'Cover',
    job: 'Claim, stakes, and review metadata',
    kicker: 'Open · Operations review',
    title: 'Halve onboarding, from 14 days to 7, this quarter',
    sub: 'An SCR execution plan for the Q3 operations review.',
    bullets: ['Target: 14d median down to 7d', 'Scope: Q3 onboarding queue, decision due May 29'],
    sources: ['Operations review brief, Q3.'],
    body: (
      <div className="dk-ask-chips">
        <span className="badge neutral">Q3 Operations</span>
        <span className="badge neutral">8 SCR slides</span>
        <span className="badge neutral">Decision due May 29</span>
      </div>
    ),
  },
  {
    id: 'exec-summary',
    beat: 'SCR Summary',
    archetype: 'SCR Bento',
    job: 'Full Situation-Complication-Resolution on one face',
    kicker: 'SCR Summary',
    title: 'Parallelizing import and review cuts onboarding wait in half',
    sub: 'Situation, Complication, and Resolution in one executive frame.',
    bullets: ['Situation: 14-day median wait across 412 accounts', 'Complication: 90-day retention drops from 92% to 61%', 'Resolution: parallel flow recovers 7 days for 2 eng weeks'],
    sources: ['Onboarding log, January to June (n = 412).', 'Engineering sizing: 2 weeks for one platform engineer.'],
    body: (
      <div className="dk-scr">
        <div className="dk-platter dk-scr-tile">
          <span className="dk-scr-beat">01 · Situation</span>
          <span className="dk-card-num">14<small> days</small></span>
          <span className="dk-card-note">Sequential import + review</span>
          <span className="badge neutral">Fact</span>
        </div>
        <div className="dk-platter dk-scr-tile">
          <span className="dk-scr-beat">02 · Complication</span>
          <span className="dk-card-num">92<small>%</small></span>
          <span className="dk-card-note">Active at 90d under 7d start</span>
          <span className="badge neutral">Fact</span>
        </div>
        <div className="dk-platter dk-platter-focus dk-scr-tile">
          <span className="dk-scr-beat">03 · Resolution</span>
          <span className="dk-card-num">7<small> days</small></span>
          <span className="dk-card-note">Parallel launch on day 1</span>
          <span className="badge neutral">Estimate</span>
        </div>
      </div>
    ),
  },
  {
    id: 'situation',
    beat: 'Situation',
    archetype: 'Big Numbers',
    job: 'Shared baseline facts with provenance chips',
    kicker: 'Situation',
    title: 'A new account waits 14 days before its first use',
    sub: 'Two-quarter median across 412 accounts, steady to within a day.',
    bullets: ['14d median time to first completed task', '412 accounts opened across two quarters', '9d held inside data import and access review'],
    sources: [
      'Onboarding log, accounts opened January to June.',
      'First use: the first day an account records a completed task.',
    ],
    body: (
      <div className="statrow dk-kpis">
        <div className="stat dk-platter">
          <div className="lbl">Median time to first use</div>
          <div className="num">14<small> days</small></div>
          <span className="badge neutral">Fact</span>
        </div>
        <div className="stat dk-platter">
          <div className="lbl">Accounts opened, two quarters</div>
          <div className="num">412</div>
          <span className="badge neutral">Fact</span>
        </div>
        <div className="stat dk-platter">
          <div className="lbl">Import + access review</div>
          <div className="num">9<small> days</small></div>
          <span className="badge neutral">Fact</span>
        </div>
      </div>
    ),
  },
  {
    id: 'complication',
    beat: 'Complication',
    archetype: 'Spotlight Chart',
    job: 'Preattentive spotlight proving why delay hurts',
    kicker: 'Complication',
    title: 'Accounts that start within 7 days stay longer',
    sub: 'Share still active after 90 days, grouped by days to first use.',
    bullets: ['92% active at 90d for 7 days or fewer (hero cohort)', '31-point drop for accounts waiting 22 days or more'],
    sources: [
      'Account records, 90-day status for accounts opened January to March.',
      'Grouped by days from opening to first use.',
    ],
    body: (
      <div className="dk-platter dk-chart">
        <div className="hbars">
          <div className="hbar"><span className="hlabel">7 days or fewer</span><span className="htrack"><i style={{ width: '92%' }} /></span><span className="hcount">92%</span></div>
          <div className="hbar"><span className="hlabel">8 to 14 days</span><span className="htrack"><i className="dk-quiet" style={{ width: '84%' }} /></span><span className="hcount">84%</span></div>
          <div className="hbar"><span className="hlabel">15 to 21 days</span><span className="htrack"><i className="dk-quiet" style={{ width: '76%' }} /></span><span className="hcount">76%</span></div>
          <div className="hbar"><span className="hlabel">22 days or more</span><span className="htrack"><i className="dk-quiet" style={{ width: '61%' }} /></span><span className="hcount">61%</span></div>
        </div>
      </div>
    ),
  },
  {
    id: 'bridge',
    beat: 'Root Cause',
    archetype: 'Waterfall Bridge',
    job: 'Variance bridge decomposing the 7 recoverable days',
    kicker: 'Root Cause',
    title: 'Removing two handoff waits recovers 7 onboarding days',
    sub: 'Step-by-step bridge from 14-day baseline to 7-day target.',
    bullets: ['Today baseline: 14d median', 'Parallel review removes 4d sequential overlap', 'Auto-import validation removes 3d queue wait'],
    sources: [
      'Onboarding log, median days per step (import 5d, review 4d, queue 3d, setup 2d).',
      'Estimate models parallel trigger and automated schema check.',
    ],
    body: (
      <div className="dk-platter dk-chart">
        <div className="dk-wf" role="img" aria-label="Onboarding bridge: 14d baseline, -4d parallel review, -3d auto-import, 7d target">
          <div className="dk-wf-col">
            <div className="dk-wf-plot">
              <div className="dk-wf-bar" style={{ bottom: '0%', height: '86%' }}><span className="dk-wf-val">14d</span></div>
            </div>
            <span className="dk-wf-lbl">Today</span>
          </div>
          <div className="dk-wf-col">
            <div className="dk-wf-plot">
              <div className="dk-wf-bar dk-wf-drop" style={{ bottom: '61%', height: '25%' }}><span className="dk-wf-val">-4d</span></div>
            </div>
            <span className="dk-wf-lbl">Parallel review</span>
          </div>
          <div className="dk-wf-col">
            <div className="dk-wf-plot">
              <div className="dk-wf-bar dk-wf-drop" style={{ bottom: '43%', height: '18%' }}><span className="dk-wf-val">-3d</span></div>
            </div>
            <span className="dk-wf-lbl">Auto-import</span>
          </div>
          <div className="dk-wf-col">
            <div className="dk-wf-plot">
              <div className="dk-wf-bar dk-wf-net" style={{ bottom: '0%', height: '43%' }}><span className="dk-wf-val">7d</span></div>
            </div>
            <span className="dk-wf-lbl">Target</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'resolution',
    beat: 'Resolution',
    archetype: 'Comparison',
    job: 'Before vs After architectural side-by-side platters',
    kicker: 'Resolution',
    title: 'Run import and review side by side instead of in turn',
    sub: 'Review starts on day one while account data loads.',
    bullets: ['Today: 9 days sequential (import 5d, then review 4d)', 'Proposed: 5 days concurrent with automated schema check'],
    sources: ['Estimate: the longer of the two steps today, import at 5 days.'],
    body: (
      <div className="dk-pair">
        <div className="dk-platter dk-card">
          <span className="dk-card-lbl">Today</span>
          <span className="dk-card-num">9<small> days</small></span>
          <span className="dk-card-note">Import, then review sequentially</span>
          <span className="badge neutral">Fact</span>
        </div>
        <div className="dk-platter dk-platter-focus dk-card">
          <span className="dk-card-lbl">Proposed</span>
          <span className="dk-card-num">5<small> days</small></span>
          <span className="dk-card-note">Import and review launched together</span>
          <span className="badge neutral">Estimate</span>
        </div>
      </div>
    ),
  },
  {
    id: 'roadmap',
    beat: 'Roadmap',
    archetype: 'Roadmap',
    job: '3-phase delivery timeline with owners',
    kicker: 'Roadmap',
    title: 'Six-week rollout ships with zero queue downtime',
    sub: 'Three two-week milestones from parallel queue build to full rollout.',
    bullets: ['Wk 1-2 Parallel queue (Platform eng)', 'Wk 3-4 Pilot 40 accounts (Ops lead)', 'Wk 5-6 Full rollout (Operations)'],
    sources: ['Engineering sizing: 2 weeks build, 4 weeks monitored pilot and rollout.'],
    body: (
      <div className="dk-roadmap">
        <div className="dk-platter dk-phase">
          <div className="dk-phase-hd">
            <span className="dk-phase-wk">Wk 1-2</span>
            <span className="badge neutral">Platform eng</span>
          </div>
          <b>Parallel queue</b>
          <span className="dk-card-note">Decouple review trigger from import</span>
        </div>
        <div className="dk-platter dk-phase">
          <div className="dk-phase-hd">
            <span className="dk-phase-wk">Wk 3-4</span>
            <span className="badge neutral">Ops lead</span>
          </div>
          <b>Pilot 40 accounts</b>
          <span className="dk-card-note">Verify median activation under 7d</span>
        </div>
        <div className="dk-platter dk-platter-focus dk-phase">
          <div className="dk-phase-hd">
            <span className="dk-phase-wk">Wk 5-6</span>
            <span className="badge neutral">Operations</span>
          </div>
          <b>Full rollout</b>
          <span className="dk-card-note">Default across all onboarding tiers</span>
        </div>
      </div>
    ),
  },
  {
    id: 'ask',
    beat: 'Decision Ask',
    archetype: 'Decision Ask',
    job: 'Binary decision, owner, due date, and impact badges',
    kicker: 'Decision Ask',
    title: 'Approve two weeks of engineering to start in June',
    sub: 'A binary decision from the operations lead by May 29.',
    bullets: ['Decision: greenlight parallel onboarding build', 'Owner: Operations lead · Due: May 29', 'Impact: 7d target, +6 pts 90-day active, 2w engineering'],
    sources: [
      'Engineering sizing: two weeks for one engineer.',
      'Decision owner: operations lead, due May 29.',
    ],
    body: (
      <div className="dk-platter dk-ask">
        <div className="dk-ask-grid">
          <div className="dk-ask-cell"><span>Decision</span><b>Greenlight build</b></div>
          <div className="dk-ask-cell"><span>Owner</span><b>Operations lead</b></div>
          <div className="dk-ask-cell"><span>Due date</span><b>May 29</b></div>
        </div>
        <div className="dk-ask-chips">
          <span className="badge neutral">7 days target</span>
          <span className="badge neutral">+6 pts 90-day active</span>
          <span className="badge neutral">2 weeks engineering</span>
        </div>
      </div>
    ),
  },
];

function ArchetypeWireframe({ id }: { id: ArchetypeId }) {
  switch (id) {
    case 'cover':
      return (
        <div className="dk-wire dk-wire-cover" aria-hidden="true">
          <span className="dk-w-bar dk-w-h1" />
          <span className="dk-w-bar dk-w-sub" />
          <div className="dk-w-pills"><i /><i /><i /></div>
        </div>
      );
    case 'exec-summary':
      return (
        <div className="dk-wire dk-wire-cols3" aria-hidden="true">
          <span className="dk-w-bar dk-w-hd" />
          <div className="dk-w-row3"><i /><i /><i className="dk-w-hi" /></div>
        </div>
      );
    case 'situation':
      return (
        <div className="dk-wire dk-wire-cols3" aria-hidden="true">
          <span className="dk-w-bar dk-w-hd" />
          <div className="dk-w-row3"><i className="dk-w-num" /><i className="dk-w-num" /><i className="dk-w-num" /></div>
        </div>
      );
    case 'complication':
      return (
        <div className="dk-wire dk-wire-bars" aria-hidden="true">
          <span className="dk-w-bar dk-w-hd" />
          <div className="dk-w-hbars">
            <i className="dk-w-accent" style={{ width: '92%' }} />
            <i style={{ width: '78%' }} />
            <i style={{ width: '66%' }} />
            <i style={{ width: '50%' }} />
          </div>
        </div>
      );
    case 'bridge':
      return (
        <div className="dk-wire dk-wire-wf" aria-hidden="true">
          <span className="dk-w-bar dk-w-hd" />
          <div className="dk-w-wfcols">
            <span className="dk-w-wfc"><i className="dk-w-wfb" style={{ bottom: '0%', height: '82%' }} /></span>
            <span className="dk-w-wfc"><i className="dk-w-wfb dk-w-wfdrop" style={{ bottom: '56%', height: '26%' }} /></span>
            <span className="dk-w-wfc"><i className="dk-w-wfb dk-w-wfdrop" style={{ bottom: '38%', height: '18%' }} /></span>
            <span className="dk-w-wfc"><i className="dk-w-wfb dk-w-accent" style={{ bottom: '0%', height: '38%' }} /></span>
          </div>
        </div>
      );
    case 'resolution':
      return (
        <div className="dk-wire dk-wire-cols2" aria-hidden="true">
          <span className="dk-w-bar dk-w-hd" />
          <div className="dk-w-row2"><i /><i className="dk-w-hi" /></div>
        </div>
      );
    case 'roadmap':
      return (
        <div className="dk-wire dk-wire-road" aria-hidden="true">
          <span className="dk-w-bar dk-w-hd" />
          <div className="dk-w-row3"><i className="dk-w-step" /><i className="dk-w-step" /><i className="dk-w-step dk-w-hi" /></div>
        </div>
      );
    case 'ask':
      return (
        <div className="dk-wire dk-wire-ask" aria-hidden="true">
          <span className="dk-w-bar dk-w-h1" />
          <div className="dk-w-box" />
          <div className="dk-w-pills"><i /><i /><i /></div>
        </div>
      );
  }
}

const VIEW_MODES = ['Slide', 'Dot-Dash Storyline'];
const STAGE_THEMES = ['Dark', 'Light'];

function readReducedTransparency(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return el.getAttribute('data-reduced-transparency') === 'true'
    || el.getAttribute('data-sim-transparency') === 'reduce';
}

export function Page() {
  const [index, setIndex] = useState(0);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'slide' | 'dot-dash'>('slide');
  const [stageTheme, setStageTheme] = useState<'dark' | 'light'>('dark');
  const [reducedTrans, setReducedTrans] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef(false);

  useEffect(() => {
    setReducedTrans(readReducedTransparency());
    if (typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(() => setReducedTrans(readReducedTransparency()));
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-reduced-transparency', 'data-sim-transparency'],
    });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    if (viewMode === 'slide' && returnFocusRef.current) {
      returnFocusRef.current = false;
      stageRef.current?.focus();
    }
  }, [viewMode]);

  const slide = SLIDES[index];
  const goTo = (next: number, showSlide = false, restoreFocus = false) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, next));
    setIndex(clamped);
    setSourcesOpen(false);
    if (showSlide) {
      if (restoreFocus && viewMode === 'dot-dash') returnFocusRef.current = true;
      setViewMode('slide');
    }
  };

  const onStageKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (viewMode === 'dot-dash') {
      if (e.key === 'Escape') {
        e.preventDefault();
        returnFocusRef.current = true;
        setViewMode('slide');
      }
      return;
    }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(SLIDES.length - 1); }
    else if (e.key === 'Escape' && sourcesOpen) { e.preventDefault(); setSourcesOpen(false); }
  };

  return (
    <NativeChapter slug="decks">
      <section className="hero">
        <h1>Decks</h1>
      </section>
      <section className="ch dk-section" id="dk-stage-sec" data-icon="dk-stage-sec">
        <header className="cwb-sec-hd">
          <h2>Executive deck<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          <SpecimenTile id="slide-anatomy" name="Slide anatomy" level={3} icon={ICON.slide} size="xl" meta="8 slides">
          <div className="dk-toolbar">
            <Segmented
              role="tablist"
              options={VIEW_MODES}
              value={viewMode === 'slide' ? 'Slide' : 'Dot-Dash Storyline'}
              onChange={(v) => setViewMode(v === 'Slide' ? 'slide' : 'dot-dash')}
              aria-label="Deck view mode"
            />
            <Segmented
              role="tablist"
              options={STAGE_THEMES}
              value={stageTheme === 'dark' ? 'Dark' : 'Light'}
              onChange={(v) => setStageTheme(v === 'Dark' ? 'dark' : 'light')}
              aria-label="Slide theme preview"
            />
          </div>

          <div
            ref={stageRef}
            className="dk-stage"
            data-theme={stageTheme}
            data-mode={viewMode}
            data-reduced-transparency={reducedTrans ? 'true' : undefined}
            tabIndex={0}
            role="region"
            aria-roledescription={viewMode === 'slide' ? 'carousel' : 'region'}
            aria-label={viewMode === 'slide' ? 'Deck slide preview' : 'Dot-Dash storyline outline'}
            onKeyDown={onStageKey}
          >
            <div className="dk-progress" aria-hidden="true">
              <i style={{ transform: `scaleX(${(index + 1) / SLIDES.length})` }} />
            </div>

            {viewMode === 'slide' ? (
              <>
                <nav className="dk-ctl" aria-label="Slide controls">
                  <button
                    type="button"
                    className="ibtn"
                    aria-label="Previous slide"
                    disabled={index === 0}
                    onClick={() => goTo(index - 1)}
                  >
                    {PREV_ICON}
                  </button>
                  <span className="dk-count" aria-live="polite">{`${index + 1} / ${SLIDES.length}`}</span>
                  <button
                    type="button"
                    className="ibtn"
                    aria-label="Next slide"
                    disabled={index === SLIDES.length - 1}
                    onClick={() => goTo(index + 1)}
                  >
                    {NEXT_ICON}
                  </button>
                </nav>

                <div className="dk-slide" data-slide={slide.id}>
                  <span className="dk-kicker">{slide.kicker}</span>
                  <h3>{slide.title}</h3>
                  <p className="dk-sub">{slide.sub}</p>
                  {slide.body && <div className="dk-body">{slide.body}</div>}
                </div>

                <div className="dk-foot">
                  <span className="dk-hint">Arrow keys, Archetypes, or Structure rows to step slides</span>
                  <div className="dk-src-wrap">
                    {sourcesOpen && (
                      <div className="dk-src-panel" role="region" aria-label="Slide sources">
                        <ul>
                          {slide.sources.map((src) => <li key={src}>{src}</li>)}
                        </ul>
                      </div>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost sm"
                      aria-expanded={sourcesOpen}
                      onClick={() => setSourcesOpen((v) => !v)}
                    >
                      Sources
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="dk-dotdash">
                <div className="dk-dd-head">
                  <span className="dk-kicker">Horizontal flow · 8 action titles</span>
                  <span className="badge neutral">SCR Dot-Dash</span>
                </div>
                <ol className="dk-dd-list">
                  {SLIDES.map((s, i) => (
                    <li key={s.id} className="dk-dd-row" data-active={i === index ? 'true' : undefined}>
                      <button
                        // recipe-ok: horizontal-flow dot-dash storyline jump item
                        type="button"
                        className="dk-dd-btn"
                        aria-current={i === index ? 'true' : undefined}
                        onClick={() => goTo(i, true, true)}
                      >
                        <span className="dk-dd-dot">{String(i + 1).padStart(2, '0')}</span>
                        <span className="dk-dd-body">
                          <span className="dk-dd-top">
                            <span className="dk-dd-beat">{s.beat}</span>
                            <b className="dk-dd-title">{s.title}</b>
                          </span>
                          <span className="dk-dd-dashes">
                            {s.bullets.map((b) => <span key={b} className="dk-dd-dash">- {b}</span>)}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </SpecimenTile>

        <SpecimenTile id="archetypes" name="Slide archetypes" level={3} icon={ICON.grid} size="xl" meta="8 layouts">
          <div className="dk-arch-grid" role="list" aria-label="Slide layout archetypes">
            {SLIDES.map((s, i) => (
              <div key={s.id} role="listitem">
                <button
                  // recipe-ok: miniature slide archetype switcher card
                  type="button"
                  className="dk-arch-card"
                  data-active={i === index ? 'true' : undefined}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => goTo(i, true)}
                >
                  <ArchetypeWireframe id={s.id} />
                  <div className="dk-arch-meta">
                    <span className="dk-arch-num">{String(i + 1).padStart(2, '0')}</span>
                    <b className="dk-arch-name">{s.archetype}</b>
                    <span className="dk-arch-beat">{s.beat}</span>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </SpecimenTile>

        </SpecimenGrid>
      </section>

      <section className="ch dk-section" id="dk-ops-sec" data-icon="dk-ops-sec">
        <header className="cwb-sec-hd">
          <h2>Structure &amp; template<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          <SpecimenTile id="structure" name="Structure" level={3} icon={ICON.table} size="m" meta="8 beats">
          <div className="tscroll">
            <table
              // recipe-ok: native.css chapter reference table (.ttable)
              className="ttable dk-table"
            >
              <thead>
                <tr>
                  <th>Beat</th>
                  <th>Slide job</th>
                  <th>Archetype</th>
                </tr>
              </thead>
              <tbody>
                {SLIDES.map((s, i) => (
                  <tr key={s.id} data-active={i === index ? 'true' : undefined} onClick={() => goTo(i, true)}>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost sm dk-beat-btn"
                        aria-current={i === index ? 'true' : undefined}
                        onClick={(e) => { e.stopPropagation(); goTo(i, true); }}
                      >
                        {s.beat}
                      </button>
                    </td>
                    <td>{s.job}</td>
                    <td>{s.archetype}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpecimenTile>

          <SpecimenTile id="deck-template" name="Deck template" level={3} icon={ICON.slide} size="m" meta="8 slides">
          <div className="dk-tpl">
            <div className="dk-cmd-row">
              <pre className="cmd">npx verseva add deck</pre>
              <CopyButton value="npx verseva add deck" aria-label="Copy npx verseva add deck" />
            </div>
            <ul className="dk-specs">
              <li><span>Paging</span><b>Keys, swipe, URL hash</b></li>
              <li><span>Storyline + theme</span><b>O for Dot-Dash outline, Dark / Light toggle</b></li>
              <li><span>Print export</span><b>1280 x 720 white-paper, 1 slide per page</b></li>
              <li><span>No-JS fallback</span><b>Single vertical scroll</b></li>
            </ul>
            <div className="dk-actions">
              <a className="btn btn-secondary" href="/templates/deck.html" target="_blank" rel="noopener">
                Open full deck
                {EXT_ICON}
              </a>
            </div>
          </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>
      <footer className="site">
        <span>VERSEVA · open source · MIT</span>
        {' '}
        <span className="badge-line">Built on VERSEVA Design</span>
      </footer>
    </NativeChapter>
  );
}
