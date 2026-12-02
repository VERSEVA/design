// Gallery (1.7.0 redesign): the mock sites as a bento of studio tiles (name and tags in the
// header, a live thumbnail in the body, Live and Code in the footer), filtered by tag; the
// details and inspiration shots as tiles too. The shots are WebP at the size they are shown
// (site/examples/renders/<name>-<width>.webp, cut from the PNG beside them), each in a box
// that holds a 28px preview until the shot has loaded. Gallery links stay in the shell: Live goes to
// /gallery/<slug>, Code to /gallery/<slug>/code; thumbnails load /examples/*.html, which
// serve as files. The legacy inline script still runs the detail demos, scoped to the
// chapter root, listeners on the abort signal, and every change it makes undone on cleanup.
import { useEffect, useRef, useState } from 'react';
import type { TileSize } from '../../tiles/SpecimenTile';
import { NativeChapter, type ChapterScript } from '../NativeChapter';
import { SpecimenGrid, SpecimenTile, tileIcon } from '../../tiles/SpecimenTile';
import { GALLERY } from '../../gallery/examples';
import { META, FILTERS, bentoSizes } from '../../gallery/meta';
import { Thumb } from '../../gallery/Thumb';
import '../../gallery/gallery.css';
import './gallery.css';

export const script: ChapterScript = (root, signal, onCleanup) => {
  const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
    el.addEventListener(type, fn as EventListener, { signal });
  const $ = <T extends Element = HTMLElement>(id: string) => root.querySelector<T>(`[id="${id}"]`)!;
  /* Every attribute the demos render, and the children the script replaces, come back on
     cleanup. Only the details: the bento above is React's own. */
  const attrs = [...root.querySelectorAll('#details ~ .sgrid *')].map((el) => [el, [...el.attributes].map((a) => [a.name, a.value] as const)] as const);
  onCleanup(() => {
    for (const [el, list] of attrs) {
      for (const a of [...el.attributes]) if (!list.some(([n]) => n === a.name)) el.removeAttribute(a.name);
      for (const [n, v] of list) if (el.getAttribute(n) !== v) el.setAttribute(n, v);
    }
  });
  const keep = (el: Element) => { const kids = [...el.childNodes]; onCleanup(() => el.replaceChildren(...kids)); };
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  let raf = 0;
  onCleanup(() => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); });

  [['bloom-a', 'bloom-b'], ['bloom-b', 'bloom-a']].forEach(([self, other]) => {
    on($(self), 'click', () => {
      $(self).classList.add('on');
      $(other).classList.remove('on');
    });
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const countTo = (el: HTMLElement, n: number) => {
    cancelAnimationFrame(raf);
    if (reduced) { el.textContent = n.toLocaleString('en-US'); return; }
    let cur = 0;
    const step = Math.max(1, Math.round(n / 30));
    const tick = () => {
      cur = Math.min(n, cur + step);
      el.textContent = cur.toLocaleString('en-US');
      if (cur < n) raf = requestAnimationFrame(tick);
    };
    tick();
  };
  const countnum = $('countnum');
  keep(countnum);
  on($('countstat'), 'click', () => countTo(countnum, 2481));
  countTo(countnum, 2481);

  const skelrow = $('skelrow');
  keep(skelrow);
  const realRow = skelrow.innerHTML;
  /* The skeleton row takes the loaded row's height, so the swap (it runs once on arrival) moves nothing below it. */
  const showSkeleton = () => {
    const h = (skelrow.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
    skelrow.innerHTML = '<div class="lrow"><span class="avc"></span><span class="tx skelstack"><span class="skel w62"></span><span class="skel w38"></span></span></div>';
    (skelrow.firstElementChild as HTMLElement).style.minHeight = `${h}px`;
    later(() => { skelrow.innerHTML = realRow; }, 1100);
  };
  on(skelrow, 'click', showSkeleton);
  showSkeleton();

  /* The legacy page appended its toast host to <body>; so does the port, and takes it away on cleanup. */
  onCleanup(() => document.getElementById('toastwrap')?.remove());
  on($('toastdemo'), 'click', () => {
    let wrap = document.getElementById('toastwrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'toastwrap';
      document.body.append(wrap);
    }
    wrap.replaceChildren();
    const t = document.createElement('div');
    t.className = 'toast ok';
    t.style.position = 'fixed';
    t.style.right = 'var(--s-5)';
    t.style.bottom = 'var(--s-5)';
    t.style.zIndex = '9';
    t.innerHTML = '<span class="dot"></span>Saved';
    wrap.append(t);
    later(() => t.remove(), 2200);
  });

  const switchdemo = $<HTMLInputElement>('switchdemo');
  const switchword = $('switchword');
  keep(switchword);
  const checked = switchdemo.checked;
  onCleanup(() => { switchdemo.checked = checked; });
  on(switchdemo, 'change', () => {
    switchword.textContent = switchdemo.checked ? 'Provenance on' : 'Provenance off';
  });
};

const ALL = GALLERY.length;
const count = (f: string) => GALLERY.filter((g) => META[g.slug].filters.includes(f)).length;

const ALERT = tileIcon(<><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></>);

/* One example: a live thumbnail, or, when the example does not load, the error with Retry in the
   thumbnail's own box: the tile keeps its size and its Live and Code links. */
function ExampleTile({ slug, label, size }: { slug: string; label: string; size: TileSize }) {
  const [failed, setFailed] = useState(false);
  const nameId = `g-${slug}-name`;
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
        : <Thumb slug={slug} title={label} onFail={() => setFailed(true)} />}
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
      <div className="chiprow" id="gfilter">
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

/* [file, name, alt, preview]: the preview is the shot at 28px wide, WebP, inline. */
const RENDERS = [
  ['console-dark', 'Ops console', 'Concept render: dark ops console', 'UklGRnYAAABXRUJQVlA4IGoAAADQAwCdASocABAAPu1kqk4ppaQiMAgBMB2JYwABHxulAsyIvGNTMsAA/v5Y3rqQT2H3zoFIOaYJ17K2i8dVCJg/mIZUoUiNTcdwO2BNGSGZSsQaix+6rGGDmcfzjzmWIJf8D74Rn7DxIwAA'],
  ['landing-light', 'Landing page', 'Concept render: light landing page', 'UklGRpwAAABXRUJQVlA4IJAAAABQBACdASocABAAPu1mqk2ppaQiMAgBMB2JZwAD5LIOA5GuE/J+Y+scNmwAAP7rNXy681RMPjGwG+N2PXzI5kaF4i+gn1zmalQa/1xJ/MRul61+gToIq9voZxi2TCo8z6H9ZiL/LR8TGSqP8BLtq+r6SfL1t3cPmEfuQU625CdwGK30Esnvk5AQDFy7XE8NIAA='],
  ['quote-tool-dark', 'Quote tool', 'Concept render: dark quoting tool', 'UklGRlwAAABXRUJQVlA4IFAAAADQAwCdASocABAAPu1iqk2ppaQiMAgBMB2JZwDCgCFrnioCPf9kYAAA/vQqoHepg/5vp9OQKQcSmLErBRf6Qudo+OyIVBcqyQUPW7oBLUAAAA=='],
  ['mobile-dark', 'Mobile app', 'Concept render: mobile app screens', 'UklGRnoAAABXRUJQVlA4IG4AAADQAwCdASocABAAPu1yrU+pp6QiMAgBMB2JZwAAWp/hiyFZxiKCIQAA/vQp8izoZsY/KnCCzcAtOPuGkoSlKKe0BYL6w54uucPXshkX9dDWomIt/sYQNiR/wGJi6vuS5DXJ81xchyDjt8PbOOAAAA=='],
] as const;

/* The widths a shot is cut at: 1x is 1176 (its 16:10 box is at most 1070 wide and the 7:4 shot
   covers it, so it is drawn up to 1171 wide), 2x is 2352. SHOT_SIZES is that drawn width by viewport. */
const SHOT_WIDTHS = [784, 1176, 1764, 2352] as const;
const SHOT_SIZES = '(max-width: 899.98px) calc(109.4vw - 70px), (max-width: 1199.98px) calc(109.4vw - 308px), (max-width: 1583.98px) calc(109.4vw - 562px), 1171px';
const shot = (file: string, w: number) => `/examples/renders/${file}-${w}.webp`;

/* One shot: its box reserved and holding the preview; the shot fades in over it once loaded. Only
   a mounted page holds a shot back (data-pending, set and taken away here, never rendered), so
   the pre-render and a no-script visit show it. */
function Shot({ file, alt, preview }: { file: string; alt: string; preview: string }) {
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = img.current;
    if (!el || el.complete) return;
    const ac = new AbortController();
    const done = () => { delete el.dataset.pending; };
    el.dataset.pending = '';
    el.addEventListener('load', done, { signal: ac.signal });
    el.addEventListener('error', done, { signal: ac.signal });
    return () => { ac.abort(); done(); };
  }, []);
  return (
    <span className="grender-box" style={{ backgroundImage: `url("data:image/webp;base64,${preview}")` }}>
      <img
        ref={img}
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
          <SpecimenTile level={3} size="s" name="Press physics" meta={<span className="badge neutral">law 8</span>}>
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
          {RENDERS.map(([file, name, alt, preview]) => (
            <SpecimenTile key={file} level={3} size="m" name={name} meta={concept}>
              <Shot file={file} alt={alt} preview={preview} />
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
