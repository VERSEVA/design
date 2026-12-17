// Data viz: 4-section Data Storytelling workbench (#dv-framing, #dv-charts, #dv-honesty, #dv-selection)
// on the studio specimen tile language. Law 3: one focus tile (story-transform) carries the
// --data-3 accent spotlight; every other chart draws on the neutral text ladder via .wtile:not([data-focus]).
// Magnitude goes through --data rungs by data-l; categories take fixed series identity; never inline color.
// The chapter script renders sparklines and the interactive #vseries line plot with direct right-edge
// labels and peak annotation, cleaning up all added nodes on unmount.
import { useState } from 'react';
import { NativeChapter, type ChapterScript } from '../NativeChapter';
import { SpecimenGrid, SpecimenTile, tileIcon, type SpecimenInspect } from '../../tiles/SpecimenTile';
import { focusTarget } from '../../shell/router';
import { isRtl } from '../../../../react/inert';
import { Segmented } from '../../../../react/segmented';
import {
  Bars,
  BulletChart,
  HBars,
  LineChart,
  SlopeChart,
  Sparkline,
  WaterfallChart,
  type BulletItem,
  type SlopeSeries,
  type WaterfallStep,
} from '../../../../react/viz';
import { Funnel, type FunnelStep } from '../../../../react/funnel';
import './data-viz.css';

/* Every specimen tile in page order: sample i of data-viz.code.json matches SAMPLED[i],
   held byte-for-byte by studio/test/specimen-code.test.tsx (VSV_WRITE_CODE=1 rewrites it). */
export const SAMPLED = [
  'story-transform',
  'stat',
  'spark',
  'bars',
  'lines',
  'bullet',
  'waterfall',
  'slope',
  'hbars',
  'stacked',
  'heat',
  'rings',
  'gates',
  'funnel',
  'meaning',
  'suppressed',
  'gaps',
  'fold',
  'chart-guide',
];
let samples: Promise<string[]> | undefined;
const sample = (id: string) => () => (samples ??= import('./data-viz.code.json').then((m) => m.default, (e) => { samples = undefined; throw e; })).then((c) => c[SAMPLED.indexOf(id)]);
let inspects: Promise<Record<string, SpecimenInspect>> | undefined;
const inspectOf = (id: string) => () => (inspects ??= import('./data-viz.inspect').then((m) => m.DATA_VIZ_INSPECT, (e) => { inspects = undefined; throw e; })).then((m) => m[id]);

/* One header icon for the chapter. */
const ICON = tileIcon(<><path d="M4 19h16" /><path d="M7 16v-5M12 16V7M17 16v-8" /></>);

type Pt = [number, number];
const lpts = (vals: number[], W: number, H: number, pad: number, top: number): Pt[] => vals.map((v, i) => [
  pad + (W - pad * 2) * (vals.length === 1 ? 0.5 : i / (vals.length - 1)),
  pad + (H - pad * 2) * (1 - v / top),
]);
const lp = (p: Pt[]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
const ap = (p: Pt[], H: number, pad: number) => `M${p[0][0].toFixed(1)} ${H - pad} ${lp(p).slice(1)} L${p[p.length - 1][0].toFixed(1)} ${H - pad} Z`;

/* Story vs Clutter dataset: identical 12-week net new expansion ARR ($K) across 3 segments. */
const STORY_WEEKS = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12'];
const STORY_ENT = [24, 28, 26, 31, 35, 38, 44, 58, 72, 86, 98, 112];
const STORY_MID = [30, 32, 31, 34, 36, 35, 38, 41, 42, 45, 46, 48];
const STORY_SMB = [19, 20, 18, 21, 22, 21, 23, 24, 23, 25, 24, 26];
const ST_W = 360;
const ST_H = 156;
const ST_PAD = 10;
const ST_TOP = 120;
const ST_P_ENT = lpts(STORY_ENT, ST_W, ST_H, ST_PAD, ST_TOP);
const ST_P_MID = lpts(STORY_MID, ST_W, ST_H, ST_PAD, ST_TOP);
const ST_P_SMB = lpts(STORY_SMB, ST_W, ST_H, ST_PAD, ST_TOP);
const ST_LAUNCH_X = ST_P_ENT[7][0];
const ST_GRID_Y = [0, 30, 60, 90, 120].map((v) => ({
  label: `$${v}K`,
  y: ST_PAD + (ST_H - ST_PAD * 2) * (1 - v / ST_TOP),
}));

/* Executive chart datasets: Bullet, Waterfall, Slope, and Question -> Chart guide. */
const BULLET_ITEMS: ReadonlyArray<BulletItem> = [
  { label: 'Net retention', value: 114, target: 110, max: 130, ranges: [85, 105, 130], unit: '%', accent: true },
  { label: 'Activation', value: 82, target: 85, max: 100, ranges: [60, 80, 100], unit: '%' },
  { label: 'SLA uptime', value: 99.94, target: 99.9, max: 100, ranges: [99.5, 99.85, 100], format: (v) => `${v.toFixed(2)}%` },
  { label: 'Cycle time', value: 6.2, target: 7.0, max: 10, ranges: [5, 7.5, 10], format: (v) => `${v.toFixed(1)}d` },
];

const WATERFALL_STEPS: ReadonlyArray<WaterfallStep> = [
  { label: 'Q3 Base', value: 1420, kind: 'start', display: '$1.42M' },
  { label: 'New', value: 480, kind: 'delta', display: '+$480K' },
  { label: 'Expansion', value: 190, kind: 'delta', display: '+$190K' },
  { label: 'Churn', value: -140, kind: 'delta', display: '-$140K' },
  { label: 'Contraction', value: -110, kind: 'delta', display: '-$110K' },
  { label: 'Q4 Net', value: 1840, kind: 'total', display: '$1.84M' },
];

const SLOPE_SERIES: ReadonlyArray<SlopeSeries> = [
  { label: 'APAC', start: 54, end: 78, highlight: true, format: (v) => `${v}%` },
  { label: 'North America', start: 71, end: 74, format: (v) => `${v}%` },
  { label: 'EMEA', start: 64, end: 68, format: (v) => `${v}%` },
  { label: 'LATAM', start: 48, end: 52, format: (v) => `${v}%` },
];

const CHART_GUIDE: ReadonlyArray<{ question: string; chart: string; target: string }> = [
  { question: 'Change over time', chart: 'Annotated line', target: 'lines' },
  { question: 'Target vs actual', chart: 'Bullet', target: 'bullet' },
  { question: 'Variance bridge', chart: 'Waterfall', target: 'waterfall' },
  { question: 'Before vs after', chart: 'Slopegraph', target: 'slope' },
  { question: 'Ranking', chart: 'Horizontal bars', target: 'hbars' },
  { question: 'Drop-off', chart: 'Step funnel', target: 'funnel' },
  { question: 'Daily density', chart: 'Calendar', target: 'heat' },
];

/* Step funnel (1.8): the kit's own Funnel in a panel and in M and L widget tiles, in every state. */
const STEPS: FunnelStep[] = [
  { label: 'Page views', value: 2480 },
  { label: 'Form starts', value: 620 },
  { label: 'Form completes', value: 434 },
  { label: 'Result views', value: 410 },
  { label: 'Contact requests', value: 151 },
];
const STEPS_WITHHELD: FunnelStep[] = [
  { label: 'Page views', value: 214 },
  { label: 'Form starts', value: 61 },
  { label: 'Form completes', value: 22 },
  { label: 'Result views', value: 20 },
  { label: 'Contact requests', value: 3, display: '<5', suppressed: true },
];
type FunnelState = 'normal' | 'withheld' | 'single' | 'empty' | 'loading';
const FUNNEL_STEPS: Record<FunnelState, FunnelStep[]> = { normal: STEPS, withheld: STEPS_WITHHELD, single: [{ label: 'Page views', value: 312 }], empty: [], loading: [] };
const FUNNEL_STATES: [FunnelState, string][] = [['normal', 'Normal'], ['withheld', 'One withheld step'], ['single', 'Single step'], ['empty', 'Empty'], ['loading', 'Loading']];
const FUNNEL_ICON = (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 3h11L9.5 8v4.5l-3 1.5V8z" /></svg>
);
function FunnelPanel({ state }: { state: FunnelState }) {
  const busy = state === 'loading';
  return (
    <div className="glass" aria-busy={busy || undefined}>
      <div className="hd"><h3>Funnel steps</h3><div className="chiprow"><span className="metaline">4 weeks</span></div></div>
      <div className="bd"><Funnel steps={FUNNEL_STEPS[state]} share loading={busy} /></div>
    </div>
  );
}
function FunnelTile({ size, state }: { size: 'm' | 'l'; state: FunnelState }) {
  const busy = state === 'loading';
  return (
    <div className="wtile" data-size={size} role="group" aria-roledescription="widget" aria-label={`Funnel completion, ${size === 'm' ? 'medium' : 'large'}`} aria-busy={busy || undefined}>
      <div className="wtile-body">
        <div className="wtile-hd">{FUNNEL_ICON}<span>Funnel completion</span><span className="wtile-meta">4 weeks</span></div>
        <Funnel steps={FUNNEL_STEPS[state]} share={size === 'l'} loading={busy} empty={<p className="wtile-sub">No funnel events</p>} />
      </div>
    </div>
  );
}

const STORY_MODES = ['Story', 'Raw clutter'];

function StoryTransformSpecimen() {
  const [mode, setMode] = useState<'story' | 'clutter'>('story');
  const isStory = mode === 'story';

  return (
    <div className="dv-story-wrap" data-mode={mode}>
      <div className="viz-story-hd">
        <div className="dv-story-head">
          <h4 className="viz-story-title">
            {isStory ? 'Enterprise drove 74% of Q4 expansion after v3 launch' : 'Weekly revenue'}
          </h4>
          {isStory && (
            <p className="viz-takeaway">
              Weekly net new ARR ($K), W1 to W12 · muted context peers, direct end labels
            </p>
          )}
        </div>
        <Segmented
          role="tablist"
          options={STORY_MODES}
          value={isStory ? 'Story' : 'Raw clutter'}
          onChange={(v) => setMode(v === 'Story' ? 'story' : 'clutter')}
          aria-label="Story framing mode"
        />
      </div>

      <div className="dv-st-stage">
        {!isStory && (
          <div className="dv-st-yaxis" aria-hidden="true">
            <span>$120K</span>
            <span>$90K</span>
            <span>$60K</span>
            <span>$30K</span>
            <span>$0</span>
          </div>
        )}
        <div className="dv-st-plot-col">
          <div className="dv-st-plot">
            <svg
              viewBox={`0 0 ${ST_W} ${ST_H}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={isStory ? 'Enterprise expansion rose to $112K by W12 after the W8 v3 launch, leading Mid-market at $48K and SMB at $26K' : 'Weekly revenue across Enterprise, Mid-market, and SMB from W1 to W12'}
            >
              {isStory && (
                <defs>
                  <linearGradient id="st-hero-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="var(--data-3)" stopOpacity=".22" />
                    <stop offset="1" stopColor="var(--data-3)" stopOpacity="0" />
                  </linearGradient>
                </defs>
              )}
              {!isStory && (
                <g className="dv-st-grid" aria-hidden="true">
                  {ST_GRID_Y.map((g) => (
                    <line key={g.label} x1={ST_PAD} y1={g.y} x2={ST_W - ST_PAD} y2={g.y} />
                  ))}
                  {ST_P_ENT.map(([x], i) => (
                    <line key={STORY_WEEKS[i]} x1={x} y1={ST_PAD} x2={x} y2={ST_H - ST_PAD} />
                  ))}
                </g>
              )}
              {isStory && (
                <>
                  <line className="dv-st-base" x1={ST_PAD} y1={ST_H - ST_PAD} x2={ST_W - ST_PAD} y2={ST_H - ST_PAD} />
                  <line className="dv-st-event" x1={ST_LAUNCH_X} y1={ST_PAD} x2={ST_LAUNCH_X} y2={ST_H - ST_PAD} />
                  <path d={ap(ST_P_ENT, ST_H, ST_PAD)} fill="url(#st-hero-grad)" />
                </>
              )}
              <path d={lp(ST_P_SMB)} className={isStory ? 'dv-st-peer' : 'dv-st-clutter-3'} fill="none" />
              <path d={lp(ST_P_MID)} className={isStory ? 'dv-st-peer' : 'dv-st-clutter-2'} fill="none" />
              <path d={lp(ST_P_ENT)} className={isStory ? 'dv-st-hero' : 'dv-st-clutter-1'} fill="none" />
              {isStory ? (
                <>
                  <circle className="dv-st-peer-dot" cx={ST_P_SMB[ST_P_SMB.length - 1][0]} cy={ST_P_SMB[ST_P_SMB.length - 1][1]} r="2.5" />
                  <circle className="dv-st-peer-dot" cx={ST_P_MID[ST_P_MID.length - 1][0]} cy={ST_P_MID[ST_P_MID.length - 1][1]} r="2.5" />
                  <circle className="dv-st-hero-dot" cx={ST_P_ENT[7][0]} cy={ST_P_ENT[7][1]} r="3.5" />
                  <circle className="dv-st-hero-dot" cx={ST_P_ENT[ST_P_ENT.length - 1][0]} cy={ST_P_ENT[ST_P_ENT.length - 1][1]} r="4" />
                </>
              ) : (
                <>
                  {ST_P_ENT.map(([x, y], i) => <circle key={`e${i}`} className="dv-st-clutter-dot-1" cx={x} cy={y} r="3" />)}
                  {ST_P_MID.map(([x, y], i) => <circle key={`m${i}`} className="dv-st-clutter-dot-2" cx={x} cy={y} r="3" />)}
                  {ST_P_SMB.map(([x, y], i) => <circle key={`s${i}`} className="dv-st-clutter-dot-3" cx={x} cy={y} r="3" />)}
                </>
              )}
            </svg>
            {isStory && (
              <span className="viz-annotation dv-st-pin" style={{ insetInlineStart: `${(ST_LAUNCH_X / ST_W) * 100}%` }}>
                v3 launch · W8
              </span>
            )}
          </div>
          {isStory ? (
            <div className="xlabels dv-st-xlabels mt-2">
              <span>W1</span>
              <span className="dv-st-xmid" style={{ insetInlineStart: `${(ST_LAUNCH_X / ST_W) * 100}%` }}>W8</span>
              <span>W12</span>
            </div>
          ) : (
            <div className="dv-st-clutter-x mt-2">
              {STORY_WEEKS.map((w) => <span key={w}>{w}</span>)}
            </div>
          )}
        </div>
        {isStory && (
          <div className="dv-st-direct">
            <span className="viz-direct-lbl dv-st-end" data-accent="true" style={{ top: `${(ST_P_ENT[ST_P_ENT.length - 1][1] / ST_H) * 100}%` }}>
              Enterprise $112K
            </span>
            <span className="viz-direct-lbl dv-st-end" style={{ top: `${(ST_P_MID[ST_P_MID.length - 1][1] / ST_H) * 100}%` }}>
              Mid-market $48K
            </span>
            <span className="viz-direct-lbl dv-st-end" style={{ top: `${(ST_P_SMB[ST_P_SMB.length - 1][1] / ST_H) * 100}%` }}>
              SMB $26K
            </span>
          </div>
        )}
      </div>

      {!isStory && (
        <div className="dv-st-clutter-leg mt-3">
          <span><i className="dv-st-sw-1" /> Enterprise</span>
          <span><i className="dv-st-sw-2" /> Mid-market</span>
          <span><i className="dv-st-sw-3" /> SMB</span>
        </div>
      )}
    </div>
  );
}

export const script: ChapterScript = (root, signal, onCleanup) => {
  const on = <K extends keyof HTMLElementEventMap>(el: Element, type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
    el.addEventListener(type, fn as EventListener, { signal });
  const added: Element[] = [];
  onCleanup(() => added.forEach((el) => el.remove()));

  let gid = 0;
  root.querySelectorAll<SVGSVGElement>('[data-spark]').forEach((svg) => {
    const vals = svg.dataset.spark!.split(',').map(Number);
    const top = Math.max(...vals);
    const p = lpts(vals, 140, 40, 4, top);
    const id = `sg${gid++}`;
    svg.innerHTML = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--data-3)" stop-opacity=".26"/><stop offset="1" stop-color="var(--data-3)" stop-opacity="0"/></linearGradient></defs>
      <path d="${ap(p, 40, 4)}" fill="url(#${id})"/>
      <path d="${lp(p)}" fill="none" stroke="var(--data-3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${p[p.length - 1][0].toFixed(1)}" cy="${p[p.length - 1][1].toFixed(1)}" r="3" fill="var(--data-3)"/>`;
  });

  const plot = root.querySelector<HTMLElement>('#vseries');
  const plotSvg = plot?.querySelector('svg');
  const xlab = root.querySelector<HTMLElement>('#vxlab');
  const direct = root.querySelector<HTMLElement>('#vdirect');
  const peak = root.querySelector<HTMLElement>('#vpeak');
  if (plot && plotSvg && xlab) {
    const W = 320, PH = 150, PAD = 6;
    let state = 'a';
    let cur: { labels: string[]; s1: number[]; s2: number[]; p1: Pt[]; p2: Pt[] } | null = null;
    const renderPlot = () => {
      const d = plot.dataset;
      const labels = d[`labels${state.toUpperCase()}`]!.split(',');
      const s1 = d[`${state}1`]!.split(',').map(Number);
      const s2 = d[`${state}2`]!.split(',').map(Number);
      const [refV, refLabel] = d[state === 'a' ? 'refa' : 'refb']!.split('|');
      const top = Math.max(...s1, ...s2, +refV);
      const p1 = lpts(s1, W, PH, PAD, top);
      const p2 = lpts(s2, W, PH, PAD, top);
      const refY = PAD + (PH - PAD * 2) * (1 - +refV / top);
      cur = { labels, s1, s2, p1, p2 };
      const last1 = p1[p1.length - 1];
      const last2 = p2[p2.length - 1];
      plotSvg.setAttribute('viewBox', `0 0 ${W} ${PH}`);
      plotSvg.innerHTML = `<defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--data-3)" stop-opacity=".22"/><stop offset="1" stop-color="var(--data-3)" stop-opacity="0"/></linearGradient></defs>
      <line class="refline" x1="${PAD}" y1="${refY.toFixed(1)}" x2="${W - PAD}" y2="${refY.toFixed(1)}"/>
      <path d="${ap(p1, PH, PAD)}" fill="url(#vg)"/>
      <path d="${lp(p1)}" fill="none" stroke="var(--data-3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${lp(p2)}" fill="none" stroke="var(--data-alt)" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${last1[0].toFixed(1)}" cy="${last1[1].toFixed(1)}" r="3.5" fill="var(--data-3)"/>
      <circle cx="${last2[0].toFixed(1)}" cy="${last2[1].toFixed(1)}" r="3" fill="var(--data-alt)"/>
      <g id="vcross" hidden></g>`;
      let tag = plot.querySelector<HTMLElement>('.reftag');
      if (!tag) { tag = document.createElement('span'); tag.className = 'reftag'; plot.append(tag); added.push(tag); }
      tag.textContent = refLabel;
      tag.style.top = `${(refY / PH) * 100}%`;
      xlab.innerHTML = `<span>${labels[0]}</span><span>${labels[labels.length - 1]}</span>`;
      if (direct) {
        const names = plot.dataset.names!.split(',');
        direct.innerHTML = `<span class="viz-direct-lbl dv-lines-end" data-accent="true" style="top:${((last1[1] / PH) * 100).toFixed(1)}%">${names[0]} ${s1[s1.length - 1]}</span>`
          + `<span class="viz-direct-lbl dv-lines-end" data-alt="true" style="top:${((last2[1] / PH) * 100).toFixed(1)}%">${names[1]} ${s2[s2.length - 1]}</span>`;
      }
      if (peak) {
        peak.textContent = `Peak ${labels[labels.length - 1]}`;
      }
      plot.querySelector('.viztip')?.remove();
    };
    on(plotSvg as unknown as HTMLElement, 'pointermove', (e) => {
      if (!cur) return;
      const box = plotSvg.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * W;
      const i = Math.max(0, Math.min(cur.labels.length - 1, Math.round(((x - PAD) / (W - PAD * 2)) * (cur.labels.length - 1))));
      const cross = plotSvg.querySelector<SVGGElement>('#vcross')!;
      cross.removeAttribute('hidden');
      cross.innerHTML = `<line x1="${cur.p1[i][0]}" y1="${PAD}" x2="${cur.p1[i][0]}" y2="${PH - PAD}" stroke="var(--text-3)" stroke-width="1" opacity=".5"/>
      <circle cx="${cur.p1[i][0]}" cy="${cur.p1[i][1]}" r="4" fill="var(--data-3)" stroke="var(--surface)" stroke-width="2"/>
      <circle cx="${cur.p2[i][0]}" cy="${cur.p2[i][1]}" r="4" fill="var(--data-alt)" stroke="var(--surface)" stroke-width="2"/>`;
      let tip = plot.querySelector('.viztip');
      if (!tip) { tip = document.createElement('div'); tip.className = 'viztip'; plot.append(tip); added.push(tip); }
      const names = plot.dataset.names!.split(',');
      tip.innerHTML = `<b>${cur.labels[i]}</b><span>${names[0]} ${cur.s1[i]}</span><span>${names[1]} ${cur.s2[i]}</span>`;
    });
    on(plotSvg as unknown as HTMLElement, 'pointerleave', () => {
      plotSvg.querySelector('#vcross')?.setAttribute('hidden', '');
      plot.querySelector('.viztip')?.remove();
    });
    const rangeWrap = root.querySelector<HTMLElement>('#vrange');
    const range = [...root.querySelectorAll<HTMLButtonElement>('#vrange button')];
    const selectRange = (idx: number, moveFocus = false) => {
      const clamped = (idx + range.length) % range.length;
      range.forEach((x, j) => {
        const active = j === clamped;
        x.setAttribute('aria-selected', String(active));
        x.tabIndex = active ? 0 : -1;
      });
      state = clamped === 0 ? 'a' : 'b';
      renderPlot();
      if (moveFocus) range[clamped]?.focus();
    };
    range.forEach((b, i) => on(b, 'click', () => selectRange(i)));
    if (rangeWrap) {
      on(rangeWrap, 'keydown', (e) => {
        const rtl = isRtl(rangeWrap);
        const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
        const back = rtl ? 'ArrowRight' : 'ArrowLeft';
        const curIdx = Math.max(0, range.findIndex((b) => b.getAttribute('aria-selected') === 'true'));
        let next = -1;
        if (e.key === fwd) next = curIdx + 1;
        else if (e.key === back) next = curIdx - 1;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = range.length - 1;
        if (next < 0) return;
        e.preventDefault();
        selectRange(next, true);
      });
    }
    renderPlot();
  }
};

export function Page() {
  const jumpTo = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    focusTarget(el);
    if (window.location.hash !== `#${id}`) window.history.replaceState(null, '', `#${id}`);
  };

  return (
    <NativeChapter slug="data-viz" script={script}>
      <section className="hero">
        <h1>Data viz</h1>
      </section>

      <section className="ch dv-section" id="dv-framing">
        <h2>Story framing<span className="sr-only"> · </span><span className="badge neutral dv-sec-count">4</span></h2>
        <SpecimenGrid>
          <SpecimenTile id="story-transform" name="Story vs clutter" level={3} icon={ICON} size="xl" meta="2 modes" code={sample('story-transform')} inspect={inspectOf('story-transform')} cli="npx verseva add viz" brief focus={true}>
            <div className="demo">
              <div className="specimen">
                <StoryTransformSpecimen />
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="stat" name="Stat tiles" level={3} icon={ICON} size="xl" meta="3 stats" code={sample('stat')} inspect={inspectOf('stat')} cli="npx verseva add stat viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="statrow">
                  <div className="stat">
                    <div className="dv-stat-top">
                      <span className="badge neutral">Desk · Live</span>
                      <span className="dv-stat-ref">Target 40%</span>
                    </div>
                    <div className="num">45<i>%</i></div>
                    <div className="lbl">Win rate · 14 of 31 decided</div>
                    <div className="delta">
                      <span className="trend good">↑ 5 pts</span>
                    </div>
                    <div className="microbar">
                      <i style={{ width: '45%' }}></i>
                    </div>
                  </div>
                  <div className="stat">
                    <div className="dv-stat-top">
                      <span className="badge neutral">APM · 7d</span>
                      <span className="dv-stat-ref">SLO 10 ms</span>
                    </div>
                    <div className="num">4.4<i>ms</i></div>
                    <div className="lbl">p95 after the sweep</div>
                    <div className="delta">
                      <span className="trend good">↓ 1,709 ms</span>
                    </div>
                  </div>
                  <div className="stat">
                    <div className="dv-stat-top">
                      <span className="badge neutral">Wearable</span>
                      <span className="dv-stat-ref">Goal 24:00</span>
                    </div>
                    <div className="num">23:18</div>
                    <div className="lbl">5K best · set yesterday</div>
                    <div className="delta">
                      <span className="trend good">↓ 52 s</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="spark" name="Sparklines" level={3} icon={ICON} size="m" meta="2 cards" code={sample('spark')} inspect={inspectOf('spark')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="vcard">
                  <div className="vh">
                    <b>Quotes priced</b>
                    <span className="src">DESK · LIVE</span>
                  </div>
                  <div className="vh mt-2">
                    <span className="bignum">{'112 '}<small>/ wk</small></span>
                    <span className="trend good">↑ 8</span>
                  </div>
                  <span className="spark mt-2" style={{ display: 'block' }}>
                    <svg viewBox="0 0 140 40" preserveAspectRatio="none" aria-hidden="true" data-spark="62,70,66,74,82,78,88,95,90,98,104,112"></svg>
                  </span>
                </div>
                <div className="vcard">
                  <div className="vh">
                    <b>Verify kill rate</b>
                    <span className="src">GATES · 30 D</span>
                  </div>
                  <div className="vh mt-2">
                    <span className="bignum">6<small>%</small></span>
                    <span className="trend bad">↑ 2%</span>
                  </div>
                  <span className="spark mt-2" style={{ display: 'block' }}>
                    <svg viewBox="0 0 140 40" preserveAspectRatio="none" aria-hidden="true" data-spark="2,3,2,4,3,5,4,4,6,5,6,6"></svg>
                  </span>
                </div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="bars" name="Spotlight bars" level={3} icon={ICON} size="m" meta="5 bars" code={sample('bars')} inspect={inspectOf('bars')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="goal">
                  <div className="goalplot">
                    <div className="goalline" style={{ top: '28%' }}></div>
                  </div>
                  <div className="goaltag">
                    <span className="reftag" style={{ top: '28%' }}>GOAL 130</span>
                  </div>
                  <div className="bars" style={{ height: '130px' }}>
                    <div className="bar">
                      <span className="vlab">96</span>
                      <div className="fill" style={{ height: '53%' }} data-l="2"></div>
                      <span className="mlab">Mon</span>
                    </div>
                    <div className="bar">
                      <span className="vlab">118</span>
                      <div className="fill" style={{ height: '65%' }} data-l="2"></div>
                      <span className="mlab">Tue</span>
                    </div>
                    <div className="bar">
                      <span className="vlab">74</span>
                      <div className="fill" style={{ height: '41%' }} data-l="1"></div>
                      <span className="mlab">Wed</span>
                    </div>
                    <div className="bar">
                      <span className="vlab">128</span>
                      <div className="fill" style={{ height: '71%' }} data-l="2"></div>
                      <span className="mlab">Thu</span>
                    </div>
                    <div className="bar">
                      <span className="vlab">142</span>
                      <div className="fill" style={{ height: '79%' }} data-l="3"></div>
                      <span className="mlab">Fri</span>
                    </div>
                  </div>
                </div>
                <div className="takeaway">Friday cleared the goal; Wednesday's dip was the machine-12 changeover.</div>
              </div>
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      <section className="ch dv-section" id="dv-charts">
        <h2>Executive charts<span className="sr-only"> · </span><span className="badge neutral dv-sec-count">10</span></h2>
        <SpecimenGrid>
          <SpecimenTile id="lines" name="Annotated line + area" level={3} icon={ICON} size="xl" meta="2 series" code={sample('lines')} inspect={inspectOf('lines')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="viz-story-hd">
                  <div>
                    <h4 className="viz-story-title">Won quotes narrowed the gap after rate card v18</h4>
                    <p className="viz-takeaway">Direct right-edge series labels with live hover crosshair</p>
                  </div>
                  <div className="dv-lines-ctl">
                    <span className="viz-annotation" id="vpeak">Peak W12</span>
                    <div className="seg" id="vrange" role="tablist" aria-label="Range">
                      <button type="button" role="tab" aria-selected="true" tabIndex={0}>12 weeks</button>
                      <button type="button" role="tab" aria-selected="false" tabIndex={-1}>30 days</button>
                    </div>
                  </div>
                </div>
                <div className="dv-lines-stage">
                  <div className="dv-lines-plot-col">
                    <div className="vizplot" id="vseries" style={{ height: '150px' }} data-labels-a="W1,W2,W3,W4,W5,W6,W7,W8,W9,W10,W11,W12" data-a1="62,70,66,74,82,78,88,95,90,98,104,112" data-a2="41,44,40,52,58,55,61,72,66,74,79,84" data-refa="76|Avg 76" data-labels-b="D1,D5,D10,D15,D20,D25,D30" data-b1="88,95,90,98,104,112,118" data-b2="61,72,66,74,79,84,90" data-refb="94|Avg 94" data-names="Priced,Won">
                      <svg preserveAspectRatio="none" role="img" aria-label="Priced vs won"></svg>
                    </div>
                    <div className="xlabels mt-2" id="vxlab"></div>
                  </div>
                  <div className="dv-lines-direct" id="vdirect" aria-hidden="true"></div>
                </div>
                <div className="vizlegend mt-2">
                  <span><i></i>{' Priced'}</span>
                  <span><i className="alt"></i>{' Won'}</span>
                </div>
                <div className="takeaway">Won tracks priced with a one-week lag; the gap narrowed after rate card v18.</div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="bullet" name="Bullet · target vs actual" level={3} icon={ICON} size="m" meta="4 KPIs" code={sample('bullet')} inspect={inspectOf('bullet')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="viz-story-hd">
                  <div>
                    <h4 className="viz-story-title">Three of four Q4 operational targets cleared</h4>
                    <p className="viz-takeaway">Actual bar against target tick and qualitative range bands</p>
                  </div>
                  <span className="viz-callout">3 / 4 on target</span>
                </div>
                <BulletChart label="Q4 operational KPIs against target" items={BULLET_ITEMS} />
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="waterfall" name="Waterfall · variance bridge" level={3} icon={ICON} size="m" meta="6 steps" code={sample('waterfall')} inspect={inspectOf('waterfall')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="viz-story-hd">
                  <div>
                    <h4 className="viz-story-title">Net ARR added +$420K as new logos outpaced churn</h4>
                    <p className="viz-takeaway">Quarterly ARR bridge from Q3 Base to Q4 Net</p>
                  </div>
                  <span className="viz-callout">+$420K net</span>
                </div>
                <WaterfallChart label="Quarterly ARR variance bridge" steps={WATERFALL_STEPS} />
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="slope" name="Slopegraph · before vs after" level={3} icon={ICON} size="m" meta="4 regions" code={sample('slope')} inspect={inspectOf('slope')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="viz-story-hd">
                  <div>
                    <h4 className="viz-story-title">APAC jumped +24 pts to lead cohort activation</h4>
                    <p className="viz-takeaway">Direct left/right endpoints · breakout mover highlighted</p>
                  </div>
                  <span className="viz-callout">+24 pts APAC</span>
                </div>
                <SlopeChart label="Q1 to Q4 regional cohort activation" startLabel="Q1" endLabel="Q4" series={SLOPE_SERIES} />
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="hbars" name="Horizontal ranked bars" level={3} icon={ICON} size="m" meta="4 bars" code={sample('hbars')} inspect={inspectOf('hbars')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="hbars">
                  <div className="hbar">
                    <span className="hlabel">Bottling</span>
                    <span className="htrack">
                      <i style={{ width: '100%' }}></i>
                    </span>
                    <span className="hcount">48</span>
                  </div>
                  <div className="hbar">
                    <span className="hlabel">Labeling</span>
                    <span className="htrack">
                      <i style={{ width: '65%' }}></i>
                    </span>
                    <span className="hcount">31</span>
                  </div>
                  <div className="hbar">
                    <span className="hlabel">Kitting</span>
                    <span className="htrack">
                      <i style={{ width: '38%' }}></i>
                    </span>
                    <span className="hcount">18</span>
                  </div>
                  <div className="hbar">
                    <span className="hlabel">Sourcing</span>
                    <span className="htrack">
                      <i style={{ width: '23%' }}></i>
                    </span>
                    <span className="hcount">11</span>
                  </div>
                </div>
                <div className="takeaway">Bottling carries the quarter; kitting demand doubled since v18.</div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="stacked" name="Stacked segments" level={3} icon={ICON} size="m" meta="3 weeks" code={sample('stacked')} inspect={inspectOf('stacked')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="stackrow">
                  <div>
                    <span className="xlabels" style={{ justifyContent: 'center' }}>31</span>
                    <div className="stackcol">
                      <i className="s1" style={{ flex: '14' }}>14</i>
                      <i className="s2" style={{ flex: '9' }}>9</i>
                      <i className="s3" style={{ flex: '8' }}>8</i>
                    </div>
                    <span className="mlab">W1</span>
                  </div>
                  <div>
                    <span className="xlabels" style={{ justifyContent: 'center' }}>38</span>
                    <div className="stackcol">
                      <i className="s1" style={{ flex: '15' }}>15</i>
                      <i className="s2" style={{ flex: '12' }}>12</i>
                      <i className="s3" style={{ flex: '11' }}>11</i>
                    </div>
                    <span className="mlab">W2</span>
                  </div>
                  <div>
                    <span className="xlabels" style={{ justifyContent: 'center' }}>47</span>
                    <div className="stackcol">
                      <i className="s1" style={{ flex: '16' }}>16</i>
                      <i className="s2" style={{ flex: '14' }}>14</i>
                      <i className="s3" style={{ flex: '17' }}>17</i>
                    </div>
                    <span className="mlab">W3</span>
                  </div>
                  <div className="vizlegend vlegcol">
                    <span><i></i>{' Drafted'}</span>
                    <span><i className="alt"></i>{' Priced'}</span>
                    <span><i className="s3"></i>{' Won'}</span>
                  </div>
                </div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="heat" name="Intensity + calendar" level={3} icon={ICON} size="m" meta="2 views" code={sample('heat')} inspect={inspectOf('heat')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div>
                  <span className="speclabel">12-week strip</span>
                  {' '}
                  <span className="actstrip" style={{ gridAutoColumns: '14px' }}>
                    <i data-l="1"></i>
                    <i data-l="2"></i>
                    <i></i>
                    <i data-l="1"></i>
                    <i data-l="3"></i>
                    <i data-l="2"></i>
                    <i data-l="1"></i>
                    <i data-l="2"></i>
                    <i data-l="3"></i>
                    <i data-l="2"></i>
                    <i data-l="3"></i>
                    <i data-l="3" className="today"></i>
                  </span>
                </div>
                <div>
                  <span className="speclabel">month · Less → More</span>
                  <div className="actcal" style={{ width: '196px' }}>
                    <i></i>
                    <i data-l="1"></i>
                    <i data-l="1"></i>
                    <i data-l="2"></i>
                    <i></i>
                    <i data-l="3"></i>
                    <i data-l="2"></i>
                    {' '}
                    <i data-l="1"></i>
                    <i data-l="2"></i>
                    <i></i>
                    <i data-l="2"></i>
                    <i data-l="3"></i>
                    <i data-l="1"></i>
                    <i></i>
                    {' '}
                    <i data-l="2"></i>
                    <i data-l="3"></i>
                    <i data-l="2"></i>
                    <i data-l="1"></i>
                    <i data-l="3"></i>
                    <i data-l="2"></i>
                    <i data-l="3"></i>
                    {' '}
                    <i data-l="1"></i>
                    <i></i>
                    <i data-l="2"></i>
                    <i data-l="3" className="today"></i>
                    <i></i>
                    <i></i>
                    <i></i>
                  </div>
                  <div className="vizlegend mt-2">
                    <span><i data-l="0"></i></span>
                    <span><i data-l="1"></i></span>
                    <span><i data-l="2"></i></span>
                    <span><i></i></span>
                  </div>
                </div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="rings" name="Rings" level={3} icon={ICON} size="m" meta="3 rings" code={sample('rings')} inspect={inspectOf('rings')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <span className="ring" role="img" aria-label="Readiness 72 of 100">
                  <span className="rdial">
                    <svg width="74" height="74" viewBox="0 0 74 74">
                      <circle className="ringtrack" cx="37" cy="37" r="30"></circle>
                      <circle className="ringfill" cx="37" cy="37" r="30" strokeDasharray="188.5" strokeDashoffset="52.8"></circle>
                    </svg>
                    <span className="rv"><b>72</b></span>
                  </span>
                  {' '}
                  <small className="rlbl">READY</small>
                </span>
                {' '}
                <span className="ring" role="img" aria-label="1,059 kilocalories left, 45 percent consumed">
                  <span className="rdial">
                    <svg width="92" height="92" viewBox="0 0 92 92">
                      <circle className="ringtrack" cx="46" cy="46" r="39"></circle>
                      <circle className="ringfill" cx="46" cy="46" r="39" strokeDasharray="245.0" strokeDashoffset="134.8"></circle>
                    </svg>
                    <span className="rv"><b>1,059</b></span>
                  </span>
                  {' '}
                  <small className="rlbl">KCAL LEFT</small>
                </span>
                {' '}
                <span className="ring" role="img" aria-label="Provenance 88 percent complete">
                  <span className="rdial">
                    <svg width="74" height="74" viewBox="0 0 74 74">
                      <circle className="ringtrack" cx="37" cy="37" r="30"></circle>
                      <circle className="ringfill" cx="37" cy="37" r="30" strokeDasharray="188.5" strokeDashoffset="22.6"></circle>
                    </svg>
                    <span className="rv"><b>88%</b></span>
                  </span>
                  {' '}
                  <small className="rlbl">SOURCED</small>
                </span>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="gates" name="State strips" level={3} icon={ICON} size="m" meta="2 rows" code={sample('gates')} inspect={inspectOf('gates')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="lrows">
                  <div className="lrow">
                    <span className="tx">
                      <b>Q-2081 · Northline</b>
                      <span className="metaline">gate 6 of 9 · verifying</span>
                    </span>
                    <span className="markstrip" role="img" title="6 of 9 cleared, now verifying" aria-label="6 of 9 gates cleared, current stage verifying">
                      <i className="cleared"></i>
                      <i className="cleared"></i>
                      <i className="cleared"></i>
                      <i className="cleared"></i>
                      <i className="cleared"></i>
                      <i className="cleared"></i>
                      <i className="current"></i>
                      <i></i>
                      <i></i>
                    </span>
                  </div>
                  <div className="lrow">
                    <span className="tx">
                      <b>Q-2080 · Harbor</b>
                      <span className="metaline">gate 3 of 9 · sourcing blocked</span>
                    </span>
                    <span className="markstrip" role="img" title="2 cleared, attention on sourcing" aria-label="2 of 9 gates cleared, attention on sourcing">
                      <i className="cleared"></i>
                      <i className="cleared"></i>
                      <i className="attention"></i>
                      <i></i>
                      <i></i>
                      <i></i>
                      <i></i>
                      <i></i>
                      <i></i>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="funnel" name="Step funnel" level={3} icon={ICON} size="xl" meta="5 states" code={sample('funnel')} inspect={inspectOf('funnel')} cli="npx verseva add funnel" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="fpanels">
                  {FUNNEL_STATES.map(([k, l]) => (
                    <div key={k}>
                      <span className="speclabel">{l}</span>
                      <FunnelPanel state={k} />
                      {k === 'normal' && <div className="takeaway">Three in four page views never start the form.</div>}
                    </div>
                  ))}
                </div>
                <div className="wgrid mt-5">
                  <FunnelTile size="m" state="normal" />
                  <FunnelTile size="m" state="withheld" />
                  <FunnelTile size="l" state="normal" />
                  <FunnelTile size="l" state="withheld" />
                  <FunnelTile size="m" state="single" />
                  <FunnelTile size="m" state="empty" />
                  <FunnelTile size="m" state="loading" />
                </div>
              </div>
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      <section className="ch dv-section" id="dv-honesty">
        <h2>Honesty &amp; provenance<span className="sr-only"> · </span><span className="badge neutral dv-sec-count">4</span></h2>
        <SpecimenGrid>
          <SpecimenTile id="meaning" name="Meaning + provenance" level={3} icon={ICON} size="xl" meta="3 rows" code={sample('meaning')} inspect={inspectOf('meaning')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="lrows">
                  <div className="lrow">
                    <span className="tx">
                      <b>5K time</b>
                      <span className="metaline">was 24:10</span>
                    </span>
                    <span className="trend good">↓ 52 s</span>
                  </div>
                  <div className="lrow">
                    <span className="tx">
                      <b>Bench press</b>
                      <span className="metaline">was 80 kg</span>
                    </span>
                    <span className="trend good">↑ 4 kg</span>
                  </div>
                  <div className="lrow">
                    <span className="tx">
                      <b>Verify kill rate</b>
                      <span className="metaline">was 4%</span>
                    </span>
                    <span className="trend bad">↑ 2%</span>
                  </div>
                </div>
                <div className="chips tight">
                  <span className="srcdot"><i className="mom"></i>{' Desk'}</span>
                  <span className="srcdot"><i></i>{' CSV import'}</span>
                  <span className="srcdot"><i className="neu"></i>{' Wearable'}</span>
                </div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="suppressed" name="Suppressed values" level={3} icon={ICON} size="m" meta="2 withheld" code={sample('suppressed')} inspect={inspectOf('suppressed')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <Bars
                  label="Visits by day"
                  height={110}
                  data={[
                    { label: 'Mon', value: 42 },
                    { label: 'Tue', value: 3, display: '<5', suppressed: true },
                    { label: 'Wed', value: 0 },
                    { label: 'Thu', value: 57 },
                  ]}
                />
                <HBars
                  className="mt-4"
                  label="Visits by clinic"
                  data={[
                    { label: 'Clinic A', value: 48 },
                    { label: 'Clinic B', value: 31, alt: true },
                    { label: 'Clinic C', value: 2, display: '<5', suppressed: true },
                    { label: 'Clinic D', value: 0 },
                  ]}
                />
                <div className="takeaway">Thursday peaks at 57; Tuesday and Clinic C are under 5.</div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="gaps" name="Gaps" level={3} icon={ICON} size="m" meta="4 gaps" code={sample('gaps')} inspect={inspectOf('gaps')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <LineChart
                  label="Visits and booked by week"
                  height={130}
                  labels={['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8']}
                  series={[
                    { name: 'Visits', values: [62, 70, 66, null, null, 78, 88, 95] },
                    { name: 'Booked', values: [41, 44, 40, 52, 58, null, 61, null] },
                  ]}
                />
                <div className="mt-4">
                  <span className="speclabel">Sparkline</span>
                  <Sparkline label="Visits by week" values={[12, 14, 13, null, null, 17, 19, 22]} />
                </div>
                <div className="takeaway">Visits withheld for W4 and W5; Booked withheld for W6 and W8.</div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="fold" name="Other and window" level={3} icon={ICON} size="xl" meta="3 capped" code={sample('fold')} inspect={inspectOf('fold')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <HBars
                  label="Visits by source"
                  cap={4}
                  data={[
                    { label: 'Search', value: 48 },
                    { label: 'Direct', value: 31 },
                    { label: 'Email', value: 22 },
                    { label: 'Social', value: 14 },
                    { label: 'Referral', value: 6 },
                    { label: 'Partner', value: 3 },
                  ]}
                />
                <Bars
                  label="Visits by clinic"
                  height={110}
                  cap={4}
                  data={[
                    { label: 'A', value: 42 },
                    { label: 'B', value: 57 },
                    { label: 'C', value: 30 },
                    { label: 'D', value: 18 },
                    { label: 'E', value: 2, display: '<5', suppressed: true },
                    { label: 'F', value: 6 },
                  ]}
                />
                <LineChart
                  label="Visits by week"
                  height={110}
                  cap={8}
                  labels={['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13']}
                  series={[{ name: 'Visits', values: [40, 44, 41, 50, 62, 70, 66, 71, 78, 74, 88, 91, 95] }]}
                />
                <div className="takeaway">Other by source is 9 visits; Other by clinic is under 5.</div>
              </div>
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      <section className="ch dv-section" id="dv-selection">
        <h2>Chart selection<span className="sr-only"> · </span><span className="badge neutral dv-sec-count">1</span></h2>
        <SpecimenGrid>
          <SpecimenTile id="chart-guide" name="Question → chart" level={3} icon={ICON} size="xl" meta="7 charts" code={sample('chart-guide')} inspect={inspectOf('chart-guide')} cli="npx verseva add viz" brief focus={false}>
            <div className="demo">
              <div className="specimen">
                <div className="viz-guide" role="navigation" aria-label="Jump from analytical question to chart specimen">
                  {CHART_GUIDE.map((row) => (
                    <a
                      key={row.target}
                      className="viz-guide-row"
                      href={`#${row.target}`}
                      onClick={jumpTo(row.target)}
                    >
                      <span>{row.question}</span>
                      <span className="badge neutral">{row.chart}</span>
                    </a>
                  ))}
                </div>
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
