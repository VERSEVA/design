import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { SpecimenTile } from '../tiles/SpecimenTile';
import { copyTokenVar, FAMILY_ICON, Group, Section, tokenCss, tokensOf, useLive, type Token } from './Specimen';

const LADDER_META: Readonly<Record<string, { sample: string; lh?: string; ls?: string; display?: boolean }>> = {
  '--fs-display': { sample: 'One source. Every surface', lh: '--lh-display', ls: '--ls-display', display: true },
  '--fs-h1': { sample: 'Section display heading', lh: '--lh-h1', ls: '--ls-h1', display: true },
  '--fs-h2': { sample: 'Card and specimen title', lh: '--lh-h2', ls: '--ls-h2', display: true },
  '--fs-h3': { sample: 'Subheading and group title', lh: '--lh-h3', display: true },
  '--fs-body-lg': { sample: 'Lead summary line with measured cadence', lh: '--lh-body-lg' },
  '--fs-body': { sample: 'Body copy set at 16px for crisp readability across surfaces', lh: '--lh-body', ls: '--ls-body' },
  '--fs-ui': { sample: 'Interactive control, table cell, and menu label', lh: '--lh-ui' },
  '--fs-sm': { sample: 'Secondary helper metadata and timestamp', lh: '--lh-sm' },
  '--fs-xs': { sample: 'Compact keycap, token chip, and badge value' },
  '--fs-caption': { sample: 'Figure caption and tabular axis tick', lh: '--lh-caption', ls: '--ls-caption' },
  '--fs-label': { sample: 'UPPERCASE GROUP LABEL', lh: '--lh-label' },
  '--fs-micro': { sample: 'MICRO TELEMETRY' },
};

function LadderRow({ t, live }: { t: Token; live: (name: string) => string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const meta = LADDER_META[t.name] ?? { sample: t.name };
  const val = live(t.name);
  const lhVal = meta.lh ? live(meta.lh) : '';
  const lsVal = meta.ls ? live(meta.ls) : '';

  const onCopy = () => {
    void copyTokenVar(t.name).then((ok) => {
      if (!ok) return;
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1400);
    });
  };

  return (
    <button
      // recipe-ok: click-to-copy type scale specimen row
      type="button"
      className="fd-ladder-row"
      data-token={t.name}
      aria-label={`Copy var(${t.name})`}
      onClick={onCopy}
    >
      <span className="fd-ladder-meta">
        <span className="mono fd-name">{t.name}</span>
        <span className="mono muted">
          {val}{lhVal ? ` / ${lhVal}` : ''}{lsVal ? ` · ${lsVal}` : ''}
        </span>
        {copied && <span className="fd-copied">Copied</span>}
      </span>
      <span
        className={`fd-ladder-sample${meta.display ? ' is-display' : ''}`}
        style={{
          '--fd-fs': `var(${t.name})`,
          '--fd-lh': meta.lh ? `var(${meta.lh})` : '1.4',
          '--fd-ls': meta.ls ? `var(${meta.ls})` : '0em',
        } as CSSProperties}
      >
        {meta.sample}
      </span>
    </button>
  );
}

export function TypeSection() {
  const live = useLive();
  const all = tokensOf('type');
  const scale = all.filter((t) => t.name.startsWith('--fs-'));
  const metrics = all.filter((t) => !t.name.startsWith('--fs-'));
  return (
    <Section id="type" title="Type" count={all.length}>
      <SpecimenTile name="Type scale" level={3} icon={FAMILY_ICON.type} meta={`${scale.length} tokens`} size="xl" code={tokenCss(scale)}>
        <div className="fd-ladder">
          {scale.map((t) => <LadderRow key={t.name} t={t} live={live} />)}
        </div>
      </SpecimenTile>
      <Group family="type" title="Families and metrics" items={metrics} size="xl" />
    </Section>
  );
}
