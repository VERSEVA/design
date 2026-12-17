// Web UI: tokens, scale, surface geometry, and four live contract specimens.
import { useState } from 'react';
import { NativeChapter } from '../NativeChapter';
import { SpecimenGrid, SpecimenTile, tileIcon, type SpecimenInspect } from '../../tiles/SpecimenTile';
import { Segmented } from '../../../../react/segmented';
import './web-ui.css';

/* One header icon per category. */
const ICON = {
  table: tileIcon(<><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 10h16M10 10v9" /></>),
  control: tileIcon(<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>),
};

const CONTRACT_CODE = {
  buttons: `<button class="btn btn-primary" type="button">Primary</button>
<button class="btn btn-secondary" type="button">Secondary</button>
<button class="btn btn-ghost" type="button">Ghost</button>
<button class="btn btn-destructive" type="button">Delete</button>
<button class="btn btn-primary" type="button" disabled>Disabled</button>`,
  status: `<span class="badge ok">Deployed</span>
<span class="badge warn">2 pending</span>
<span class="badge err">1 failing</span>
<span class="badge neutral">Draft</span>`,
  cardStat: `<div class="card">
  <div class="hd"><h4>Quote 2081</h4></div>
  <div class="bd">Provenance complete. Ready for review.</div>
  <div class="ft">
    <button class="btn btn-secondary sm" type="button">Open</button>
    <button class="btn btn-primary sm" type="button">Approve</button>
  </div>
</div>
<div class="stat">
  <div class="num">4.4<i>ms</i></div>
  <div class="lbl">p95 after the sweep</div>
</div>`,
  segmentedField: `<div class="seg" role="tablist" aria-label="Reporting window">
  <button type="button" role="tab" aria-selected="true">Week</button>
  <button type="button" role="tab" aria-selected="false">Month</button>
  <button type="button" role="tab" aria-selected="false">Quarter</button>
</div>
<div class="field">
  <label for="spec-name">Client name</label>
  <input id="spec-name" placeholder="Acme Bottling" />
  <div class="help">As it appears on the quote.</div>
</div>`,
} as const;

const CONTRACT_INSPECT: Record<keyof typeof CONTRACT_CODE, SpecimenInspect> = {
  buttons: {
    css: `.btn { min-height: var(--control-h); border-radius: var(--r-btn); }\n.btn-primary { background: var(--accent-fill, var(--accent)); color: var(--accent-ink); }`,
    react: `import { Button } from '@verseva/design/react/button';\n\n<Button variant="primary">Primary</Button>\n<Button variant="secondary">Secondary</Button>\n<Button variant="ghost">Ghost</Button>\n<Button variant="destructive">Delete</Button>\n<Button variant="primary" disabled>Disabled</Button>`,
    keys: [['Enter / Space', 'Activate control'], ['Tab', 'Move focus across buttons']],
    aria: ['native <button type="button">', 'disabled removes from tab order', 'visible :focus-visible ring on --focus'],
    states: ['primary', 'secondary', 'ghost', 'destructive', 'disabled', 'hover', 'active'],
    cli: 'npx verseva add button',
    aiSpec: `part: button\ninstall: npx verseva add button\nclasses: .btn .btn-primary .btn-secondary .btn-ghost .btn-destructive\ntokens: --control-h --r-btn --accent-fill --accent-ink --sec-border --danger --focus\nrule: one primary button per view; equal-sized pairs, fill carries hierarchy`,
  },
  status: {
    css: `.badge { display: inline-flex; align-items: center; border-radius: var(--r-pill); font-variant-numeric: tabular-nums; }`,
    react: `import { Badge } from '@verseva/design/react/badge';\n\n<Badge tone="ok">Deployed</Badge>\n<Badge tone="warn">2 pending</Badge>\n<Badge tone="err">1 failing</Badge>\n<Badge tone="neutral">Draft</Badge>`,
    keys: [],
    aria: ['word + semantic tint, never color alone', '4.5:1 text contrast on tint'],
    states: ['ok', 'warn', 'err', 'neutral'],
    cli: 'npx verseva add badge',
    aiSpec: `part: badge\ninstall: npx verseva add badge\nclasses: .badge .ok .warn .err .neutral\ntokens: --success --success-bg --warn --warn-bg --danger --danger-bg --r-pill\nrule: always pair status tint with an explicit word`,
  },
  cardStat: {
    css: `.card { background: var(--surface); border: 1px solid var(--hairline); border-radius: var(--r-md); }\n.card .ft > :first-child:not(:last-child) { margin-inline-end: auto; }`,
    react: `import { Card } from '@verseva/design/react/card';\nimport { Stat } from '@verseva/design/react/stat';\nimport { Button } from '@verseva/design/react/button';\n\n<Card\n  title="Quote 2081"\n  footerStart={<Button variant="secondary" size="sm">Open</Button>}\n  footer={<Button variant="primary" size="sm">Approve</Button>}\n>\n  Provenance complete. Ready for review.\n</Card>\n<Stat value="4.4" unit="ms" label="p95 after the sweep" />`,
    keys: [['Tab', 'Move between footer actions']],
    aria: ['split-end footer: secondary inline-start, primary inline-end', 'tabular-nums on .stat .num'],
    states: ['default', 'split-end-footer', 'compact'],
    cli: 'npx verseva add card stat',
    aiSpec: `part: card + stat\ninstall: npx verseva add card stat\nclasses: .card .hd .bd .ft .stat .num .lbl .btn .btn-secondary .btn-primary .sm\ntokens: --surface --hairline --r-md --font-display --text-1 --text-2`,
  },
  segmentedField: {
    css: `.seg { display: inline-flex; background: var(--surface-sunken); border-radius: var(--r-pill); }\n.field input { min-height: var(--control-h); border-radius: var(--r-sm); }`,
    react: `import { Segmented } from '@verseva/design/react/segmented';\nimport { Field } from '@verseva/design/react/field';\n\n<Segmented options={['Week', 'Month', 'Quarter']} value={period} onChange={setPeriod} aria-label="Reporting window" />\n<Field label="Client name" placeholder="Acme Bottling" help="As it appears on the quote." />`,
    keys: [['ArrowLeft / ArrowRight', 'Move active segment'], ['Home / End', 'First / last segment'], ['Tab', 'Move to text input']],
    aria: ['role="tablist" + aria-selected on segments', 'explicit <label htmlFor> bound to input', 'aria-describedby links .help'],
    states: ['selected', 'unselected', 'focus-visible', 'error', 'disabled'],
    cli: 'npx verseva add segmented field',
    aiSpec: `part: segmented + field\ninstall: npx verseva add segmented field\nclasses: .seg .seg-indicator .field .help\ntokens: --surface-sunken --surface --hairline --r-pill --r-sm --control-h --focus`,
  },
};

const PERIODS: string[] = ['Week', 'Month', 'Quarter'];

export function Page() {
  const [period, setPeriod] = useState('Week');

  return (
    <NativeChapter slug="web-ui">
      <section className="hero">
        <h1>Web UI</h1>
      </section>
      <section className="ch wu-section" id="wu-system" data-icon="wu-system">
        <header className="cwb-sec-hd">
          <h2>System scales<span className="sr-only"> · </span><span className="badge neutral">3</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          <SpecimenTile id="the-ladders" name="The ladders" level={3} icon={ICON.table} size="xl" meta="5 roles">
          <div className="tscroll">
            <table
              // recipe-ok: native.css chapter reference table (.ttable)
              className="ttable"
            >
              <thead>
                <tr>
                  <th>Role</th>
                  <th></th>
                  <th>Job</th>
                  <th>Floor</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>--bg</code> / <code>--surface</code> / <code>--surface-2</code></td>
                  <td>
                    <span className="swatch sw-bg"></span>
                    {' '}
                    <span className="swatch sw-surface"></span>
                    {' '}
                    <span className="swatch sw-surface2"></span>
                  </td>
                  <td>Canvas and card grounds</td>
                  <td>ground</td>
                </tr>
                <tr>
                  <td><code>--text-1</code> / <code>-2</code> / <code>-3</code></td>
                  <td>
                    <span className="swatch sw-t1"></span>
                    {' '}
                    <span className="swatch sw-t2"></span>
                    {' '}
                    <span className="swatch sw-t3"></span>
                  </td>
                  <td>Primary, secondary, hints</td>
                  <td>4.5 / 4.5 / 4.5</td>
                </tr>
                <tr>
                  <td><code>--accent</code></td>
                  <td>
                    <span className="swatch sw-accent"></span>
                  </td>
                  <td>One per view, matte</td>
                  <td>label 4.5</td>
                </tr>
                <tr>
                  <td><code>--success</code> / <code>--warn</code> / <code>--danger</code></td>
                  <td>
                    <span className="swatch sw-success"></span>
                    {' '}
                    <span className="swatch sw-warn"></span>
                    {' '}
                    <span className="swatch sw-danger"></span>
                  </td>
                  <td>Status on tints, never alone</td>
                  <td>4.5 on tint</td>
                </tr>
                <tr>
                  <td><code>--hairline*</code></td>
                  <td></td>
                  <td>Decoration only, never a boundary</td>
                  <td>none</td>
                </tr>
              </tbody>
            </table>
          </div>
        </SpecimenTile>
        <SpecimenTile id="type-trio" name="Type trio" level={3} icon={ICON.table} size="m" meta="3 faces">
          <div className="tscroll">
            <table
              // recipe-ok: native.css chapter reference table (.ttable)
              className="ttable"
            >
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Face</th>
                  <th>Job</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>--font-display</code></td>
                  <td>Archivo 650</td>
                  <td>Short statements, tight tracking</td>
                </tr>
                <tr>
                  <td><code>--font-sans</code></td>
                  <td>Manrope 400-700</td>
                  <td>
                    Everything a human reads; body 16px (<code>--fs-body</code>), UI 15px (<code>--fs-ui</code>), caption 12px (<code>--fs-caption</code>)
                  </td>
                </tr>
                <tr>
                  <td><code>--font-mono</code></td>
                  <td>JetBrains Mono</td>
                  <td>Machines: IDs, codes, microlabels to 10px</td>
                </tr>
              </tbody>
            </table>
          </div>
        </SpecimenTile>
        <SpecimenTile id="radius-press" name="Radius + press" level={3} icon={ICON.table} size="m" meta="6 surfaces">
          <div className="tscroll">
            <table
              // recipe-ok: native.css chapter reference table (.ttable)
              className="ttable"
            >
              <thead>
                <tr>
                  <th>Surface</th>
                  <th>Radius</th>
                  <th>Press</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>controls</td>
                  <td>10-14 (<code>--r-sm</code> to <code>--r-btn</code>)</td>
                  <td>sit down · translateY(1px)</td>
                </tr>
                <tr>
                  <td>product cards</td>
                  <td>14 (<code>--r-md</code>)</td>
                  <td>none</td>
                </tr>
                <tr>
                  <td>modals, elevated</td>
                  <td>22 (<code>--r-lg</code>)</td>
                  <td>none</td>
                </tr>
                <tr>
                  <td>sheets</td>
                  <td>26-30</td>
                  <td>none</td>
                </tr>
                <tr>
                  <td>floating / icon controls</td>
                  <td>16 within pill frames</td>
                  <td>compress · scale(.92-.97)</td>
                </tr>
                <tr>
                  <td>chips</td>
                  <td>pill</td>
                  <td>none</td>
                </tr>
              </tbody>
            </table>
          </div>
        </SpecimenTile>
        </SpecimenGrid>
      </section>
      <section className="ch wu-section" id="contract-specimens" data-icon="wu-specimens">
        <header className="cwb-sec-hd">
          <h2>Contract specimens<span className="sr-only"> · </span><span className="badge neutral">4</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          <SpecimenTile
            id="wu-buttons"
            name="Buttons"
            level={3}
            icon={ICON.control}
            size="m"
            meta="5 buttons"
            stage
            code={CONTRACT_CODE.buttons}
            inspect={CONTRACT_INSPECT.buttons}
            cli={CONTRACT_INSPECT.buttons.cli}
            brief
          >
            <div className="demo">
              <button className="btn btn-primary" type="button">Primary</button>
              <button className="btn btn-secondary" type="button">Secondary</button>
              <button className="btn btn-ghost" type="button">Ghost</button>
              <button className="btn btn-destructive" type="button">Delete</button>
              <button className="btn btn-primary" type="button" disabled>Disabled</button>
            </div>
          </SpecimenTile>
          <SpecimenTile
            id="wu-status"
            name="Status"
            level={3}
            icon={ICON.control}
            size="m"
            meta="4 chips"
            stage
            code={CONTRACT_CODE.status}
            inspect={CONTRACT_INSPECT.status}
            cli={CONTRACT_INSPECT.status.cli}
            brief
          >
            <div className="demo">
              <span className="badge ok">Deployed</span>
              <span className="badge warn">2 pending</span>
              <span className="badge err">1 failing</span>
              <span className="badge neutral">Draft</span>
            </div>
          </SpecimenTile>
          <SpecimenTile
            id="wu-card-stat"
            name="Card + stat"
            level={3}
            icon={ICON.control}
            size="m"
            stage
            code={CONTRACT_CODE.cardStat}
            inspect={CONTRACT_INSPECT.cardStat}
            cli={CONTRACT_INSPECT.cardStat.cli}
            brief
          >
            <div className="demo">
              <div className="card">
                <div className="hd">
                  <h4>Quote 2081</h4>
                </div>
                <div className="bd">Provenance complete. Ready for review.</div>
                <div className="ft">
                  <button className="btn btn-secondary sm" type="button">Open</button>
                  <button className="btn btn-primary sm" type="button">Approve</button>
                </div>
              </div>
              <div className="stat">
                <div className="num">4.4<i>ms</i></div>
                <div className="lbl">p95 after the sweep</div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile
            id="wu-segmented-field"
            name="Segmented + field"
            level={3}
            icon={ICON.control}
            size="m"
            stage
            code={CONTRACT_CODE.segmentedField}
            inspect={CONTRACT_INSPECT.segmentedField}
            cli={CONTRACT_INSPECT.segmentedField.cli}
            brief
          >
            <div className="demo">
              <Segmented
                options={PERIODS}
                value={period}
                onChange={setPeriod}
                aria-label="Reporting window"
              />
              <div className="field">
                <label htmlFor="spec-name">Client name</label>
                <input id="spec-name" placeholder="Acme Bottling" />
                <div className="help">As it appears on the quote.</div>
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
