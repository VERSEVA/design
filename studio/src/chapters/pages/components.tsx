// Components: interactive 3.1 component workbench with 8 grouped sections, flagship
// Spatial Glass specimens, live category filter, search, Worst-State Stress Switch,
// live playgrounds, and full Stage-B primitive coverage in hole-free 4/2-column grids.
import type React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActionButton } from '../../../../react/action-button';
import { Button } from '../../../../react/button';
import { FilterChips } from '../../../../react/chips';
import { Combobox, type ComboboxOption } from '../../../../react/combobox';
import { ConfirmDialog, EraseDialog } from '../../../../react/confirm-dialog';
import { CopyButton } from '../../../../react/copy-button';
import { DataTable, TableActions, type DataTableColumn, type DataTableGroup } from '../../../../react/data-table';
import type { TableAlign } from '../../../../react/table-state';
import { DateRange, type DateRangeProps, type DateRangeValue } from '../../../../react/date-range';
import { Drawer } from '../../../../react/drawer';
import { FeedbackPill, useFeedbackPill } from '../../../../react/feedback-pill';
import { FormErrorSummary, SelectField } from '../../../../react/field';
import type { SelectEntry } from '../../../../react/select-state';
import { ArrowUpRightIcon, CalendarIcon, CopyIcon, FilterIcon, GridIcon, LayersIcon, SettingsIcon, ShieldIcon, SparklesIcon, TrashIcon } from '../../../../react/icons';
import { HoldButton } from '../../../../react/hold-button';
import { Modal } from '../../../../react/modal';
import { Pagination } from '../../../../react/pagination';
import { Popover } from '../../../../react/popover';
import { Segmented } from '../../../../react/segmented';
import { Sheet } from '../../../../react/sheet';
import { BentoGrid, BentoTile, CommandPill, GlassWell, SpatialDock, SpatialStage } from '../../../../react/spatial-glass';
import { StateView, type StateViewKind } from '../../../../react/state-view';
import { ToastProvider, useToast } from '../../../../react/toast';
import { NativeChapter, type ChapterScript } from '../NativeChapter';
import { SpecimenGrid, SpecimenTile as BaseSpecimenTile, tileIcon, type SpecimenInspect, type SpecimenTileProps, type TileSize } from '../../tiles/SpecimenTile';
import { EMBLEM } from '../../shell/emblem';
import { onNavigate } from '../../shell/router';
import './components.css';

/* Legacy index order matching studio/src/chapters/pages/components.code.json (55 entries). */
const LEGACY_CODE_ORDER = [
  'spacing', 'button', 'field', 'secret', 'switch', 'permission-picking', 'sel-two-line',
  'card', 'glass', 'badge', 'toast', 'modal', 'erase', 'table', 'table-pin', 'bounded',
  'bulk', 'stat', 'chart', 'seg', 'fchip', 'search', 'rows', 'kv', 'tline', 'skeleton',
  'select', 'tabs', 'menu', 'rowmenu', 'range', 'range-menu', 'tooltip', 'crumbsdoc',
  'pagerdoc', 'progressdoc', 'calloutdoc', 'emptydoc', 'accdoc', 'topnav', 'sidenav',
  'sheet', 'navshell', 'accordion-nav', 'shell', 'shell-rail', 'switcher', 'capsule',
  'dock', 'dock-rail', 'topbar', 'notifications', 'whatsnew', 'panel-states', 'drawer-states',
] as const;

const LEGACY_CODE_INDEX = new Map<string, number>(LEGACY_CODE_ORDER.map((id, i) => [id, i]));

/* Every tile on /components in default rendered page order (71 tiles across 8 sections; holes(4)=0, holes(2)=0). */
export const SAMPLED = [
  /* Spatial Glass (4) */
  'spatial-bento', 'spatial-chrome', 'glass-well', 'glass',
  /* Actions & Controls (12) */
  'button', 'copy-button', 'action-button', 'hold-button', 'seg', 'fchip', 'search', 'spacing', 'menu', 'rowmenu', 'range', 'range-menu',
  /* Forms & Inputs (8) */
  'field', 'form-error-summary', 'combobox', 'select', 'secret', 'switch', 'sel-two-line', 'permission-picking',
  /* Navigation (6) */
  'crumbsdoc', 'pagerdoc', 'tabs', 'navshell', 'stepper', 'topnav',
  /* Overlays & Dialogs (6) */
  'modal', 'erase', 'sheet', 'drawer', 'popover', 'tooltip',
  /* Data Display (11) */
  'card', 'rows', 'table', 'table-pin', 'bounded', 'bulk', 'stat', 'chart', 'accdoc', 'kv', 'tline',
  /* Feedback & Status (9) */
  'badge', 'toast', 'feedback-pill', 'banner', 'calloutdoc', 'progressdoc', 'skeleton', 'emptydoc', 'state-view',
  /* Console & Workspace (15) */
  'sidenav', 'accordion-nav', 'shell', 'shell-rail', 'switcher', 'capsule', 'dock', 'dock-rail',
  'topbar', 'notifications', 'whatsnew', 'panel-states', 'drawer-states', 'live-activity', 'command-bar',
];

export type ComponentCategory = 'All' | 'Spatial Glass' | 'Controls' | 'Forms' | 'Navigation' | 'Overlays' | 'Data' | 'Feedback' | 'Console';
const CATEGORIES: ReadonlyArray<ComponentCategory> = ['All', 'Spatial Glass', 'Controls', 'Forms', 'Navigation', 'Overlays', 'Data', 'Feedback', 'Console'];

interface TileMeta {
  id: string;
  label: string;
  category: Exclude<ComponentCategory, 'All'>;
  size: TileSize;
  keywords: string;
}

const TILE_CATALOG: ReadonlyArray<TileMeta> = [
  /* Spatial Glass (4): [xl, m, m, xl] */
  { id: 'spatial-bento', label: 'Spatial Bento', category: 'Spatial Glass', size: 'xl', keywords: 'spatial glass z0 stage bento grid tile platter frost gaze fresnel' },
  { id: 'spatial-chrome', label: 'Spatial Dock + Pills', category: 'Spatial Glass', size: 'm', keywords: 'spatial dock z2 heavy frost command pill clear crystal capsule' },
  { id: 'glass-well', label: 'Glass Well', category: 'Spatial Glass', size: 'm', keywords: 'inset well reading prose 65ch recessed form platter' },
  { id: 'glass', label: 'Glass panel', category: 'Spatial Glass', size: 'xl', keywords: 'spatial glass volumetric frost requests translucent' },
  /* Controls (12): [m, m, m, m, m, m, m, m, m, m, xl, xl] */
  { id: 'button', label: 'Button', category: 'Controls', size: 'm', keywords: 'cta action primary secondary ghost destructive loading disabled' },
  { id: 'copy-button', label: 'Copy button', category: 'Controls', size: 'm', keywords: 'clipboard copy token code' },
  { id: 'action-button', label: 'Action button', category: 'Controls', size: 'm', keywords: 'tactile haptic async promise pending shimmer check error shake retry' },
  { id: 'hold-button', label: 'Hold button', category: 'Controls', size: 'm', keywords: 'tactile haptic destructive hold confirm progress fill 900ms' },
  { id: 'seg', label: 'Segmented control', category: 'Controls', size: 'm', keywords: 'radiogroup toggle switch period' },
  { id: 'fchip', label: 'Filter chips', category: 'Controls', size: 'm', keywords: 'chip pill filter multi count' },
  { id: 'search', label: 'Search', category: 'Controls', size: 'm', keywords: 'searchbox input query shortcut' },
  { id: 'spacing', label: 'Spacing utilities', category: 'Controls', size: 'm', keywords: 'seam scale margin gap mt mb' },
  { id: 'menu', label: 'Menu', category: 'Controls', size: 'm', keywords: 'dropdown actions menuitem popover' },
  { id: 'rowmenu', label: 'Row menu', category: 'Controls', size: 'm', keywords: 'inline table cell status radio' },
  { id: 'range', label: 'Date range', category: 'Controls', size: 'xl', keywords: 'calendar presets compare custom period' },
  { id: 'range-menu', label: 'Range menu', category: 'Controls', size: 'xl', keywords: 'date picker dropdown compact period' },
  /* Forms (8): [m, m, m, m, xl, m, m, xl] */
  { id: 'field', label: 'Field', category: 'Forms', size: 'm', keywords: 'input label help error disabled form' },
  { id: 'form-error-summary', label: 'Form error summary', category: 'Forms', size: 'm', keywords: 'validation alert summary jump link' },
  { id: 'combobox', label: 'Combobox', category: 'Forms', size: 'm', keywords: 'autocomplete select search tags multiselect' },
  { id: 'select', label: 'Select + textarea', category: 'Forms', size: 'm', keywords: 'dropdown native multiline notes' },
  { id: 'secret', label: 'Secret field', category: 'Forms', size: 'xl', keywords: 'password api key token write-only replace' },
  { id: 'switch', label: 'Checkbox + switch', category: 'Forms', size: 'm', keywords: 'toggle boolean selection control' },
  { id: 'sel-two-line', label: 'Two-line choice', category: 'Forms', size: 'm', keywords: 'radio fieldset description role' },
  { id: 'permission-picking', label: 'Permission picking', category: 'Forms', size: 'xl', keywords: 'checklist roles access matrix' },
  /* Navigation (6): [m, m, m, m, xl, xl] */
  { id: 'crumbsdoc', label: 'Breadcrumbs', category: 'Navigation', size: 'm', keywords: 'path hierarchy ancestor links' },
  { id: 'pagerdoc', label: 'Pagination', category: 'Navigation', size: 'm', keywords: 'pager pages next prev ellipsis' },
  { id: 'tabs', label: 'Tabs', category: 'Navigation', size: 'm', keywords: 'tabbar tablist sections' },
  { id: 'navshell', label: 'Navshell', category: 'Navigation', size: 'm', keywords: 'mobile bottom bar glass tab' },
  { id: 'stepper', label: 'Stepper', category: 'Navigation', size: 'xl', keywords: 'wizard steps flow progress multi-step' },
  { id: 'topnav', label: 'Top navigation', category: 'Navigation', size: 'xl', keywords: 'header nav bar active link' },
  /* Overlays (6): [xl, xl, m, m, m, m] */
  { id: 'modal', label: 'Modal', category: 'Overlays', size: 'xl', keywords: 'dialog confirm alertdialog split-end' },
  { id: 'erase', label: 'Confirm to erase', category: 'Overlays', size: 'xl', keywords: 'destructive typed phrase delete dialog' },
  { id: 'sheet', label: 'Sheet', category: 'Overlays', size: 'm', keywords: 'bottom mobile dialog grab handle' },
  { id: 'drawer', label: 'Drawer', category: 'Overlays', size: 'm', keywords: 'side panel slide-over inspector dialog' },
  { id: 'popover', label: 'Popover', category: 'Overlays', size: 'm', keywords: 'anchored floating glass dialog' },
  { id: 'tooltip', label: 'Tooltip', category: 'Overlays', size: 'm', keywords: 'hover focus hint tipbox' },
  /* Data (11): [m, m, xl, xl, xl, xl, xl, m, m, xl, xl] */
  { id: 'card', label: 'Card', category: 'Data', size: 'm', keywords: 'matte surface header body footer' },
  { id: 'rows', label: 'List rows + identity', category: 'Data', size: 'm', keywords: 'lrow avatar avc avstack metaline' },
  { id: 'table', label: 'Table', category: 'Data', size: 'xl', keywords: 'data-table grid rows numeric ident' },
  { id: 'table-pin', label: 'Pinned table header', category: 'Data', size: 'xl', keywords: 'sticky thead scroll box' },
  { id: 'bounded', label: 'Bounded section', category: 'Data', size: 'xl', keywords: 'cap 5 rows show all overflow' },
  { id: 'bulk', label: 'Bulk selection', category: 'Data', size: 'xl', keywords: 'bulkbar checkbox toolbar indeterminate' },
  { id: 'stat', label: 'Stat tile', category: 'Data', size: 'xl', keywords: 'kpi metric numeral unit tabular' },
  { id: 'chart', label: 'Chart card', category: 'Data', size: 'm', keywords: 'bars viz takeaway graph' },
  { id: 'accdoc', label: 'Content accordion', category: 'Data', size: 'm', keywords: 'details summary disclosure faq' },
  { id: 'kv', label: 'Read-only field list', category: 'Data', size: 'xl', keywords: 'dl dt dd key value unset' },
  { id: 'tline', label: 'Timeline', category: 'Data', size: 'xl', keywords: 'activity feed log history events' },
  /* Feedback (9): [m, m, xl, m, m, m, m, m, m] */
  { id: 'badge', label: 'Badge', category: 'Feedback', size: 'm', keywords: 'status chip verified pending failing draft' },
  { id: 'toast', label: 'Toast', category: 'Feedback', size: 'm', keywords: 'notification undo snackbar status alert promise stack drain' },
  { id: 'feedback-pill', label: 'Feedback pill', category: 'Feedback', size: 'xl', keywords: 'tactile fpill dynamic glass acknowledgement status pending success error' },
  { id: 'banner', label: 'Banner', category: 'Feedback', size: 'm', keywords: 'netbar offline system alert inline' },
  { id: 'calloutdoc', label: 'Callout', category: 'Feedback', size: 'm', keywords: 'notice warning info inline' },
  { id: 'progressdoc', label: 'Progress', category: 'Feedback', size: 'm', keywords: 'bar determinate indeterminate loading' },
  { id: 'skeleton', label: 'Skeleton', category: 'Feedback', size: 'm', keywords: 'shimmer placeholder loading row' },
  { id: 'emptydoc', label: 'Empty state', category: 'Feedback', size: 'm', keywords: 'zero state placeholder cta' },
  { id: 'state-view', label: 'State view', category: 'Feedback', size: 'm', keywords: 'empty filtered error denied offline recovery' },
  /* Console (15): [m, m, xl, xl, l, l, xl, xl, xl, xl, xl, xl, xl, m, m] */
  { id: 'sidenav', label: 'Console navigation · flat', category: 'Console', size: 'm', keywords: 'sidebar snav grouplabel count' },
  { id: 'accordion-nav', label: 'Console navigation · accordion', category: 'Console', size: 'm', keywords: 'collapsible sgroup sidebar' },
  { id: 'shell', label: 'Console shell', category: 'Console', size: 'xl', keywords: 'cshell cside cmain app layout' },
  { id: 'shell-rail', label: 'Console shell · rail', category: 'Console', size: 'xl', keywords: 'collapsed 72px railtip sidebar' },
  { id: 'switcher', label: 'Org switcher', category: 'Console', size: 'l', keywords: 'organization workspace otile logo wordmark' },
  { id: 'capsule', label: 'Account capsule', category: 'Console', size: 'l', keywords: 'user profile menu avatar settings' },
  { id: 'dock', label: 'Tenant dock', category: 'Console', size: 'xl', keywords: 'cdock multi-tenant rail workspace' },
  { id: 'dock-rail', label: 'Tenant dock · rail', category: 'Console', size: 'xl', keywords: 'cdock collapsed sidebar' },
  { id: 'topbar', label: 'Top bar', category: 'Console', size: 'xl', keywords: 'tbar breadcrumbs search notifications guides' },
  { id: 'notifications', label: 'Notifications', category: 'Console', size: 'xl', keywords: 'bell popover unread mark read' },
  { id: 'whatsnew', label: "What's new", category: 'Console', size: 'xl', keywords: 'changelog release notes drawer' },
  { id: 'panel-states', label: 'Notification states', category: 'Console', size: 'xl', keywords: 'loading empty error panel' },
  { id: 'drawer-states', label: "What's new states", category: 'Console', size: 'xl', keywords: 'loading empty error release drawer' },
  { id: 'live-activity', label: 'Live activity', category: 'Console', size: 'm', keywords: 'jobs progress capsule ring background' },
  { id: 'command-bar', label: 'Command bar', category: 'Console', size: 'm', keywords: 'cmdk palette search ask shortcut' },
];

const TILE_BY_ID = new Map(TILE_CATALOG.map((t) => [t.id, t]));

/* Inline HTML code samples for the 16 3.x / Stage-B tiles not present in frozen site/components.html. */
const STAGE_B_CODE: Record<string, string> = {
  'spatial-bento': `<div class="z0-stage">\n  <div class="bento-grid" data-cols="3">\n    <div class="bento-tile glass-z1" data-span="2" data-interactive="true" data-gaze-target="">\n      <span class="grouplabel">Z1 Medium Frost</span>\n      <div class="kpi-value">99.98%</div>\n    </div>\n    <div class="bento-tile glass-z1" data-span="1" data-interactive="true" data-gaze-target="">\n      <span class="grouplabel">Platter</span>\n      <div class="kpi-value">4.4ms</div>\n    </div>\n  </div>\n</div>`,
  'spatial-chrome': `<nav class="spatial-dock glass-z2" aria-label="Spatial workspace">\n  <button type="button" class="cmd-pill glass-pill" data-frost-tier="clear" data-active="true" aria-pressed="true">Overview</button>\n  <button type="button" class="cmd-pill glass-pill" data-frost-tier="clear" aria-pressed="false">Telemetry</button>\n  <button type="button" class="cmd-pill glass-pill" data-frost-tier="clear" aria-pressed="false">Deploy</button>\n</nav>`,
  'glass-well': `<div class="bento-tile glass-z1" data-span="full" data-gaze-target="false">\n  <div class="glass-well glass-well-reading">\n    <span class="grouplabel">Reading well · 65ch</span>\n    <p>Stated dose beside measured assay on a calm recessed well.</p>\n  </div>\n  <div class="glass-well">\n    <div class="field">\n      <label for="env">Environment</label>\n      <input id="env" value="prod-us-west">\n    </div>\n  </div>\n</div>`,
  'copy-button': `<button type="button" class="copy-btn">\n  <span>Copy install</span>\n</button>`,
  'action-button': `<button type="button" class="btn btn-primary action-btn" data-state="idle">\n  <span class="action-btn-grid">\n    <span class="action-btn-slot">Save changes</span>\n  </span>\n</button>`,
  'hold-button': `<button type="button" class="btn btn-destructive hold-btn" data-holding="false" data-state="idle">\n  <span class="hold-fill" aria-hidden="true"></span>\n  <span class="hold-label">Hold to delete</span>\n</button>`,
  'feedback-pill': `<div class="fpill" role="status" aria-live="polite" aria-atomic="true" data-state="success">\n  <svg class="tactile-check" width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8.5 6.6 11.8 12.8 4.6"/></svg>\n  <span class="fpill-label">Saved</span>\n</div>`,
  'form-error-summary': `<div class="field-summary" role="alert" aria-labelledby="err-sum-t" tabindex="-1">\n  <div id="err-sum-t" class="field-summary-title">Fix 2 errors to continue</div>\n  <ul class="field-summary-list">\n    <li><a href="#doc-email">Work email: Enter a valid work email address.</a></li>\n    <li><a href="#doc-client">Client: Enter the legal entity name.</a></li>\n  </ul>\n</div>`,
  combobox: `<div class="field">\n  <label for="cb-region">Region</label>\n  <div class="combo">\n    <div class="combo-box">\n      <input id="cb-region" class="combo-input" role="combobox" aria-expanded="false" aria-controls="cb-region-list" aria-autocomplete="list" placeholder="Filter regions">\n    </div>\n    <ul id="cb-region-list" class="combo-list" role="listbox" hidden></ul>\n  </div>\n</div>`,
  drawer: `<dialog class="drawer" aria-labelledby="dr-t">\n  <div class="drawer-hd">\n    <h2 id="dr-t" class="hd-title">Quote 2081</h2>\n    <button type="button" class="btn btn-ghost icon" aria-label="Close">×</button>\n  </div>\n  <div class="drawer-bd" tabindex="0"><p>Inspect provenance and edit terms.</p></div>\n  <div class="drawer-ft">\n    <button type="button" class="btn btn-secondary">Cancel</button>\n    <button type="button" class="btn btn-primary">Save changes</button>\n  </div>\n</dialog>`,
  popover: `<div class="menu">\n  <button type="button" class="btn btn-secondary" aria-haspopup="dialog" aria-expanded="false">Filter status</button>\n  <div class="popover" role="dialog" aria-labelledby="pop-t" hidden>\n    <div class="popover-hd"><h3 id="pop-t">Display filters</h3></div>\n    <div class="popover-bd">...</div>\n    <div class="popover-ft">\n      <button type="button" class="btn btn-secondary sm">Reset</button>\n      <button type="button" class="btn btn-primary sm">Apply</button>\n    </div>\n  </div>\n</div>`,
  banner: `<div class="banner info" role="status">\n  <div class="banner-tx"><b>Rate card v18 active.</b> New quotes inherit updated freight tiers.</div>\n  <div class="banner-acts"><button type="button" class="btn btn-secondary sm">Review</button></div>\n</div>\n<div class="banner warn" role="status">\n  <div class="banner-tx"><b>Reconnecting.</b> Edits are queued locally until the link returns.</div>\n  <div class="banner-acts"><button type="button" class="btn btn-secondary sm">Retry</button></div>\n</div>`,
  'state-view': `<section class="state-view" data-kind="empty" aria-labelledby="sv-t">\n  <span class="state-view-icon" aria-hidden="true">...</span>\n  <h3 id="sv-t" class="state-view-title">No deployments yet</h3>\n  <p class="state-view-desc">Connect a repository to run your first build.</p>\n  <div class="state-view-acts">\n    <button type="button" class="btn btn-primary">New deploy</button>\n  </div>\n</section>`,
  stepper: `<ol class="stepper" aria-label="Quote workflow">\n  <li class="stepper-item" data-state="done"><span class="stepper-num">1</span><span class="stepper-label">Scope</span><span class="stepper-line" aria-hidden="true"></span></li>\n  <li class="stepper-item" aria-current="step"><span class="stepper-num">2</span><span class="stepper-label">Pricing</span><span class="stepper-line" aria-hidden="true"></span></li>\n  <li class="stepper-item"><span class="stepper-num">3</span><span class="stepper-label">Provenance</span><span class="stepper-line" aria-hidden="true"></span></li>\n  <li class="stepper-item"><span class="stepper-num">4</span><span class="stepper-label">Issue</span></li>\n</ol>`,
  'live-activity': `<button type="button" class="lact" data-state="running" aria-expanded="false">\n  <span class="lact-ring" aria-hidden="true"><svg viewBox="0 0 24 24"><circle class="lact-track" cx="12" cy="12" r="9"/><circle class="lact-arc" cx="12" cy="12" r="9"/></svg></span>\n  <span class="lact-tx"><span class="lact-name">Deploy studio</span><span class="lact-pc">64%</span></span>\n  <span class="lact-more">+2</span>\n</button>`,
  'command-bar': `<button type="button" class="searchbox cmdk-trigger">\n  <span>Search or ask...</span>\n  <kbd class="cmdk-kbd">⌘K</kbd>\n</button>`,
};

/* The studio's own VERSEVA emblem for an org tile, its clip ids made unique per use. */
const emblem = (prefix: string, after = '') => ({ __html: EMBLEM.replaceAll('vmk-', `${prefix}-`) + after });

let samples: Promise<string[]> | undefined;
const sample = (id: string) => {
  if (STAGE_B_CODE[id]) return STAGE_B_CODE[id];
  const idx = LEGACY_CODE_INDEX.get(id) ?? -1;
  return () => (samples ??= import('./components.code.json').then((m) => m.default, (e) => { samples = undefined; throw e; })).then((c) => c[idx]);
};

let specs: Promise<Record<string, SpecimenInspect>> | undefined;
const inspectFor = (id: string) => () => (specs ??= import('./components.inspect').then((m) => m.COMPONENT_INSPECT, (e) => { specs = undefined; throw e; })).then((m) => m[id]);

const SpecimenTile = (props: SpecimenTileProps) => (
  <BaseSpecimenTile
    level={props.level ?? 3}
    inspect={props.id ? inspectFor(props.id) : undefined}
    brief={props.brief ?? true}
    {...props}
  />
);

export const INSTALL = "<link rel=\"stylesheet\" href=\"node_modules/@verseva/design/tokens.css\">\n<link rel=\"stylesheet\" href=\"node_modules/@verseva/design/components.css\">\n\n<!-- consumer surfaces boot light: -->\n<html data-theme=\"light\">\n\n<!-- enforce before you ship: -->\nnpx verseva-gate --tokens node_modules/@verseva/design/tokens.css src\n\n<!-- React, source-distribution (the shadcn model): components land in\n     YOUR project as source you own -->\nnpx verseva init\nnpx verseva add button field toast console-nav\nnpx verseva block add quote-tool";

/* The secret field's six states, mirroring react/secret-field.tsx A1.3 markup verbatim. */
const SECRET_STATES = [
  { name: 'Unset', id: 'sk-unset' },
  { name: 'Typing', id: 'sk-typing', filled: true },
  { name: 'Saving', id: 'sk-saving', filled: true, busy: true },
  { name: 'Set', id: 'sk-set', stored: true, view: true },
  { name: 'Replacing', id: 'sk-replacing', stored: true },
  { name: 'Error', id: 'sk-error', stored: true, filled: true, error: true },
] as const satisfies ReadonlyArray<{ name: string; id: string; stored?: boolean; view?: boolean; filled?: boolean; busy?: boolean; error?: boolean }>;
const SECRET_DEMO = 'demo-value-for-specimen-only';

function SecretSpecimen({ name, id, stored = false, view = false, filled = false, busy = false, error = false }: { name: string; id: string; stored?: boolean; view?: boolean; filled?: boolean; busy?: boolean; error?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = inputRef.current;
    if (!el || !filled) return;
    el.value = SECRET_DEMO;
    return () => { el.value = ''; };
  }, [filled]);

  return (
    <div className="secret-state">
      <span className="grouplabel">{name}</span>
      <div className="specimen" inert>
        <div className={error ? 'field error' : 'field'}>
          <div className="chiprow">
            {view
              ? <span id={`${id}-l`} style={{ fontSize: '0.875rem', fontWeight: 500 }}>Access token</span>
              : <label htmlFor={id} id={`${id}-l`}>Access token</label>}
            {stored && (
              <span className="badge ok">
                <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3.5 8.5l3 3 6-7" /></svg>
                Set
              </span>
            )}
          </div>
          {!view && <input ref={inputRef} id={id} type="password" autoComplete="off" autoCapitalize="off" spellCheck="false" data-1p-ignore="" data-lpignore="true" data-bwignore="" data-form-type="other" disabled={busy} aria-invalid={error || undefined} aria-describedby={error ? `${id}-e` : undefined} />}
          {error && <p className="help" id={`${id}-e`} role="alert">The provider rejected this token. Paste a new one.</p>}
          {view ? (
            <div className="chiprow">
              <button type="button" className="btn btn-secondary sm" aria-describedby={`${id}-l`}>Replace token</button>
            </div>
          ) : (
            <div className="form-ft">
              {(stored || busy) && <button type="button" className="btn btn-ghost sm" aria-describedby={`${id}-l`}>Cancel</button>}
              <button type="button" className="btn btn-primary sm" disabled={!busy && !filled} aria-busy={busy || undefined} aria-describedby={`${id}-l`}>
                {busy ? (
                  <span style={{ display: 'inline-grid', placeItems: 'center' }}>
                    <span style={{ gridArea: '1 / 1', visibility: 'hidden' }} aria-hidden="true">Save token</span>
                    <span className="spinner" style={{ gridArea: '1 / 1' }} aria-hidden="true" />
                    <span className="sr-only">Saving</span>
                  </span>
                ) : 'Save token'}
              </button>
            </div>
          )}
          <span className="sr-only" role="status" aria-live="polite">{busy ? 'Saving' : null}</span>
        </div>
      </div>
    </div>
  );
}

/* The bounded specimen's rows: one list, cut to each state's length (0, 3, the cap, the cap plus 40), and whole in the table. */
const QUOTE_CLIENTS = ['Northline Foods', 'Harbor Botanics', 'Cedar Mills', 'Alder Freight', 'Juniper Labs'];
const QUOTES = Array.from({ length: 45 }, (_, i) => ({ id: `Q-${2081 - i}`, client: QUOTE_CLIENTS[i % 5], amount: (48220 - i * 917).toLocaleString('en-US', { minimumFractionDigits: 2 }) }));
const BOUNDED_CAP = 5;

function BoundedSpecimen({ id, name, rows }: { id: string; name: string; rows: number }) {
  return (
    <section className="bounded" aria-labelledby={id}>
      <h3 className="bounded-name" id={id}>{name}</h3>
      <div className="lrows bounded-rows">
        {QUOTES.slice(0, rows).map((q) => (
          <div className="lrow" key={q.id}>
            <span className="tx">
              <b>{q.id}</b>
              <span className="metaline">{q.client}</span>
            </span>
            <span className="val">{q.amount}</span>
          </div>
        ))}
      </div>
      <div className="bounded-foot">
        <p className="bounded-more" role="status">{rows > BOUNDED_CAP ? `+${rows - BOUNDED_CAP} more` : null}</p>
        {rows >= BOUNDED_CAP && <button className="btn btn-secondary sm bounded-all" type="button" aria-label={`Show all ${name}`}>Show all</button>}
      </div>
    </section>
  );
}

/* The tenant dock beside the console shell: the same frame twice, the sidebar expanded and as the rail. */
const DOCK_TENANTS = [
  { name: 'Halden Group', glyph: true, count: 14 },
  { name: 'VERSEVA', emblem: true },
  { name: 'Meridian Holdings', init: 'MH', count: 3 },
  { name: 'Saltmarsh Partners', init: 'SP' },
] as const satisfies ReadonlyArray<{ name: string; glyph?: boolean; emblem?: boolean; init?: string; count?: number }>;
const STROKE = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

function DockSpecimen({ rail = false }: { rail?: boolean }) {
  const k = rail ? 'dkr' : 'dk';
  const [currentIdx, setCurrentIdx] = useState(0);
  return (
    <div className="shellframe">
      <div className="cshell">
        <a className="skip" href={`#${k}-main`}>Skip to content</a>
        <nav className="cdock" aria-label="Groups">
          <ul className="cdock-list" role="list">
            {DOCK_TENANTS.map((t, i) => (
              <li key={t.name}>
                <button
                  type="button"
                  className="cdock-tile"
                  aria-label={t.name}
                  aria-current={i === currentIdx ? 'true' : undefined}
                  data-tip={t.name}
                  onClick={() => setCurrentIdx(i)}
                >
                  {'init' in t
                    ? <span className="otile init" aria-hidden="true">{t.init}</span>
                    : 'emblem' in t
                      ? <span className="otile" aria-hidden="true" dangerouslySetInnerHTML={emblem(`vmk-${k}`)} />
                      : <span className="otile" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.5 19 9.5 6l4.2 9 2.3-5 4.5 9z"></path></svg></span>}
                  <span className="cdock-name" aria-hidden="true">{t.name}</span>
                  {'count' in t && <span className="cdock-cnt" aria-hidden="true">{t.count}</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="cside" id={`${k}-side`} role="region" aria-label="Sidebar" data-collapsed={rail ? '' : undefined}>
          <button type="button" className="switcher" data-tip="Northwind Labs">
            <span className="otile" aria-hidden="true">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10h-7a3 3 0 0 1-3-3z"></path></svg>
            </span>
            <span className="oname">{"Northwind Labs "}<small>Owner</small></span>
            <svg className="chev" {...STROKE}><path d="m7 15 5 5 5-5M7 9l5-5 5 5"></path></svg>
          </button>
          <div className="cside-nav">
            <div className="sgroup">
              <div className="grouplabel">Operate</div>
              <nav className="snav" aria-label="Operate">
                <a href="#overview" aria-current="page">
                  <svg {...STROKE}><rect x="3" y="3" width="7" height="9" rx="1.5"></rect><rect x="14" y="3" width="7" height="5" rx="1.5"></rect><rect x="14" y="12" width="7" height="9" rx="1.5"></rect><rect x="3" y="16" width="7" height="5" rx="1.5"></rect></svg>
                  <span className="nl">Overview</span>
                </a>
                {' '}
                <a href="#quotes">
                  <svg {...STROKE}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5M9 13h6M9 17h4"></path></svg>
                  <span className="nl">Quotes</span>
                  <span className="cnt">18</span>
                </a>
                {' '}
                <a href="#holds">
                  <svg {...STROKE}><path d="M5 21V4h11l-1.5 4L16 12H5"></path></svg>
                  <span className="nl">Holds</span>
                  <span className="cnt hot">2</span>
                </a>
              </nav>
            </div>
          </div>
          <div className="cside-ft">
            <button type="button" className="collapse-row" aria-controls={`${k}-side`} aria-keyshortcuts="[" aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'} data-tip="Expand sidebar">
              <svg {...STROKE}><rect x="3" y="4" width="18" height="16" rx="2.5"></rect><path d="M9 4v16"></path></svg>
              <span>Collapse</span>
              <kbd aria-hidden="true">[</kbd>
            </button>
            <div className="capsule">
              <button type="button" className="acct" data-tip="Kai Webb">
                <span className="avc" aria-hidden="true">KW</span>
                <span className="who"><b>Kai Webb</b>{' '}<small>kai@northwind.example</small></span>
              </button>
              {' '}
              <button type="button" className="ibtn" aria-label="Settings" data-tip="Settings">
                <svg {...STROKE}><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
              </button>
            </div>
            <button type="button" className="platform" aria-label="Quarry v0.3.0, What's new" data-tip="Quarry v0.3.0">
              <span className="pmark" aria-hidden="true">
                <svg viewBox="0 0 22 14" aria-hidden="true"><rect width="22" height="3.4" rx="1.7" fill="currentColor"></rect><rect x="3" y="5.3" width="16" height="3.4" rx="1.7" fill="currentColor"></rect><rect x="6" y="10.6" width="10" height="3.4" rx="1.7" fill="currentColor"></rect></svg>
              </span>
              <span className="v">v0.3.0</span>
            </button>
          </div>
        </div>
        <div className="cmain">
          <header className="tbar">
            <nav className="crumbs" aria-label="Breadcrumb">
              <a href="#overview">Operate</a>
              <span className="sep" aria-hidden="true">/</span>
              <span aria-current="page">Overview</span>
            </nav>
            <div className="searchbox">
              <svg {...STROKE}><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
              <input type="search" aria-label="Search" placeholder="Search quotes, clients" />
              <kbd aria-hidden="true">⌘K</kbd>
            </div>
            <div className="tbar-end">
              <button type="button" className="ibtn" aria-label="Notifications, 3 unread">
                <svg {...STROKE}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                <span className="num" aria-hidden="true">3</span>
              </button>
              {' '}
              <button type="button" className="ibtn" aria-label="Guides, What's new unread">
                <svg {...STROKE}><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"></path></svg>
                <span className="dot" aria-hidden="true"></span>
              </button>
            </div>
          </header>
          <div className="cbody" id={`${k}-main`} tabIndex={-1}>
            <div className="statrow">
              <div className="stat glass"><div className="num">18</div><div className="lbl">Open quotes</div></div>
              <div className="stat glass"><div className="num">2</div><div className="lbl">Holds</div></div>
            </div>
          </div>
        </div>
        <div className="railtip" aria-hidden="true" hidden></div>
      </div>
    </div>
  );
}

/* Live 3.3 Tactile Haptics specimens for /components (ActionButton, HoldButton, FeedbackPill, toast.promise). */
function ActionButtonSpecimen({ longText, stressErr }: { longText: boolean; stressErr: boolean }) {
  const [failMode, setFailMode] = useState(false);
  const willReject = stressErr || failMode;

  const runPrimary = () =>
    new Promise<void>((resolve, reject) => {
      setTimeout(() => {
        if (willReject) reject(new Error('Gateway rejected update'));
        else resolve();
      }, 600);
    });

  const runSecondary = () =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, 500);
    });

  return (
    <div className="demo">
      <div className="specimen tactile-row">
        <ActionButton
          variant="primary"
          pendingLabel="Saving..."
          successLabel="Saved"
          errorLabel="Failed · Retry"
          onClick={runPrimary}
        >
          {longText ? 'Commit verified ledger changes' : 'Save changes'}
        </ActionButton>
        <ActionButton
          variant="secondary"
          pendingLabel="Syncing..."
          successLabel="Synced"
          onClick={runSecondary}
        >
          Sync ledger
        </ActionButton>
        <button
          type="button"
          className="fchip"
          aria-pressed={willReject}
          onClick={() => setFailMode((v) => !v)}
        >
          {willReject ? 'Mode: Reject' : 'Mode: Resolve'}
        </button>
      </div>
    </div>
  );
}

function HoldButtonSpecimen({ longText }: { longText: boolean }) {
  const [gen, setGen] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const initHoldStyle = { '--hold-p': '0' } as React.CSSProperties;

  return (
    <div className="demo">
      <div className="specimen tactile-row">
        <HoldButton
          key={`del-${gen}`}
          duration={900}
          variant="destructive"
          holdingLabel="Keep holding..."
          shortHoldLabel="Hold longer"
          confirmedLabel="Deleted"
          style={initHoldStyle}
          onConfirm={() => setConfirmed(true)}
        >
          {longText ? 'Hold to delete Northline workspace' : 'Hold to delete'}
        </HoldButton>
        <HoldButton
          key={`rev-${gen}`}
          duration={900}
          variant="secondary"
          holdingLabel="Keep holding..."
          shortHoldLabel="Hold longer"
          confirmedLabel="Revoked"
          style={initHoldStyle}
          onConfirm={() => setConfirmed(true)}
        >
          Hold to revoke
        </HoldButton>
        <button
          type="button"
          className="btn btn-ghost sm"
          disabled={!confirmed}
          onClick={() => {
            setConfirmed(false);
            setGen((g) => g + 1);
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}

function FeedbackPillSpecimen({ longText }: { longText: boolean }) {
  const pill = useFeedbackPill(2000);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
  }, []);

  const triggerCycle = (outcome: 'success' | 'error') => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    pill.pending('Syncing batch...');
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (outcome === 'success') pill.success(longText ? 'Batch provenance verified and saved' : 'Batch synced');
      else pill.error('Sync failed · Retry');
    }, 600);
  };

  return (
    <div className="demo">
      <div className="specimen fpill-spec">
        <div className="fpill-preview-row">
          <FeedbackPill state="pending" label="Syncing..." className="fpill-inline" />
          <FeedbackPill state="success" label={longText ? 'Batch provenance verified' : 'Saved'} className="fpill-inline" />
          <FeedbackPill state="error" label="Sync failed · Retry" className="fpill-inline" />
        </div>
        <div className="fpill-live-bar">
          <div className="fpill-live-ctls">
            <button type="button" className="btn btn-secondary sm" onClick={() => triggerCycle('success')}>
              Run resolve
            </button>
            <button type="button" className="btn btn-ghost sm" onClick={() => triggerCycle('error')}>
              Run error
            </button>
            <button type="button" className="btn btn-ghost sm" disabled={pill.state === 'idle'} onClick={pill.clear}>
              Clear
            </button>
          </div>
          <div className="fpill-live-stage">
            <FeedbackPill {...pill.props} className="fpill-inline" />
            {pill.state === 'idle' && <span className="live-note">Idle</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

function ToastPromiseBarInner({ stressErr }: { stressErr: boolean }) {
  const toast = useToast();
  const runPromise = (fail: boolean) => {
    const job = new Promise<string>((resolve, reject) => {
      setTimeout(() => {
        if (fail) reject(new Error('HTTP 503'));
        else resolve('Quote Q-2085 issued.');
      }, 650);
    });
    void toast
      .promise(job, {
        loading: 'Issuing quote...',
        success: (msg) => msg,
        error: (err) => `Issue failed: ${err instanceof Error ? err.message : 'retry'}`,
      })
      .catch(() => {});
  };
  return (
    <div className="toast-promise-bar">
      <button type="button" className="btn btn-secondary sm" onClick={() => runPromise(stressErr)}>
        Promise · OK
      </button>
      <button type="button" className="btn btn-ghost sm" onClick={() => runPromise(true)}>
        Promise · Fail
      </button>
    </div>
  );
}

function ToastPromiseBar({ stressErr }: { stressErr: boolean }) {
  return (
    <ToastProvider>
      <ToastPromiseBarInner stressErr={stressErr} />
    </ToastProvider>
  );
}

/* Date range specimens: fixed dates (the week of 23 Nov 2026) and whole weeks, Monday to Sunday. */
const RANGE_PRESETS = [
  { value: '7', label: 'This week', from: '2026-11-23', to: '2026-11-29' },
  { value: '28', label: '4 weeks', from: '2026-11-02', to: '2026-11-29' },
  { value: '91', label: '13 weeks', from: '2026-08-31', to: '2026-11-29' },
];
const RANGE_WEEK: DateRangeValue = { range: '7', from: '2026-11-23', to: '2026-11-29', compare: false };
const DAY_MS = 864e5;
const snapWeek = (date: string, edge: 'from' | 'to') => {
  const t = Date.parse(`${date}T00:00:00Z`);
  const monday = t - ((new Date(t).getUTCDay() + 6) % 7) * DAY_MS;
  return new Date(edge === 'from' ? monday : monday + 6 * DAY_MS).toISOString().slice(0, 10);
};
const rangeWeeks = (from: string, to: string) => {
  const n = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`) + DAY_MS) / (7 * DAY_MS));
  return `${n} ${n === 1 ? 'week' : 'weeks'}`;
};

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function RangeSpecimen({ name, typed, start = RANGE_WEEK, presets = RANGE_PRESETS, ...props }: { name: string; typed?: string; start?: DateRangeValue; presets?: DateRangeProps['presets'] } & Omit<DateRangeProps, 'value' | 'onChange' | 'presets'>) {
  const [value, setValue] = useState(start);
  const [emits, setEmits] = useState(0);
  const [typedStep, setTypedStep] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  /* Apply invalid typed range synchronously before first paint (zero post-mount CLS on scroll restore). */
  useIsoLayoutEffect(() => {
    if (!typed) return;
    const input = box.current?.querySelector<HTMLInputElement>('input[data-k="to"]');
    if (!input) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, typed);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    setTypedStep(1);
  }, [typed]);
  useIsoLayoutEffect(() => {
    if (!typed || typedStep !== 1) return;
    const input = box.current?.querySelector<HTMLInputElement>('input[data-k="to"]');
    if (!input) return;
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    setTypedStep(2);
  }, [typed, typedStep]);
  return (
    <div className="range-state">
      <span className="range-state-name">{name}</span>
      <div className="specimen" ref={box} data-value={JSON.stringify(value)} data-emits={emits}>
        <DateRange {...props} presets={presets} value={value} onChange={(v) => { setValue(v); setEmits((n) => n + 1); }} snap={snapWeek} min="2025-10-27" max="2026-11-29" />
      </div>
    </div>
  );
}

const SELECT_MACHINES: ReadonlyArray<SelectEntry> = [
  { value: 'line-12', label: 'Line 12 · 500ml', description: '1,240 units/hr · Calibrated', tone: 'ok' },
  { value: 'line-14', label: 'Line 14 · 1L', description: '980 units/hr · Calibrated', tone: 'ok' },
  { value: 'line-18', label: 'Line 18 · 250ml', description: '1,620 units/hr · Warmup', tone: 'warn' },
  { value: 'line-22', label: 'Line 22 · Bulk', description: 'Scheduled maintenance', tone: 'neutral', disabled: true },
];

const SELECT_ENVS: ReadonlyArray<SelectEntry> = [
  {
    group: 'Production',
    items: [
      { value: 'us-west-prod-01', label: 'US West Production', description: 'us-west-prod-01', hint: 'live', tone: 'ok', icon: <ShieldIcon size={16} /> },
      { value: 'eu-central-prod-01', label: 'EU Central Production', description: 'eu-central-prod-01', hint: 'live', tone: 'ok', icon: <CalendarIcon size={16} /> },
    ],
  },
  {
    group: 'Staging',
    items: [
      { value: 'us-east-stg-01', label: 'US East Staging', description: 'us-east-stg-01', hint: 'v3.4', tone: 'info', icon: <SparklesIcon size={16} /> },
      { value: 'eu-west-stg-02', label: 'EU West Staging', description: 'eu-west-stg-02', hint: 'v3.4', tone: 'warn', icon: <FilterIcon size={16} /> },
    ],
  },
  {
    group: 'Archive',
    items: [
      { value: 'archive-2026-q3', label: 'Archive 2026 Q3', description: 's3-archive', hint: 'ro', tone: 'neutral', icon: <LayersIcon size={16} /> },
      { value: 'purge-queue', label: 'Purge Queue', description: 'maintenance', hint: 'ro', tone: 'neutral', disabled: true, icon: <TrashIcon size={16} /> },
    ],
  },
];

const COMBO_REGIONS: ReadonlyArray<ComboboxOption> = [
  { value: 'us-west', label: 'US West', description: 'Portland, OR' },
  { value: 'us-east', label: 'US East', description: 'Virginia' },
  { value: 'eu-central', label: 'EU Central', description: 'Frankfurt' },
  { value: 'ap-northeast', label: 'AP Northeast', description: 'Tokyo' },
];

const COMBO_ASSIGNEES: ReadonlyArray<ComboboxOption> = [
  { value: 'sr', label: 'Sofia Reyes', description: 'Wholesale desk' },
  { value: 'bo', label: 'Ben Okafor', description: 'Operations' },
  { value: 'kw', label: 'Kai Webb', description: 'Pricing lead' },
  { value: 'hi', label: 'Hana Ito', description: 'Quality', disabled: true },
];

/* One header icon per category. */
const ICON = {
  spatial: tileIcon(<><rect x="3" y="4" width="18" height="16" rx="4" /><path d="M8 9h8M8 14h5" /></>),
  control: tileIcon(<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>),
  surface: tileIcon(<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 10h16" /></>),
  data: tileIcon(<><path d="M4 19h16" /><path d="M7 16v-5M12 16V7M17 16v-8" /></>),
  nav: tileIcon(<><path d="M4 6h16M4 12h10M4 18h6" /></>),
  console: tileIcon(<><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></>),
};

/* Every attribute of every imperative-script element, and the live state of its inputs, as rendered;
   put back on cleanup so a remount (route change, StrictMode) starts from the same DOM without
   clobbering React-controlled DateRange specimens (.range-ctl / [data-range]). */
function snapshot(root: HTMLElement, onCleanup: (fn: () => void) => void) {
  const attrs = [...root.querySelectorAll('*')]
    .filter((el) => !el.closest('.range-ctl, [data-range], .menu[data-menu-root="react"]'))
    .map((el) => [el, [...el.attributes].map((a) => [a.name, a.value] as const)] as const);
  const inputs = [...root.querySelectorAll('input')]
    .filter((i) => !i.closest('.range-ctl, [data-range], .menu[data-menu-root="react"]'))
    .map((i) => [i, i.checked, i.indeterminate, i.value] as const);
  onCleanup(() => {
    for (const [el, list] of attrs) {
      for (const a of [...el.attributes]) if (!list.some(([n]) => n === a.name)) el.removeAttribute(a.name);
      for (const [n, v] of list) if (el.getAttribute(n) !== v) el.setAttribute(n, v);
    }
    for (const [i, checked, indeterminate, value] of inputs) {
      i.checked = checked; i.indeterminate = indeterminate;
      if (i.type !== 'checkbox' && i.type !== 'radio' && i.value !== value) i.value = value;
    }
  });
}

/* Delegated legacy specimen interactions: safe across StrictMode remounts and live category filtering. */
export const script: ChapterScript = (root, signal, onCleanup) => {
  const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
    el.addEventListener(type, fn as EventListener, { signal });
  const keep = (el: Element) => { const kids = [...el.childNodes]; onCleanup(() => el.replaceChildren(...kids)); };
  snapshot(root, onCleanup);

  const syncBulk = (panel: HTMLElement) => {
    const all = panel.querySelector<HTMLInputElement>('thead .pick input');
    const boxes = [...panel.querySelectorAll<HTMLInputElement>('tbody .pick input')];
    const bar = panel.querySelector<HTMLElement>('.bulkbar');
    const count = bar?.querySelector('.count');
    if (!all || !bar || !count) return;
    const k = boxes.filter((b) => b.checked).length;
    boxes.forEach((b) => {
      const tr = b.closest('tr');
      if (!tr) return;
      if (b.checked) tr.setAttribute('aria-selected', 'true'); else tr.removeAttribute('aria-selected');
    });
    all.checked = k === boxes.length;
    all.indeterminate = k > 0 && k < boxes.length;
    bar.hidden = k === 0;
    count.textContent = `${k} selected`;
  };

  root.querySelectorAll<HTMLElement>('.menu.inline [aria-haspopup]').forEach((t) => keep(t));
  root.querySelectorAll<HTMLElement>('.bulk-demo').forEach((panel) => {
    const count = panel.querySelector('.bulkbar .count');
    if (count) keep(count);
    syncBulk(panel);
  });

  on(root, 'click', (e) => {
    const target = e.target as Element;

    /* Tabs (.tabbar) */
    const tab = target.closest('.tabbar [role="tab"]');
    if (tab) {
      const bar = tab.closest('.tabbar');
      bar?.querySelectorAll('[role="tab"]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      return;
    }

    /* Inline row menu radio items */
    const radio = target.closest('.menu.inline [role="menuitemradio"]');
    if (radio) {
      if (radio.getAttribute('aria-disabled') === 'true' || radio.getAttribute('aria-busy') === 'true') return;
      const menu = radio.closest('.menu.inline');
      const trigger = menu?.querySelector<HTMLElement>('[aria-haspopup]');
      const list = menu?.querySelector<HTMLElement>('.menu-list');
      if (!menu || !trigger || !list) return;
      menu.querySelectorAll('[role="menuitemradio"]').forEach((o) => o.setAttribute('aria-checked', String(o === radio)));
      const value = radio.cloneNode(true) as Element;
      value.querySelectorAll('.tick,.spinner').forEach((x) => x.remove());
      trigger.innerHTML = value.innerHTML;
      list.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.focus();
      return;
    }

    /* Standard static menu toggle (guard against DateRange [data-range] and React Menu [data-menu-root]) */
    const menuTrigger = target.closest('.menu [aria-haspopup]');
    if (menuTrigger) {
      const menu = menuTrigger.closest('.menu');
      if (menu && !menu.hasAttribute('data-range') && !menu.hasAttribute('data-menu-root')) {
        const list = menu.querySelector<HTMLElement>('.menu-list');
        if (list) {
          const open = list.hidden;
          list.hidden = !open;
          menuTrigger.setAttribute('aria-expanded', String(open));
          return;
        }
      }
    }

    /* Accordion console nav group toggle */
    const head = target.closest<HTMLElement>('.sgroup-head');
    if (head) {
      const group = head.closest<HTMLElement>('.sgroup');
      const nav = group?.querySelector<HTMLElement>('.snav');
      if (!group || !nav || nav.querySelector('a.active')) return;
      const open = group.dataset.open !== 'true';
      group.dataset.open = String(open);
      head.setAttribute('aria-expanded', String(open));
      nav.hidden = !open;
      return;
    }

    /* Bulk selection clear button */
    const clearBulk = target.closest('.bulk-demo [aria-label="Clear selection"]');
    if (clearBulk) {
      const panel = clearBulk.closest<HTMLElement>('.bulk-demo');
      if (!panel) return;
      panel.querySelectorAll<HTMLInputElement>('tbody .pick input').forEach((b) => { b.checked = false; });
      syncBulk(panel);
      panel.querySelector<HTMLInputElement>('thead .pick input')?.focus();
    }
  });

  on(window, 'pointerdown', (e) => {
    root.querySelectorAll('.menu').forEach((menu) => {
      if (menu.hasAttribute('data-range') || menu.hasAttribute('data-menu-root')) return;
      const trigger = menu.querySelector<HTMLElement>('[aria-haspopup]');
      const list = menu.querySelector<HTMLElement>('.menu-list');
      if (!trigger || !list) return;
      if (!menu.contains(e.target as Node)) {
        list.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  on(root, 'input', (e) => {
    const inp = (e.target as Element).closest<HTMLInputElement>('.modal.erase input[data-phrase]');
    if (!inp) return;
    const go = inp.closest('.modal')?.querySelector<HTMLButtonElement>('.btn-destructive');
    if (go) go.disabled = inp.value.trim() !== inp.dataset.phrase;
  });

  on(root, 'change', (e) => {
    const box = (e.target as Element).closest<HTMLInputElement>('.bulk-demo .pick input');
    if (!box) return;
    const panel = box.closest<HTMLElement>('.bulk-demo');
    if (!panel) return;
    if (box.closest('thead')) {
      panel.querySelectorAll<HTMLInputElement>('tbody .pick input').forEach((b) => { b.checked = box.checked; });
    }
    syncBulk(panel);
  });

  on(root, 'keydown', (e) => {
    if (e.key !== 'Escape') return;
    const panel = (e.target as Element).closest<HTMLElement>('.bulk-demo');
    if (!panel) return;
    panel.querySelectorAll<HTMLInputElement>('tbody .pick input').forEach((b) => { b.checked = false; });
    syncBulk(panel);
  });
};

interface StressState {
  longCopy: boolean;
  rtl: boolean;
  compact: boolean;
  reducedTransparency: boolean;
  highContrast: boolean;
  errorEmpty: boolean;
}

const STRESS_OFF: StressState = {
  longCopy: false,
  rtl: false,
  compact: false,
  reducedTransparency: false,
  highContrast: false,
  errorEmpty: false,
};

const STRESS_ALL: StressState = {
  longCopy: true,
  rtl: true,
  compact: true,
  reducedTransparency: true,
  highContrast: true,
  errorEmpty: true,
};

const STRESS_AXES: ReadonlyArray<{ key: keyof StressState; label: string }> = [
  { key: 'longCopy', label: 'Long copy' },
  { key: 'rtl', label: 'RTL' },
  { key: 'compact', label: 'Compact' },
  { key: 'reducedTransparency', label: 'Reduced transparency' },
  { key: 'highContrast', label: 'High contrast' },
  { key: 'errorEmpty', label: 'Error / empty' },
];

const STATE_VIEW_COPY: Record<StateViewKind, { title: string; desc: string; cta: string; secondary?: string }> = {
  empty: { title: 'No deployments yet', desc: 'Connect a repository to run your first verified build.', cta: 'New deploy' },
  filtered: { title: 'No matching quotes', desc: 'Try clearing a filter chip or broadening the date range.', cta: 'Reset filters' },
  error: { title: 'Quotes did not load', desc: 'The server returned 503. Your saved draft is untouched.', cta: 'Try again', secondary: 'Status page' },
  denied: { title: 'Billing access required', desc: 'Ask an organization owner to grant billing.read.', cta: 'Request access' },
  offline: { title: 'Connection offline', desc: 'Showing cached provenance from 10:14 UTC.', cta: 'Reconnect' },
};

export function Page() {
  /* Workbench toolbar state: install command, category filter, search, Worst-State Stress Switch */
  const [installKind, setInstallKind] = useState<'npm' | 'cli'>('npm');
  const [category, setCategory] = useState<ComponentCategory>('All');
  const [query, setQuery] = useState('');
  const [stress, setStress] = useState<StressState>(STRESS_OFF);

  /* Live specimen interactive states */
  const [btnVariant, setBtnVariant] = useState<'primary' | 'secondary' | 'ghost' | 'destructive'>('primary');
  const [btnSize, setBtnSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [btnLoading, setBtnLoading] = useState(false);
  const [btnDisabled, setBtnDisabled] = useState(false);

  const [segVal, setSegVal] = useState('Week');
  const [chipSel, setChipSel] = useState<string[]>(['all']);
  const [pageNum, setPageNum] = useState(1);

  const [toasts, setToasts] = useState<Array<{ id: string; tone: 'ok' | 'err' | 'info'; text: string }>>([
    { id: 't-ok', tone: 'ok', text: 'Quote issued to Northline Foods.' },
    { id: 't-err', tone: 'err', text: 'Blocked: rush ruling still open.' },
  ]);
  const toastSeq = useRef(0);

  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [liveConfirmOpen, setLiveConfirmOpen] = useState(false);
  const [liveEraseOpen, setLiveEraseOpen] = useState(false);
  const [liveSheetOpen, setLiveSheetOpen] = useState(false);
  const [liveDrawerOpen, setLiveDrawerOpen] = useState(false);
  const [drawerGlass, setDrawerGlass] = useState(false);
  const [lastOverlayEvent, setLastOverlayEvent] = useState<string | null>(null);

  const [comboRegion, setComboRegion] = useState<string>('us-west');
  const [comboAssignees, setComboAssignees] = useState<string[]>(['sr', 'kw']);
  const [selectMachine, setSelectMachine] = useState<string>('line-12');
  const [selectEnv, setSelectEnv] = useState<string>('us-west-prod-01');
  const [tableMidAlign, setTableMidAlign] = useState<TableAlign>('center');
  const [tableActionNote, setTableActionNote] = useState<string>('');

  type OrgRow = { id: string; name: string; slug: string; status: string; tier: string; branches: number; members: number; modules: number };
  const orgGroups = useMemo<readonly DataTableGroup<OrgRow>[]>(() => [
    {
      key: 'northline',
      label: 'Northline Holdings',
      count: '1 company',
      rows: [
        { id: 'nl-foods', name: 'Northline Foods', slug: 'northline', status: 'Active', tier: 'Live', branches: 1, members: 2, modules: 0 },
      ],
    },
    {
      key: 'harbor',
      label: 'Harbor Group',
      count: '3 companies',
      rows: [
        { id: 'hb-labs', name: 'Crestpoint Labs', slug: 'crestpoint', status: 'Active', tier: 'Live', branches: 1, members: 1, modules: 4 },
        { id: 'hb-goods', name: 'Meridian Goods', slug: 'meridian', status: 'Active', tier: 'Live', branches: 1, members: 1, modules: 3 },
        { id: 'hb-ops', name: 'Saltmarsh Co.', slug: 'saltmarsh', status: 'Active', tier: 'Live', branches: 1, members: 4, modules: 6 },
      ],
    },
    {
      key: 'standalone',
      label: 'Standalone',
      count: '1 company',
      rows: [
        { id: 'st-bot', name: 'Harbor Botanics', slug: 'harbor', status: 'Active', tier: 'Live', branches: 1, members: 7, modules: 0 },
      ],
    },
  ], []);

  const orgColumns = useMemo<readonly DataTableColumn<OrgRow>[]>(() => [
    {
      key: 'company',
      header: 'Company',
      align: 'left',
      width: '30%',
      minWidth: 180,
      cell: (r) => (
        <span className="ident">
          <b>{r.name}</b>
          <small>{r.slug}</small>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: tableMidAlign,
      width: '13%',
      minWidth: 96,
      cell: (r) => <span className="badge ok">{r.status}</span>,
    },
    {
      key: 'tier',
      header: 'Suite',
      align: tableMidAlign,
      width: '10%',
      minWidth: 74,
      cell: (r) => <span className="badge neutral">{r.tier}</span>,
    },
    { key: 'branches', header: 'Branches', numeric: true, align: 'right', width: '10%', minWidth: 84, cell: (r) => r.branches },
    { key: 'members', header: 'Members', numeric: true, align: 'right', width: '10%', minWidth: 84, cell: (r) => r.members },
    { key: 'modules', header: 'Modules', numeric: true, align: 'right', width: '10%', minWidth: 84, cell: (r) => r.modules },
    {
      key: 'open',
      header: 'Actions',
      align: 'right',
      width: '17%',
      minWidth: 132,
      nowrap: true,
      cell: (r) => (
        <TableActions
          label={`Actions for ${r.name}`}
          moreLabel={`More actions for ${r.name}`}
          more={[
            { label: 'Configure', icon: <SettingsIcon size={14} />, onSelect: () => setTableActionNote(`Configured ${r.name}`) },
            { label: 'Duplicate', icon: <CopyIcon size={14} />, onSelect: () => setTableActionNote(`Duplicated ${r.name}`) },
            'separator',
            { label: 'Archive', icon: <TrashIcon size={14} />, danger: true, onSelect: () => setTableActionNote(`Archived ${r.name}`) },
          ]}
        >
          <button type="button" className="btn btn-ghost sm icon" aria-label={`Modules for ${r.name}`} title="Modules" onClick={() => setTableActionNote(`Modules: ${r.name}`)}>
            <GridIcon size={15} />
          </button>
          <button type="button" className="btn btn-ghost sm icon" aria-label={`Open ${r.name}`} title="Open" onClick={() => setTableActionNote(`Opened ${r.name}`)}>
            <ArrowUpRightIcon size={15} />
          </button>
        </TableActions>
      ),
    },
  ], [tableMidAlign]);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [glassPopoverOpen, setGlassPopoverOpen] = useState(false);
  const [popOnlyOpen, setPopOnlyOpen] = useState(true);
  const [popIncludeRush, setPopIncludeRush] = useState(false);

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [stepIdx, setStepIdx] = useState(1);
  const [svKind, setSvKind] = useState<StateViewKind>('empty');
  const [gazeOn, setGazeOn] = useState(true);
  const [spatialTab, setSpatialTab] = useState<'Overview' | 'Telemetry' | 'Deploy'>('Overview');
  const [pillStream, setPillStream] = useState(true);
  const [pillProvenance, setPillProvenance] = useState(false);

  const installCmd = installKind === 'npm' ? 'npm i @verseva/design' : 'npx verseva add button';
  const anyStress = Object.values(stress).some(Boolean);
  const activeStressCount = Object.values(stress).filter(Boolean).length;

  const categoryCounts = useMemo(() => {
    const counts: Record<ComponentCategory, number> = {
      All: TILE_CATALOG.length,
      'Spatial Glass': 0,
      Controls: 0,
      Forms: 0,
      Navigation: 0,
      Overlays: 0,
      Data: 0,
      Feedback: 0,
      Console: 0,
    };
    for (const t of TILE_CATALOG) counts[t.category] += 1;
    return counts;
  }, []);

  const visibleIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = new Set<string>();
    for (const t of TILE_CATALOG) {
      if (category !== 'All' && t.category !== category) continue;
      if (q && !`${t.id} ${t.label} ${t.category} ${t.keywords}`.toLowerCase().includes(q)) continue;
      out.add(t.id);
    }
    return out;
  }, [category, query]);

  const visibleByCategory = useMemo(() => {
    const counts: Record<Exclude<ComponentCategory, 'All'>, number> = {
      'Spatial Glass': 0,
      Controls: 0,
      Forms: 0,
      Navigation: 0,
      Overlays: 0,
      Data: 0,
      Feedback: 0,
      Console: 0,
    };
    for (const t of TILE_CATALOG) {
      if (visibleIds.has(t.id)) counts[t.category] += 1;
    }
    return counts;
  }, [visibleIds]);

  /* If a Tree-Rail TOC or deep link jumps to a hidden section/tile while filtered, clear the filter. */
  useEffect(() => onNavigate(() => {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const target = window.location.hash.slice(1);
    if (!target || document.getElementById(target)) return;
    setCategory('All');
    setQuery('');
  }), []);

  const show = (id: string) => visibleIds.has(id);
  const resetFilters = () => { setCategory('All'); setQuery(''); };

  const fireToast = () => {
    toastSeq.current += 1;
    const n = toastSeq.current;
    const isErr = stress.errorEmpty || n % 2 === 0;
    const next = {
      id: `t-live-${n}`,
      tone: (isErr ? 'err' : 'ok') as 'ok' | 'err',
      text: isErr
        ? (stress.longCopy ? 'Blocked: rush ruling for Northline Foods Q-2081 still requires finance sign-off.' : 'Blocked: rush ruling still open.')
        : (stress.longCopy ? `Quote Q-${2081 + n} with full provenance issued to Northline Foods Operations.` : `Quote Q-${2081 + n} issued to Northline Foods.`),
    };
    setToasts((prev) => [next, ...prev].slice(0, 3));
  };

  const restoreToasts = () => {
    setToasts([
      { id: 't-ok', tone: 'ok', text: 'Quote issued to Northline Foods.' },
      { id: 't-err', tone: 'err', text: 'Blocked: rush ruling still open.' },
    ]);
  };

  const effectiveSvKind: StateViewKind = stress.errorEmpty ? 'error' : svKind;
  const svCopy = STATE_VIEW_COPY[effectiveSvKind];
  const longText = stress.longCopy;
  const stressErr = stress.errorEmpty;

  const steps = longText
    ? ['Scope & legal entity', 'Tiered pricing & freight', 'Lot provenance check', 'Issue & archive']
    : ['Scope', 'Pricing', 'Provenance', 'Issue'];

  return (
    <NativeChapter slug="components" script={script}>
      <section className="hero">
        <h1>Components</h1>
        <div className="cwb-bar" role="region" aria-label="Component workbench controls">
          <div className="cwb-row cwb-top">
            <div id="install" className="cwb-install" tabIndex={-1}>
              <Segmented
                options={['npm', 'CLI']}
                value={installKind === 'npm' ? 'npm' : 'CLI'}
                onChange={(v) => setInstallKind(v === 'npm' ? 'npm' : 'cli')}
                aria-label="Install method"
              />
              <code className="cwb-cmd">{installCmd}</code>
              <CopyButton value={installCmd} label="Copy" copiedLabel="Copied" aria-label={`Copy ${installCmd}`} />
            </div>
            <div className="cwb-search">
              <div className="searchbox">
                <svg {...STROKE}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.currentTarget.value)}
                  aria-label="Filter components"
                  placeholder={`Filter ${TILE_CATALOG.length} components`}
                />
                {query && (
                  <button type="button" className="combo-clear" aria-label="Clear filter" onClick={() => setQuery('')}>×</button>
                )}
              </div>
            </div>
          </div>

          <div className="cwb-row">
            <FilterChips
              className="cwb-cats scroll-fade-x"
              options={CATEGORIES.map((c) => ({ value: c, label: c, count: categoryCounts[c] }))}
              selected={[category]}
              onChange={(sel) => setCategory((sel[0] as ComponentCategory) ?? 'All')}
            />
            {(category !== 'All' || query.trim() !== '') && (
              <span className="cwb-count" aria-live="polite">{`${visibleIds.size} / ${TILE_CATALOG.length}`}</span>
            )}
          </div>

          <div className="cwb-row cwb-stress">
            <div className="cwb-stress-head">
              <span className="cwb-label">Stress</span>
              <Segmented
                options={['Normal', 'Worst States']}
                value={anyStress ? 'Worst States' : 'Normal'}
                onChange={(v) => setStress(v === 'Worst States' ? STRESS_ALL : STRESS_OFF)}
                aria-label="Worst-state stress mode"
              />
            </div>
            <div className="cwb-axes" role="group" aria-label="Stress axes">
              {STRESS_AXES.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  className="fchip"
                  aria-pressed={stress[key]}
                  onClick={() => setStress((prev) => ({ ...prev, [key]: !prev[key] }))}
                >
                  {label}
                </button>
              ))}
              {activeStressCount > 0 && (
                <span className="cwb-count" aria-live="polite">{`${activeStressCount} active`}</span>
              )}
            </div>
          </div>
        </div>
      </section>

      <div
        className="docgrid cwb-stage"
        dir={stress.rtl ? 'rtl' : undefined}
        data-density={stress.compact ? 'compact' : undefined}
        data-sim-transparency={stress.reducedTransparency ? 'reduce' : undefined}
        data-sim-contrast={stress.highContrast ? 'more' : undefined}
        data-stress-long={stress.longCopy ? 'true' : undefined}
        data-stress-err={stress.errorEmpty ? 'true' : undefined}
      >
        {visibleIds.size === 0 ? (
          <div className="cwb-empty">
            <StateView
              kind="filtered"
              title="No matching components"
              description={`No component matched "${query.trim()}" in ${category}.`}
              primaryAction={<Button variant="secondary" size="sm" onClick={resetFilters}>Reset filters</Button>}
            />
          </div>
        ) : (
          <div className="cwb-sections">
            {visibleByCategory["Spatial Glass"] > 0 && (
              <section className="cwb-section" id="sec-spatial-glass" data-icon="spatial" aria-labelledby="sec-spatial-glass-h">
                <div className="cwb-sec-hd">
                  <h2 id="sec-spatial-glass-h">Spatial Glass</h2>
                  <span className="badge neutral">{visibleByCategory["Spatial Glass"]}</span>
                  <span className="cwb-sec-rule" aria-hidden="true" />
                </div>
                <SpecimenGrid className="doccol">
                  {show('spatial-bento') && (
                    <SpecimenTile
                      id="spatial-bento"
                      name="Spatial Bento"
                      icon={ICON.spatial}
                      size={TILE_BY_ID.get('spatial-bento')!.size}
                      meta="3 states"
                      cli="npx verseva add spatial-glass"
                      code={sample('spatial-bento')}
                      actions={(
                        <button
                          type="button"
                          className="fchip"
                          aria-pressed={gazeOn}
                          onClick={() => setGazeOn((v) => !v)}
                        >
                          {gazeOn ? 'Gaze on' : 'Gaze off'}
                        </button>
                      )}
                    >
                      <div className="demo">
                        <div className="specimen">
                          <SpatialStage className="sg-stage" gaze={gazeOn} reducedTransparency={stress.reducedTransparency}>
                            <BentoGrid columns={3} className="sg-bento">
                              <BentoTile span={2} interactive className="sg-tile">
                                <div className="sg-tile-hd">
                                  <span className="grouplabel">Z1 Medium Frost</span>
                                  <span className="badge neutral">20px</span>
                                </div>
                                <div className="kpi-value sg-kpi">99.98%</div>
                                <span className="metaline">{longText ? 'Verified optical availability across 14 edge zones' : 'Availability · 30d'}</span>
                                <div className="sg-tile-ft">
                                  <span className="badge ok">Fresnel rim</span>
                                  <span className="metaline">{gazeOn ? 'Pointer gaze active' : 'Static sheen'}</span>
                                </div>
                              </BentoTile>
                              <BentoTile span={1} interactive className="sg-tile">
                                <div className="sg-tile-hd">
                                  <span className="grouplabel">Platter</span>
                                  <span className="badge neutral">1 col</span>
                                </div>
                                <div className="kpi-value sg-kpi">4.4ms</div>
                                <span className="metaline">p95 response</span>
                              </BentoTile>
                              <BentoTile span={1} className="sg-tile">
                                <div className="sg-tile-hd">
                                  <span className="grouplabel">Resting</span>
                                  <span className="badge neutral">Static</span>
                                </div>
                                <div className="kpi-value sg-kpi">18</div>
                                <span className="metaline">Open quotes</span>
                              </BentoTile>
                              <BentoTile span={2} interactive className="sg-tile">
                                <div className="sg-tile-hd">
                                  <span className="grouplabel">Meniscus edge</span>
                                  <span className="badge neutral">2 cols</span>
                                </div>
                                <div className="chiprow">
                                  <span className="badge neutral">Z0 light dome</span>
                                  <span className="badge neutral">20px Z1 frost</span>
                                  <span className="badge neutral">Solid fallback</span>
                                </div>
                              </BentoTile>
                            </BentoGrid>
                          </SpatialStage>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('spatial-chrome') && (
                    <SpecimenTile
                      id="spatial-chrome"
                      name="Spatial Dock + Pills"
                      icon={ICON.spatial}
                      size={TILE_BY_ID.get('spatial-chrome')!.size}
                      meta="2 variants"
                      cli="npx verseva add spatial-glass"
                      code={sample('spatial-chrome')}
                    >
                      <div className="demo">
                        <div className="specimen">
                          <SpatialStage className="sg-stage" reducedTransparency={stress.reducedTransparency}>
                            <SpatialDock as="nav" aria-label="Spatial workspace" className="sg-dock">
                              {(['Overview', 'Telemetry', 'Deploy'] as const).map((tab) => (
                                <CommandPill key={tab} active={spatialTab === tab} onClick={() => setSpatialTab(tab)}>
                                  {tab}
                                </CommandPill>
                              ))}
                            </SpatialDock>
                            <div className="sg-pills" role="group" aria-label="Clear crystal toggles">
                              <CommandPill active={pillStream} onClick={() => setPillStream((v) => !v)}>
                                {longText ? 'Live telemetry stream' : 'Live stream'}
                              </CommandPill>
                              <CommandPill active={pillProvenance} onClick={() => setPillProvenance((v) => !v)}>
                                Provenance
                              </CommandPill>
                              <span className="metaline">{`${spatialTab} · Z2 30px / Clear 12px`}</span>
                            </div>
                          </SpatialStage>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('glass-well') && (
                    <SpecimenTile
                      id="glass-well"
                      name="Glass Well"
                      icon={ICON.spatial}
                      size={TILE_BY_ID.get('glass-well')!.size}
                      meta="2 variants"
                      cli="npx verseva add spatial-glass"
                      code={sample('glass-well')}
                    >
                      <div className="demo">
                        <div className="specimen">
                          <SpatialStage className="sg-stage" reducedTransparency={stress.reducedTransparency}>
                            <BentoTile span="full" gazeTarget={false} className="sg-well-host">
                              <GlassWell reading className="sg-well-item">
                                <span className="grouplabel">Reading well · 65ch</span>
                                <p className="sg-well-copy">
                                  {longText
                                    ? 'Every batch ships with stated dose beside measured assay to two decimals on a recessed well.'
                                    : 'Stated dose beside measured assay on a calm recessed well.'}
                                </p>
                              </GlassWell>
                              <GlassWell className="sg-well-item sg-well-form">
                                <div className="sg-well-foot">
                                  <span className="grouplabel">Form well</span>
                                  <span className="badge ok">Concentric</span>
                                </div>
                                <div className={stressErr ? 'field error' : 'field'}>
                                  <label htmlFor="sg-well-env">Environment</label>
                                  <input id="sg-well-env" defaultValue="prod-us-west" aria-invalid={stressErr || undefined} />
                                </div>
                              </GlassWell>
                            </BentoTile>
                          </SpatialStage>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('glass') && (
                    <SpecimenTile id="glass" name="Glass panel" icon={ICON.surface} size={TILE_BY_ID.get('glass')!.size} meta="3 variants" stage code={sample('glass')}>
                      <div className="demo">
                        <div className="specimen" style={{ flex: '1 1 100%' }}>
                          <section className="glass">
                            <div className="hd">
                              <h4>Requests</h4>
                              <span className="badge neutral">3</span>
                            </div>
                            <div className="lrows">
                              <a className="lrow" href="#glass">
                                <span className="avc">SR</span>
                                <span className="tx">
                                  <b>WS-02248</b>
                                  <span className="metaline">Wholesale accounts · Sofia Reyes · 14d</span>
                                </span>
                                <span className="badge ok"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="m2 5.2 2 2 4-4.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"></path></svg>Qualified</span>
                              </a>
                              {' '}
                              <a className="lrow" href="#glass">
                                <span className="avc">BO</span>
                                <span className="tx">
                                  <b>WS-02215</b>
                                  <span className="metaline">Wholesale accounts · Ben Okafor · 6d</span>
                                </span>
                                <span className="badge neutral"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 7.5 7.5 2.5M4 2.5h3.5V6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"></path></svg>Contacted</span>
                              </a>
                              {' '}
                              <a className="lrow" href="#glass">
                                <span className="avc">JP</span>
                                <span className="tx">
                                  <b>CP-02254</b>
                                  <span className="metaline">Cafe partners · Unassigned · 18h</span>
                                </span>
                                <span className="badge warn"><svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill="currentColor"></circle></svg>New</span>
                              </a>
                            </div>
                          </section>
                        </div>
                        <div className="specimen">
                          <section className="glass">
                            <div className="hd">
                              <h4>Requests</h4>
                            </div>
                            <div className="lrows">
                              <div className="lrow">
                                <span className="avc"></span>
                                <div className="tx">
                                  <div className="skel"></div>
                                  <div className="skel mt-2"></div>
                                </div>
                              </div>
                              <div className="lrow">
                                <span className="avc"></span>
                                <div className="tx">
                                  <div className="skel"></div>
                                  <div className="skel mt-2"></div>
                                </div>
                              </div>
                            </div>
                          </section>
                        </div>
                        <div className="specimen">
                          <section className="glass">
                            <div className="hd">
                              <h4>Requests</h4>
                              <span className="badge neutral">0</span>
                            </div>
                            <div className="empty">
                              <b>No requests yet</b>
                              <button className="btn btn-secondary sm" type="button">Share the form</button>
                            </div>
                          </section>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}
                </SpecimenGrid>
              </section>
            )}

            {visibleByCategory["Controls"] > 0 && (
              <section className="cwb-section" id="sec-controls" data-icon="controls" aria-labelledby="sec-controls-h">
                <div className="cwb-sec-hd">
                  <h2 id="sec-controls-h">Actions & Controls</h2>
                  <span className="badge neutral">{visibleByCategory["Controls"]}</span>
                  <span className="cwb-sec-rule" aria-hidden="true" />
                </div>
                <SpecimenGrid className="doccol">
                  {show('button') && (
                    <SpecimenTile id="button" name="Button" icon={ICON.control} size={TILE_BY_ID.get('button')!.size} meta="8 variants" cli="npx verseva add button" stage code={sample('button')}>
                      <div className="demo">
                        <div className="specimen">
                          <button className="btn btn-primary" type="button">{longText ? 'Issue verified quote' : 'Primary'}</button>
                          {' '}
                          <button className="btn btn-secondary" type="button">Secondary</button>
                          {' '}
                          <button className="btn btn-ghost" type="button">Ghost</button>
                          {' '}
                          <button className="btn btn-destructive" type="button">Delete project</button>
                          {' '}
                          <button className="btn btn-primary sm" type="button">Small</button>
                          {' '}
                          <button className="btn btn-primary lg" type="button">Large</button>
                          {' '}
                          <button className="btn btn-primary" type="button" disabled>Disabled</button>
                          {' '}
                          <button className="btn btn-secondary" type="button"><span className="spinner"></span>Working</button>
                        </div>
                        <div className="btn-play" aria-label="Button playground">
                          <div className="btn-play-ctls">
                            <Segmented
                              options={['primary', 'secondary', 'ghost', 'destructive']}
                              value={btnVariant}
                              onChange={(v) => setBtnVariant(v as typeof btnVariant)}
                              aria-label="Button variant"
                            />
                            <Segmented
                              options={['sm', 'md', 'lg']}
                              value={btnSize}
                              onChange={(v) => setBtnSize(v as typeof btnSize)}
                              aria-label="Button size"
                            />
                            <button type="button" className="fchip" aria-pressed={btnLoading || stressErr} onClick={() => setBtnLoading((v) => !v)}>Loading</button>
                            <button type="button" className="fchip" aria-pressed={btnDisabled} onClick={() => setBtnDisabled((v) => !v)}>Disabled</button>
                          </div>
                          <div className="btn-play-stage">
                            <Button
                              variant={stressErr ? 'destructive' : btnVariant}
                              size={btnSize}
                              loading={btnLoading || stressErr}
                              loadingLabel="Saving changes"
                              disabled={btnDisabled}
                            >
                              {longText ? 'Export quarterly provenance ledger and audit bundle' : 'Save changes'}
                            </Button>
                            <span className="btn-play-note">{`${stressErr ? 'destructive' : btnVariant} · ${btnSize}`}</span>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('copy-button') && (
                    <SpecimenTile id="copy-button" name="Copy button" icon={ICON.control} size={TILE_BY_ID.get('copy-button')!.size} meta="3 states" cli="npx verseva add copy-button" stage code={sample('copy-button')}>
                      <div className="demo">
                        <div className="specimen">
                          <CopyButton value="npm i @verseva/design" label={longText ? 'Copy full package install command' : 'Copy install'} />
                          <CopyButton value="var(--accent)" label="Copy token" />
                          <CopyButton value="" label="Locked" disabled />
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('action-button') && (
                    <SpecimenTile id="action-button" name="Action button" icon={ICON.control} size={TILE_BY_ID.get('action-button')!.size} meta="4 states" cli="npx verseva add action-button" stage code={sample('action-button')}>
                      <ActionButtonSpecimen longText={longText} stressErr={stressErr} />
                    </SpecimenTile>
                  )}

                  {show('hold-button') && (
                    <SpecimenTile id="hold-button" name="Hold button" icon={ICON.control} size={TILE_BY_ID.get('hold-button')!.size} meta="4 states" cli="npx verseva add hold-button" stage code={sample('hold-button')}>
                      <HoldButtonSpecimen longText={longText} />
                    </SpecimenTile>
                  )}

                  {show('seg') && (
                    <SpecimenTile id="seg" name="Segmented control" icon={ICON.control} size={TILE_BY_ID.get('seg')!.size} meta="3 variants" cli="npx verseva add segmented" stage code={sample('seg')}>
                      <div className="demo">
                        <div className="specimen">
                          <Segmented
                            options={longText ? ['Current billing week', 'Trailing 30 days', 'Fiscal quarter'] : ['Week', 'Month', 'Quarter']}
                            value={longText ? (segVal === 'Week' ? 'Current billing week' : segVal === 'Month' ? 'Trailing 30 days' : 'Fiscal quarter') : segVal}
                            onChange={(v) => setSegVal(v.includes('week') ? 'Week' : v.includes('30') ? 'Month' : v.includes('quarter') ? 'Quarter' : v)}
                            aria-label="Period"
                          />
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('fchip') && (
                    <SpecimenTile id="fchip" name="Filter chips" icon={ICON.control} size={TILE_BY_ID.get('fchip')!.size} meta="3 chips" cli="npx verseva add chips" stage code={sample('fchip')}>
                      <div className="demo">
                        <div className="specimen">
                          <FilterChips
                            options={[
                              { value: 'all', label: longText ? 'All verified surfaces' : 'All', count: 6 },
                              { value: 'dark', label: 'Dark' },
                              { value: 'light', label: 'Light' },
                            ]}
                            selected={chipSel}
                            onChange={setChipSel}
                          />
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('search') && (
                    <SpecimenTile id="search" name="Search" icon={ICON.control} size={TILE_BY_ID.get('search')!.size} cli="npx verseva add console-topbar" stage code={sample('search')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="searchbox">
                            <svg {...STROKE}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                            <input type="search" aria-label="Search quotes and clients" placeholder={longText ? 'Search quotes, verified accounts, or lot IDs' : 'Search quotes, clients'} />
                            <kbd>/</kbd>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('spacing') && (
                    <SpecimenTile id="spacing" name="Spacing utilities" icon={ICON.control} size={TILE_BY_ID.get('spacing')!.size} stage code={sample('spacing')}>
                      <div className="demo">
                        <div className="specimen">
                          <div>
                            <div className="chiprow">
                              <button className="fchip" type="button" aria-pressed="true">All</button>
                              <button className="fchip" type="button" aria-pressed="false">Open</button>
                            </div>
                            <div className="spacing-caliper" aria-hidden="true">
                              <span className="spacing-rule" />
                              <span>mt-4 · 16px</span>
                            </div>
                            <div className="lrows mt-4">
                              <div className="lrow">
                                <span className="avc">KW</span>
                                <span className="tx">
                                  <b>{longText ? 'Kai Webb · Q-2081 verified provenance ledger ready' : 'Kai Webb'}</b>
                                  <span className="metaline">Q-2081 ready for review</span>
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('menu') && (
                    <SpecimenTile id="menu" name="Menu" icon={ICON.control} size={TILE_BY_ID.get('menu')!.size} cli="npx verseva add menu" stage code={sample('menu')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="menu">
                            <button type="button" className="btn btn-secondary sm" aria-haspopup="menu" aria-expanded="false">Actions</button>
                            <div className="menu-list" role="menu" hidden>
                              <button type="button" role="menuitem" className="menu-item">Duplicate quote</button>
                              {' '}
                              <button type="button" role="menuitem" className="menu-item">Export PDF</button>
                              <div className="menu-sep" role="separator"></div>
                              <button type="button" role="menuitem" className="menu-item danger">Delete draft</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('rowmenu') && (
                    <SpecimenTile id="rowmenu" name="Row menu" icon={ICON.control} size={TILE_BY_ID.get('rowmenu')!.size} meta="2 variants" cli="npx verseva add menu" code={sample('rowmenu')}>
                      <div className="demo rowmenu-demo">
                        <div className="specimen">
                          <div className="menu inline">
                            <button type="button" className="btn btn-ghost sm" aria-haspopup="menu" aria-expanded="true">
                              <span className="badge warn"><svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill="currentColor"></circle></svg>New</span>
                            </button>
                            <div className="menu-list" role="menu" aria-label="Stage">
                              <button type="button" role="menuitemradio" aria-checked="true" className="menu-item">
                                <span className="badge warn"><svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill="currentColor"></circle></svg>New</span>
                                <svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                                  <path d="m5 12 5 5 9-10"></path>
                                </svg>
                              </button>
                              {' '}
                              <button type="button" role="menuitemradio" aria-checked="false" className="menu-item">
                                <span className="badge neutral"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 7.5 7.5 2.5M4 2.5h3.5V6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"></path></svg>Contacted</span>
                                <svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                                  <path d="m5 12 5 5 9-10"></path>
                                </svg>
                              </button>
                              {' '}
                              <button type="button" role="menuitemradio" aria-checked="false" className="menu-item">
                                <span className="badge ok"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="m2 5.2 2 2 4-4.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"></path></svg>Qualified</span>
                                <svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                                  <path d="m5 12 5 5 9-10"></path>
                                </svg>
                              </button>
                              <div className="menu-sep" role="separator"></div>
                              <button type="button" role="menuitemradio" aria-checked="false" className="menu-item">
                                <span className="badge ok"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="m2 5.2 2 2 4-4.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"></path></svg>Won</span>
                                <svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                                  <path d="m5 12 5 5 9-10"></path>
                                </svg>
                              </button>
                              {' '}
                              <button type="button" role="menuitemradio" aria-checked="false" className="menu-item" aria-disabled="true">
                                <span className="badge err"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="m3 3 4 4M7 3 3 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"></path></svg>Lost</span>
                                <svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                                  <path d="m5 12 5 5 9-10"></path>
                                </svg>
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div className="menu inline">
                            <button type="button" className="btn btn-ghost sm" aria-haspopup="menu" aria-expanded="false"><span className="avc">SR</span>Sofia Reyes</button>
                            <div className="menu-list" role="menu" aria-label="Owner" hidden>
                              <button type="button" role="menuitemradio" aria-checked="true" className="menu-item"><span className="avc">SR</span>Sofia Reyes<svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="m5 12 5 5 9-10"></path></svg></button>
                              {' '}
                              <button type="button" role="menuitemradio" aria-checked="false" className="menu-item"><span className="avc">BO</span>Ben Okafor<svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="m5 12 5 5 9-10"></path></svg></button>
                              {' '}
                              <button type="button" role="menuitemradio" aria-checked="false" className="menu-item" aria-busy="true"><span className="avc">HI</span>Hana Ito<span className="spinner" aria-hidden="true"></span></button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('range') && (
                    <SpecimenTile id="range" name="Date range" icon={ICON.control} size={TILE_BY_ID.get('range')!.size} meta="5 states" cli="npx verseva add date-range" code={sample('range')}>
                      <div className="demo range-demo">
                        <RangeSpecimen name="Default" id="rg-a" custom compare zone="UTC" />
                        <RangeSpecimen name="Two presets" id="rg-b" presets={RANGE_PRESETS.slice(0, 2)} zone="UTC" />
                        <RangeSpecimen name="Custom, compare on" id="rg-c" custom compare zone="UTC" start={{ range: 'custom', from: '2026-10-05', to: '2026-11-01', compare: true }} />
                        <RangeSpecimen name="Invalid range" id="rg-d" custom compare zone="UTC" start={{ range: 'custom', from: '2026-11-02', to: '2026-11-15', compare: false }} typed="2026-10-25" />
                        <RangeSpecimen name="Disabled" id="rg-e" custom compare zone="UTC" disabled start={{ range: '28', from: '2026-11-02', to: '2026-11-29', compare: false }} />
                      </div>
                    </SpecimenTile>
                  )}

                  {show('range-menu') && (
                    <SpecimenTile id="range-menu" name="Range menu" icon={ICON.control} size={TILE_BY_ID.get('range-menu')!.size} meta="5 states" cli="npx verseva add date-range" code={sample('range-menu')}>
                      <div className="demo range-demo">
                        <RangeSpecimen name="Default" id="rm-a" variant="menu" custom compare />
                        <RangeSpecimen name="Two presets" id="rm-b" variant="menu" presets={RANGE_PRESETS.slice(0, 2)} />
                        <RangeSpecimen name="Custom range" id="rm-c" variant="menu" custom compare formatCustom={rangeWeeks} start={{ range: 'custom', from: '2026-10-05', to: '2026-11-01', compare: false }} />
                        <RangeSpecimen name="Compare on" id="rm-d" variant="menu" custom compare start={{ ...RANGE_WEEK, compare: true }} />
                        <RangeSpecimen name="Disabled" id="rm-e" variant="menu" custom compare disabled />
                      </div>
                    </SpecimenTile>
                  )}
                </SpecimenGrid>
              </section>
            )}

            {visibleByCategory["Forms"] > 0 && (
              <section className="cwb-section" id="sec-forms" data-icon="forms" aria-labelledby="sec-forms-h">
                <div className="cwb-sec-hd">
                  <h2 id="sec-forms-h">Forms & Inputs</h2>
                  <span className="badge neutral">{visibleByCategory["Forms"]}</span>
                  <span className="cwb-sec-rule" aria-hidden="true" />
                </div>
                <SpecimenGrid className="doccol">
                  {show('field') && (
                    <SpecimenTile id="field" name="Field" icon={ICON.control} size={TILE_BY_ID.get('field')!.size} meta="3 states" cli="npx verseva add field" stage code={sample('field')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className={stressErr ? 'field error' : 'field'}>
                            <label htmlFor="doc-client">{longText ? 'Legal billing entity name' : 'Client'}</label>
                            <input
                              id="doc-client"
                              placeholder="Acme Bottling"
                              aria-invalid={stressErr || undefined}
                              aria-describedby={stressErr ? 'doc-client-err doc-client-help' : 'doc-client-help'}
                            />
                            <div className="help" id="doc-client-help">As it appears on the quote.</div>
                            {stressErr && <div className="field-err" id="doc-client-err" role="alert">Enter the legal entity name before issuing.</div>}
                          </div>
                          <div className="field error">
                            <label htmlFor="doc-email">Work email</label>
                            <input
                              id="doc-email"
                              defaultValue={longText ? 'enterprise-billing-reconciliation@invalid-domain' : 'not-an-email'}
                              aria-invalid="true"
                              aria-describedby="doc-email-err doc-email-help"
                            />
                            <div className="help" id="doc-email-help">Use your company domain so invoices route automatically.</div>
                            <div className="field-err" id="doc-email-err" role="alert">Enter a valid work email address.</div>
                          </div>
                          <div className="field">
                            <label htmlFor="doc-account">Account ID</label>
                            <input id="doc-account" defaultValue="NL-2081" disabled aria-describedby="doc-account-help" />
                            <div className="help" id="doc-account-help">Assigned automatically on issue.</div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('form-error-summary') && (
                    <SpecimenTile id="form-error-summary" name="Form error summary" icon={ICON.control} size={TILE_BY_ID.get('form-error-summary')!.size} cli="npx verseva add field" stage code={sample('form-error-summary')}>
                      <div className="demo">
                        <div className="specimen">
                          <FormErrorSummary
                            autoFocus={false}
                            errors={[
                              { fieldId: 'doc-email', label: 'Work email', message: longText ? 'Enter a verified corporate domain email address before continuing.' : 'Enter a valid work email address.' },
                              { fieldId: 'doc-client', label: 'Client', message: 'Enter the legal entity name.' },
                            ]}
                          />
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('combobox') && (
                    <SpecimenTile id="combobox" name="Combobox" icon={ICON.control} size={TILE_BY_ID.get('combobox')!.size} meta="2 variants" cli="npx verseva add combobox" stage code={sample('combobox')}>
                      <div className="demo">
                        <div className="specimen">
                          <Combobox
                            id="cb-region"
                            label={longText ? 'Primary fulfillment region' : 'Region'}
                            options={COMBO_REGIONS}
                            value={comboRegion}
                            onChange={(v) => setComboRegion(String(v))}
                            loadError={stressErr ? 'Region directory unavailable. Try again.' : undefined}
                            placeholder="Filter regions"
                          />
                          <Combobox
                            id="cb-assignees"
                            label="Assignees"
                            multiple
                            options={COMBO_ASSIGNEES}
                            value={comboAssignees}
                            onChange={(v) => setComboAssignees(Array.isArray(v) ? v : [])}
                            placeholder="Add team members"
                            help="Backspace removes the last tag."
                          />
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('select') && (
                    <SpecimenTile id="select" name="Select + textarea" icon={ICON.control} size={TILE_BY_ID.get('select')!.size} meta="3 variants" cli="npx verseva add select" stage code={sample('select')}>
                      <div className="demo">
                        <div className="specimen">
                          <SelectField
                            id="doc-machine"
                            label="Machine"
                            options={SELECT_MACHINES}
                            value={selectMachine}
                            onValueChange={setSelectMachine}
                            loadError={stressErr ? 'Machine list unavailable.' : undefined}
                            help="Assignment can change until the run starts."
                          />
                          <SelectField
                            id="doc-env"
                            label="Environment"
                            options={SELECT_ENVS}
                            value={selectEnv}
                            onValueChange={setSelectEnv}
                            help="Target environment for this run."
                          />
                          <div className="field">
                            <label htmlFor="doc-notes">Run notes</label>
                            <textarea id="doc-notes" placeholder="Anything the operator should know" />
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('secret') && (
                    <SpecimenTile id="secret" name="Secret field" icon={ICON.control} size={TILE_BY_ID.get('secret')!.size} meta="6 states" cli="npx verseva add secret-field" code={sample('secret')}>
                      <div className="demo">
                        {SECRET_STATES.map((s) => <SecretSpecimen key={s.id} {...s} />)}
                      </div>
                    </SpecimenTile>
                  )}

                  {show('switch') && (
                    <SpecimenTile id="switch" name="Checkbox + switch" icon={ICON.control} size={TILE_BY_ID.get('switch')!.size} meta="2 variants" cli="npx verseva add switch" stage code={sample('switch')}>
                      <div className="demo">
                        <div className="specimen">
                          <label className="sel"><input type="checkbox" defaultChecked />{longText ? 'Include cold-chain freight surcharge on final quote' : 'Include freight'}</label>
                          {' '}
                          <label className="sel switch-wrap"><input className="sw" type="checkbox" defaultChecked /><span className="switch"></span>Provenance on</label>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('sel-two-line') && (
                    <SpecimenTile id="sel-two-line" name="Two-line choice" icon={ICON.control} size={TILE_BY_ID.get('sel-two-line')!.size} meta="3 variants" cli="npx verseva add switch" stage code={sample('sel-two-line')}>
                      <div className="demo">
                        <div className="specimen">
                          <fieldset>
                            <legend>Role</legend>
                            {' '}
                            <label className="sel two-line">
                              <input type="radio" name="spec-role" aria-describedby="spec-r1" />
                              <span className="tx">
                                <span>Admin</span>
                                <span className="metaline" id="spec-r1">Team, blogs, forms, media, codes</span>
                              </span>
                            </label>
                            {' '}
                            <label className="sel two-line">
                              <input type="radio" name="spec-role" defaultChecked aria-describedby="spec-r2" />
                              <span className="tx">
                                <span>Editor</span>
                                <span className="metaline" id="spec-r2">Blogs, media</span>
                              </span>
                            </label>
                            {' '}
                            <label className="sel two-line">
                              <input type="radio" name="spec-role" aria-describedby="spec-r3" />
                              <span className="tx">
                                <span>Writer</span>
                                <span className="metaline" id="spec-r3">Own drafts</span>
                              </span>
                            </label>
                          </fieldset>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('permission-picking') && (
                    <SpecimenTile id="permission-picking" name="Permission picking" icon={ICON.control} size={TILE_BY_ID.get('permission-picking')!.size} meta="2 states" code={sample('permission-picking')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="searchblock">
                            <div className="searchbox">
                              <input type="search" defaultValue="export" aria-label="Search permissions" />
                            </div>
                            <div className="chiprow">
                              <button className="fchip" type="button" aria-pressed="true">All areas</button>
                              <button className="fchip" type="button" aria-pressed="false">Blogs</button>
                              <button className="fchip" type="button" aria-pressed="false">Forms</button>
                              <button className="fchip" type="button" aria-pressed="false">Codes</button>
                            </div>
                          </div>
                          <div className="pickgroup">Forms</div>
                          <label className="pickrow">
                            <input type="checkbox" className="chk" defaultChecked />
                            <span className="tx">
                              <b>Export entries</b>
                              <span className="key">forms.entries.export</span>
                              <span className="metaline">Line sheet requests</span>
                            </span>
                            <span className="tchip on">Export finished</span>
                          </label>
                          {' '}
                          <label className="pickrow">
                            <input type="checkbox" className="chk" />
                            <span className="tx">
                              <b>Erase a contact</b>
                              <span className="key">forms.contacts.erase</span>
                            </span>
                            <span className="tchip">{"Admin "}<span className="cnt">2</span></span>
                          </label>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}
                </SpecimenGrid>
              </section>
            )}

            {visibleByCategory["Navigation"] > 0 && (
              <section className="cwb-section" id="sec-navigation" data-icon="navigation" aria-labelledby="sec-navigation-h">
                <div className="cwb-sec-hd">
                  <h2 id="sec-navigation-h">Navigation</h2>
                  <span className="badge neutral">{visibleByCategory["Navigation"]}</span>
                  <span className="cwb-sec-rule" aria-hidden="true" />
                </div>
                <SpecimenGrid className="doccol">
                  {show('crumbsdoc') && (
                    <SpecimenTile id="crumbsdoc" name="Breadcrumbs" icon={ICON.nav} size={TILE_BY_ID.get('crumbsdoc')!.size} stage code={sample('crumbsdoc')}>
                      <div className="demo">
                        <div className="specimen">
                          <nav className="crumbs" aria-label="Breadcrumb">
                            <a href="#crumbsdoc">Operate</a>
                            {' '}
                            <span className="sep" aria-hidden="true">/</span>
                            {' '}
                            <a href="#crumbsdoc">Quotes</a>
                            {' '}
                            <span className="sep" aria-hidden="true">/</span>
                            {' '}
                            <span aria-current="page">{longText ? 'Quote 2081 · Northline Foods' : 'Quote 2081'}</span>
                          </nav>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('pagerdoc') && (
                    <SpecimenTile id="pagerdoc" name="Pagination" icon={ICON.nav} size={TILE_BY_ID.get('pagerdoc')!.size} cli="npx verseva add pagination" stage code={sample('pagerdoc')}>
                      <div className="demo">
                        <div className="specimen">
                          <Pagination page={pageNum} totalPages={7} onPageChange={setPageNum} />
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('tabs') && (
                    <SpecimenTile id="tabs" name="Tabs" icon={ICON.nav} size={TILE_BY_ID.get('tabs')!.size} cli="npx verseva add tabs" stage code={sample('tabs')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="tabbar" role="tablist">
                            <button type="button" role="tab" aria-selected="true">Overview</button>
                            {' '}
                            <button type="button" role="tab" aria-selected="false">Provenance</button>
                            {' '}
                            <button type="button" role="tab" aria-selected="false">History</button>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('navshell') && (
                    <SpecimenTile id="navshell" name="Navshell" icon={ICON.nav} size={TILE_BY_ID.get('navshell')!.size} code={sample('navshell')}>
                      <div className="demo">
                        <div className="phoneframe">
                          <div className="specimen">
                            <div className="navshell">
                              <div className="navmain">
                                <div className="tab on">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8"></circle></svg>
                                  <span>Overview</span>
                                </div>
                                <div className="tab">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="5" width="14" height="14" rx="3"></rect></svg>
                                  <span>Quotes</span>
                                </div>
                                <div className="tab">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 18 L10 10 L14 14 L20 6"></path></svg>
                                  <span>Trends</span>
                                </div>
                                <div className="tab">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="9" r="4"></circle><path d="M5 20 C7 15, 17 15, 19 20"></path></svg>
                                  <span>You</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('stepper') && (
                    <SpecimenTile
                      id="stepper"
                      name="Stepper"
                      icon={ICON.nav}
                      size={TILE_BY_ID.get('stepper')!.size}
                      meta="4 states"
                      stage
                      code={sample('stepper')}
                      actions={(
                        <>
                          <button type="button" className="btn btn-secondary sm" disabled={stepIdx <= 0} onClick={() => setStepIdx((i) => Math.max(0, i - 1))}>Back</button>
                          <button type="button" className="btn btn-secondary sm" disabled={stepIdx >= steps.length - 1} onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}>Next</button>
                        </>
                      )}
                    >
                      <div className="demo">
                        <div className="specimen">
                          <ol className="stepper" aria-label="Quote workflow">
                            {steps.map((label, i) => {
                              const isErr = stressErr && i === stepIdx;
                              const isDone = i < stepIdx;
                              const isCurrent = i === stepIdx && !isErr;
                              return (
                                <li
                                  key={label}
                                  className="stepper-item"
                                  aria-current={isCurrent ? 'step' : undefined}
                                  data-state={isErr ? 'error' : isDone ? 'done' : undefined}
                                >
                                  <span className="stepper-num" aria-hidden="true">{isDone ? '✓' : i + 1}</span>
                                  <span className="stepper-label">{label}</span>
                                  {i < steps.length - 1 && <span className="stepper-line" aria-hidden="true" />}
                                </li>
                              );
                            })}
                          </ol>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('topnav') && (
                    <SpecimenTile id="topnav" name="Top navigation" icon={ICON.nav} size={TILE_BY_ID.get('topnav')!.size} stage code={sample('topnav')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="topnav">
                            <nav aria-label="Primary">
                              <a className="active" href="#overview">Overview</a>
                            </nav>
                            <button className="btn btn-primary sm" type="button">New quote</button>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}
                </SpecimenGrid>
              </section>
            )}

            {visibleByCategory["Overlays"] > 0 && (
              <section className="cwb-section" id="sec-overlays" data-icon="overlays" aria-labelledby="sec-overlays-h">
                <div className="cwb-sec-hd">
                  <h2 id="sec-overlays-h">Overlays & Dialogs</h2>
                  <span className="badge neutral">{visibleByCategory["Overlays"]}</span>
                  <span className="cwb-sec-rule" aria-hidden="true" />
                </div>
                <SpecimenGrid className="doccol">
                  {show('modal') && (
                    <SpecimenTile
                      id="modal"
                      name="Modal"
                      icon={ICON.surface}
                      size={TILE_BY_ID.get('modal')!.size}
                      meta="2 variants"
                      cli="npx verseva add modal confirm-dialog"
                      stage
                      code={sample('modal')}
                      actions={(
                        <>
                          <button type="button" className="btn btn-secondary sm" onClick={() => setLiveModalOpen(true)}>Open live dialog</button>
                          <button type="button" className="btn btn-ghost sm" onClick={() => setLiveConfirmOpen(true)}>Open confirm</button>
                        </>
                      )}
                    >
                      <div className="demo">
                        <div className="specimen">
                          <div className="modal">
                            <div className="hd">
                              <h4>{longText ? 'Issue verified quote 2081 to Northline Foods?' : 'Issue quote 2081?'}</h4>
                              <button className="btn btn-ghost icon" type="button" aria-label="Close">×</button>
                            </div>
                            <div className="bd">
                              <p>{longText ? 'Every line carries assay provenance and signed freight rates. Issuing locks line pricing and emails the client desk.' : 'Every line carries provenance. This sends it to the client.'}</p>
                            </div>
                            <div className="ft">
                              <button className="btn btn-secondary" type="button">Cancel</button>
                              <button className="btn btn-primary" type="button">Issue quote</button>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div className="modal" role="alertdialog" aria-label="Delete project preview">
                            <div className="hd">
                              <h4>Delete project?</h4>
                              <button className="btn btn-ghost icon" type="button" aria-label="Close">×</button>
                            </div>
                            <div className="bd">
                              <p>Removes 12 deployments and audit logs. Cancel stays focused by default.</p>
                            </div>
                            <div className="ft">
                              <button className="btn btn-secondary" type="button">Cancel</button>
                              <button className="btn btn-destructive" type="button">Delete project</button>
                            </div>
                          </div>
                        </div>
                      </div>
                      {lastOverlayEvent && <p className="live-note" role="status">{lastOverlayEvent}</p>}
                    </SpecimenTile>
                  )}

                  {show('erase') && (
                    <SpecimenTile
                      id="erase"
                      name="Confirm to erase"
                      icon={ICON.surface}
                      size={TILE_BY_ID.get('erase')!.size}
                      meta="3 states"
                      cli="npx verseva add confirm-dialog"
                      stage
                      code={sample('erase')}
                      actions={<button type="button" className="btn btn-secondary sm" onClick={() => setLiveEraseOpen(true)}>Open live erase</button>}
                    >
                      <div className="demo">
                        <div className="specimen">
                          <div className="modal erase" role="alertdialog" aria-labelledby="erase-t" aria-describedby="erase-d">
                            <div className="hd">
                              <h4 id="erase-t">Erase Marisol Vega?</h4>
                              <button className="btn btn-ghost icon" type="button" aria-label="Close">×</button>
                            </div>
                            <div className="bd">
                              <p id="erase-d">Removes the contact, 10 activity items and 2 requests. This cannot be undone.</p>
                              <div className="field">
                                <label htmlFor="erase-in">{"Type "}<span className="phrase">Marisol Vega</span>{" to confirm"}</label>
                                <input id="erase-in" data-phrase="Marisol Vega" autoComplete="off" spellCheck="false" />
                              </div>
                            </div>
                            <div className="ft">
                              <button className="btn btn-secondary" type="button">Cancel</button>
                              <button className="btn btn-destructive" type="button" disabled>Erase contact</button>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div className="modal erase" role="alertdialog" aria-label="Erase Marisol Vega, armed">
                            <div className="hd">
                              <h4>Erase Marisol Vega?</h4>
                              <button className="btn btn-ghost icon" type="button" aria-label="Close">×</button>
                            </div>
                            <div className="bd">
                              <p>Removes the contact, 10 activity items and 2 requests. This cannot be undone.</p>
                              <div className="field">
                                <label htmlFor="erase-in2">{"Type "}<span className="phrase">Marisol Vega</span>{" to confirm"}</label>
                                <input id="erase-in2" defaultValue="Marisol Vega" autoComplete="off" spellCheck="false" />
                              </div>
                            </div>
                            <div className="ft">
                              <button className="btn btn-secondary" type="button">Cancel</button>
                              <button className="btn btn-destructive" type="button">Erase contact</button>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div className="modal erase" role="alertdialog" aria-label="Erase Marisol Vega, failed">
                            <div className="hd">
                              <h4>Erase Marisol Vega?</h4>
                              <button className="btn btn-ghost icon" type="button" aria-label="Close">×</button>
                            </div>
                            <div className="bd">
                              <p>Removes the contact, 10 activity items and 2 requests. This cannot be undone.</p>
                              <div className="field">
                                <label htmlFor="erase-in3">{"Type "}<span className="phrase">Marisol Vega</span>{" to confirm"}</label>
                                <input id="erase-in3" defaultValue="Marisol Vega" autoComplete="off" spellCheck="false" />
                              </div>
                              <div className="callout err" role="alert">
                                <span><b>Not erased.</b>{" The connection dropped. Try again."}</span>
                              </div>
                            </div>
                            <div className="ft">
                              <button className="btn btn-secondary" type="button">Cancel</button>
                              <button className="btn btn-destructive" type="button">Erase contact</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('sheet') && (
                    <SpecimenTile
                      id="sheet"
                      name="Sheet"
                      icon={ICON.surface}
                      size={TILE_BY_ID.get('sheet')!.size}
                      cli="npx verseva add sheet"
                      stage
                      code={sample('sheet')}
                      actions={<button type="button" className="btn btn-secondary sm" onClick={() => setLiveSheetOpen(true)}>Open live sheet</button>}
                    >
                      <div className="demo">
                        <div className="specimen">
                          <div className="sheet">
                            <div className="grab"></div>
                            <div className="hd sheet-hd">
                              <h4>Issue quote 2081?</h4>
                              <button className="btn btn-ghost icon" type="button" aria-label="Close">×</button>
                            </div>
                            <div className="bd">
                              <p>{longText ? 'Every line carries assay provenance and verified shipping weights.' : 'Every line carries provenance.'}</p>
                            </div>
                            <div className="ft">
                              <button className="btn btn-secondary" type="button">Cancel</button>
                              <button className="btn btn-primary" type="button">Issue</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('drawer') && (
                    <SpecimenTile
                      id="drawer"
                      name="Drawer"
                      icon={ICON.surface}
                      size={TILE_BY_ID.get('drawer')!.size}
                      meta="2 variants"
                      cli="npx verseva add drawer"
                      stage
                      code={sample('drawer')}
                      actions={(
                        <>
                          <button type="button" className="btn btn-secondary sm" onClick={() => { setDrawerGlass(false); setLiveDrawerOpen(true); }}>Open live drawer</button>
                          <button type="button" className="btn btn-ghost sm" onClick={() => { setDrawerGlass(true); setLiveDrawerOpen(true); }}>Glass drawer</button>
                        </>
                      )}
                    >
                      <div className="demo">
                        <div className="specimen">
                          <div className="drawer-preview">
                            <div className="drawer" role="region" aria-label="Drawer preview">
                              <div className="drawer-hd">
                                <h4>Quote 2081</h4>
                                <button type="button" className="btn btn-ghost icon" aria-label="Close">×</button>
                              </div>
                              <div className="drawer-bd">
                                <dl className="kv">
                                  <div><dt>Client</dt><dd>Northline Foods</dd></div>
                                  <div><dt>Total</dt><dd>48,220.00</dd></div>
                                </dl>
                              </div>
                              <div className="drawer-ft">
                                <button type="button" className="btn btn-secondary sm">Cancel</button>
                                <button type="button" className="btn btn-primary sm">Save changes</button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('popover') && (
                    <SpecimenTile id="popover" name="Popover" icon={ICON.surface} size={TILE_BY_ID.get('popover')!.size} meta="2 variants" cli="npx verseva add popover" stage code={sample('popover')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="popover-row">
                            <Popover
                              trigger="Filter status"
                              title="Display filters"
                              open={popoverOpen}
                              onOpenChange={setPopoverOpen}
                              footerStart={<Button variant="secondary" size="sm" onClick={() => { setPopOnlyOpen(true); setPopIncludeRush(false); }}>Reset</Button>}
                              footer={<Button variant="primary" size="sm" onClick={() => setPopoverOpen(false)}>Apply</Button>}
                            >
                              <div className="popover-opts">
                                <label className="sel"><input type="checkbox" checked={popOnlyOpen} onChange={(e) => setPopOnlyOpen(e.currentTarget.checked)} />Open quotes only</label>
                                <label className="sel"><input type="checkbox" checked={popIncludeRush} onChange={(e) => setPopIncludeRush(e.currentTarget.checked)} />Include rush holds</label>
                              </div>
                            </Popover>
                            <Popover
                              trigger="Glass popover"
                              title="Spatial Glass"
                              glass
                              open={glassPopoverOpen}
                              onOpenChange={setGlassPopoverOpen}
                              footerStart={<Button variant="secondary" size="sm" onClick={() => setGlassPopoverOpen(false)}>Close</Button>}
                              footer={<Button variant="primary" size="sm" onClick={() => setGlassPopoverOpen(false)}>Done</Button>}
                            >
                              <p className="live-note">Z2 volumetric chrome with reduced-transparency solid fallback.</p>
                            </Popover>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('tooltip') && (
                    <SpecimenTile id="tooltip" name="Tooltip" icon={ICON.surface} size={TILE_BY_ID.get('tooltip')!.size} cli="npx verseva add tooltip" stage code={sample('tooltip')}>
                      <div className="demo">
                        <div className="specimen">
                          <span className="tip">
                            <button className="btn btn-secondary sm" type="button">Provenance</button>
                            <span className="tipbox" role="tooltip">{longText ? '4 verified assay sources attached to lot 2081' : '4 sources attached'}</span>
                          </span>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}
                </SpecimenGrid>
              </section>
            )}

            {visibleByCategory["Data"] > 0 && (
              <section className="cwb-section" id="sec-data" data-icon="data" aria-labelledby="sec-data-h">
                <div className="cwb-sec-hd">
                  <h2 id="sec-data-h">Data Display</h2>
                  <span className="badge neutral">{visibleByCategory["Data"]}</span>
                  <span className="cwb-sec-rule" aria-hidden="true" />
                </div>
                <SpecimenGrid className="doccol">
                  {show('card') && (
                    <SpecimenTile id="card" name="Card" icon={ICON.surface} size={TILE_BY_ID.get('card')!.size} cli="npx verseva add card" stage code={sample('card')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="card">
                            <div className="hd">
                              <h4>{longText ? 'Quote 2081 · Northline Foods Q4' : 'Quote 2081'}</h4>
                            </div>
                            <div className="bd">{longText ? 'All 14 assay lots verified and reconciled against contract rate card v18. Ready for final sign-off.' : 'Provenance complete. Ready for review.'}</div>
                            <div className="ft">
                              <button className="btn btn-secondary sm" type="button">Open</button>
                              <button className="btn btn-primary sm" type="button">Approve</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('rows') && (
                    <SpecimenTile id="rows" name="List rows + identity" icon={ICON.data} size={TILE_BY_ID.get('rows')!.size} meta="2 variants" stage code={sample('rows')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="lrows">
                            <div className="lrow">
                              <span className="avc">KW</span>
                              <span className="tx">
                                <b>Quote 2081 verified</b>
                                <span className="metaline">2 minutes ago</span>
                              </span>
                              <span className="val">48,220.00</span>
                            </div>
                            <div className="lrow">
                              <span className="avc">MR</span>
                              <span className="tx">
                                <b>Machine 12 recalibrated</b>
                                <span className="metaline">1 hour ago</span>
                              </span>
                              <span className="badge neutral">Logged</span>
                            </div>
                          </div>
                          <div className="avstack">
                            <span className="avc">KW</span>
                            <span className="avc">MR</span>
                            <span className="avc">+3</span>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('table') && (
                    <SpecimenTile id="table" name="Table" icon={ICON.data} size={TILE_BY_ID.get('table')!.size} cli="npx verseva add data-table" code={sample('table')}>
                      <div className="demo">
                        <div className="tscroll">
                          <div className="specimen">
                            <table className="table" aria-label="Identity cell specimen">
                              <thead>
                                <tr>
                                  <th>Member</th>
                                  <th>Role</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td>
                                    <span className="ident">
                                      <b>Avery Lane</b>
                                      <small>avery@example.test</small>
                                    </span>
                                  </td>
                                  <td>Admin</td>
                                </tr>
                                <tr>
                                  <td>
                                    <span className="ident">
                                      <b>alexandria.konstantinopoulou@long-department.example.test</b>
                                      <small>alexandria.konstantinopoulou@long-department.example.test</small>
                                    </span>
                                  </td>
                                  <td>Editor</td>
                                </tr>
                              </tbody>
                            </table>
                            <DataTable
                              title="Companies"
                              meta={tableActionNote || '5 total'}
                              layout="fixed"
                              minWidth={740}
                              toolbar={(
                                <Segmented
                                  options={['Left', 'Center', 'Right']}
                                  value={tableMidAlign === 'left' ? 'Left' : tableMidAlign === 'center' ? 'Center' : 'Right'}
                                  onChange={(v) => setTableMidAlign(v.toLowerCase() as TableAlign)}
                                  aria-label="Status and suite column alignment"
                                />
                              )}
                              columns={orgColumns}
                              groups={orgGroups}
                              getRowId={(r) => r.id}
                              caption="Grouped companies overview"
                            />
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('table-pin') && (
                    <SpecimenTile id="table-pin" name="Pinned table header" icon={ICON.data} size={TILE_BY_ID.get('table-pin')!.size} cli="npx verseva add data-table" code={sample('table-pin')}>
                      <div className="demo">
                        <div className="specimen" style={{ flex: '1 1 100%', minWidth: 0 }}>
                          <div className="pin box table-pin-box">
                            <table className="table">
                              <thead>
                                <tr>
                                  <th>Quote</th>
                                  <th>Client</th>
                                  <th>Status</th>
                                  <th className="num">Amount</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr><td>Q-2081</td><td>Northline Foods</td><td><span className="badge ok">Verified</span></td><td className="num">48,220.00</td></tr>
                                <tr><td>Q-2080</td><td>Harbor Botanics</td><td><span className="badge warn">Pending</span></td><td className="num">12,940.00</td></tr>
                                <tr><td>Q-2079</td><td>{"Cedar & Pine"}</td><td><span className="badge ok">Verified</span></td><td className="num">7,310.00</td></tr>
                                <tr><td>Q-2078</td><td>Ridgeway Labs</td><td><span className="badge warn">Pending</span></td><td className="num">22,105.00</td></tr>
                                <tr><td>Q-2077</td><td>Northline Foods</td><td><span className="badge ok">Verified</span></td><td className="num">3,980.00</td></tr>
                                <tr><td>Q-2076</td><td>Saltmarsh Co.</td><td><span className="badge ok">Verified</span></td><td className="num">15,600.00</td></tr>
                                <tr><td>Q-2075</td><td>Harbor Botanics</td><td><span className="badge warn">Pending</span></td><td className="num">9,450.00</td></tr>
                                <tr><td>Q-2074</td><td>Ridgeway Labs</td><td><span className="badge ok">Verified</span></td><td className="num">31,020.00</td></tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('bounded') && (
                    <SpecimenTile id="bounded" name="Bounded section" icon={ICON.data} size={TILE_BY_ID.get('bounded')!.size} meta="4 states" cli="npx verseva add bounded-section" code={sample('bounded')}>
                      <div className="demo">
                        <div className="specimen">
                          <section className="bounded" aria-labelledby="bd-drafts">
                            <h3 className="bounded-name" id="bd-drafts">Drafts</h3>
                            <div className="empty">
                              <b>No drafts yet</b>
                              <button className="btn btn-secondary sm" type="button">New quote</button>
                            </div>
                          </section>
                          <BoundedSpecimen id="bd-pending" name="Pending" rows={3} />
                          <BoundedSpecimen id="bd-verified" name="Verified" rows={BOUNDED_CAP} />
                          <BoundedSpecimen id="bd-quotes" name="Quotes" rows={BOUNDED_CAP + 40} />
                          <section className="bounded" aria-labelledby="bd-invoices">
                            <h3 className="bounded-name" id="bd-invoices">Invoices</h3>
                            <table className="table">
                              <thead>
                                <tr>
                                  <th>Quote</th>
                                  <th>Client</th>
                                  <th className="num" data-align="right">Amount</th>
                                </tr>
                              </thead>
                              <tbody className="bounded-rows">
                                {QUOTES.map((q) => (
                                  <tr key={q.id}>
                                    <td>{q.id}</td>
                                    <td>{q.client}</td>
                                    <td className="num" data-align="right">{q.amount}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            <div className="bounded-foot">
                              <p className="bounded-more" role="status">{`+${QUOTES.length - BOUNDED_CAP} more`}</p>
                              <button className="btn btn-secondary sm bounded-all" type="button" aria-label="Show all Invoices">Show all</button>
                            </div>
                          </section>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('bulk') && (
                    <SpecimenTile id="bulk" name="Bulk selection" icon={ICON.data} size={TILE_BY_ID.get('bulk')!.size} cli="npx verseva add data-table" code={sample('bulk')}>
                      <div className="demo">
                        <div className="tscroll" style={{ flex: '1 1 100%' }}>
                          <div className="specimen" style={{ flex: '1 1 100%' }}>
                            <div className="glass bulk-demo">
                              <table className="table">
                                <thead>
                                  <tr>
                                    <th className="pick">
                                      <label>
                                        <input type="checkbox" aria-label="Select all" data-indeterminate="" />
                                      </label>
                                    </th>
                                    <th>Quote</th>
                                    <th className="client">Client</th>
                                    <th>Status</th>
                                    <th className="num">Amount</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr aria-selected="true">
                                    <td className="pick"><label><input type="checkbox" aria-label="Select Q-2081" defaultChecked /></label></td>
                                    <td>Q-2081</td>
                                    <td className="client">Northline Foods</td>
                                    <td><span className="badge ok">Verified</span></td>
                                    <td className="num">48,220.00</td>
                                  </tr>
                                  <tr aria-selected="true">
                                    <td className="pick"><label><input type="checkbox" aria-label="Select Q-2080" defaultChecked /></label></td>
                                    <td>Q-2080</td>
                                    <td className="client">Harbor Botanics</td>
                                    <td><span className="badge warn">Pending</span></td>
                                    <td className="num">12,940.00</td>
                                  </tr>
                                  <tr>
                                    <td className="pick"><label><input type="checkbox" aria-label="Select Q-2079" /></label></td>
                                    <td>Q-2079</td>
                                    <td className="client">{"Cedar & Pine"}</td>
                                    <td><span className="badge ok">Verified</span></td>
                                    <td className="num">7,310.00</td>
                                  </tr>
                                  <tr>
                                    <td className="pick"><label><input type="checkbox" aria-label="Select Q-2078" /></label></td>
                                    <td>Q-2078</td>
                                    <td className="client">Ridgeway Labs</td>
                                    <td><span className="badge warn">Pending</span></td>
                                    <td className="num">22,105.00</td>
                                  </tr>
                                </tbody>
                              </table>
                              <div className="bulkbar" role="toolbar" aria-label="Bulk actions">
                                <span className="count" aria-live="polite">2 selected</span>
                                {' '}
                                <button className="btn btn-ghost sm" type="button">Assign</button>
                                {' '}
                                <button className="btn btn-ghost sm" type="button">Export</button>
                                {' '}
                                <button className="btn btn-destructive sm" type="button">Archive</button>
                                {' '}
                                <button className="btn btn-ghost sm icon" type="button" aria-label="Clear selection">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                                    <path d="m6 6 12 12M18 6 6 18"></path>
                                  </svg>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div className="bulkbar" role="toolbar" aria-label="Bulk actions, working" aria-busy="true">
                            <span className="count">2 selected</span>
                            {' '}
                            <button className="btn btn-ghost sm" type="button" disabled>Assign</button>
                            {' '}
                            <button className="btn btn-ghost sm" type="button"><span className="spinner" aria-hidden="true"></span>Exporting</button>
                            {' '}
                            <button className="btn btn-destructive sm" type="button" disabled>Archive</button>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('stat') && (
                    <SpecimenTile id="stat" name="Stat tile" icon={ICON.data} size={TILE_BY_ID.get('stat')!.size} meta="3 variants" cli="npx verseva add stat" stage code={sample('stat')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="statrow">
                            <div className="stat">
                              <div className="num">18</div>
                              <div className="lbl">Open quotes</div>
                            </div>
                            <div className="stat">
                              <div className="num">4.4<i>ms</i></div>
                              <div className="lbl">p95 response</div>
                            </div>
                            <div className="stat">
                              <div className="num">97<i>%</i></div>
                              <div className="lbl">Provenance complete</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('chart') && (
                    <SpecimenTile id="chart" name="Chart card" icon={ICON.data} size={TILE_BY_ID.get('chart')!.size} cli="npx verseva add viz" stage code={sample('chart')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="chartcard">
                            <h4>Quotes closed</h4>
                            <div className="sub">Last 4 weeks</div>
                            <div className="bars">
                              <div className="bar"><div className="fill" style={{ height: '40%' }}></div><span className="mlab">W1</span></div>
                              <div className="bar"><div className="fill" style={{ height: '55%' }}></div><span className="mlab">W2</span></div>
                              <div className="bar"><div className="fill" style={{ height: '78%' }}></div><span className="mlab">W3</span></div>
                              <div className="bar"><div className="fill" style={{ height: '100%' }}></div><span className="mlab">W4</span></div>
                            </div>
                            <div className="takeaway">Throughput doubled after the provenance sweep.</div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('accdoc') && (
                    <SpecimenTile id="accdoc" name="Content accordion" icon={ICON.surface} size={TILE_BY_ID.get('accdoc')!.size} cli="npx verseva add accordion" stage code={sample('accdoc')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="acc">
                            <details open>
                              <summary>Every batch, assayed</summary>
                              <div className="accbody">Stated dose vs measured dose, to two decimals, on every lot.</div>
                            </details>
                            <details>
                              <summary>Dosing</summary>
                              <div className="accbody">Consistency beats timing; the streak matters more than the clock.</div>
                            </details>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('kv') && (
                    <SpecimenTile id="kv" name="Read-only field list" icon={ICON.data} size={TILE_BY_ID.get('kv')!.size} meta="2 variants" stage code={sample('kv')}>
                      <div className="demo">
                        <div className="specimen">
                          <section className="glass">
                            <div className="hd">
                              <h4>Details</h4>
                              <button className="btn btn-ghost sm" type="button">Edit</button>
                            </div>
                            <dl className="kv">
                              <div>
                                <dt>Email</dt>
                                <dd><a href="mailto:marisol@driftwoodcafe.example.test">marisol@driftwoodcafe.example.test</a></dd>
                              </div>
                              <div><dt>Phone</dt><dd>+1 555 0101</dd></div>
                              <div><dt>Company</dt><dd>Driftwood Cafe</dd></div>
                              <div><dt>Website</dt><dd><span className="unset">Not set</span></dd></div>
                            </dl>
                          </section>
                        </div>
                        <div className="specimen">
                          <div className="card">
                            <dl className="kv">
                              <div><dt>Email</dt><dd><span className="skel"></span></dd></div>
                              <div><dt>Phone</dt><dd><span className="skel"></span></dd></div>
                            </dl>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('tline') && (
                    <SpecimenTile id="tline" name="Timeline" icon={ICON.data} size={TILE_BY_ID.get('tline')!.size} stage code={sample('tline')}>
                      <div className="demo">
                        <div className="specimen" style={{ flex: '1 1 100%' }}>
                          <section className="glass">
                            <div className="hd">
                              <h4>Activity</h4>
                              <span className="badge neutral">4</span>
                            </div>
                            <ol className="lrows tline">
                              <li className="lrow new">
                                <span className="avc" title="Note">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                    <path d="M5 4h14v12l-4 4H5z"></path><path d="M9 9h6M9 13h4"></path>
                                  </svg>
                                </span>
                                <span className="tx">
                                  <b>Second location opens in March.</b>
                                  <span className="metaline">{"Ben Okafor · "}<time dateTime="2026-10-20T09:18">Oct 20, 9:18 AM</time></span>
                                </span>
                              </li>
                              <li className="lrow">
                                <span className="avc" title="Request">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                    <path d="M4 13l3-8h10l3 8v6H4z"></path><path d="M4 13h5l1 2h4l1-2h5"></path>
                                  </svg>
                                </span>
                                <span className="tx">
                                  <b>WS-02203 submitted</b>
                                  <span className="metaline">{"Wholesale accounts form · "}<time dateTime="2026-10-19T08:18">Oct 19, 8:18 AM</time></span>
                                </span>
                                <span className="badge warn"><svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill="currentColor"></circle></svg>New</span>
                              </li>
                              <li className="lrow">
                                <span className="avc" title="Stage">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                    <path d="M5 12h14M13 6l6 6-6 6"></path>
                                  </svg>
                                </span>
                                <span className="tx">
                                  <b>New to Qualified</b>
                                  <span className="metaline">{"Sofia Reyes · WS-02248 · "}<time dateTime="2026-10-07T18:18">Oct 7, 6:18 PM</time></span>
                                </span>
                                <span className="badge ok"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="m2 5.2 2 2 4-4.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"></path></svg>Qualified</span>
                              </li>
                              <li className="lrow">
                                <span className="avc" title="Note">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                    <path d="M5 4h14v12l-4 4H5z"></path><path d="M9 9h6M9 13h4"></path>
                                  </svg>
                                </span>
                                <span className="tx">
                                  <b>Tasting booked for Thursday at the roastery.</b>
                                  <span className="metaline">{"Sofia Reyes · WS-02248 · "}<time dateTime="2026-10-15T09:18">Oct 15, 9:18 AM</time></span>
                                </span>
                              </li>
                            </ol>
                          </section>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}
                </SpecimenGrid>
              </section>
            )}

            {visibleByCategory["Feedback"] > 0 && (
              <section className="cwb-section" id="sec-feedback" data-icon="feedback" aria-labelledby="sec-feedback-h">
                <div className="cwb-sec-hd">
                  <h2 id="sec-feedback-h">Feedback & Status</h2>
                  <span className="badge neutral">{visibleByCategory["Feedback"]}</span>
                  <span className="cwb-sec-rule" aria-hidden="true" />
                </div>
                <SpecimenGrid className="doccol">
                  {show('badge') && (
                    <SpecimenTile id="badge" name="Badge" icon={ICON.surface} size={TILE_BY_ID.get('badge')!.size} meta="4 variants" cli="npx verseva add badge" stage code={sample('badge')}>
                      <div className="demo">
                        <div className="specimen">
                          <span className="badge ok">{longText ? 'Provenance verified' : 'Verified'}</span>
                          {' '}
                          <span className="badge warn">2 pending</span>
                          {' '}
                          <span className="badge err">1 failing</span>
                          {' '}
                          <span className="badge neutral">Draft</span>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('toast') && (
                    <SpecimenTile
                      id="toast"
                      name="Toast"
                      icon={ICON.surface}
                      size={TILE_BY_ID.get('toast')!.size}
                      meta="2 variants"
                      cli="npx verseva add toast"
                      stage
                      code={sample('toast')}
                      actions={(
                        <>
                          <button type="button" className="btn btn-secondary sm" onClick={fireToast}>Fire toast</button>
                          {toasts.length < 2 && <button type="button" className="btn btn-ghost sm" onClick={restoreToasts}>Reset</button>}
                        </>
                      )}
                    >
                      <div className="demo">
                        <div className="specimen">
                          {toasts.length === 0 ? (
                            <div className="toast-empty">All toasts dismissed. Press Fire toast to replay.</div>
                          ) : toasts.map((t) => (
                            <div key={t.id} className={`toast ${t.tone}`}>
                              <span className="dot" />
                              <span>{t.text}</span>
                              <button
                                type="button"
                                aria-label={`Dismiss ${t.tone} toast`}
                                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                        <ToastPromiseBar stressErr={stressErr} />
                      </div>
                    </SpecimenTile>
                  )}

                  {show('feedback-pill') && (
                    <SpecimenTile id="feedback-pill" name="Feedback pill" icon={ICON.surface} size={TILE_BY_ID.get('feedback-pill')!.size} meta="4 states" cli="npx verseva add feedback-pill" stage code={sample('feedback-pill')}>
                      <FeedbackPillSpecimen longText={longText} />
                    </SpecimenTile>
                  )}

                  {show('banner') && (
                    <SpecimenTile
                      id="banner"
                      name="Banner"
                      icon={ICON.surface}
                      size={TILE_BY_ID.get('banner')!.size}
                      meta="3 variants"
                      cli="npx verseva add callout"
                      stage
                      code={sample('banner')}
                      actions={bannerDismissed ? <button type="button" className="btn btn-secondary sm" onClick={() => setBannerDismissed(false)}>Restore banner</button> : undefined}
                    >
                      <div className="demo">
                        <div className="specimen">
                          {!bannerDismissed && (
                            <div className={stressErr ? 'banner err' : 'banner info'} role={stressErr ? 'alert' : 'status'}>
                              <div className="banner-tx">
                                <b>{stressErr ? 'Sync paused.' : 'Rate card v18 active.'}</b>{' '}
                                {stressErr
                                  ? 'Gateway rejected batch upload. Retry without losing edits.'
                                  : (longText ? 'All new wholesale quotes inherit verified cold-chain freight tiers and updated compliance notes.' : 'New quotes inherit updated freight tiers.')}
                              </div>
                              <div className="banner-acts">
                                <button type="button" className="btn btn-secondary sm" onClick={() => setBannerDismissed(true)}>Dismiss</button>
                              </div>
                            </div>
                          )}
                          <div className="banner warn" role="status">
                            <div className="banner-tx"><b>Reconnecting.</b> Edits stay queued locally until online.</div>
                            <div className="banner-acts">
                              <button type="button" className="btn btn-secondary sm">Retry</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('calloutdoc') && (
                    <SpecimenTile id="calloutdoc" name="Callout" icon={ICON.surface} size={TILE_BY_ID.get('calloutdoc')!.size} meta="2 variants" cli="npx verseva add callout" stage code={sample('calloutdoc')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="callout"><b>Heads up.</b>{"\u00a0The rate card moved to v18; open quotes keep their issued rates."}</div>
                          <div className="callout warn"><b>Rush window.</b>{"\u00a0This date is inside the 10-day floor and needs a ruling."}</div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('progressdoc') && (
                    <SpecimenTile id="progressdoc" name="Progress" icon={ICON.data} size={TILE_BY_ID.get('progressdoc')!.size} cli="npx verseva add progress" stage code={sample('progressdoc')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="field">
                            <label htmlFor="doc-progress">Sourcing · 8 of 12 vendors confirmed</label>
                            <div className="progress" id="doc-progress" role="progressbar" aria-valuenow={67} aria-valuemin={0} aria-valuemax={100}>
                              <div className="fill" style={{ '--progress': 0.67 } as React.CSSProperties}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('skeleton') && (
                    <SpecimenTile id="skeleton" name="Skeleton" icon={ICON.surface} size={TILE_BY_ID.get('skeleton')!.size} cli="npx verseva add skeleton" stage code={sample('skeleton')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="lrows" aria-hidden="true">
                            <div className="lrow">
                              <span className="avc"></span>
                              <span className="tx skelstack">
                                <span className="skel w62"></span>
                                <span className="skel w38"></span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('emptydoc') && (
                    <SpecimenTile id="emptydoc" name="Empty state" icon={ICON.surface} size={TILE_BY_ID.get('emptydoc')!.size} cli="npx verseva add state-view" stage code={sample('emptydoc')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="empty">
                            <b>No quotes yet</b>
                            {' '}
                            <span>The first one takes about four minutes.</span>
                            {' '}
                            <button className="btn btn-primary" type="button">New quote</button>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('state-view') && (
                    <SpecimenTile id="state-view" name="State view" icon={ICON.surface} size={TILE_BY_ID.get('state-view')!.size} meta="5 states" cli="npx verseva add state-view" stage code={sample('state-view')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="stateview-ctl">
                            <Segmented
                              options={['empty', 'filtered', 'error', 'denied', 'offline']}
                              value={effectiveSvKind}
                              onChange={(v) => setSvKind(v as StateViewKind)}
                              aria-label="State view kind"
                            />
                          </div>
                          <StateView
                            kind={effectiveSvKind}
                            title={longText ? `${svCopy.title} across active Northline workspaces` : svCopy.title}
                            description={svCopy.desc}
                            primaryAction={<Button variant="primary" size="sm">{svCopy.cta}</Button>}
                            secondaryAction={svCopy.secondary ? <Button variant="secondary" size="sm">{svCopy.secondary}</Button> : undefined}
                          />
                        </div>
                      </div>
                    </SpecimenTile>
                  )}
                </SpecimenGrid>
              </section>
            )}

            {visibleByCategory["Console"] > 0 && (
              <section className="cwb-section" id="sec-console" data-icon="console" aria-labelledby="sec-console-h">
                <div className="cwb-sec-hd">
                  <h2 id="sec-console-h">Console & Workspace</h2>
                  <span className="badge neutral">{visibleByCategory["Console"]}</span>
                  <span className="cwb-sec-rule" aria-hidden="true" />
                </div>
                <SpecimenGrid className="doccol">
                  {show('sidenav') && (
                    <SpecimenTile id="sidenav" name="Console navigation · flat" icon={ICON.console} size={TILE_BY_ID.get('sidenav')!.size} cli="npx verseva add console-nav" stage code={sample('sidenav')}>
                      <div className="demo">
                        <div className="specimen">
                          <button type="button" className="switcher">
                            <span className="otile init" aria-hidden="true">AC</span>
                            <span className="oname">{"Acme Console "}<small>Owner</small></span>
                            <svg className="chev" {...STROKE}><path d="m7 15 5 5 5-5M7 9l5-5 5 5"></path></svg>
                          </button>
                          <div>
                            <div className="grouplabel">Operate</div>
                            <nav className="snav" aria-label="Operate">
                              <a href="#overview" aria-current="page">{"Overview "}<span className="cnt">4</span></a>
                              {' '}
                              <a href="#quotes">{"Quotes "}<span className="cnt">18</span></a>
                              {' '}
                              <a href="#machines">{"Machines "}<span className="cnt">17</span></a>
                            </nav>
                          </div>
                          <div>
                            <div className="grouplabel">Manage</div>
                            <nav className="snav" aria-label="Manage">
                              <a href="#clients">Clients</a>
                              {' '}
                              <a href="#billing" aria-disabled="true">Billing</a>
                            </nav>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('accordion-nav') && (
                    <SpecimenTile id="accordion-nav" name="Console navigation · accordion" icon={ICON.console} size={TILE_BY_ID.get('accordion-nav')!.size} cli="npx verseva add console-nav" stage code={sample('accordion-nav')}>
                      <div className="demo">
                        <div className="specimen">
                          <div>
                            <div className="sgroup" data-open="true">
                              <button type="button" className="sgroup-head" aria-expanded="true" aria-controls="acc-operate">
                                <span className="grouplabel">Operate</span>
                                {' '}
                                <svg className="sgroup-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="m6 9 6 6 6-6"></path>
                                </svg>
                              </button>
                              <nav className="snav" id="acc-operate" aria-label="Operate">
                                <a className="active" href="#overview">{"Overview "}<span className="cnt">4</span></a>
                                {' '}
                                <a href="#quotes">{"Quotes "}<span className="cnt">18</span></a>
                              </nav>
                            </div>
                            <div className="sgroup" data-open="true">
                              <button type="button" className="sgroup-head" aria-expanded="true" aria-controls="acc-manage">
                                <span className="grouplabel">Manage</span>
                                {' '}
                                <svg className="sgroup-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="m6 9 6 6 6-6"></path>
                                </svg>
                              </button>
                              <nav className="snav" id="acc-manage" aria-label="Manage" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('shell') && (
                    <SpecimenTile id="shell" name="Console shell" icon={ICON.console} size={TILE_BY_ID.get('shell')!.size} cli="npx verseva add console-shell" code={sample('shell')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="shellframe">
                            <div className="cshell">
                              <a className="skip" href="#sh-main">Skip to content</a>
                              <div className="cside" id="sh-side" role="region" aria-label="Sidebar">
                                <button type="button" className="switcher" data-tip="VERSEVA">
                                  <span className="otile" aria-hidden="true" dangerouslySetInnerHTML={emblem('vmk-sh')} />
                                  <span className="oname">{"VERSEVA "}<small>Owner</small></span>
                                  <svg className="chev" {...STROKE}><path d="m7 15 5 5 5-5M7 9l5-5 5 5"></path></svg>
                                </button>
                                <div className="cside-nav">
                                  <div className="sgroup">
                                    <div className="grouplabel">Operate</div>
                                    <nav className="snav" aria-label="Operate">
                                      <a href="#overview" aria-current="page">
                                        <svg {...STROKE}><rect x="3" y="3" width="7" height="9" rx="1.5"></rect><rect x="14" y="3" width="7" height="5" rx="1.5"></rect><rect x="14" y="12" width="7" height="9" rx="1.5"></rect><rect x="3" y="16" width="7" height="5" rx="1.5"></rect></svg>
                                        <span className="nl">Overview</span>
                                      </a>
                                      {' '}
                                      <a href="#quotes">
                                        <svg {...STROKE}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5M9 13h6M9 17h4"></path></svg>
                                        <span className="nl">Quotes</span>
                                        <span className="cnt">18</span>
                                      </a>
                                      {' '}
                                      <a href="#holds">
                                        <svg {...STROKE}><path d="M5 21V4h11l-1.5 4L16 12H5"></path></svg>
                                        <span className="nl">Holds</span>
                                        <span className="cnt hot">2</span>
                                      </a>
                                    </nav>
                                  </div>
                                  <div className="sgroup">
                                    <div className="grouplabel">Relations</div>
                                    <nav className="snav" aria-label="Relations">
                                      <a href="#clients">
                                        <svg {...STROKE}><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"></path></svg>
                                        <span className="nl">Clients</span>
                                      </a>
                                      {' '}
                                      <a href="#inbox">
                                        <svg {...STROKE}><path d="M3 13h5l1.5 3h5L16 13h5"></path><path d="M5.5 5h13L21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6z"></path></svg>
                                        <span className="nl">Inbox</span>
                                        <span className="cnt hot">3</span>
                                      </a>
                                    </nav>
                                  </div>
                                </div>
                                <div className="cside-ft">
                                  <button type="button" className="collapse-row" aria-controls="sh-side" aria-keyshortcuts="[" aria-label="Collapse sidebar" data-tip="Expand sidebar">
                                    <svg {...STROKE}><rect x="3" y="4" width="18" height="16" rx="2.5"></rect><path d="M9 4v16"></path></svg>
                                    <span>Collapse</span>
                                    <kbd aria-hidden="true">[</kbd>
                                  </button>
                                  <div className="capsule">
                                    <button type="button" className="acct" data-tip="Kai Webb">
                                      <span className="avc" aria-hidden="true">KW</span>
                                      <span className="who"><b>Kai Webb</b>{' '}<small>kai@northwind.example</small></span>
                                    </button>
                                    {' '}
                                    <button type="button" className="ibtn" aria-label="Settings" data-tip="Settings">
                                      <svg {...STROKE}><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                                    </button>
                                  </div>
                                  <button type="button" className="platform" aria-label="Quarry v0.3.0, What's new" data-tip="Quarry v0.3.0">
                                    <span className="pmark" aria-hidden="true">
                                      <svg viewBox="0 0 22 14" aria-hidden="true"><rect width="22" height="3.4" rx="1.7" fill="currentColor"></rect><rect x="3" y="5.3" width="16" height="3.4" rx="1.7" fill="currentColor"></rect><rect x="6" y="10.6" width="10" height="3.4" rx="1.7" fill="currentColor"></rect></svg>
                                    </span>
                                    <span className="v">v0.3.0</span>
                                  </button>
                                </div>
                              </div>
                              <div className="cmain">
                                <header className="tbar">
                                  <nav className="crumbs" aria-label="Breadcrumb">
                                    <a href="#overview">Operate</a>
                                    <span className="sep" aria-hidden="true">/</span>
                                    <span aria-current="page">Overview</span>
                                  </nav>
                                  <div className="searchbox">
                                    <svg {...STROKE}><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
                                    <input type="search" aria-label="Search" placeholder="Search quotes, clients" />
                                    <kbd aria-hidden="true">⌘K</kbd>
                                  </div>
                                  <div className="tbar-end">
                                    <button type="button" className="ibtn" aria-label="Notifications, 3 unread">
                                      <svg {...STROKE}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                                      <span className="num" aria-hidden="true">3</span>
                                    </button>
                                    {' '}
                                    <button type="button" className="ibtn" aria-label="Guides, What's new unread">
                                      <svg {...STROKE}><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"></path></svg>
                                      <span className="dot" aria-hidden="true"></span>
                                    </button>
                                  </div>
                                </header>
                                <div className="cbody" id="sh-main" tabIndex={-1}>
                                  <div className="statrow">
                                    <div className="stat glass"><div className="num">18</div><div className="lbl">Open quotes</div></div>
                                    <div className="stat glass"><div className="num">2</div><div className="lbl">Holds</div></div>
                                  </div>
                                </div>
                              </div>
                              <div className="railtip" aria-hidden="true" hidden></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('shell-rail') && (
                    <SpecimenTile id="shell-rail" name="Console shell · rail" icon={ICON.console} size={TILE_BY_ID.get('shell-rail')!.size} cli="npx verseva add console-shell" code={sample('shell-rail')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="shellframe">
                            <div className="cshell">
                              <a className="skip" href="#shr-main">Skip to content</a>
                              <div className="cside" id="shr-side" role="region" aria-label="Sidebar" data-collapsed="">
                                <button type="button" className="switcher" data-tip="Northwind Labs">
                                  <span className="otile" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10h-7a3 3 0 0 1-3-3z"></path></svg>
                                  </span>
                                  <span className="oname">{"Northwind Labs "}<small>Owner</small></span>
                                  <svg className="chev" {...STROKE}><path d="m7 15 5 5 5-5M7 9l5-5 5 5"></path></svg>
                                </button>
                                <div className="cside-nav">
                                  <div className="sgroup">
                                    <div className="grouplabel">Operate</div>
                                    <nav className="snav" aria-label="Operate">
                                      <a href="#overview" aria-current="page">
                                        <svg {...STROKE}><rect x="3" y="3" width="7" height="9" rx="1.5"></rect><rect x="14" y="3" width="7" height="5" rx="1.5"></rect><rect x="14" y="12" width="7" height="9" rx="1.5"></rect><rect x="3" y="16" width="7" height="5" rx="1.5"></rect></svg>
                                        <span className="nl">Overview</span>
                                      </a>
                                      {' '}
                                      <a href="#quotes">
                                        <svg {...STROKE}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5M9 13h6M9 17h4"></path></svg>
                                        <span className="nl">Quotes</span>
                                        <span className="cnt">18</span>
                                      </a>
                                      {' '}
                                      <a href="#holds">
                                        <svg {...STROKE}><path d="M5 21V4h11l-1.5 4L16 12H5"></path></svg>
                                        <span className="nl">Holds</span>
                                        <span className="cnt hot">2</span>
                                      </a>
                                    </nav>
                                  </div>
                                  <div className="sgroup">
                                    <div className="grouplabel">Relations</div>
                                    <nav className="snav" aria-label="Relations">
                                      <a href="#clients">
                                        <svg {...STROKE}><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"></path></svg>
                                        <span className="nl">Clients</span>
                                      </a>
                                      {' '}
                                      <a href="#inbox">
                                        <svg {...STROKE}><path d="M3 13h5l1.5 3h5L16 13h5"></path><path d="M5.5 5h13L21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6z"></path></svg>
                                        <span className="nl">Inbox</span>
                                        <span className="cnt hot">3</span>
                                      </a>
                                    </nav>
                                  </div>
                                </div>
                                <div className="cside-ft">
                                  <button type="button" className="collapse-row" aria-controls="shr-side" aria-keyshortcuts="[" aria-label="Expand sidebar" data-tip="Expand sidebar">
                                    <svg {...STROKE}><rect x="3" y="4" width="18" height="16" rx="2.5"></rect><path d="M9 4v16"></path></svg>
                                    <span>Collapse</span>
                                    <kbd aria-hidden="true">[</kbd>
                                  </button>
                                  <div className="capsule">
                                    <button type="button" className="acct" data-tip="Kai Webb">
                                      <span className="avc" aria-hidden="true">KW</span>
                                      <span className="who"><b>Kai Webb</b>{' '}<small>kai@northwind.example</small></span>
                                    </button>
                                    {' '}
                                    <button type="button" className="ibtn" aria-label="Settings" data-tip="Settings">
                                      <svg {...STROKE}><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                                    </button>
                                  </div>
                                  <button type="button" className="platform" aria-label="Quarry v0.3.0, What's new" data-tip="Quarry v0.3.0">
                                    <span className="pmark" aria-hidden="true">
                                      <svg viewBox="0 0 22 14" aria-hidden="true"><rect width="22" height="3.4" rx="1.7" fill="currentColor"></rect><rect x="3" y="5.3" width="16" height="3.4" rx="1.7" fill="currentColor"></rect><rect x="6" y="10.6" width="10" height="3.4" rx="1.7" fill="currentColor"></rect></svg>
                                    </span>
                                    <span className="v">v0.3.0</span>
                                  </button>
                                </div>
                              </div>
                              <div className="cmain">
                                <header className="tbar">
                                  <nav className="crumbs" aria-label="Breadcrumb">
                                    <a href="#overview">Operate</a>
                                    <span className="sep" aria-hidden="true">/</span>
                                    <span aria-current="page">Overview</span>
                                  </nav>
                                  <div className="searchbox">
                                    <svg {...STROKE}><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
                                    <input type="search" aria-label="Search" placeholder="Search quotes, clients" />
                                    <kbd aria-hidden="true">⌘K</kbd>
                                  </div>
                                  <div className="tbar-end">
                                    <button type="button" className="ibtn" aria-label="Notifications, 3 unread">
                                      <svg {...STROKE}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                                      <span className="num" aria-hidden="true">3</span>
                                    </button>
                                    {' '}
                                    <button type="button" className="ibtn" aria-label="Guides, What's new unread">
                                      <svg {...STROKE}><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"></path></svg>
                                      <span className="dot" aria-hidden="true"></span>
                                    </button>
                                  </div>
                                </header>
                                <div className="cbody" id="shr-main" tabIndex={-1}>
                                  <div className="statrow">
                                    <div className="stat glass"><div className="num">18</div><div className="lbl">Open quotes</div></div>
                                    <div className="stat glass"><div className="num">2</div><div className="lbl">Holds</div></div>
                                  </div>
                                </div>
                              </div>
                              <div className="railtip" aria-hidden="true" style={{ '--rt-x': '96px', '--rt-y': '138px' } as React.CSSProperties}>Quotes · 18</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('switcher') && (
                    <SpecimenTile id="switcher" name="Org switcher" icon={ICON.console} size={TILE_BY_ID.get('switcher')!.size} cli="npx verseva add org-switcher" code={sample('switcher')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="chiprow mb-4">
                            <div>
                              <div className="grouplabel">initials</div>
                              <button type="button" className="switcher" data-tip="VERSEVA">
                                <span className="otile init" aria-hidden="true">VE</span>
                                <span className="oname">{"VERSEVA "}<small>Owner</small></span>
                                <svg className="chev" {...STROKE}><path d="m7 15 5 5 5-5M7 9l5-5 5 5"></path></svg>
                              </button>
                            </div>
                            <div>
                              <div className="grouplabel">logo</div>
                              <button type="button" className="switcher" data-tip="VERSEVA">
                                <span className="otile" aria-hidden="true" dangerouslySetInnerHTML={emblem('vmk-lg')} />
                                <span className="oname">{"VERSEVA "}<small>Owner</small></span>
                                <svg className="chev" {...STROKE}><path d="m7 15 5 5 5-5M7 9l5-5 5 5"></path></svg>
                              </button>
                            </div>
                            <div>
                              <div className="grouplabel">wordmark</div>
                              <button type="button" className="switcher word" data-tip="VERSEVA">
                                <span className="otile init" aria-hidden="true">VE</span>
                                <span className="oword gap-2" aria-hidden="true" dangerouslySetInnerHTML={emblem('vmk-wm', '<b>VERSEVA</b>')} />
                                <span className="oname">{"VERSEVA "}<small>Owner</small></span>
                                <svg className="chev" {...STROKE}><path d="m7 15 5 5 5-5M7 9l5-5 5 5"></path></svg>
                              </button>
                            </div>
                          </div>
                          <div className="shellframe side">
                            <div className="cside" role="region" aria-label="Sidebar">
                              <div className="menu">
                                <button type="button" className="switcher" aria-haspopup="menu" aria-expanded="true" aria-controls="sw-org" data-tip="Northwind Labs">
                                  <span className="otile" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10h-7a3 3 0 0 1-3-3z"></path></svg>
                                  </span>
                                  <span className="oname">{"Northwind Labs "}<small>Owner</small></span>
                                  <svg className="chev" {...STROKE}><path d="m7 15 5 5 5-5M7 9l5-5 5 5"></path></svg>
                                </button>
                                <div className="menu-list full" id="sw-org" role="menu" aria-label="Organizations">
                                  <button type="button" className="menu-item" role="menuitemradio" aria-checked="true" tabIndex={-1}><span className="otile" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10h-7a3 3 0 0 1-3-3z"></path></svg></span>Northwind Labs<svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"></path></svg></button>
                                  {' '}
                                  <button type="button" className="menu-item" role="menuitemradio" aria-checked="false" tabIndex={-1}><span className="otile init" aria-hidden="true">KC</span>{"Kestrel Co "}<span className="mhint">Admin</span><svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"></path></svg></button>
                                  {' '}
                                  <button type="button" className="menu-item" role="menuitemradio" aria-checked="false" tabIndex={-1}><span className="otile init" aria-hidden="true">OS</span>{"Orbit Studio "}<span className="mhint">Member</span><svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"></path></svg></button>
                                  <div className="menu-sep" role="separator"></div>
                                  <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"></path></svg>Organization settings</button>
                                  {' '}
                                  <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"></path></svg>Members and roles</button>
                                  {' '}
                                  <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><rect x="2.5" y="5" width="19" height="14" rx="2.5"></rect><path d="M2.5 10h19M6.5 15h4"></path></svg>Billing</button>
                                  {' '}
                                  <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><circle cx="9" cy="8" r="4"></circle><path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6"></path></svg>Invite people</button>
                                  <div className="menu-sep" role="separator"></div>
                                  <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M12 5v14M5 12h14"></path></svg>New organization</button>
                                </div>
                              </div>
                              <div className="cside-nav">
                                <div className="sgroup">
                                  <div className="grouplabel">Operate</div>
                                  <nav className="snav" aria-label="Operate">
                                    <a href="#overview" aria-current="page">
                                      <svg {...STROKE}><rect x="3" y="3" width="7" height="9" rx="1.5"></rect><rect x="14" y="3" width="7" height="5" rx="1.5"></rect><rect x="14" y="12" width="7" height="9" rx="1.5"></rect><rect x="3" y="16" width="7" height="5" rx="1.5"></rect></svg>
                                      <span className="nl">Overview</span>
                                    </a>
                                    {' '}
                                    <a href="#quotes">
                                      <svg {...STROKE}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5M9 13h6M9 17h4"></path></svg>
                                      <span className="nl">Quotes</span>
                                      <span className="cnt">18</span>
                                    </a>
                                    {' '}
                                    <a href="#holds">
                                      <svg {...STROKE}><path d="M5 21V4h11l-1.5 4L16 12H5"></path></svg>
                                      <span className="nl">Holds</span>
                                      <span className="cnt hot">2</span>
                                    </a>
                                  </nav>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('capsule') && (
                    <SpecimenTile id="capsule" name="Account capsule" icon={ICON.console} size={TILE_BY_ID.get('capsule')!.size} cli="npx verseva add account-capsule" code={sample('capsule')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="shellframe side">
                            <div className="cside" id="cap-side" role="region" aria-label="Sidebar">
                              <div className="cside-nav">
                                <div className="sgroup">
                                  <div className="grouplabel">Operate</div>
                                  <nav className="snav" aria-label="Operate">
                                    <a href="#overview" aria-current="page">
                                      <svg {...STROKE}><rect x="3" y="3" width="7" height="9" rx="1.5"></rect><rect x="14" y="3" width="7" height="5" rx="1.5"></rect><rect x="14" y="12" width="7" height="9" rx="1.5"></rect><rect x="3" y="16" width="7" height="5" rx="1.5"></rect></svg>
                                      <span className="nl">Overview</span>
                                    </a>
                                    {' '}
                                    <a href="#quotes">
                                      <svg {...STROKE}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5M9 13h6M9 17h4"></path></svg>
                                      <span className="nl">Quotes</span>
                                      <span className="cnt">18</span>
                                    </a>
                                    {' '}
                                    <a href="#holds">
                                      <svg {...STROKE}><path d="M5 21V4h11l-1.5 4L16 12H5"></path></svg>
                                      <span className="nl">Holds</span>
                                      <span className="cnt hot">2</span>
                                    </a>
                                  </nav>
                                </div>
                              </div>
                              <div className="cside-ft">
                                <button type="button" className="collapse-row" aria-controls="cap-side" aria-keyshortcuts="[" aria-label="Collapse sidebar" data-tip="Expand sidebar">
                                  <svg {...STROKE}><rect x="3" y="4" width="18" height="16" rx="2.5"></rect><path d="M9 4v16"></path></svg>
                                  <span>Collapse</span>
                                  <kbd aria-hidden="true">[</kbd>
                                </button>
                                <div className="menu">
                                  <div className="capsule">
                                    <button type="button" className="acct" aria-haspopup="menu" aria-expanded="true" aria-controls="cap-acct" data-tip="Kai Webb">
                                      <span className="avc" aria-hidden="true">KW</span>
                                      <span className="who"><b>Kai Webb</b>{' '}<small>kai@northwind.example</small></span>
                                    </button>
                                    {' '}
                                    <button type="button" className="ibtn" aria-label="Settings" data-tip="Settings">
                                      <svg {...STROKE}><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                                    </button>
                                  </div>
                                  <div className="menu-list up full" id="cap-acct" role="menu" aria-label="Account">
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><circle cx="12" cy="8" r="4"></circle><path d="M4 21a8 8 0 0 1 16 0"></path></svg>Profile</button>
                                    {' '}
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"></path></svg>Appearance</button>
                                    <div className="menu-sep" role="separator"></div>
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path></svg>Sign out</button>
                                  </div>
                                </div>
                                <button type="button" className="platform" aria-label="Quarry v0.3.0, What's new" data-tip="Quarry v0.3.0">
                                  <span className="pmark" aria-hidden="true">
                                    <svg viewBox="0 0 22 14" aria-hidden="true"><rect width="22" height="3.4" rx="1.7" fill="currentColor"></rect><rect x="3" y="5.3" width="16" height="3.4" rx="1.7" fill="currentColor"></rect><rect x="6" y="10.6" width="10" height="3.4" rx="1.7" fill="currentColor"></rect></svg>
                                  </span>
                                  <span className="v">v0.3.0</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('dock') && (
                    <SpecimenTile id="dock" name="Tenant dock" icon={ICON.console} size={TILE_BY_ID.get('dock')!.size} cli="npx verseva add tenant-dock" code={sample('dock')}>
                      <div className="demo"><div className="specimen"><DockSpecimen /></div></div>
                    </SpecimenTile>
                  )}

                  {show('dock-rail') && (
                    <SpecimenTile id="dock-rail" name="Tenant dock · rail" icon={ICON.console} size={TILE_BY_ID.get('dock-rail')!.size} cli="npx verseva add tenant-dock" code={sample('dock-rail')}>
                      <div className="demo"><div className="specimen"><DockSpecimen rail /></div></div>
                    </SpecimenTile>
                  )}

                  {show('topbar') && (
                    <SpecimenTile id="topbar" name="Top bar" icon={ICON.console} size={TILE_BY_ID.get('topbar')!.size} cli="npx verseva add console-topbar" code={sample('topbar')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="shellframe short">
                            <header className="tbar">
                              <nav className="crumbs" aria-label="Breadcrumb">
                                <a href="#overview">Operate</a>
                                <span className="sep" aria-hidden="true">/</span>
                                <span aria-current="page">Overview</span>
                              </nav>
                              <div className="searchbox">
                                <svg {...STROKE}><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
                                <input type="search" aria-label="Search" placeholder="Search quotes, clients" />
                                <kbd aria-hidden="true">⌘K</kbd>
                              </div>
                              <div className="tbar-end">
                                <div className="menu end">
                                  <button type="button" className="ibtn" aria-label="Notifications, 3 unread" aria-haspopup="dialog" aria-expanded="false" aria-controls="tb-notif">
                                    <svg {...STROKE}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                                    <span className="num" aria-hidden="true">3</span>
                                  </button>
                                  <div className="menu-list panel" id="tb-notif" role="dialog" aria-labelledby="tb-notif-title" tabIndex={-1} hidden>
                                    <div className="panel-hd">
                                      <h4 id="tb-notif-title">Notifications</h4>
                                      <button type="button">Mark all read</button>
                                    </div>
                                    <ul className="notifs">
                                      <li><button type="button" className="notif unread"><span className="avc" aria-hidden="true">MR</span><span className="tx"><b>Q-2081</b>{" verified by M. Reyes "}<span className="metaline"><time dateTime="PT2M">2 min ago</time></span></span>{' '}<span className="sr-only">Unread</span><span className="udot" aria-hidden="true"></span></button></li>
                                      <li><button type="button" className="notif unread"><span className="avc" aria-hidden="true"><svg {...STROKE}><path d="M5 21V4h11l-1.5 4L16 12H5"></path></svg></span><span className="tx">{"Machine "}<b>M-14</b>{" placed on hold "}<span className="metaline"><time dateTime="PT1H">1 hour ago</time></span></span>{' '}<span className="sr-only">Unread</span><span className="udot" aria-hidden="true"></span></button></li>
                                      <li><button type="button" className="notif unread"><span className="avc" aria-hidden="true">HB</span><span className="tx">{"Harbor Botanics replied to "}<b>Q-2080</b>{" "}<span className="metaline"><time dateTime="PT3H">3 hours ago</time></span></span>{' '}<span className="sr-only">Unread</span><span className="udot" aria-hidden="true"></span></button></li>
                                      <li><button type="button" className="notif"><span className="avc" aria-hidden="true">KC</span><span className="tx">{"You were added to Kestrel Co "}<span className="metaline"><time dateTime="P1D">Yesterday</time></span></span></button></li>
                                    </ul>
                                    <button type="button" className="panel-ft">View all</button>
                                  </div>
                                </div>
                                <div className="menu end">
                                  <button type="button" className="ibtn" aria-label="Guides, What's new unread" aria-haspopup="menu" aria-expanded="false" aria-controls="tb-guides">
                                    <svg {...STROKE}><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"></path></svg>
                                    <span className="dot" aria-hidden="true"></span>
                                  </button>
                                  <div className="menu-list" id="tb-guides" role="menu" aria-label="Guides" hidden>
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"></path></svg>{"What's new "}<span className="mhint"><span className="ver">v3.0.0</span><span className="newdot" aria-hidden="true"></span>{" "}<span className="sr-only">Unread</span></span></button>
                                    <div className="menu-sep" role="separator"></div>
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5a2.5 2.5 0 0 0 0 5H20"></path></svg>Guides</button>
                                    {' '}
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><rect x="2" y="6" width="20" height="12" rx="2.5"></rect><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"></path></svg>{"Keyboard shortcuts "}<span className="mhint"><kbd>?</kbd></span></button>
                                    {' '}
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"></path></svg>Documentation</button>
                                    {' '}
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"></path></svg>Contact support</button>
                                  </div>
                                </div>
                              </div>
                            </header>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('notifications') && (
                    <SpecimenTile id="notifications" name="Notifications" icon={ICON.console} size={TILE_BY_ID.get('notifications')!.size} cli="npx verseva add console-topbar" code={sample('notifications')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="shellframe short tall">
                            <header className="tbar">
                              <nav className="crumbs" aria-label="Breadcrumb">
                                <a href="#overview">Operate</a>
                                <span className="sep" aria-hidden="true">/</span>
                                <span aria-current="page">Overview</span>
                              </nav>
                              <div className="searchbox">
                                <svg {...STROKE}><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
                                <input type="search" aria-label="Search" placeholder="Search quotes, clients" />
                                <kbd aria-hidden="true">⌘K</kbd>
                              </div>
                              <div className="tbar-end">
                                <div className="menu end">
                                  <button type="button" className="ibtn" aria-label="Notifications, 3 unread" aria-haspopup="dialog" aria-expanded="true" aria-controls="nt-notif">
                                    <svg {...STROKE}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                                    <span className="num" aria-hidden="true">3</span>
                                  </button>
                                  <div className="menu-list panel" id="nt-notif" role="dialog" aria-labelledby="nt-notif-title" tabIndex={-1}>
                                    <div className="panel-hd">
                                      <h4 id="nt-notif-title">Notifications</h4>
                                      <button type="button">Mark all read</button>
                                    </div>
                                    <ul className="notifs">
                                      <li><button type="button" className="notif unread"><span className="avc" aria-hidden="true">MR</span><span className="tx"><b>Q-2081</b>{" verified by M. Reyes "}<span className="metaline"><time dateTime="PT2M">2 min ago</time></span></span>{' '}<span className="sr-only">Unread</span><span className="udot" aria-hidden="true"></span></button></li>
                                      <li><button type="button" className="notif unread"><span className="avc" aria-hidden="true"><svg {...STROKE}><path d="M5 21V4h11l-1.5 4L16 12H5"></path></svg></span><span className="tx">{"Machine "}<b>M-14</b>{" placed on hold "}<span className="metaline"><time dateTime="PT1H">1 hour ago</time></span></span>{' '}<span className="sr-only">Unread</span><span className="udot" aria-hidden="true"></span></button></li>
                                      <li><button type="button" className="notif unread"><span className="avc" aria-hidden="true">HB</span><span className="tx">{"Harbor Botanics replied to "}<b>Q-2080</b>{" "}<span className="metaline"><time dateTime="PT3H">3 hours ago</time></span></span>{' '}<span className="sr-only">Unread</span><span className="udot" aria-hidden="true"></span></button></li>
                                      <li><button type="button" className="notif"><span className="avc" aria-hidden="true">KC</span><span className="tx">{"You were added to Kestrel Co "}<span className="metaline"><time dateTime="P1D">Yesterday</time></span></span></button></li>
                                    </ul>
                                    <button type="button" className="panel-ft">View all</button>
                                  </div>
                                </div>
                                <div className="menu end">
                                  <button type="button" className="ibtn" aria-label="Guides, What's new unread" aria-haspopup="menu" aria-expanded="false" aria-controls="nt-guides">
                                    <svg {...STROKE}><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"></path></svg>
                                    <span className="dot" aria-hidden="true"></span>
                                  </button>
                                  <div className="menu-list" id="nt-guides" role="menu" aria-label="Guides" hidden>
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"></path></svg>{"What's new "}<span className="mhint"><span className="ver">v3.0.0</span><span className="newdot" aria-hidden="true"></span>{" "}<span className="sr-only">Unread</span></span></button>
                                    <div className="menu-sep" role="separator"></div>
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5a2.5 2.5 0 0 0 0 5H20"></path></svg>Guides</button>
                                    {' '}
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><rect x="2" y="6" width="20" height="12" rx="2.5"></rect><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"></path></svg>{"Keyboard shortcuts "}<span className="mhint"><kbd>?</kbd></span></button>
                                    {' '}
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"></path></svg>Documentation</button>
                                    {' '}
                                    <button type="button" className="menu-item" role="menuitem" tabIndex={-1}><svg {...STROKE}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"></path></svg>Contact support</button>
                                  </div>
                                </div>
                              </div>
                            </header>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('whatsnew') && (
                    <SpecimenTile id="whatsnew" name="What's new" icon={ICON.console} size={TILE_BY_ID.get('whatsnew')!.size} cli="npx verseva add whats-new" code={sample('whatsnew')}>
                      <div className="demo">
                        <div className="specimen">
                          <div inert className="shellframe">
                            <div className="scrim"></div>
                            <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="wn-spec-title">
                              <div className="drawer-hd">
                                <h4 id="wn-spec-title">What&apos;s new</h4>
                                <span className="vchip">v3.0.0</span>
                                <button type="button" className="ibtn" aria-label="Close">
                                  <svg {...STROKE}><path d="M6 6l12 12M18 6 6 18"></path></svg>
                                </button>
                              </div>
                              <div className="drawer-bd" tabIndex={0} role="region" aria-label="Release notes">
                                <section className="rel" aria-label="v3.0.0">
                                  <div className="relhead">
                                    <h5>v3.0.0</h5>
                                    <time dateTime="2026-10-23">Oct 23, 2026</time>
                                  </div>
                                  <ul className="chgs">
                                    <li className="chg"><span className="k"><span className="badge bloom">New</span></span><span>Machine holds with a reason</span></li>
                                    <li className="chg"><span className="k"><span className="badge bloom">New</span></span><span>Quote history on every client</span></li>
                                    <li className="chg"><span className="k"><span className="badge bloom">New</span></span><span>Weekly summary email</span></li>
                                    <li className="chg"><span className="k"><span className="badge neutral">Improved</span></span><span>List headers stay pinned while scrolling</span></li>
                                    <li className="chg"><span className="k"><span className="badge neutral">Improved</span></span><span>Sidebar collapses to a rail</span></li>
                                    <li className="chg"><span className="k"><span className="badge ok">Fixed</span></span><span>Duplicate contacts on client pages</span></li>
                                  </ul>
                                </section>
                                <section className="rel seen" aria-label="v1.10.0">
                                  <div className="relhead">
                                    <h5>v1.10.0</h5>
                                    <time dateTime="2026-09-30">Sep 30, 2026</time>
                                  </div>
                                  <ul className="chgs">
                                    <li className="chg"><span className="k"><span className="badge neutral">New</span></span><span>Client request portal</span></li>
                                    <li className="chg"><span className="k"><span className="badge neutral">New</span></span><span>Quote desk</span></li>
                                    <li className="chg"><span className="k"><span className="badge neutral">Fixed</span></span><span>Rounding on quote totals</span></li>
                                  </ul>
                                </section>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('panel-states') && (
                    <SpecimenTile id="panel-states" name="Notification states" icon={ICON.console} size={TILE_BY_ID.get('panel-states')!.size} meta="3 states" cli="npx verseva add console-topbar" code={sample('panel-states')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="shellframe states">
                            <div className="menu">
                              <button type="button" className="ibtn" aria-label="Notifications" aria-haspopup="dialog" aria-expanded="true" aria-controls="ps-load">
                                <svg {...STROKE}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                              </button>
                              <div className="menu-list panel" id="ps-load" role="dialog" aria-labelledby="ps-load-title" tabIndex={-1}>
                                <div className="panel-hd"><h4 id="ps-load-title">Notifications</h4><button type="button" disabled>Mark all read</button></div>
                                <div className="notifs" aria-busy="true">
                                  <span className="sr-only">Loading</span>
                                  <div className="notif" aria-hidden="true"><span className="skel"></span></div>
                                  <div className="notif" aria-hidden="true"><span className="skel"></span></div>
                                  <div className="notif" aria-hidden="true"><span className="skel"></span></div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div className="shellframe states">
                            <div className="menu">
                              <button type="button" className="ibtn" aria-label="Notifications" aria-haspopup="dialog" aria-expanded="true" aria-controls="ps-empty">
                                <svg {...STROKE}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                              </button>
                              <div className="menu-list panel" id="ps-empty" role="dialog" aria-labelledby="ps-empty-title" tabIndex={-1}>
                                <div className="panel-hd"><h4 id="ps-empty-title">Notifications</h4><button type="button" disabled>Mark all read</button></div>
                                <div className="panel-empty">No notifications</div>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div className="shellframe states">
                            <div className="menu">
                              <button type="button" className="ibtn" aria-label="Notifications" aria-haspopup="dialog" aria-expanded="true" aria-controls="ps-error">
                                <svg {...STROKE}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                              </button>
                              <div className="menu-list panel" id="ps-error" role="dialog" aria-labelledby="ps-error-title" tabIndex={-1}>
                                <div className="panel-hd"><h4 id="ps-error-title">Notifications</h4><button type="button" disabled>Mark all read</button></div>
                                <div className="panel-empty">
                                  <span>Notifications did not load</span>
                                  <button type="button" className="btn btn-secondary sm">Try again</button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('drawer-states') && (
                    <SpecimenTile id="drawer-states" name="What's new states" icon={ICON.console} size={TILE_BY_ID.get('drawer-states')!.size} meta="3 states" cli="npx verseva add whats-new" code={sample('drawer-states')}>
                      <div className="demo">
                        <div className="specimen">
                          <div inert className="shellframe states">
                            <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="ds-load-title">
                              <div className="drawer-hd">
                                <h4 id="ds-load-title">What&apos;s new</h4>
                                <span className="vchip">v3.0.0</span>
                                <button type="button" className="ibtn" aria-label="Close"><svg {...STROKE}><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
                              </div>
                              <div className="drawer-bd" tabIndex={0} role="region" aria-label="Release notes">
                                <div className="rel" aria-busy="true">
                                  <span className="sr-only">Loading</span>
                                  <div className="chg" aria-hidden="true"><span className="skel"></span></div>
                                  <div className="chg" aria-hidden="true"><span className="skel"></span></div>
                                  <div className="chg" aria-hidden="true"><span className="skel"></span></div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div inert className="shellframe states">
                            <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="ds-empty-title">
                              <div className="drawer-hd">
                                <h4 id="ds-empty-title">What&apos;s new</h4>
                                <span className="vchip">v3.0.0</span>
                                <button type="button" className="ibtn" aria-label="Close"><svg {...STROKE}><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
                              </div>
                              <div className="drawer-bd" tabIndex={0} role="region" aria-label="Release notes">
                                <div className="empty">No release notes</div>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="specimen">
                          <div inert className="shellframe states">
                            <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="ds-error-title">
                              <div className="drawer-hd">
                                <h4 id="ds-error-title">What&apos;s new</h4>
                                <span className="vchip">v3.0.0</span>
                                <button type="button" className="ibtn" aria-label="Close"><svg {...STROKE}><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
                              </div>
                              <div className="drawer-bd" tabIndex={0} role="region" aria-label="Release notes">
                                <div className="empty">
                                  <span>Release notes did not load</span>
                                  <button type="button" className="btn btn-secondary sm">Try again</button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('live-activity') && (
                    <SpecimenTile id="live-activity" name="Live activity" icon={ICON.console} size={TILE_BY_ID.get('live-activity')!.size} meta="4 states" cli="npx verseva add live-activity" stage code={sample('live-activity')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="lact-row">
                            <button type="button" className="lact" data-state="running" aria-expanded="false">
                              <span className="lact-ring" aria-hidden="true">
                                <svg viewBox="0 0 24 24"><circle className="lact-track" cx="12" cy="12" r="9" /><circle className="lact-arc" cx="12" cy="12" r="9" strokeDasharray="56.5" strokeDashoffset="20" /></svg>
                              </span>
                              <span className="lact-tx">
                                <span className="lact-name">{longText ? 'Deploy verified studio bundle' : 'Deploy studio'}</span>
                                <span className="lact-pc">64%</span>
                              </span>
                              <span className="lact-more">+2</span>
                            </button>
                            <button type="button" className="lact" data-state="pending" aria-expanded="false">
                              <span className="lact-ring" aria-hidden="true">
                                <svg viewBox="0 0 24 24"><circle className="lact-track" cx="12" cy="12" r="9" /><circle className="lact-arc" cx="12" cy="12" r="9" strokeDasharray="15 42" /></svg>
                              </span>
                              <span className="lact-tx"><span className="lact-name">Queued</span></span>
                            </button>
                            <button type="button" className="lact" data-state="done" aria-expanded="false">
                              <span className="lact-ring" aria-hidden="true">
                                <svg viewBox="0 0 24 24"><circle className="lact-track" cx="12" cy="12" r="9" /><circle className="lact-arc" cx="12" cy="12" r="9" /></svg>
                                <svg className="lact-ti" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>
                              </span>
                              <span className="lact-tx"><span className="lact-name">Published</span></span>
                            </button>
                            <button type="button" className="lact" data-state="error" aria-expanded="false">
                              <span className="lact-ring" aria-hidden="true">
                                <svg viewBox="0 0 24 24"><circle className="lact-track" cx="12" cy="12" r="9" /><circle className="lact-arc" cx="12" cy="12" r="9" /></svg>
                                <svg className="lact-ti" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 5l6 6M11 5l-6 6" /></svg>
                              </span>
                              <span className="lact-tx"><span className="lact-name">Build failed</span></span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}

                  {show('command-bar') && (
                    <SpecimenTile id="command-bar" name="Command bar" icon={ICON.console} size={TILE_BY_ID.get('command-bar')!.size} cli="npx verseva add command-bar" stage code={sample('command-bar')}>
                      <div className="demo">
                        <div className="specimen">
                          <div className="cmdk-preview">
                            <button type="button" className="searchbox cmdk-trigger" aria-label="Command bar trigger preview">
                              <svg {...STROKE}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                              <span>{longText ? 'Search components, tokens, or ask an engineering question...' : 'Search or ask...'}</span>
                              <kbd className="cmdk-kbd">⌘K</kbd>
                            </button>
                            <div className="cmdk" inert>
                              <div className="cmdk-field">
                                <svg {...STROKE}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                                <span className="cmdk-input">quote 2081</span>
                                <kbd className="cmdk-kbd">esc</kbd>
                              </div>
                              <ul className="cmdk-list" role="listbox" aria-label="Command results">
                                <li className="cmdk-group" role="presentation">Go to</li>
                                <li className="cmdk-opt" role="option" aria-selected="true">
                                  <span className="cmdk-label">Quote 2081 · Northline Foods</span>
                                  <span className="cmdk-hint">Verified</span>
                                </li>
                                <li className="cmdk-opt ask" role="option" aria-selected="false">
                                  <svg {...STROKE}><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /></svg>
                                  <span className="cmdk-label">Ask about Q-2081 provenance</span>
                                  <span className="cmdk-hint">Return</span>
                                </li>
                              </ul>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpecimenTile>
                  )}
                </SpecimenGrid>
              </section>
            )}
          </div>
        )}

        <section className="dodont-sec" aria-label="Standing rules">
          <h3 className="dodont-title">Standing rules</h3>
          <div className="dodont-grid">
            <article className="wtile dodont-card" data-rule="confirm-modal">
              <h4 className="dodont-name">Confirmation modal</h4>
              <div className="dodont-pair" inert>
                <div className="dodont-col">
                  <span className="badge ok">Do</span>
                  <div className="dodont-box is-good">
                    <div className="dodont-hd">
                      <span>Delete project?</span>
                      <button type="button" className="btn btn-ghost ibtn" aria-label="Close">×</button>
                    </div>
                    <div className="dodont-foot">
                      <button type="button" className="btn btn-secondary sm">Cancel</button>
                      <button type="button" className="btn btn-destructive sm">Delete project</button>
                    </div>
                  </div>
                </div>
                <div className="dodont-col">
                  <span className="badge err">Don&apos;t</span>
                  <div className="dodont-box is-bad dodont-center">
                    <span className="dodont-hd">Confirm action?</span>
                    <div className="dodont-foot">
                      <button type="button" className="btn btn-secondary sm">OK</button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
            <article className="wtile dodont-card" data-rule="card-hierarchy">
              <h4 className="dodont-name">Card hierarchy</h4>
              <div className="dodont-pair" inert>
                <div className="dodont-col">
                  <span className="badge ok">Do</span>
                  <div className="dodont-box is-good">
                    <div className="dodont-id">
                      <span className="dodont-av">NL</span>
                      <div className="dodont-stat">
                        <span className="dodont-meta">Uptime</span>
                        <b>99.98%</b>
                      </div>
                    </div>
                    <div className="dodont-foot">
                      <button type="button" className="btn btn-secondary sm">Logs</button>
                      <button type="button" className="btn btn-primary sm">Deploy</button>
                    </div>
                  </div>
                </div>
                <div className="dodont-col">
                  <span className="badge err">Don&apos;t</span>
                  <div className="dodont-box is-bad dodont-center">
                    <span className="dodont-av-lg">NL</span>
                    <span className="dodont-meta">99.98% Uptime</span>
                    <div className="dodont-foot">
                      <button type="button" className="btn btn-primary sm">Logs</button>
                      <button type="button" className="btn btn-primary sm">Deploy</button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
            <article className="wtile dodont-card" data-rule="perceived-speed">
              <h4 className="dodont-name">Perceived speed</h4>
              <div className="dodont-pair" inert>
                <div className="dodont-col">
                  <span className="badge ok">Do</span>
                  <div className="dodont-box is-good">
                    <span className="skel" aria-hidden="true" style={{ width: '55%' }} />
                    <span className="skel" aria-hidden="true" style={{ width: '88%' }} />
                    <span className="skel" aria-hidden="true" style={{ width: '70%' }} />
                  </div>
                </div>
                <div className="dodont-col">
                  <span className="badge err">Don&apos;t</span>
                  <div className="dodont-box is-bad dodont-center">
                    <span className="spinner" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </article>
            <article className="wtile dodont-card" data-rule="concentric-corners">
              <h4 className="dodont-name">Concentric corners</h4>
              <div className="dodont-pair" inert>
                <div className="dodont-col">
                  <span className="badge ok">Do</span>
                  <div className="dodont-box is-good">
                    <div className="dodont-frame">
                      <div className="dodont-inset-good">22px / 11px</div>
                    </div>
                  </div>
                </div>
                <div className="dodont-col">
                  <span className="badge err">Don&apos;t</span>
                  <div className="dodont-box is-bad">
                    <div className="dodont-frame">
                      <div className="dodont-inset-bad">22px / 22px</div>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>
      </div>

      {/* Live top-layer overlay playgrounds (native <dialog> from react/* with Split-End footers) */}
      <Modal
        open={liveModalOpen}
        onClose={() => setLiveModalOpen(false)}
        title="Issue quote 2081?"
        footerStart={<Button variant="secondary" onClick={() => setLiveModalOpen(false)}>Cancel</Button>}
        footer={<Button variant="primary" onClick={() => { setLastOverlayEvent('Quote 2081 issued.'); setLiveModalOpen(false); }}>Issue quote</Button>}
      >
        <p>Every line carries provenance. Issuing sends the quote to Northline Foods and locks the rate card.</p>
      </Modal>

      <ConfirmDialog
        open={liveConfirmOpen}
        onClose={() => setLiveConfirmOpen(false)}
        onConfirm={() => { setLastOverlayEvent('Project deletion confirmed.'); setLiveConfirmOpen(false); }}
        title="Delete project?"
        body="Removes 12 deployments and audit logs. This cannot be undone."
        confirmLabel="Delete project"
        destructive
      />

      <EraseDialog
        open={liveEraseOpen}
        onClose={() => setLiveEraseOpen(false)}
        onConfirm={() => { setLastOverlayEvent('Contact Marisol Vega erased.'); setLiveEraseOpen(false); }}
        title="Erase Marisol Vega?"
        body="Removes the contact, 10 activity items and 2 requests. This cannot be undone."
        confirmPhrase="Marisol Vega"
        confirmLabel="Erase contact"
      />

      <Sheet
        open={liveSheetOpen}
        onClose={() => setLiveSheetOpen(false)}
        title="Issue quote 2081?"
        footerStart={<Button variant="secondary" onClick={() => setLiveSheetOpen(false)}>Cancel</Button>}
        footer={<Button variant="primary" onClick={() => { setLastOverlayEvent('Sheet action committed.'); setLiveSheetOpen(false); }}>Issue quote</Button>}
      >
        <p>Every line carries provenance. Review totals before sending to Northline Foods.</p>
      </Sheet>

      <Drawer
        open={liveDrawerOpen}
        onClose={() => setLiveDrawerOpen(false)}
        title="Quote 2081"
        glass={drawerGlass}
        footerStart={<Button variant="secondary" onClick={() => setLiveDrawerOpen(false)}>Cancel</Button>}
        footer={<Button variant="primary" onClick={() => { setLastOverlayEvent('Drawer changes saved.'); setLiveDrawerOpen(false); }}>Save changes</Button>}
      >
        <dl className="kv">
          <div><dt>Client</dt><dd>Northline Foods</dd></div>
          <div><dt>Rate card</dt><dd>v18 · Verified</dd></div>
          <div><dt>Total</dt><dd>48,220.00</dd></div>
          <div><dt>Material</dt><dd>{drawerGlass ? 'Spatial Glass' : 'Matte surface-3'}</dd></div>
        </dl>
      </Drawer>

      <footer className="site">
        <span>VERSEVA · open source · MIT</span>
        {' '}
        <span className="badge-line">Built on VERSEVA Design</span>
      </footer>
    </NativeChapter>
  );
}
