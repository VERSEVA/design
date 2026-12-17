// The gallery's detail demos (Spatial Glass Fresnel gaze, bloom, count-up, skeleton to loaded,
// toast, switch): scoped to the chapter root, listeners on the abort signal, and every change
// undone on cleanup. Its own chunk (gallery.tsx loads it after mount): nothing above the fold
// needs it, and the entry chunk every visitor downloads stays under its budget.
import type { ChapterScript } from '../NativeChapter';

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

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fresnel = $('fresneldemo');
  const fresnelCoord = $('fresnelcoord');
  if (fresnel && fresnelCoord) {
    keep(fresnelCoord);
    on(fresnel, 'pointermove', (e) => {
      if (reduced || !Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      const r = fresnel.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const lx = Math.max(0, Math.min(r.width, e.clientX - r.left));
      const ly = Math.max(0, Math.min(r.height, e.clientY - r.top));
      fresnel.style.setProperty('--gx', `${lx.toFixed(1)}px`);
      fresnel.style.setProperty('--gy', `${ly.toFixed(1)}px`);
      fresnel.dataset.gazeActive = 'true';
      fresnelCoord.textContent = `${Math.round((lx / r.width) * 100)}% · ${Math.round((ly / r.height) * 100)}%`;
    });
    on(fresnel, 'pointerleave', () => {
      delete fresnel.dataset.gazeActive;
      fresnel.style.removeProperty('--gx');
      fresnel.style.removeProperty('--gy');
      fresnelCoord.textContent = '50% · 0%';
    });
  }

  [['bloom-a', 'bloom-b'], ['bloom-b', 'bloom-a']].forEach(([self, other]) => {
    on($(self), 'click', () => {
      $(self).classList.add('on');
      $(other).classList.remove('on');
    });
  });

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

  /* Mount toast host on package .toastwrap (--z-toast) and remove on cleanup. */
  onCleanup(() => document.getElementById('toastwrap')?.remove());
  on($('toastdemo'), 'click', () => {
    let wrap = document.getElementById('toastwrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'toastwrap';
      wrap.className = 'toastwrap';
      wrap.setAttribute('role', 'status');
      wrap.setAttribute('aria-live', 'polite');
      document.body.append(wrap);
    }
    wrap.replaceChildren();
    const t = document.createElement('div');
    t.className = 'toast ok';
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
