// Gallery (3.1.0 curation): the 6 flagship Spatial Glass example apps as a hole-free bento of
// studio tiles (name and capability tags in the header, clickable live thumbnail in the body,
// Live / Code / Copy CLI in the footer), filtered by tag, plus interactive detail micro-demos.
import { useState } from 'react';
import { CopyButton } from '../../../../react/copy-button';
import type { TileSize } from '../../tiles/SpecimenTile';
import { NativeChapter, type ChapterScript } from '../NativeChapter';
import { chunk } from '../../shell/chunk';
import { onStudioLink } from '../../shell/router';
import { SpecimenGrid, SpecimenTile, tileIcon } from '../../tiles/SpecimenTile';
import { GALLERY } from '../../gallery/examples';
import { META, FILTERS, REPO_ONLY, bentoSizes, blockInstallCmd } from '../../gallery/meta';
import { Thumb } from '../../gallery/Thumb';
import '../../gallery/gallery.css';
import './gallery.css';

/* The detail demos' script is its own chunk, loaded once the page has mounted: until it lands
   (or if it never does) the demos stay as rendered, each in its loaded state. */
export const scriptChunk = chunk(() => import('./gallery.script'));
export const script: ChapterScript = (root, signal, onCleanup) => {
  const run = (m: { script: ChapterScript }) => { if (!signal.aborted) m.script(root, signal, onCleanup); };
  if (scriptChunk.value) run(scriptChunk.value);
  else scriptChunk.get().then(run, () => { /* the demos stay as rendered */ });
};

const ALL = GALLERY.length;
const count = (f: string) => GALLERY.filter((g) => META[g.slug].filters.includes(f)).length;

const ALERT = tileIcon(<><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></>);

/* One example: a clickable sibling overlay over the inert live thumbnail, or the error with Retry
   in the thumbnail's own box; footer exposes Live, Code, and one-click Copy CLI. */
function ExampleTile({ slug, label, size }: { slug: string; label: string; size: TileSize }) {
  const [failed, setFailed] = useState(false);
  const nameId = `g-${slug}-name`;
  const cmd = blockInstallCmd(slug);
  return (
    <SpecimenTile
      id={`ex-${slug}`}
      level={3}
      size={size}
      className="gtile"
      name={<span id={nameId}>{label}</span>}
      meta={<span className="gtags">{META[slug].tags.map((t) => <span key={t} className="badge neutral">{t}</span>)}</span>}
      actions={<>
        <a className="btn btn-secondary sm" href={`/gallery/${slug}`} aria-describedby={nameId}>Live</a>
        <a className="btn btn-ghost sm" href={`/gallery/${slug}/code`} aria-describedby={nameId}>Code</a>
        <CopyButton
          className="gcli-btn"
          value={cmd}
          label={REPO_ONLY.has(slug) ? 'Copy path' : 'Copy CLI'}
          aria-label={`Copy ${cmd}`}
        />
      </>}
    >
      {failed
        ? (
          <div className="gthumb-err">
            <div className="wtile-err" role="alert">
              <span className="wtile-errline">{ALERT}Preview did not load</span>
              <button type="button" className="btn btn-secondary sm" onClick={() => setFailed(false)}>Retry</button>
            </div>
          </div>
        )
        : (
          <>
            <Thumb slug={slug} title={label} onFail={() => setFailed(true)} />
            <a className="gthumb-link" href={`/gallery/${slug}`} aria-label={`Open ${label} live`} onClick={onStudioLink} />
          </>
        )}
    </SpecimenTile>
  );
}

/* The mock sites: filter chips (neutral selection, a count on each), the result said politely,
   then the bento. A filter renders only its examples, sized so no row keeps a hole. */
function MockSites() {
  const [f, setF] = useState('all');
  const [said, setSaid] = useState('');
  const chips: ReadonlyArray<readonly [string, string, number]> = [['all', 'All', ALL], ...FILTERS.map(([k, l]) => [k, l, count(k)] as const)];
  const shown = GALLERY.filter((g) => f === 'all' || META[g.slug].filters.includes(f));
  const sizes = bentoSizes(shown.map((g) => g.slug));
  const pick = (k: string, n: number) => { setF(k); setSaid(`${n} ${n === 1 ? 'example' : 'examples'}`); };
  return (
    <>
      <div className="chiprow scroll-fade-x" id="gfilter">
        {chips.map(([k, l, n]) => (
          <button key={k} className="fchip" type="button" aria-pressed={f === k} data-f={k} onClick={() => pick(k, n)}>{l}<span className="cnt">{n}</span></button>
        ))}
      </div>
      <p className="sr-only" id="gfilter-status" aria-live="polite">{said}</p>
      <SpecimenGrid className="gallery">
        {shown.map(({ slug, label }, i) => <ExampleTile key={slug} slug={slug} label={label} size={sizes[i]} />)}
      </SpecimenGrid>
    </>
  );
}

export function Page() {
  return (
    <NativeChapter slug="gallery" script={script}>
      <section className="hero"><h1>The gallery</h1></section>
      <section className="ch gal-section" data-icon="gal-sites">
        <header className="cwb-sec-hd" id="mock-sites">
          <h2>Mock sites<span className="sr-only"> · </span><span className="badge neutral">{ALL}</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <MockSites />
      </section>
      <section className="ch gal-section" data-icon="gal-details">
        <header className="cwb-sec-hd" id="details">
          <h2>Details<span className="sr-only"> · </span><span className="badge neutral">7</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid className="spells">
          <SpecimenTile id="detail-fresnel" level={3} size="xl" name="Spatial Glass Fresnel" meta={<span className="badge neutral">live gaze</span>}>
            <div className="demo fresnel-stage z0-stage">
              <div className="bento-tile fresnel-platter" id="fresneldemo" data-interactive="true" data-gaze-target="" tabIndex={0}>
                <div className="fresnel-top">
                  <span className="fresnel-title">Z1 volumetric platter</span>
                  <span className="glass-pill fresnel-pill" id="fresnelcoord">50% · 0%</span>
                </div>
                <div className="glass-well fresnel-well">
                  <span>20px optical frost</span>
                  <span className="badge neutral">Fresnel rim</span>
                </div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile id="detail-states" level={3} size="s" name="Press physics" meta={<span className="badge neutral">2 idioms</span>}>
            <div className="demo">
              <button className="btn btn-primary" type="button">Hold me down</button>
              <button className="btn btn-secondary" type="button">Me too</button>
            </div>
          </SpecimenTile>
          <SpecimenTile level={3} size="s" name="Accent bloom">
            <div className="demo">
              <span className="bloomtab" id="bloom-a">Overview</span>
              <span className="bloomtab on" id="bloom-b">Quotes</span>
            </div>
          </SpecimenTile>
          <SpecimenTile level={3} size="m" name="Count-up stat">
            <div className="demo">
              <div className="stat tapstat" id="countstat"><div className="num" id="countnum">2,481</div><div className="lbl">Quotes priced</div></div>
            </div>
          </SpecimenTile>
          <SpecimenTile level={3} size="m" name="Skeleton to loaded">
            <div className="demo">
              <div className="lrows taprow" id="skelrow">
                <div className="lrow">
                  <span className="avc">KW</span>
                  <span className="tx"><b>Quote 2081 verified</b><span className="metaline">2 minutes ago</span></span>
                </div>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile level={3} size="s" name="Toast">
            <div className="demo">
              <button className="btn btn-secondary" type="button" id="toastdemo">Trigger a toast</button>
            </div>
          </SpecimenTile>
          <SpecimenTile level={3} size="s" name="Switch">
            <div className="demo">
              <label className="sel switch-wrap"><input className="sw" type="checkbox" defaultChecked id="switchdemo" /><span className="switch"></span><span id="switchword">Provenance on</span></label>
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
