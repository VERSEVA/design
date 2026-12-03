// Tenant dock (issue 251): the level-one switcher column of the console shell. The binding rule:
// the dock exists if and only if the user can switch between two or more top-level tenants.
// With fewer the shell renders the markup 1.8.0 rendered, proven here on the server renderer
// against markup frozen from the last commit before the dock (fixtures/console-shell-1.8.0.json,
// written by studio/scripts/freeze-shell-markup.mjs). The shell's ids come from useId, which
// counts child positions, so a new child slot would show up there.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, act, waitFor } from '@testing-library/react';
import { version as installedReact } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import axe from 'axe-core';
import { ConsoleShell } from '../../react/console-shell';
import type { ConsoleShellProps } from '../../react/console-shell';
import { ConsoleNav } from '../../react/console-nav';
import type { NavGroup } from '../../react/console-nav';
import { OrgSwitcher } from '../../react/org-switcher';
import { TenantDock } from '../../react/tenant-dock';
import type { Tenant, TenantDockProps } from '../../react/tenant-dock';
import { Page as Components } from '../src/chapters/pages/components';
import { EMBLEM } from '../src/shell/emblem';
import FROZEN from './fixtures/console-shell-1.8.0.json';

const GLYPH = <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.5 19 9.5 6l4.2 9 2.3-5 4.5 9z" /></svg>;
const TENANTS: Tenant[] = [
  { id: 'halden', name: 'Halden Group', logo: GLYPH },
  { id: 'meridian', name: 'Meridian Holdings' },
  { id: 'saltmarsh', name: 'Saltmarsh Partners' },
];
const groups: NavGroup[] = [{ label: 'Operate', items: [{ label: 'Overview', href: '#overview' }, { label: 'Quotes', href: '#quotes', count: 18 }] }];
const orgs = [{ id: 'nw', name: 'Northwind Labs', role: 'Owner' }, { id: 'kc', name: 'Kestrel Co', role: 'Admin' }];
const dockOf = (over: Partial<TenantDockProps> = {}): TenantDockProps => ({ tenants: TENANTS, currentId: 'halden', onSwitch: () => {}, ...over });

function Shell(props: Partial<ConsoleShellProps>) {
  return (
    <ConsoleShell
      storageKey={null}
      head={<OrgSwitcher orgs={orgs} currentId="nw" onSwitch={() => {}} />}
      nav={(s) => <ConsoleNav groups={groups} activeHref="#overview" collapsed={s.collapsed} />}
      {...props}
    >
      <h1>Overview</h1>
    </ConsoleShell>
  );
}

const tiles = (root: ParentNode) => [...root.querySelectorAll<HTMLButtonElement>('.cdock-tile')];

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('the dock is absent below two tenants', () => {
  const absent: Record<string, TenantDockProps | undefined> = {
    omitted: undefined,
    'no tenants': dockOf({ tenants: [] }),
    'one tenant': dockOf({ tenants: [TENANTS[0]!] }),
    'two entries, one id': dockOf({ tenants: [TENANTS[0]!, { id: 'halden', name: 'Halden Group again' }] }),
    'two entries, one of them with an empty id': dockOf({ tenants: [TENANTS[0]!, { id: '', name: 'No id' }] }),
  };

  it('the frozen markup was rendered with the React installed here', () => {
    /* The ids in it are useId's, and their format belongs to React. First, so a React upgrade fails here with what to do, not with a diff of ids. */
    expect(FROZEN.react, `the fixture was frozen with React ${FROZEN.react}, and React ${installedReact} is installed: re-freeze it with "node studio/scripts/freeze-shell-markup.mjs" (it renders react/ at ae3acc7 with the installed React)`).toBe(installedReact);
  });

  it('the frozen markup is the 1.8.0 shell: staging at ae3acc7, the commit before the dock', () => {
    expect(FROZEN.commit).toBe('ae3acc7f1deae956292859b8c4e339e2e530307c');
    for (const html of [FROZEN.shell, FROZEN.noSkipLink, FROZEN.collapsed]) {
      expect(html.startsWith('<div class="cshell">')).toBe(true);
      expect(html).not.toContain('cdock');
    }
  });

  it('server markup with dock omitted, no tenants, one tenant, or two entries sharing one id is the 1.8.0 markup, byte for byte', () => {
    for (const [name, dock] of Object.entries(absent)) {
      expect(renderToStaticMarkup(<Shell dock={dock} />), name).toBe(FROZEN.shell);
      expect(renderToStaticMarkup(<Shell dock={dock} skipLabel={null} />), `${name}, no skip link`).toBe(FROZEN.noSkipLink);
      expect(renderToStaticMarkup(<Shell dock={dock} defaultCollapsed />), `${name}, collapsed`).toBe(FROZEN.collapsed);
    }
    /* The comparison can fail: two tenants change the markup. */
    expect(renderToStaticMarkup(<Shell dock={dockOf()} />)).not.toBe(FROZEN.shell);
  });

  it('a dock that arrives or leaves keeps the skip link and the sidebar mounted', () => {
    const { container, rerender } = render(<Shell />);
    const skip = container.querySelector('.skip')!;
    const side = container.querySelector('.cside')!;
    rerender(<Shell dock={dockOf()} />);
    expect(container.querySelector('nav.cdock')).not.toBeNull();
    expect(container.querySelector('.skip')).toBe(skip);
    expect(container.querySelector('.cside')).toBe(side);
    rerender(<Shell dock={dockOf({ tenants: [TENANTS[0]!] })} />);
    expect(container.querySelector('nav.cdock')).toBeNull();
    expect(container.querySelector('.skip')).toBe(skip);
    expect(container.querySelector('.cside')).toBe(side);
  });

  it('without a skip link the dock is still the first child, before the sidebar', () => {
    const { container } = render(<Shell dock={dockOf()} skipLabel={null} />);
    expect([...container.querySelector('.cshell')!.children].map((c) => c.className)).toEqual(['cdock', 'cside', 'cmain', 'railtip']);
  });

  it('TenantDock on its own renders nothing below two distinct tenants', () => {
    for (const list of [[], [TENANTS[0]!], [TENANTS[0]!, { id: 'halden', name: 'Again' }]]) {
      const { container, unmount } = render(<TenantDock {...dockOf({ tenants: list })} />);
      expect(container.innerHTML).toBe('');
      unmount();
    }
  });
});

describe('the dock with two or more tenants', () => {
  it('is a nav.cdock, a direct child of .cshell between the skip link and the sidebar, with no wrapper', () => {
    const { container } = render(<Shell dock={dockOf()} />);
    const shell = container.querySelector('.cshell')!;
    const dock = shell.querySelector(':scope > nav.cdock')!;
    expect(dock).not.toBeNull();
    expect(dock.previousElementSibling).toBe(shell.querySelector(':scope > .skip'));
    expect(dock.nextElementSibling).toBe(shell.querySelector(':scope > .cside'));
    expect([...shell.children].map((c) => c.className)).toEqual(['skip', 'cdock', 'cside', 'cmain', 'railtip']);
    expect(dock.getAttribute('aria-label')).toBe('Groups');
    const list = dock.querySelector(':scope > ul.cdock-list')!;
    expect(list.getAttribute('role')).toBe('list');
    expect([...list.children].every((li) => li.localName === 'li' && li.children.length === 1 && li.firstElementChild!.matches('button.cdock-tile'))).toBe(true);
  });

  it('renders one tile per distinct id, in order, each a button named by the tenant', () => {
    const list = [...TENANTS, { id: 'meridian', name: 'Meridian again' }];
    const { container } = render(<Shell dock={dockOf({ tenants: list })} />);
    const t = tiles(container);
    expect(t.map((b) => b.getAttribute('aria-label'))).toEqual(['Halden Group', 'Meridian Holdings', 'Saltmarsh Partners']);
    expect(t.map((b) => b.getAttribute('data-tip'))).toEqual(['Halden Group', 'Meridian Holdings', 'Saltmarsh Partners']);
    for (const b of t) {
      expect(b.type).toBe('button');
      expect(b.hasAttribute('tabindex')).toBe(false);
      expect(b.disabled).toBe(false);
    }
  });

  it('marks only the tile whose id equals currentId; no match marks none', () => {
    const { container, rerender } = render(<Shell dock={dockOf({ currentId: 'meridian' })} />);
    expect(tiles(container).map((b) => b.getAttribute('aria-current'))).toEqual([null, 'true', null]);
    rerender(<Shell dock={dockOf({ currentId: 'gone' })} />);
    expect(tiles(container).map((b) => b.getAttribute('aria-current'))).toEqual([null, null, null]);
    rerender(<Shell dock={dockOf({ currentId: null })} />);
    expect(tiles(container).map((b) => b.getAttribute('aria-current'))).toEqual([null, null, null]);
  });

  it('draws the logo in .otile, or two initials in .otile.init, both hidden from assistive tech', () => {
    const { container } = render(<Shell dock={dockOf()} />);
    const marks = tiles(container).map((b) => b.querySelector(':scope > span.otile')!);
    expect(marks.map((m) => m.getAttribute('aria-hidden'))).toEqual(['true', 'true', 'true']);
    expect(marks[0]!.classList.contains('init')).toBe(false);
    expect(marks[0]!.querySelector('svg')).not.toBeNull();
    expect(marks.slice(1).map((m) => [m.classList.contains('init'), m.textContent])).toEqual([[true, 'MH'], [true, 'SP']]);
  });

  it('calls onSwitch once with the id of another tile, and nothing for the current tile', () => {
    const onSwitch = vi.fn();
    const { container } = render(<Shell dock={dockOf({ onSwitch })} />);
    const [halden, meridian] = tiles(container);
    fireEvent.click(halden!);
    expect(onSwitch).not.toHaveBeenCalled();
    fireEvent.click(meridian!);
    expect(onSwitch.mock.calls).toEqual([['meridian']]);
    /* Controlled: the click moves nothing until the host passes a new currentId. */
    expect(tiles(container).map((b) => b.getAttribute('aria-current'))).toEqual(['true', null, null]);
  });

  it('labels.nav renames the landmark; className joins .cdock', () => {
    const { container } = render(<Shell dock={dockOf({ labels: { nav: 'Organizations' }, className: 'mine' })} />);
    const dock = container.querySelector('nav.cdock')!;
    expect(dock.getAttribute('aria-label')).toBe('Organizations');
    expect(dock.className).toBe('cdock mine');
  });

  it('is unaffected by collapse: the same tiles beside the rail', () => {
    const { container } = render(<Shell dock={dockOf()} />);
    const before = container.querySelector('nav.cdock')!.outerHTML;
    fireEvent.keyDown(document.body, { key: '[' });
    expect(container.querySelector('.cside')!.hasAttribute('data-collapsed')).toBe(true);
    expect(container.querySelector('nav.cdock')!.outerHTML).toBe(before);
    expect(container.querySelector('nav.cdock')!.hasAttribute('data-collapsed')).toBe(false);
  });

  it('keeps focus on a tile when the host re-renders with a new current tenant', () => {
    const { container, rerender } = render(<Shell dock={dockOf()} />);
    const meridian = tiles(container)[1]!;
    act(() => { meridian.focus(); });
    rerender(<Shell dock={dockOf({ currentId: 'meridian' })} />);
    expect(document.activeElement).toBe(meridian);
    expect(meridian.getAttribute('aria-current')).toBe('true');
  });
});

describe('the name tip', () => {
  it('shows a tile\'s name on keyboard focus and on hover with the sidebar expanded; hides on Escape and blur', () => {
    const { container } = render(<Shell dock={dockOf()} />);
    const tip = container.querySelector<HTMLElement>('.railtip')!;
    expect(container.querySelector('.cside')!.hasAttribute('data-collapsed')).toBe(false);
    const [halden, meridian, saltmarsh] = tiles(container);
    act(() => { meridian!.focus(); });
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Meridian Holdings');
    expect(tip.style.getPropertyValue('--rt-x')).toBe('12px');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(tip.hidden).toBe(true);
    act(() => { halden!.focus(); });
    expect(tip.textContent).toBe('Halden Group');
    act(() => { halden!.blur(); });
    expect(tip.hidden).toBe(true);
    fireEvent.pointerOver(saltmarsh!.querySelector('.otile')!);
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Saltmarsh Partners');
    fireEvent.pointerOut(saltmarsh!);
    expect(tip.hidden).toBe(true);
  });

  it('stays off the expanded sidebar\'s own controls while a dock is present', () => {
    const { container } = render(<Shell dock={dockOf()} />);
    const tip = container.querySelector<HTMLElement>('.railtip')!;
    act(() => { container.querySelector<HTMLElement>('a[href="#quotes"]')!.focus(); });
    expect(tip.hidden).toBe(true);
    fireEvent.pointerOver(container.querySelector('.switcher')!);
    expect(tip.hidden).toBe(true);
    act(() => { container.querySelector<HTMLElement>('.collapse-row')!.focus(); });
    expect(tip.hidden).toBe(true);
  });

  it('leaves no tip on screen after expanding the sidebar with a dock present', () => {
    const { container } = render(<Shell dock={dockOf()} defaultCollapsed />);
    const tip = container.querySelector<HTMLElement>('.railtip')!;
    const row = container.querySelector<HTMLElement>('.collapse-row')!;
    act(() => { row.focus(); });
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Expand sidebar');
    fireEvent.click(row);
    expect(container.querySelector('.cside')!.hasAttribute('data-collapsed')).toBe(false);
    expect(tip.hidden).toBe(true);
    /* Hover works the same way, and the [ key expands too. */
    fireEvent.keyDown(document.body, { key: '[' });
    fireEvent.pointerOver(row);
    expect(tip.hidden).toBe(false);
    fireEvent.keyDown(document.body, { key: '[' });
    expect(tip.hidden).toBe(true);
  });

  it('hides when the dock list scrolls, also for a dock that arrives after the rail collapsed', () => {
    const { container, rerender } = render(<Shell defaultCollapsed />);
    const tip = container.querySelector<HTMLElement>('.railtip')!;
    rerender(<Shell defaultCollapsed dock={dockOf()} />);
    const first = tiles(container)[0]!;
    act(() => { first.focus(); });
    expect(tip.hidden).toBe(false);
    fireEvent.scroll(container.querySelector('.cdock-list')!);
    expect(tip.hidden).toBe(true);
    /* The sidebar nav still hides it, as before. */
    act(() => { container.querySelector<HTMLElement>('a[href="#quotes"]')!.focus(); });
    expect(tip.hidden).toBe(false);
    fireEvent.scroll(container.querySelector('.cside-nav')!);
    expect(tip.hidden).toBe(true);
  });
});

describe('the active tile scrolls into view', () => {
  /* The list shows 0 to 100; each tile sits where `tops` puts it. jsdom lays nothing out, so the
     list's scrollTop is a plain number here: the test reads what the part wrote to it. */
  const layout = (tops: Record<string, number>, { start = 0, pad = '' } = {}) => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const top = this.classList.contains('cdock-tile') ? tops[this.getAttribute('aria-label')!] ?? 0 : 0;
      const height = this.classList.contains('cdock-tile') ? 48 : 100;
      return { top, bottom: top + height, left: 0, right: 0, width: 0, height, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
    });
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element, pseudo?: string | null) => {
      const cs = real(el, pseudo);
      return el.classList.contains('cdock-list') ? Object.assign(Object.create(cs), { scrollPaddingTop: pad, scrollPaddingBottom: pad }) : cs;
    });
    const at = new WeakMap<Element, number>();
    const writes: number[] = [];
    vi.spyOn(HTMLElement.prototype, 'scrollTop', 'get').mockImplementation(function (this: HTMLElement) { return at.get(this) ?? (this.classList.contains('cdock-list') ? start : 0); });
    vi.spyOn(HTMLElement.prototype, 'scrollTop', 'set').mockImplementation(function (this: HTMLElement, v: number) { at.set(this, v); if (this.classList.contains('cdock-list')) writes.push(v); });
    return { writes, into: vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {}) };
  };

  it('on mount, only when it is outside the scroll box, by moving the list alone', () => {
    const { writes, into } = layout({ 'Halden Group': 0, 'Meridian Holdings': 56, 'Saltmarsh Partners': 112 });
    const { unmount } = render(<Shell dock={dockOf({ currentId: 'halden' })} />);
    expect(writes).toEqual([]);
    unmount();
    render(<Shell dock={dockOf({ currentId: 'saltmarsh' })} />);
    /* The tile ends at 160, the box at 100. */
    expect(writes).toEqual([60]);
    expect(into).not.toHaveBeenCalled();
  });

  it('when currentId changes to a tile outside the box, and not on other re-renders', () => {
    const { writes, into } = layout({ 'Halden Group': 0, 'Meridian Holdings': 50, 'Saltmarsh Partners': 112 });
    const { rerender } = render(<Shell dock={dockOf({ currentId: 'halden' })} />);
    rerender(<Shell dock={dockOf({ currentId: 'halden', labels: { nav: 'Organizations' } })} />);
    expect(writes).toEqual([]);
    rerender(<Shell dock={dockOf({ currentId: 'saltmarsh' })} />);
    expect(writes).toEqual([60]);
    rerender(<Shell dock={dockOf({ currentId: 'meridian' })} />);
    expect(writes).toEqual([60]);
    expect(into).not.toHaveBeenCalled();
  });

  it('a tile cut by the top edge counts as outside: the list scrolls back by what is hidden', () => {
    const { writes, into } = layout({ 'Halden Group': -30, 'Meridian Holdings': 26, 'Saltmarsh Partners': 82 }, { start: 200 });
    render(<Shell dock={dockOf({ currentId: 'halden' })} />);
    expect(writes).toEqual([170]);
    expect(into).not.toHaveBeenCalled();
  });

  it('keeps the list\'s scroll padding clear of the tile, so its focus ring is not cut', () => {
    const below = layout({ 'Halden Group': 0, 'Meridian Holdings': 56, 'Saltmarsh Partners': 112 }, { pad: '4px' });
    const { unmount } = render(<Shell dock={dockOf({ currentId: 'saltmarsh' })} />);
    expect(below.writes).toEqual([64]);
    unmount();
    vi.restoreAllMocks();
    const above = layout({ 'Halden Group': -30, 'Meridian Holdings': 26, 'Saltmarsh Partners': 82 }, { start: 200, pad: '4px' });
    render(<Shell dock={dockOf({ currentId: 'halden' })} />);
    expect(above.writes).toEqual([166]);
  });
});

describe('accessibility', () => {
  async function noViolations(node: Element) {
    const res = await axe.run(node, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  }

  it('axe: the dock beside the expanded sidebar and beside the rail has zero WCAG A/AA violations', async () => {
    const { container } = render(<Shell dock={dockOf()} />);
    await noViolations(container);
    await noViolations(container.querySelector('nav.cdock')!);
    fireEvent.keyDown(document.body, { key: '[' });
    await noViolations(container);
  });

  it('is a landmark of buttons: nav named Groups, a list of three, the current one exposed by aria-current', () => {
    const { getByRole, getAllByRole } = render(<Shell dock={dockOf()} />);
    const nav = getByRole('navigation', { name: 'Groups' });
    expect(nav.querySelectorAll('[role="list"] > li').length).toBe(3);
    expect(getByRole('button', { name: 'Halden Group', current: true })).toBeTruthy();
    expect(getAllByRole('button', { current: true }).length).toBe(1);
  });

  it('puts the tiles in the tab order after the skip link and before the switcher', () => {
    const { container } = render(<Shell dock={dockOf()} />);
    const stops = [...container.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].map((el) => el.className.split(' ')[0]);
    expect(stops.slice(0, 5)).toEqual(['skip', 'cdock-tile', 'cdock-tile', 'cdock-tile', 'switcher']);
  });
});

describe('the two specimens on /components', () => {
  const page = () => render(<Components />).container;
  const shape = (dock: Element) => ({
    nav: [dock.localName, dock.className, dock.getAttribute('aria-label')],
    list: [dock.firstElementChild!.localName, dock.firstElementChild!.className, dock.firstElementChild!.getAttribute('role')],
    tiles: tiles(dock).map((b) => {
      const mark = b.firstElementChild!;
      return [b.parentElement!.localName, b.type, b.className, b.getAttribute('aria-label'), b.getAttribute('aria-current'), b.getAttribute('data-tip'), mark.localName, mark.className, mark.getAttribute('aria-hidden'), b.children.length];
    }),
  });

  it('follow Account capsule as two XL tiles: the dock beside the expanded sidebar, then beside the rail', () => {
    const c = page();
    const order = [...c.querySelectorAll('section.stile')].map((t) => t.id);
    expect(order.slice(order.indexOf('capsule'), order.indexOf('topbar') + 1)).toEqual(['capsule', 'dock', 'dock-rail', 'topbar']);
    expect(['dock', 'dock-rail'].map((id) => c.querySelector(`#${id}`)!.getAttribute('data-size'))).toEqual(['xl', 'xl']);
    expect(['dock', 'dock-rail'].map((id) => c.querySelector(`#${id} h2`)!.textContent)).toEqual(['Tenant dock', 'Tenant dock · rail']);
    expect(c.querySelector('#dock .cside')!.hasAttribute('data-collapsed')).toBe(false);
    expect(c.querySelector('#dock-rail .cside')!.hasAttribute('data-collapsed')).toBe(true);
    expect(c.querySelector('#dock .collapse-row')!.getAttribute('aria-label')).toBe('Collapse sidebar');
    expect(c.querySelector('#dock-rail .collapse-row')!.getAttribute('aria-label')).toBe('Expand sidebar');
  });

  it('show the four invented tenants, Halden Group active, and keep the company names in the sidebar head', () => {
    const c = page();
    for (const id of ['dock', 'dock-rail']) {
      const shell = c.querySelector(`#${id} .cshell`)!;
      expect([...shell.children].map((e) => e.className), id).toEqual(['skip', 'cdock', 'cside', 'cmain', 'railtip']);
      const t = tiles(shell);
      expect(t.map((b) => b.getAttribute('aria-label')), id).toEqual(['Halden Group', 'VERSEVA', 'Meridian Holdings', 'Saltmarsh Partners']);
      expect(t.map((b) => b.getAttribute('aria-current')), id).toEqual(['true', null, null, null]);
      expect(t.slice(2).map((b) => b.querySelector('.otile.init')!.textContent), id).toEqual(['MH', 'SP']);
      expect(shell.querySelector('.switcher .oname')!.textContent, id).toBe('Northwind Labs Owner');
      /* The active group's mark is not the active company's mark. */
      expect(t[0]!.querySelector('path')!.getAttribute('d'), id).not.toBe(shell.querySelector('.switcher .otile path')!.getAttribute('d'));
      expect(shell.querySelector<HTMLElement>('.railtip')!.hidden, id).toBe(true);
    }
  });

  it('draw the VERSEVA tile with the shipped emblem, path for path, under clip ids of its own', () => {
    const c = page();
    const want = (() => { const d = document.createElement('div'); d.innerHTML = EMBLEM; return [...d.querySelectorAll('path')].map((p) => p.getAttribute('d')); })();
    const ids: string[] = [];
    for (const id of ['dock', 'dock-rail']) {
      const tile = c.querySelector(`#${id} .cdock-tile[aria-label="VERSEVA"]`)!;
      expect([...tile.querySelectorAll('svg.vmark path')].map((p) => p.getAttribute('d')), id).toEqual(want);
      ids.push(...[...tile.querySelectorAll('clipPath[id]')].map((e) => e.id));
    }
    expect(ids.length).toBe(8);
    for (const id of ids) expect(c.querySelectorAll(`[id="${id}"]`).length, id).toBe(1);
  });

  it('write the markup the React part renders', () => {
    const c = page();
    const names = ['Halden Group', 'VERSEVA', 'Meridian Holdings', 'Saltmarsh Partners'];
    const tenants = names.map((name, i) => ({ id: name, name, logo: i < 2 ? GLYPH : undefined }));
    const part = render(<TenantDock tenants={tenants} currentId="Halden Group" onSwitch={() => {}} />).container.firstElementChild!;
    for (const id of ['dock', 'dock-rail']) expect(shape(c.querySelector(`#${id} nav.cdock`)!), id).toEqual(shape(part));
  });

  it('show the specimen\'s own markup in Show code', async () => {
    const c = page();
    for (const [id, side] of [['dock', '<div class="cside" id="dk-side" role="region" aria-label="Sidebar">'], ['dock-rail', '<div class="cside" id="dkr-side" role="region" aria-label="Sidebar" data-collapsed="">']] as const) {
      const tile = c.querySelector<HTMLElement>(`#${id}`)!;
      fireEvent.click(tile.querySelector<HTMLButtonElement>('.stile-toggle')!);
      await waitFor(() => expect(tile.querySelector('.stile-code code')).not.toBeNull());
      const code = tile.querySelector('.stile-code code')!.textContent!;
      expect(code, id).toContain('<nav class="cdock" aria-label="Groups">');
      expect(code, id).toContain('<button type="button" class="cdock-tile" aria-label="Halden Group" aria-current="true" data-tip="Halden Group">');
      expect(code, id).toContain(side);
    }
  });
});
