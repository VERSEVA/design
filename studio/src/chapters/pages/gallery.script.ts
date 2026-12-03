// The gallery's detail demos (bloom, count-up, skeleton to loaded, toast, switch): the legacy
// page's inline script, scoped to the chapter root, listeners on the abort signal, and every
// change it makes undone on cleanup. Its own chunk (gallery.tsx loads it after mount): nothing
// above the fold needs it, and the entry chunk every visitor downloads stays under its budget.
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
