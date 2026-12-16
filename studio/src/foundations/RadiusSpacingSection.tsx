import { useId, useState, type CSSProperties } from 'react';
import { SpecimenTile } from '../tiles/SpecimenTile';
import { FAMILY_ICON, Group, Section, Specimen, tokensOf, useLive, type Token } from './Specimen';

const BORDER = 1;

function ConcentricCornerDemo({ companion }: { companion: Token[] }) {
  const live = useLive();
  const [outer, setOuter] = useState(22);
  const [pad, setPad] = useState(16);
  const outerId = useId();
  const padId = useId();
  const raw = outer - BORDER - pad;
  const floor = outer / 2;
  const inner = Math.max(floor, raw);
  const clamped = raw < floor;
  const fmt = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}px`;
  const vars = { '--r-outer': fmt(outer), '--pad-outer': fmt(pad), '--r-inner': fmt(inner) } as CSSProperties;
  const code = `.frame {\n  --r-outer: ${outer}px;\n  --bw-outer: ${BORDER}px;\n  --pad-outer: ${pad}px;\n  border-radius: var(--r-outer);\n  padding: var(--pad-outer);\n}\n.frame > .inset {\n  border-radius: max(calc(var(--r-outer) / 2), calc(var(--r-outer) - var(--bw-outer) - var(--pad-outer)));\n}`;

  return (
    <SpecimenTile name="Concentric corners" level={3} icon={FAMILY_ICON.radius} meta={`inner ${fmt(inner)}`} size="xl" code={code}>
      <div className="fd-conc">
        <div className="fd-conc-stage" aria-hidden="true" style={vars}>
          <div className="fd-conc-outer">
            <div className="fd-conc-inner">
              <span className="mono">{fmt(inner)}</span>
            </div>
          </div>
        </div>
        <div className="fd-conc-ctrl">
          <div className="field">
            <div className="fd-conc-row">
              <label htmlFor={outerId}>Outer</label>
              <span className="mono fd-conc-val">{fmt(outer)}</span>
            </div>
            <input id={outerId} type="range" min={10} max={32} step={1} value={outer} aria-label="Outer radius" aria-valuetext={fmt(outer)} onChange={(e) => setOuter(Number(e.target.value))} />
          </div>
          <div className="field">
            <div className="fd-conc-row">
              <label htmlFor={padId}>Padding</label>
              <span className="mono fd-conc-val">{fmt(pad)}</span>
            </div>
            <input id={padId} type="range" min={0} max={24} step={1} value={pad} aria-label="Inner padding" aria-valuetext={fmt(pad)} onChange={(e) => setPad(Number(e.target.value))} />
          </div>
          <dl className="fd-conc-read">
            <div><dt className="mono muted">--r-outer</dt><dd className="mono">{fmt(outer)}</dd></div>
            <div><dt className="mono muted">--bw-outer</dt><dd className="mono">{fmt(BORDER)}</dd></div>
            <div><dt className="mono muted">--pad-outer</dt><dd className="mono">{fmt(pad)}</dd></div>
            <div>
              <dt className="mono muted">--r-inner</dt>
              <dd className="mono">
                <span data-concentric-inner="">{fmt(inner)}</span>
                {' '}
                <span className={`badge ${clamped ? 'neutral' : 'ok'}`}>{clamped ? 'floor' : 'exact'}</span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
      {companion.length > 0 && (
        <div className="fd-conc-tokens">
          {companion.map((t) => <Specimen key={t.name} t={t} value={live(t.name)} />)}
        </div>
      )}
    </SpecimenTile>
  );
}

export function RadiusSpacingSection() {
  const allRadius = tokensOf('radius');
  const radii = allRadius.filter((t) => t.name.startsWith('--r-'));
  const companion = allRadius.filter((t) => !t.name.startsWith('--r-'));
  return (
    <Section id="radius" title="Radius and spacing" count={tokensOf('radius', 'spacing', 'layout').length}>
      <Group family="radius" items={radii} />
      <Group family="spacing" />
      <Group family="layout" />
      <ConcentricCornerDemo companion={companion} />
    </Section>
  );
}
