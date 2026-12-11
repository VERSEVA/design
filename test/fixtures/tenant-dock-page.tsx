// The page test/served/tenant-dock-react.test.mjs mounts in Chrome: the React console shell with
// a tenant dock, bundled from this repo's react/ by the test. Invented names only.
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { ConsoleShell } from '../../react/console-shell';
import { ConsoleNav } from '../../react/console-nav';
import { OrgSwitcher } from '../../react/org-switcher';
import type { Tenant } from '../../react/tenant-dock';

const NAMES = ['Halden Group', 'Meridian Holdings', 'Saltmarsh Partners', 'Northwind Labs', 'Kestrel Co', 'Orbit Studio'];
const groups = [{ label: 'Operate', items: [{ label: 'Overview', href: '#overview' }, { label: 'Quotes', href: '#quotes', count: 18 }] }];
const orgs = [{ id: 'nw', name: 'Northwind Labs', role: 'Owner' }, { id: 'kc', name: 'Kestrel Co', role: 'Admin' }];

interface Setup { count?: number; currentId?: string | null; names?: Record<string, string>; tallMain?: boolean; sections?: Record<string, Tenant['section']> }
declare global { interface Window { mountDock: (setup?: Setup) => void; setCurrent: (id: string | null) => void } }

function Page({ count = 4, currentId = 't0', names = {}, tallMain = false, sections = {} }: Setup) {
  const [current, setCurrent] = React.useState<string | null>(currentId);
  window.setCurrent = setCurrent;
  const tenants: Tenant[] = Array.from({ length: count }, (_, i) => {
    const id = `t${i}`;
    return { id, name: names[id] ?? `${NAMES[i % NAMES.length]}${i >= NAMES.length ? ` ${Math.floor(i / NAMES.length) + 1}` : ''}`, section: sections[id] };
  });
  return (
    <ConsoleShell
      storageKey={null}
      dock={{ tenants, currentId: current, onSwitch: setCurrent }}
      head={<OrgSwitcher orgs={orgs} currentId="nw" onSwitch={() => {}} />}
      nav={(s) => <ConsoleNav groups={groups} activeHref="#overview" collapsed={s.collapsed} />}
    >
      <h1>Overview</h1>
      {tallMain && <div data-tall="main" />}
    </ConsoleShell>
  );
}

window.mountDock = (setup = {}) => { createRoot(document.getElementById('app')!).render(<Page {...setup} />); };
