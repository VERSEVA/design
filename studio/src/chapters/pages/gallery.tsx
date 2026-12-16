// Gallery (1.7.0 redesign, 2.0 polish): the mock sites as a bento of studio tiles (name and
// capability tags in the header, clickable live thumbnail in the body, Live / Code / Copy CLI in
// the footer), filtered by tag; the details and inspiration shots as tiles too.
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
   in the thumbnail's own box; footer exposes Live, Code, and one-click Copy CLI / path. */
function ExampleTile({ slug, label, size }: { slug: string; label: string; size: TileSize }) {
  const [failed, setFailed] = useState(false);
  const nameId = `g-${slug}-name`;
  const cmd = blockInstallCmd(slug);
  return (
    <SpecimenTile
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

const RENDERS = [
  ['console-dark', 'Ops console', 'Concept render: dark ops console'],
  ['landing-light', 'Landing page', 'Concept render: light landing page'],
  ['quote-tool-dark', 'Quote tool', 'Concept render: dark quoting tool'],
  ['mobile-dark', 'Mobile app', 'Concept render: mobile app screens'],
] as const;

/* The widths a shot is cut at: 1x is 1176 (its 16:10 box is at most 1070 wide and the 7:4 shot
   covers it, so it is drawn up to 1171 wide), 2x is 2352. SHOT_SIZES is that drawn width by viewport. */
const SHOT_WIDTHS = [784, 1176, 1764, 2352] as const;
const SHOT_SIZES = '(max-width: 899.98px) calc(109.4vw - 70px), (max-width: 1199.98px) calc(109.4vw - 308px), (max-width: 1583.98px) calc(109.4vw - 562px), 1171px';
const shot = (file: string, w: number) => `/examples/renders/${file}-${w}.webp`;

/* One shot: its box reserved and holding the preview (the shot at 28px wide, in gallery.css by
   data-shot); the shot fades in over it once loaded. Only a mounted page holds a shot back
   (data-pending, set and taken away here, never rendered), so the pre-render and a no-script
   visit show it. */
function Shot({ file, alt }: { file: string; alt: string }) {
  const hold = (el: HTMLImageElement | null) => {
    if (!el || el.complete) return;
    const done = () => { delete el.dataset.pending; };
    el.dataset.pending = '';
    el.onload = el.onerror = done;
    return done;
  };
  return (
    <span className="grender-box" data-shot={file}>
      <img
        ref={hold}
        className="grender"
        src={shot(file, 1176)}
        srcSet={SHOT_WIDTHS.map((w) => `${shot(file, w)} ${w}w`).join(', ')}
        sizes={SHOT_SIZES}
        width={1176}
        height={672}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}

const concept = <span className="badge neutral">concept</span>;

export function Page() {
  return (
    <NativeChapter slug="gallery" script={script}>
      <section className="hero"><h1>The gallery</h1></section>
      <section className="ch">
        <h2 id="mock-sites">Mock sites</h2>
        <MockSites />
      </section>
      <section className="ch">
        <h2 id="details">Details</h2>
        <SpecimenGrid className="spells">
          <SpecimenTile level={3} size="s" name="Press physics" meta={<span className="badge neutral">2 idioms</span>}>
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
      <section className="ch">
        <h2 id="inspiration-shots">Inspiration shots</h2>
        <SpecimenGrid className="rendergrid">
          {RENDERS.map(([file, name, alt]) => (
            <SpecimenTile key={file} level={3} size="m" name={name} meta={concept}>
              <Shot file={file} alt={alt} />
            </SpecimenTile>
          ))}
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
