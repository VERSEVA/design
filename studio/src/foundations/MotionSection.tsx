import { useEffect, useState } from 'react';
import { Button } from '../../../react/button';
import { usePauseMotion } from '../theme';
import { SpecimenTile } from '../tiles/SpecimenTile';
import { FAMILY_ICON, FAMILY_LABEL, Section, Specimen, tokenCss, tokensOf, useLive } from './Specimen';

/** cubic-bezier(...) or CSS linear(...) easing as an SVG path in a 100-unit box, y up. */
export function easePath(value: string): string | null {
  const p = (x: number, y: number) => `${+(x * 100).toFixed(2)} ${+(100 - y * 100).toFixed(2)}`;
  const m = value.match(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/);
  if (m) {
    const [x1, y1, x2, y2] = m.slice(1).map(Number);
    return `M${p(0, 0)} C${p(x1, y1)} ${p(x2, y2)} ${p(1, 1)}`;
  }
  const lin = value.match(/linear\(\s*([^)]+)\s*\)/);
  if (!lin) return null;
  const stops = lin[1].split(',').map((s) => s.trim()).filter(Boolean).map((part) => {
    const tokens = part.split(/\s+/);
    const y = Number(tokens[0]);
    const pct = tokens[1]?.endsWith('%') ? Number(tokens[1].slice(0, -1)) / 100 : null;
    return { y, x: pct };
  });
  if (stops.length < 2 || stops.some((s) => Number.isNaN(s.y))) return null;
  if (stops[0].x === null) stops[0].x = 0;
  if (stops[stops.length - 1].x === null) stops[stops.length - 1].x = 1;
  for (let i = 1; i < stops.length - 1; i++) {
    if (stops[i].x !== null) continue;
    let next = i + 1;
    while (next < stops.length && stops[next].x === null) next++;
    const x0 = stops[i - 1].x!;
    const x1 = stops[next].x!;
    stops[i].x = x0 + ((x1 - x0) * (i - (i - 1))) / (next - (i - 1));
  }
  return stops.map((s, i) => `${i === 0 ? 'M' : 'L'}${p(s.x!, s.y)}`).join(' ');
}

export function MotionSection() {
  const live = useLive();
  const still = usePauseMotion();
  const all = tokensOf('motion');
  const durs = all.filter((t) => !t.name.startsWith('--ease-'));
  const eases = all.filter((t) => t.name.startsWith('--ease-'));
  const [run, setRun] = useState(false);
  const [gen, setGen] = useState(0);

  useEffect(() => {
    if (gen === 0) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setRun(true)));
    return () => cancelAnimationFrame(id);
  }, [gen]);

  // key={gen} on .fd-run remounts the dots: dropping `on` alone starts a reverse transition, so
  // a replay two frames later would resume near the end instead of from the start.
  const replay = () => { setRun(false); setGen((g) => g + 1); };

  return (
    <Section id="motion" title="Motion" count={all.length}>
      <SpecimenTile name="Duration" level={3} icon={FAMILY_ICON.motion} meta={`${durs.length} tokens`} size="xl" code={tokenCss(durs)}>
        <div className="fd-cells">
          {durs.map((t) => <Specimen key={t.name} t={t} value={live(t.name)} />)}
        </div>
      </SpecimenTile>
      <SpecimenTile
        name={`${FAMILY_LABEL.motion} curves`} level={3} icon={FAMILY_ICON.motion} meta={`${eases.length} tokens`} size="xl" code={tokenCss(eases)}
        actions={<Button variant="secondary" size="sm" onClick={replay}>Replay</Button>}
      >
        <div className="fd-cells">
          {eases.map((t) => {
            const value = live(t.name);
            const d = easePath(value);
            return (
              <Specimen key={t.name} t={t} value={value}>
                <svg className="fd-curve" viewBox="-6 -66 112 178" aria-hidden="true">
                  <path className="fd-guide" d="M0 100 L100 0" />
                  <path data-ease={t.name} d={d ?? ''} />
                </svg>
                <span className="fd-track" aria-hidden="true">
                  <span
                    key={gen}
                    className={`fd-run${run ? ' on' : ''}${still ? ' still' : ''}`}
                    style={{ transitionTimingFunction: `var(${t.name})` }}
                  ><i /></span>
                </span>
              </Specimen>
            );
          })}
        </div>
      </SpecimenTile>
    </Section>
  );
}
