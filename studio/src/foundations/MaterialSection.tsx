import { useMemo, useState } from 'react';
import { useSpatialGaze } from '../../../react/spatial-glass';
import { composite, parseColor, ratio, type RGB } from '../contrast';
import { SpecimenTile } from '../tiles/SpecimenTile';
import { FAMILY_ICON, Group, Section, tokensOf, useLive } from './Specimen';

function contrastOn(fgRaw: string, bgRaw: string, fallbackBgRaw?: string): string {
  const fg = parseColor(fgRaw);
  const bg = parseColor(bgRaw);
  if (!fg || !bg) return '4.5+';
  let under: RGB = [bg[0], bg[1], bg[2]];
  if (bg[3] < 1) {
    const base = fallbackBgRaw ? parseColor(fallbackBgRaw) : null;
    const baseRgb: RGB = base ? [base[0], base[1], base[2]] : [19, 20, 23];
    under = composite(under, baseRgb, bg[3]);
  }
  const fgRgb: RGB = fg[3] < 1 ? composite([fg[0], fg[1], fg[2]], under, fg[3]) : [fg[0], fg[1], fg[2]];
  return `${ratio(fgRgb, under).toFixed(1)}:1`;
}

export function SpatialZPlaneSpecimen() {
  const [reduced, setReduced] = useState(false);
  const [gazeOn, setGazeOn] = useState(true);
  const gazeRef = useSpatialGaze<HTMLDivElement>();
  const live = useLive();

  const metrics = useMemo(() => {
    const text1 = live('--text-1');
    const bg = live('--bg');
    const z1Solid = live('--glass-z1-solid');
    const z2Solid = live('--glass-z2-solid');
    const well = live('--glass-well');
    return {
      z1: contrastOn(text1, z1Solid, bg),
      z2: contrastOn(text1, z2Solid, bg),
      pill: contrastOn(text1, z2Solid, bg),
      well: contrastOn(text1, well, z1Solid || bg),
    };
  }, [live]);

  return (
    <SpecimenTile
      name="Spatial Z-planes"
      level={3}
      icon={FAMILY_ICON.material}
      meta="30px · 20px · 12px"
      size="xl"
    >
      <div className="fd-zplane">
        <div className="fd-zctrl" role="group" aria-label="Spatial plane controls">
          <button
            type="button"
            className="fchip"
            aria-pressed={reduced}
            data-zctrl="reduced-transparency"
            onClick={() => setReduced((v) => !v)}
          >
            Reduced transparency
          </button>
          <button
            type="button"
            className="fchip"
            aria-pressed={gazeOn}
            data-zctrl="gaze"
            onClick={() => setGazeOn((v) => !v)}
          >
            {`Gaze: ${gazeOn ? 'On' : 'Off'}`}
          </button>
          <span className="mono muted fd-zctrl-meta">{reduced ? 'Solid fallback' : 'Z0 · Z1 · Z2 · Pill · Well'}</span>
        </div>

        <div
          ref={gazeRef}
          className="z0-stage fd-zstage"
          data-zstage=""
          data-reduced-transparency={reduced ? 'true' : undefined}
          data-gaze={gazeOn ? undefined : 'off'}
        >
          <div className="fd-zhead">
            <span className="fd-zlabel">Z0 Field</span>
            <span className="mono muted">--z0-field</span>
            <span className="badge neutral">{reduced ? 'None' : 'Active'}</span>
          </div>

          <div className="fd-zgrid">
            <div className="bento-tile glass-z1 fd-zitem" data-gaze-target="" data-stratum="z1">
              <div className="fd-zitem-hd">
                <span className="fd-zitem-title">Z1 Bento</span>
                <span className="badge neutral">20px</span>
              </div>
              <span className="mono muted">--glass-z1-blur</span>
              <div className="fd-zitem-ft">
                <span className="badge ok">{metrics.z1}</span>
                <span className="mono muted">{reduced ? 'Solid' : 'Frost'}</span>
              </div>
            </div>

            <div className="glass-z2 fd-zitem" data-gaze-target="" data-stratum="z2">
              <div className="fd-zitem-hd">
                <span className="fd-zitem-title">Z2 Chrome</span>
                <span className="badge neutral">30px</span>
              </div>
              <span className="mono muted">--glass-z2-blur</span>
              <div className="fd-zitem-ft">
                <span className="badge ok">{metrics.z2}</span>
                <span className="mono muted">{reduced ? 'Solid' : 'Heavy'}</span>
              </div>
            </div>

            <div className="fd-zitem fd-zitem-pill" data-stratum="pill-wrap">
              <div className="cmd-pill glass-pill fd-zpill" data-stratum="pill">
                <span className="fd-zitem-title">Pill</span>
                <span className="badge neutral">12px</span>
              </div>
              <span className="mono muted">--glass-pill-blur</span>
              <div className="fd-zitem-ft">
                <span className="badge ok">{metrics.pill}</span>
                <span className="mono muted">{reduced ? 'Solid' : 'Clear'}</span>
              </div>
            </div>

            <div className="glass-well fd-zitem fd-zwell" data-stratum="well">
              <div className="fd-zitem-hd">
                <span className="fd-zitem-title">Well</span>
                <span className="badge neutral">Recessed</span>
              </div>
              <span className="mono muted">--glass-well</span>
              <div className="fd-zitem-ft">
                <span className="badge ok">{metrics.well}</span>
                <span className="mono muted">0px</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SpecimenTile>
  );
}

export function MaterialSection() {
  return (
    <Section id="material" title="Material" count={tokensOf('material').length}>
      <SpatialZPlaneSpecimen />
      <Group family="material" />
    </Section>
  );
}
