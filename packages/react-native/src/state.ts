/**
 * Platform-agnostic pure state logic for @verseva/design-native.
 * Mirrors react/activity-state.ts, react/bounded-state.ts, react/combobox-state.ts,
 * react/command-state.ts, react/console-state.ts, react/date-range-state.ts, and
 * react/widget-state.ts with zero DOM assumptions and optional async storage adapters
 * suitable for React Native (AsyncStorage / MMKV).
 *
 * Pure erasable TypeScript: directly importable by Node, Metro, Hermes, and Jest.
 */

/* ============================================================================
   Concentric Nested Corners (Law 7, ratified 2026-12-06)
   ========================================================================= */

/**
 * Computes concentric inner border radius from outer radius, border width, and padding.
 * Holds `outer - border - padding` down to `outer / 2`, then eases smoothly toward
 * `natural` as padding approaches `2 * outer`.
 */
export function concentricRadius(outer: number, border = 0, padding = 0, natural?: number): number {
  if (!Number.isFinite(outer) || outer <= 0) return 0;
  const b = Math.max(0, Number.isFinite(border) ? border : 0);
  const p = Math.max(0, Number.isFinite(padding) ? padding : 0);
  const raw = outer - (b + p);
  const half = outer / 2;
  if (raw >= half) return raw;
  const target = natural !== undefined && Number.isFinite(natural) ? Math.max(0, natural) : half;
  const start = outer - half - b;
  const span = 2 * outer - start;
  const t = span <= 0 ? 1 : Math.min(1, Math.max(0, (p - start) / span));
  return half + t * (target - half);
}

/* ============================================================================
   Shared Storage Contracts & Tactile Labels
   ========================================================================= */

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface AsyncKeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export interface KeyLike {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  repeat?: boolean;
  isComposing?: boolean;
  defaultPrevented?: boolean;
  target?: unknown;
}

/** In-memory KeyValueStore for previews, tests, or ephemeral native sessions. */
export function createMemoryStore(initial?: Record<string, string>): KeyValueStore {
  const map = new Map<string, string>(initial ? Object.entries(initial) : []);
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

export interface ActionButtonLabels {
  pending: string;
  success: string;
  error: string;
}

export const ACTION_BUTTON_LABELS: ActionButtonLabels = {
  pending: 'Working...',
  success: 'Saved',
  error: 'Failed · Retry',
};

export interface HoldButtonLabels {
  holding: string;
  shortHold: string;
  confirmed: string;
}

export const HOLD_BUTTON_LABELS: HoldButtonLabels = {
  holding: 'Keep holding...',
  shortHold: 'Hold longer',
  confirmed: 'Confirmed',
};

export interface FeedbackPillLabels {
  dismiss: string;
}

export const FEEDBACK_PILL_LABELS: FeedbackPillLabels = {
  dismiss: 'Dismiss',
};

/* ============================================================================
   1. Live Activity State (matches react/activity-state.ts)
   ========================================================================= */

export interface Activity {
  id: string;
  name: string;
  steps?: string[];
  progress?: number | null;
  done?: boolean;
  error?: string | boolean | null;
}

export type ActivityState = 'pending' | 'running' | 'done' | 'error';
export type DoneStamps = Record<string, number>;

export interface ActivityEvent {
  type: 'start' | 'progress' | 'done' | 'error' | 'cancel';
  id: string;
  name: string;
  step?: number;
  error?: string;
  politeness: 'status' | 'alert';
}

export const DONE_LEAVE_MS = 6000;
export const ANNOUNCE_STEPS = 4;

export const ACTIVITY_LABELS = {
  title: 'Live activity',
  clearDone: 'Clear done',
  cancel: 'Cancel',
  retry: 'Retry',
  done: 'Done',
  failed: 'Failed',
  starting: 'Starting',
  empty: 'No activity',
  capsule: (lead: string, state: ActivityState, pct: number, more: number, failed: number) => {
    const head =
      state === 'done'
        ? `${lead}, done`
        : state === 'error'
          ? `${lead}, failed`
          : state === 'pending'
            ? `${lead}, starting`
            : `${lead}, ${pct}%`;
    const tail = [
      more > 0 ? `${more} more running` : '',
      failed > 0 && state !== 'error' ? `${failed} failed` : '',
    ]
      .filter(Boolean)
      .join(', ');
    return `Live activity: ${head}${tail ? `, ${tail}` : ''}`;
  },
  started: (name: string) => `${name} started`,
  progress: (name: string, pct: number) => `${name} ${pct}%`,
  finished: (name: string) => `${name} done`,
  cancelled: (name: string) => `${name} cancelled`,
  failure: (name: string, error?: string) => (error ? `${name} failed: ${error}` : `${name} failed`),
};
export type ActivityLabels = typeof ACTIVITY_LABELS;

export function clampProgress(p: unknown): number | null {
  if (typeof p !== 'number' || !Number.isFinite(p)) return null;
  return Math.min(1, Math.max(0, p));
}

function errorText(a: Activity): string | undefined {
  return typeof a.error === 'string' && a.error ? a.error : undefined;
}

function hasError(a: Activity): boolean {
  return a.error === true || (typeof a.error === 'string' && a.error.length > 0);
}

export function activityState(a: Activity): ActivityState {
  if (hasError(a)) return 'error';
  if (a.done === true) return 'done';
  return clampProgress(a.progress) === null ? 'pending' : 'running';
}

const isRunningActivity = (a: Activity) => {
  const s = activityState(a);
  return s === 'running' || s === 'pending';
};

export function percent(a: Activity): number {
  if (activityState(a) === 'done') return 100;
  const p = clampProgress(a.progress) ?? 0;
  return Math.min(99, Math.floor(p * 100 + 1e-9));
}

export function currentStep(a: Activity): string | null {
  const steps = Array.isArray(a.steps) ? a.steps : [];
  const p = clampProgress(a.progress);
  if (!steps.length || p === null || activityState(a) === 'done') return null;
  return steps[Math.min(steps.length - 1, Math.floor(p * steps.length))] ?? null;
}

export function ringOffset(progress: number | null | undefined, circumference: number): number {
  return circumference * (1 - (clampProgress(progress) ?? 0));
}

export function leadActivity(list: Activity[] | null | undefined): Activity | null {
  if (!Array.isArray(list) || !list.length) return null;
  let lead: Activity | null = null;
  let best = -2;
  for (const a of list) {
    if (!isRunningActivity(a)) continue;
    const p = clampProgress(a.progress) ?? -1;
    if (p > best) {
      best = p;
      lead = a;
    }
  }
  return lead ?? list.find((a) => activityState(a) === 'error') ?? list.find((a) => activityState(a) === 'done') ?? null;
}

export function moreCount(list: Activity[] | null | undefined): number {
  if (!Array.isArray(list)) return 0;
  return Math.max(0, list.filter(isRunningActivity).length - 1);
}

export function failedCount(list: Activity[] | null | undefined): number {
  return Array.isArray(list) ? list.filter((a) => activityState(a) === 'error').length : 0;
}

export function trackDone(stamps: DoneStamps, list: Activity[], now: number): DoneStamps {
  const out: DoneStamps = {};
  for (const a of list) {
    if (activityState(a) !== 'done') continue;
    out[a.id] = stamps[a.id] ?? now;
  }
  return out;
}

export function leaveExpired(
  list: Activity[],
  stamps: DoneStamps,
  left: Set<string>,
  now: number,
  panelOpen: boolean,
  delay = DONE_LEAVE_MS,
): Set<string> {
  const out = new Set(left);
  if (panelOpen) return out;
  for (const a of list) {
    const at = stamps[a.id];
    if (activityState(a) === 'done' && at !== undefined && now - at >= delay) out.add(a.id);
  }
  return out;
}

export function nextLeaveIn(
  list: Activity[],
  stamps: DoneStamps,
  left: Set<string>,
  now: number,
  panelOpen: boolean,
  delay = DONE_LEAVE_MS,
): number | null {
  if (panelOpen) return null;
  let wait: number | null = null;
  for (const a of list) {
    const at = stamps[a.id];
    if (activityState(a) !== 'done' || at === undefined || left.has(a.id)) continue;
    const ms = Math.max(0, at + delay - now);
    wait = wait === null ? ms : Math.min(wait, ms);
  }
  return wait;
}

export function pruneLeft(left: Set<string>, list: Activity[]): Set<string> {
  const done = new Set(list.filter((a) => activityState(a) === 'done').map((a) => a.id));
  return new Set([...left].filter((id) => done.has(id)));
}

export function pruneCancelled(cancelled: ReadonlySet<string>, list: Activity[]): Set<string> {
  const live = new Set(list.filter(isRunningActivity).map((a) => a.id));
  const out = new Set([...cancelled].filter((id) => live.has(id)));
  return out.size === cancelled.size ? (cancelled as Set<string>) : out;
}

export function visibleActivities(list: Activity[], left: Set<string>): Activity[] {
  return list.filter((a) => !(left.has(a.id) && activityState(a) === 'done'));
}

export function restartStamps(stamps: DoneStamps, now: number): DoneStamps {
  const out: DoneStamps = {};
  for (const id of Object.keys(stamps)) out[id] = now;
  return out;
}

export function dedupeActivities(list: Activity[] | null | undefined): { list: Activity[]; duplicates: string[] } {
  if (!Array.isArray(list)) return { list: [], duplicates: [] };
  const byId = new Map<string, Activity>();
  const duplicates = new Set<string>();
  for (const a of list) {
    if (byId.has(a.id)) {
      duplicates.add(a.id);
      byId.delete(a.id);
    }
    byId.set(a.id, a);
  }
  return duplicates.size ? { list: [...byId.values()], duplicates: [...duplicates] } : { list, duplicates: [] };
}

const quarterOf = (a: Activity) => Math.floor((clampProgress(a.progress) ?? 0) * ANNOUNCE_STEPS + 1e-9);

export function activityEvents(
  prev: Activity[],
  next: Activity[],
  cancelled: ReadonlySet<string> = new Set(),
): ActivityEvent[] {
  const before = new Map(prev.map((a) => [a.id, a]));
  const ids = new Set(next.map((a) => a.id));
  const out: ActivityEvent[] = [];
  for (const a of next) {
    const p = before.get(a.id);
    const sn = activityState(a);
    const sp = p ? activityState(p) : null;
    const base = { id: a.id, name: a.name };
    if (sn === 'error') {
      if (sp !== 'error') out.push({ ...base, type: 'error', error: errorText(a), politeness: 'alert' });
    } else if (sn === 'done') {
      if (sp !== 'done') out.push({ ...base, type: 'done', politeness: 'status' });
    } else if (sp === null || sp === 'error' || sp === 'done') {
      out.push({ ...base, type: 'start', politeness: 'status' });
    } else {
      const q = quarterOf(a);
      if (q > quarterOf(p!) && q > 0 && q < ANNOUNCE_STEPS) {
        out.push({ ...base, type: 'progress', step: (q * 100) / ANNOUNCE_STEPS, politeness: 'status' });
      }
    }
  }
  for (const p of prev) {
    if (!ids.has(p.id) && isRunningActivity(p) && cancelled.has(p.id)) {
      out.push({ id: p.id, name: p.name, type: 'cancel', politeness: 'status' });
    }
  }
  return out;
}

export function announcement(e: ActivityEvent, L: ActivityLabels = ACTIVITY_LABELS): string {
  switch (e.type) {
    case 'start':
      return L.started(e.name);
    case 'progress':
      return L.progress(e.name, e.step ?? 0);
    case 'done':
      return L.finished(e.name);
    case 'cancel':
      return L.cancelled(e.name);
    default:
      return L.failure(e.name, e.error);
  }
}

/* ============================================================================
   2. Bounded Section Limits (matches react/bounded-state.ts)
   ========================================================================= */

export const BOUNDED_CAP = 5;
export const BOUNDED_MAX_CAP = 12;

export function boundedCap(cap: number = BOUNDED_CAP): number {
  return Number.isInteger(cap) && cap >= 1 && cap <= BOUNDED_MAX_CAP ? cap : BOUNDED_CAP;
}

export function chartCap(cap?: number): number | undefined {
  if (cap === undefined) return undefined;
  return Number.isInteger(cap) && cap >= 1 ? cap : BOUNDED_CAP;
}

/* ============================================================================
   3. Combobox State (matches react/combobox-state.ts)
   ========================================================================= */

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  keywords?: string[];
}

export interface ComboboxLabels {
  clear: string;
  empty: string;
  loading: string;
  error: string;
  listbox: string;
  removeTag: (label: string) => string;
  count: (n: number) => string;
}

export const COMBOBOX_LABELS: ComboboxLabels = {
  clear: 'Clear',
  empty: 'No matching options',
  loading: 'Loading options',
  error: 'Could not load options.',
  listbox: 'Options',
  removeTag: (label) => `Remove ${label}`,
  count: (n) => (n === 1 ? '1 option available' : `${n} options available`),
};

export function normalizeComboboxQuery(s: string): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterComboboxOptions<T extends ComboboxOption>(options: readonly T[], query: string): T[] {
  if (!Array.isArray(options)) return [];
  const words = normalizeComboboxQuery(query).split(' ').filter(Boolean);
  if (words.length === 0) return options.slice();
  return options.filter((opt) => {
    const hay = normalizeComboboxQuery(
      [opt.label, opt.value, opt.description ?? '', ...(opt.keywords ?? [])].join(' '),
    );
    return words.every((w) => hay.includes(w));
  });
}

export function moveComboboxIndex(
  current: number,
  delta: number,
  options: readonly { disabled?: boolean }[],
): number {
  const n = options?.length ?? 0;
  if (!n) return -1;
  const step = delta < 0 ? -1 : 1;
  let i = Number.isInteger(current) && current >= 0 && current < n ? current : step > 0 ? -1 : n;
  for (let k = 0; k < n; k++) {
    i = (i + step + n) % n;
    if (!options[i]?.disabled) return i;
  }
  return -1;
}

export function firstEnabledOption(options: readonly { disabled?: boolean }[]): number {
  return moveComboboxIndex(-1, 1, options);
}

export function toggleComboboxValue(values: readonly string[], value: string): string[] {
  const idx = values.indexOf(value);
  if (idx >= 0) return [...values.slice(0, idx), ...values.slice(idx + 1)];
  return [...values, value];
}

export function removeLastComboboxValue(values: readonly string[]): string[] {
  if (!values.length) return [];
  return values.slice(0, -1);
}

export function selectedComboboxOptions<T extends ComboboxOption>(
  options: readonly T[],
  values: readonly string[],
): T[] {
  if (!Array.isArray(options) || !Array.isArray(values) || values.length === 0) return [];
  const map = new Map<string, T>();
  for (const o of options) map.set(o.value, o);
  const out: T[] = [];
  for (const v of values) {
    const hit = map.get(v);
    if (hit) out.push(hit);
  }
  return out;
}

/* ============================================================================
   4. Command Bar State (matches react/command-state.ts)
   ========================================================================= */

export interface CommandLike {
  group: string;
  label: string;
  keywords?: string[];
  disabled?: boolean;
}

export interface AskOption {
  kind: 'ask';
  index: number;
  question: string;
  disabled?: false;
}

export interface CommandOption<T extends CommandLike> {
  kind: 'command';
  index: number;
  command: T;
  disabled?: boolean;
}

export type BarOption<T extends CommandLike> = AskOption | CommandOption<T>;
export interface BarSection<T extends CommandLike> {
  group: string;
  options: BarOption<T>[];
}
export interface BarResult<T extends CommandLike> {
  sections: BarSection<T>[];
  options: BarOption<T>[];
  asking: boolean;
}
export interface AskRule {
  canAsk: boolean;
  forced?: boolean;
}

export const ASK_GROUP = 'Ask';
export const QUESTION_WORDS = [
  'what', 'whats', 'how', 'why', 'when', 'where', 'which', 'who', 'whom', 'whose',
  'is', 'are', 'was', 'were', 'do', 'does', 'did', 'can', 'could', 'should', 'will', 'would',
];
const QUESTION_WORD = new RegExp(`^(${QUESTION_WORDS.join('|')})('(s|re|ll|d|ve))?(\\s|$)`);

export function normalize(s: string): string {
  return String(s ?? '')
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/\uFF1F/g, '?')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function isQuestion(query: string): boolean {
  const q = normalize(query);
  if (!q) return false;
  return q.endsWith('?') || QUESTION_WORD.test(q);
}

export function matches(cmd: CommandLike, query: string): boolean {
  const words = normalize(query).split(' ').filter(Boolean);
  if (!words.length) return true;
  const hay = normalize([cmd.label, cmd.group, ...(cmd.keywords ?? [])].join(' '));
  return words.every((w) => hay.includes(w));
}

export function filterCommands<T extends CommandLike>(commands: T[], query: string): T[] {
  return Array.isArray(commands) ? commands.filter((c) => matches(c, query)) : [];
}

export function groupOrder(commands: CommandLike[]): string[] {
  const out: string[] = [];
  for (const c of commands ?? []) if (!out.includes(c.group)) out.push(c.group);
  return out;
}

export function shouldAsk(query: string, hitCount: number, rule: AskRule): boolean {
  if (!rule.canAsk || !normalize(query)) return false;
  return Boolean(rule.forced) || isQuestion(query) || hitCount === 0;
}

export function buildSections<T extends CommandLike>(
  commands: T[],
  query: string,
  rule: AskRule,
): BarResult<T> {
  const hits = filterCommands(commands, query);
  const asking = shouldAsk(query, hits.length, rule);
  const sections: BarSection<T>[] = [];
  const options: BarOption<T>[] = [];
  if (asking) {
    const ask: AskOption = { kind: 'ask', index: 0, question: String(query).trim() };
    options.push(ask);
    sections.push({ group: ASK_GROUP, options: [ask] });
  }
  for (const group of groupOrder(hits)) {
    const list: BarOption<T>[] = [];
    for (const command of hits) {
      if (command.group !== group) continue;
      const o: CommandOption<T> = {
        kind: 'command',
        index: options.length,
        command,
        disabled: command.disabled === true,
      };
      options.push(o);
      list.push(o);
    }
    sections.push({ group, options: list });
  }
  return { sections, options, asking };
}

export function resultCount<T extends CommandLike>(result: BarResult<T>): number {
  return result.options.filter((o) => o.kind === 'command').length;
}

export function moveSelection(
  current: number,
  delta: number,
  options: ReadonlyArray<{ disabled?: boolean }>,
): number {
  return moveComboboxIndex(current, delta, options);
}

export function firstSelectable(options: ReadonlyArray<{ disabled?: boolean }>): number {
  return moveSelection(-1, 1, options);
}

export function isAsyncIterable(x: unknown): x is AsyncIterable<string> {
  return (
    typeof x === 'object' &&
    x !== null &&
    typeof (x as { [Symbol.asyncIterator]?: unknown })[Symbol.asyncIterator] === 'function'
  );
}

export const COMMAND_BAR_LABELS = {
  dialog: 'Command bar',
  input: 'Search, run, or ask',
  placeholder: 'Search, run, or ask',
  results: 'Commands',
  count: (n: number) => (n === 1 ? '1 result' : `${n} results`),
  ask: (q: string) => `Ask "${q}"`,
  askMode: 'Ask',
  noResults: 'No results',
  answer: 'Answer',
  thinking: 'Thinking',
  askFailed: 'The answer did not load.',
  stop: 'Stop',
  stopped: 'Stopped',
  retry: 'Retry',
  pin: 'Pin to Home',
  again: 'Ask another',
  move: 'move',
  run: 'run',
  askKey: 'ask',
  close: 'close',
  closeButton: 'Close',
};

/* ============================================================================
   5. Console Shell State (matches react/console-state.ts, zero DOM)
   ========================================================================= */

export type ChangeKind = 'new' | 'improved' | 'fixed';
export interface ReleaseChange {
  kind: ChangeKind;
  text: string;
}
export interface Release {
  version: string;
  date: string;
  changes: ReleaseChange[];
}
export interface ParsedVersion {
  major: number;
  minor: number;
  patch: number;
  pre: (string | number)[];
}

export const SEEN_KEY = 'verseva.whatsnew.seen';
export const COLLAPSE_KEY = 'verseva.shell.collapsed';
export const COLLAPSE_SHORTCUT = '[';
export const KIND_ORDER: ChangeKind[] = ['new', 'improved', 'fixed'];
export const KIND_LABEL: Record<ChangeKind, string> = {
  new: 'New',
  improved: 'Improved',
  fixed: 'Fixed',
};

const SEMVER =
  /^[vV]?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z.-]+)?$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseVersion(v: string): ParsedVersion | null {
  if (typeof v !== 'string') return null;
  const m = SEMVER.exec(v.trim());
  if (!m) return null;
  const pre = m[4] ? m[4].split('.').map((id) => (/^\d+$/.test(id) ? Number(id) : id)) : [];
  return { major: Number(m[1]), minor: Number(m[2] ?? 0), patch: Number(m[3] ?? 0), pre };
}

export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return pa ? 1 : pb ? -1 : 0;
  for (const part of ['major', 'minor', 'patch'] as const) {
    if (pa[part] !== pb[part]) return pa[part] < pb[part] ? -1 : 1;
  }
  if (!pa.pre.length || !pb.pre.length) {
    if (pa.pre.length === pb.pre.length) return 0;
    return pa.pre.length ? -1 : 1;
  }
  const n = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < n; i++) {
    const x = pa.pre[i];
    const y = pb.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x < y ? -1 : 1;
    if (typeof x === 'number') return -1;
    if (typeof y === 'number') return 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

export function displayVersion(v: string): string {
  const t = String(v ?? '').trim();
  if (!parseVersion(t)) return t;
  return /^[vV]/.test(t) ? t : `v${t}`;
}

export function isUnread(lastSeen: string | null, current: string): boolean {
  if (!parseVersion(current)) return false;
  if (lastSeen === null || !parseVersion(lastSeen)) return true;
  return compareVersions(lastSeen, current) < 0;
}

export function readSeen(store: KeyValueStore | null, key: string = SEEN_KEY): string | null {
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

export function writeSeen(store: KeyValueStore | null, version: string, key: string = SEEN_KEY): void {
  if (!store) return;
  try {
    store.setItem(key, version);
  } catch {
    /* Storage unavailable: keep session state only. */
  }
}

export async function readSeenAsync(
  store: AsyncKeyValueStore | null,
  key: string = SEEN_KEY,
): Promise<string | null> {
  if (!store) return null;
  try {
    return await store.getItem(key);
  } catch {
    return null;
  }
}

export async function writeSeenAsync(
  store: AsyncKeyValueStore | null,
  version: string,
  key: string = SEEN_KEY,
): Promise<void> {
  if (!store) return;
  try {
    await store.setItem(key, version);
  } catch {
    /* Storage unavailable: keep session state only. */
  }
}

export function readCollapsed(
  store: KeyValueStore | null,
  key: string = COLLAPSE_KEY,
  fallback = false,
): boolean {
  if (!store) return fallback;
  try {
    const v = store.getItem(key);
    return v === '1' ? true : v === '0' ? false : fallback;
  } catch {
    return fallback;
  }
}

export function writeCollapsed(
  store: KeyValueStore | null,
  collapsed: boolean,
  key: string = COLLAPSE_KEY,
): void {
  if (!store) return;
  try {
    store.setItem(key, collapsed ? '1' : '0');
  } catch {
    /* Storage unavailable: keep session state only. */
  }
}

function isRelease(r: unknown): r is Release {
  return (
    typeof r === 'object' &&
    r !== null &&
    typeof (r as Release).version === 'string' &&
    Array.isArray((r as Release).changes)
  );
}

function isChangeKind(kind: string): kind is ChangeKind {
  return (KIND_ORDER as string[]).includes(kind);
}

export function visibleReleases(releases: Release[], current: string): Release[] {
  if (!Array.isArray(releases)) return [];
  return releases
    .filter((r) => isRelease(r) && parseVersion(r.version) !== null && compareVersions(r.version, current) <= 0)
    .sort((a, b) => compareVersions(b.version, a.version));
}

export function isFresh(version: string, lastSeen: string | null, newest: string): boolean {
  if (lastSeen === null || !parseVersion(lastSeen)) return compareVersions(version, newest) === 0;
  return compareVersions(version, lastSeen) > 0;
}

export function sortChanges(changes: ReleaseChange[]): ReleaseChange[] {
  const rank = (kind: string) => (isChangeKind(kind) ? KIND_ORDER.indexOf(kind) : KIND_ORDER.length);
  if (!Array.isArray(changes)) return [];
  return changes.filter((c) => typeof c === 'object' && c !== null).sort((a, b) => rank(a.kind) - rank(b.kind));
}

export function kindLabel(kind: string): string {
  return isChangeKind(kind) ? KIND_LABEL[kind] : 'Changed';
}

export function changeTone(kind: string, fresh: boolean): 'bloom' | 'neutral' | 'ok' {
  if (!fresh || !isChangeKind(kind)) return 'neutral';
  if (kind === 'new') return 'bloom';
  if (kind === 'fixed') return 'ok';
  return 'neutral';
}

export function formatReleaseDate(iso: string, locale: string = 'en-US'): string {
  const m = ISO_DATE.exec(iso);
  if (!m) return iso;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const d = new Date(Date.UTC(year, month, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month || d.getUTCDate() !== day) return iso;
  try {
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  } catch {
    return iso;
  }
}

export function unreadCount(items: ReadonlyArray<{ unread: boolean }>): number {
  return items.reduce((n, item) => n + (item.unread === true ? 1 : 0), 0);
}

export function badgeCount(n: number): string | null {
  if (!Number.isFinite(n)) return null;
  const whole = Math.floor(n);
  if (whole <= 0) return null;
  return whole > 99 ? '99+' : String(whole);
}

function graphemes(s: string, locale?: string): string[] {
  const intlObj = (globalThis as {
    Intl?: {
      Segmenter?: new (loc?: string, opts?: { granularity: 'grapheme' }) => {
        segment(input: string): Iterable<{ segment: string }>;
      };
    };
  }).Intl;
  const Seg = intlObj?.Segmenter;
  if (typeof Seg === 'function') {
    try {
      const out: string[] = [];
      for (const part of new Seg(locale, { granularity: 'grapheme' }).segment(s)) out.push(part.segment);
      return out;
    } catch {
      /* Fall back to code points. */
    }
  }
  return Array.from(s);
}

export function initials(name: string, locale?: string): string {
  const words = String(name ?? '').trim().split(/[\s-]+/).filter(Boolean);
  const [a, b] = words;
  if (a === undefined) return '?';
  const upper = (s: string) => {
    if (!locale) return s.toUpperCase();
    try {
      return s.toLocaleUpperCase(locale);
    } catch {
      return s.toUpperCase();
    }
  };
  if (b === undefined) return upper(graphemes(a, locale).slice(0, 2).join(''));
  return upper((graphemes(a, locale)[0] ?? '') + (graphemes(b, locale)[0] ?? ''));
}

export const DOCK_MIN = 2;

export function dockTenants<T extends { id: string }>(
  tenants: ReadonlyArray<T> | null | undefined,
): T[] {
  if (!Array.isArray(tenants)) return [];
  const seen = new Set<string>();
  const out: T[] = [];
  for (const t of tenants as ReadonlyArray<T | null | undefined>) {
    if (!t || typeof t.id !== 'string' || t.id === '' || seen.has(t.id)) continue;
    seen.add(t.id);
    out.push(t);
  }
  return out.length >= DOCK_MIN ? out : [];
}

const SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const SAFE_SCHEMES = new Set(['http', 'https', 'mailto']);

export function safeHref(href: string): string {
  if (typeof href !== 'string') return '#';
  const bare = href.replace(/[\u0000- \u007f-\u009f]/g, '');
  const scheme = SCHEME.exec(bare)?.[1];
  if (scheme === undefined) return href;
  return SAFE_SCHEMES.has(scheme.toLowerCase()) ? href : '#';
}

export function withDefaults<T extends object>(defaults: T, overrides?: Partial<T> | null): T {
  const out = { ...defaults };
  if (overrides) {
    for (const key of Object.keys(overrides) as (keyof T)[]) {
      const v = overrides[key];
      if (v !== undefined) out[key] = v as T[keyof T];
    }
  }
  return out;
}

export const CONSOLE_TOPBAR_LABELS = {
  breadcrumb: 'Breadcrumb',
  notifications: 'Notifications',
  notificationsUnread: (n: number) => `Notifications, ${n} unread`,
  markAllRead: 'Mark all read',
  noNotifications: 'No notifications',
  viewAll: 'View all',
  loading: 'Loading',
  unread: 'Unread',
  retry: 'Try again',
  guides: 'Guides',
  guidesUnread: "Guides, What's new unread",
  whatsNew: "What's new",
  mobileSwitcher: 'Workspace and account',
};

export const WHATS_NEW_LABELS = {
  close: 'Close',
  body: 'Release notes',
  empty: 'No release notes',
  loading: 'Loading',
  retry: 'Try again',
  kinds: {} as Partial<Record<ChangeKind, string>>,
};

export const PLATFORM_MARK_LABELS = { action: "What's new" };

export const ORG_SWITCHER_LABELS = {
  menu: 'Organizations',
  settings: 'Organization settings',
  members: 'Members and roles',
  billing: 'Billing',
  invite: 'Invite people',
  create: 'New organization',
};

export const TENANT_DOCK_LABELS = { nav: 'Groups' };

export const ACCOUNT_CAPSULE_LABELS = {
  menu: 'Account',
  profile: 'Profile',
  appearance: 'Appearance',
  signOut: 'Sign out',
};

/* ============================================================================
   6. Date Range State (matches react/date-range-state.ts)
   ========================================================================= */

export interface DateRangeValue {
  range: string;
  from: string;
  to: string;
  compare: boolean;
}

export interface DateRangePreset {
  value: string;
  label: string;
  from: string;
  to: string;
}

export type DateRangeEdge = 'from' | 'to';
export type DateRangeSnap = (date: string, edge: DateRangeEdge) => string;

export interface DateRangeErrors {
  from?: string;
  to?: string;
}

export interface DateRangeLabels {
  range: string;
  custom: string;
  compare: string;
  compareLong: string;
  from: string;
  to: string;
  customTitle: string;
  cancel: string;
  apply: string;
  close: string;
  vsPrevious: string;
  needFrom: string;
  needTo: string;
  endBeforeStart: string;
  earliest: (date: string) => string;
  latest: (date: string) => string;
}

export const DATE_RANGE_LABELS: DateRangeLabels = {
  range: 'Range',
  custom: 'Custom',
  compare: 'Compare',
  compareLong: 'Compare with previous period',
  from: 'From',
  to: 'To',
  customTitle: 'Custom range',
  cancel: 'Cancel',
  apply: 'Apply',
  close: 'Close',
  vsPrevious: 'vs previous',
  needFrom: 'Enter a start date',
  needTo: 'Enter an end date',
  endBeforeStart: 'End is before start',
  earliest: (date) => `Earliest start is ${date}`,
  latest: (date) => `Latest end is ${date}`,
};

export const CUSTOM_RANGE = 'custom';

export function isDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

const DAY_FMT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const FULL_FMT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dateMs = (s: string) => Date.parse(`${s}T00:00:00Z`);

function formatDay(ms: number, includeYear: boolean, locale?: string): string {
  if (!locale) return (includeYear ? FULL_FMT : DAY_FMT).format(ms);
  try {
    const opts: Intl.DateTimeFormatOptions = includeYear
      ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }
      : { day: 'numeric', month: 'short', timeZone: 'UTC' };
    return new Intl.DateTimeFormat(locale, opts).format(ms);
  } catch {
    return (includeYear ? FULL_FMT : DAY_FMT).format(ms);
  }
}

export function dayText(date: string, locale?: string): string {
  return isDate(date) ? formatDay(dateMs(date), true, locale) : date;
}

export function rangeText(from: string, to: string, locale?: string): string {
  const sameYear = isDate(from) && isDate(to) && from.slice(0, 4) === to.slice(0, 4);
  return `${isDate(from) ? formatDay(dateMs(from), !sameYear, locale) : from} to ${dayText(to, locale)}`;
}

export function chosenPreset(presets: DateRangePreset[], value: DateRangeValue): number {
  return presets.findIndex((p) => p.value === value.range && p.from === value.from && p.to === value.to);
}

export interface DateRangeLimits {
  min?: string;
  max?: string;
  labels?: DateRangeLabels;
  locale?: string;
}

export function limit(date: string | undefined): string | undefined {
  return isDate(date) ? date : undefined;
}

export function checkRange(
  from: string,
  to: string,
  limits: DateRangeLimits = {},
): { ok: boolean; errors: DateRangeErrors } {
  const { labels = DATE_RANGE_LABELS, locale } = limits;
  const min = limit(limits.min);
  const max = limit(limits.max);
  const errors: DateRangeErrors = {};
  if (!isDate(from)) errors.from = labels.needFrom;
  if (!isDate(to)) errors.to = labels.needTo;
  if (errors.from || errors.to) return { ok: false, errors };
  if (min && from < min) errors.from = labels.earliest(dayText(min, locale));
  if (max && to > max) errors.to = labels.latest(dayText(max, locale));
  if (!errors.from && !errors.to && to < from) errors.to = labels.endBeforeStart;
  return { ok: !errors.from && !errors.to, errors };
}

export function snapRange(
  from: string,
  to: string,
  snap?: DateRangeSnap,
): { from: string; to: string } {
  if (!snap) return { from, to };
  return { from: isDate(from) ? snap(from, 'from') : from, to: isDate(to) ? snap(to, 'to') : to };
}

export function moveIndex(key: string, index: number, length: number, rtl = false): number | null {
  if (length < 1) return null;
  const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
  const back = rtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === fwd || key === 'ArrowDown') return (index + 1) % length;
  if (key === back || key === 'ArrowUp') return (index - 1 + length) % length;
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  return null;
}

/* ============================================================================
   7. Widget Grid State (matches react/widget-state.ts, zero DOM)
   ========================================================================= */

export type WidgetSize = 's' | 'm' | 'l' | 'xl';
export type Columns = 1 | 2 | 4;
export type MoveDir = 'left' | 'right' | 'up' | 'down';

export interface LayoutItem {
  id: string;
  kind: string;
  size: WidgetSize;
}
export interface WidgetSpec {
  kind: string;
  sizes: readonly WidgetSize[];
}
export interface Placement {
  id: string;
  size: WidgetSize;
  row: number;
  col: number;
  cols: number;
  rows: number;
}
export interface Removed {
  item: LayoutItem;
  index: number;
}
export interface RowMove {
  id: string;
  dir: 'up' | 'down';
  partner: string;
}

export const LAYOUT_KEY = 'verseva.widgets.layout';
export const SIZE_ORDER: WidgetSize[] = ['s', 'm', 'l', 'xl'];
export const SIZE_LABEL: Record<WidgetSize, string> = {
  s: 'small',
  m: 'medium',
  l: 'large',
  xl: 'extra large',
};
export const SPAN: Record<WidgetSize, { cols: number; rows: number }> = {
  s: { cols: 1, rows: 1 },
  m: { cols: 2, rows: 1 },
  l: { cols: 2, rows: 2 },
  xl: { cols: 4, rows: 2 },
};
export const BREAKPOINTS = { four: 1100, two: 560 } as const;
export const CONTAINER_BREAKPOINTS = { four: 688, two: 560 } as const;

const MAX_WIDGET_ID = 64;
const sizeRank = (s: WidgetSize) => SIZE_ORDER.indexOf(s);
const isWidgetSize = (s: unknown): s is WidgetSize =>
  typeof s === 'string' && (SIZE_ORDER as string[]).includes(s);
const specFor = (specs: readonly WidgetSpec[], kind: string) => specs.find((s) => s.kind === kind);

export function columnsForWidth(width: number): Columns {
  return width >= BREAKPOINTS.four ? 4 : width >= BREAKPOINTS.two ? 2 : 1;
}

export function columnsForContainer(width: number): Columns {
  return width >= CONTAINER_BREAKPOINTS.four ? 4 : width >= CONTAINER_BREAKPOINTS.two ? 2 : 1;
}

export function largestSizeFor(cols: Columns): WidgetSize {
  return cols >= 4 ? 'xl' : cols >= 2 ? 'l' : 'm';
}

export function sizeFits(size: WidgetSize, cols: Columns): boolean {
  return sizeRank(size) <= sizeRank(largestSizeFor(cols));
}

export function fitSize(size: WidgetSize, sizes: readonly WidgetSize[], cols: Columns): WidgetSize {
  const cap = Math.min(sizeRank(size), sizeRank(largestSizeFor(cols)));
  const ok = SIZE_ORDER.filter((s) => sizes.includes(s));
  const under = ok.filter((s) => sizeRank(s) <= cap);
  return under[under.length - 1] ?? ok[0] ?? size;
}

export function sizeOptions(
  sizes: readonly WidgetSize[],
  cols: Columns,
): { size: WidgetSize; fits: boolean }[] {
  return SIZE_ORDER.filter((s) => sizes.includes(s)).map((size) => ({ size, fits: sizeFits(size, cols) }));
}

export function spanOf(size: WidgetSize, cols: Columns): { cols: number; rows: number } {
  const span = SPAN[size];
  return { cols: Math.min(span.cols, cols), rows: cols === 1 ? 1 : span.rows };
}

export function placeAll(
  layout: readonly LayoutItem[],
  cols: Columns,
  specs: readonly WidgetSpec[],
): Placement[] {
  const taken = new Set<string>();
  const free = (r: number, c: number, w: number, h: number) => {
    for (let y = r; y < r + h; y++) {
      for (let x = c; x < c + w; x++) if (taken.has(`${y},${x}`)) return false;
    }
    return true;
  };
  let row = 0;
  let col = 0;
  return layout.map((it) => {
    const size = fitSize(it.size, specFor(specs, it.kind)?.sizes ?? [it.size], cols);
    const span = spanOf(size, cols);
    for (;;) {
      if (col + span.cols > cols) {
        row++;
        col = 0;
        continue;
      }
      if (free(row, col, span.cols, span.rows)) break;
      col++;
    }
    for (let y = row; y < row + span.rows; y++) {
      for (let x = col; x < col + span.cols; x++) taken.add(`${y},${x}`);
    }
    const p = { id: it.id, size, row, col, cols: span.cols, rows: span.rows };
    col += span.cols;
    return p;
  });
}

export function move<T>(layout: readonly T[], from: number, to: number): T[] {
  const n = layout.length;
  if (from === to || from < 0 || to < 0 || from >= n || to >= n) return layout as T[];
  const next = layout.slice();
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function swap<T>(layout: readonly T[], i: number, j: number): T[] {
  const n = layout.length;
  if (i === j || i < 0 || j < 0 || i >= n || j >= n) return layout as T[];
  const next = layout.slice();
  next.splice(i, 1, ...layout.slice(j, j + 1));
  next.splice(j, 1, ...layout.slice(i, i + 1));
  return next;
}

export function rowPartner(
  layout: readonly LayoutItem[],
  id: string,
  dir: 'up' | 'down',
  cols: Columns,
  specs: readonly WidgetSpec[],
): string | null {
  const places = placeAll(layout, cols, specs);
  const me = places.find((p) => p.id === id);
  if (!me) return null;
  const lastRow = Math.max(...places.map((p) => p.row + p.rows - 1));
  const step = dir === 'up' ? -1 : 1;
  for (let r = dir === 'up' ? me.row - 1 : me.row + me.rows; r >= 0 && r <= lastRow; r += step) {
    const inRow = places.filter((p) => p.id !== id && p.row <= r && r < p.row + p.rows);
    if (!inRow.length) continue;
    const dist = (p: Placement) =>
      me.col >= p.col && me.col < p.col + p.cols
        ? 0
        : Math.min(Math.abs(p.col - me.col), Math.abs(p.col + p.cols - 1 - me.col));
    return inRow.reduce((a, b) => (dist(b) < dist(a) ? b : a)).id;
  }
  return null;
}

export function moveBy(
  layout: readonly LayoutItem[],
  id: string,
  dir: MoveDir,
  cols: Columns,
  specs: readonly WidgetSpec[],
  prev?: RowMove | null,
): LayoutItem[] {
  const from = layout.findIndex((x) => x.id === id);
  if (from < 0) return layout as LayoutItem[];
  if (dir === 'left') return from > 0 ? move(layout, from, from - 1) : (layout as LayoutItem[]);
  if (dir === 'right') return from < layout.length - 1 ? move(layout, from, from + 1) : (layout as LayoutItem[]);
  const undoing = prev && prev.id === id && prev.dir !== dir ? layout.findIndex((x) => x.id === prev.partner) : -1;
  if (undoing >= 0) return swap(layout, from, undoing);
  const partner = rowPartner(layout, id, dir, cols, specs);
  return partner === null ? (layout as LayoutItem[]) : swap(layout, from, layout.findIndex((x) => x.id === partner));
}

function freshWidgetId(layout: readonly LayoutItem[]): string {
  const used = new Set(layout.map((x) => x.id));
  let id: string;
  do id = `w${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  while (used.has(id));
  return id;
}

export function addWidget(
  layout: readonly LayoutItem[],
  kind: string,
  size: WidgetSize,
  id?: string,
): LayoutItem[] {
  const useId = id && !layout.some((x) => x.id === id) ? id : freshWidgetId(layout);
  return [...layout, { id: useId, kind, size }];
}

export function removeWidget(
  layout: readonly LayoutItem[],
  id: string,
): { layout: LayoutItem[]; removed: Removed | null } {
  const index = layout.findIndex((x) => x.id === id);
  const item = layout[index];
  if (index < 0 || !item) return { layout: layout as LayoutItem[], removed: null };
  return { layout: layout.filter((_, i) => i !== index), removed: { item, index } };
}

export function restoreWidget(layout: readonly LayoutItem[], removed: Removed): LayoutItem[] {
  if (layout.some((x) => x.id === removed.item.id)) return layout as LayoutItem[];
  const next = layout.slice();
  next.splice(Math.min(removed.index, next.length), 0, removed.item);
  return next;
}

export function resizeWidget(
  layout: readonly LayoutItem[],
  id: string,
  size: WidgetSize,
  specs: readonly WidgetSpec[],
): LayoutItem[] {
  const i = layout.findIndex((x) => x.id === id);
  const cur = layout[i];
  if (!cur || cur.size === size || !specFor(specs, cur.kind)?.sizes.includes(size)) return layout as LayoutItem[];
  return layout.map((x, k) => (k === i ? { ...x, size } : x));
}

export function nextFocusId(after: readonly LayoutItem[], index: number): string | null {
  return after[index]?.id ?? after[after.length - 1]?.id ?? null;
}

export function serializeLayout(layout: readonly LayoutItem[]): string {
  return JSON.stringify(layout.map(({ id, kind, size }) => ({ id, kind, size })));
}

export function parseLayout(
  text: string | null | undefined,
  specs: readonly WidgetSpec[],
): LayoutItem[] | null {
  if (typeof text !== 'string') return null;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  const seen = new Set<string>();
  const out: LayoutItem[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== 'object') continue;
    const { id, kind, size } = raw as Record<string, unknown>;
    if (typeof id !== 'string' || !id || id.length > MAX_WIDGET_ID || seen.has(id)) continue;
    if (typeof kind !== 'string' || !isWidgetSize(size) || !specFor(specs, kind)?.sizes.includes(size)) continue;
    seen.add(id);
    out.push({ id, kind, size });
  }
  return data.length > 0 && out.length === 0 ? null : out;
}

export function readLayout(
  store: KeyValueStore | null,
  specs: readonly WidgetSpec[],
  key: string = LAYOUT_KEY,
): LayoutItem[] | null {
  if (!store) return null;
  try {
    return parseLayout(store.getItem(key), specs);
  } catch {
    return null;
  }
}

export function writeLayout(
  store: KeyValueStore | null,
  layout: readonly LayoutItem[],
  key: string = LAYOUT_KEY,
): void {
  if (!store) return;
  try {
    store.setItem(key, serializeLayout(layout));
  } catch {
    /* Storage unavailable: keep session state only. */
  }
}

export async function readLayoutAsync(
  store: AsyncKeyValueStore | null,
  specs: readonly WidgetSpec[],
  key: string = LAYOUT_KEY,
): Promise<LayoutItem[] | null> {
  if (!store) return null;
  try {
    return parseLayout(await store.getItem(key), specs);
  } catch {
    return null;
  }
}

export async function writeLayoutAsync(
  store: AsyncKeyValueStore | null,
  layout: readonly LayoutItem[],
  key: string = LAYOUT_KEY,
): Promise<void> {
  if (!store) return;
  try {
    await store.setItem(key, serializeLayout(layout));
  } catch {
    /* Storage unavailable: keep session state only. */
  }
}

export const movedMessage = (name: string, index: number, total: number) =>
  `${name} moved to position ${index + 1} of ${total}`;
export const resizedMessage = (name: string, size: WidgetSize) => `${name} resized to ${SIZE_LABEL[size]}`;
export const removedMessage = (name: string) => `${name} removed`;
export const addedMessage = (name: string) => `${name} added`;

export interface WidgetGalleryLabels {
  title: string;
  close: string;
  addKind: (name: string) => string;
  addSize: (name: string, size: WidgetSize) => string;
  sizes?: Record<WidgetSize, string>;
}

export const WIDGET_GALLERY_LABELS: WidgetGalleryLabels = {
  title: 'Add widget',
  close: 'Close',
  addKind: (name) => `Add ${name}`,
  addSize: (name, size) => `Add ${name}, ${SIZE_LABEL[size]}`,
  sizes: SIZE_LABEL,
};

export interface WidgetGridLabels {
  region: string;
  empty: string;
  add: string;
  retry: string;
  undo: string;
  move: string;
  remove: (name: string) => string;
  moveUp: (name: string) => string;
  moveDown: (name: string) => string;
  size: (name: string) => string;
  restored: (name: string) => string;
  moved?: (name: string, index: number, total: number) => string;
  resized?: (name: string, size: WidgetSize) => string;
  removed?: (name: string) => string;
  added?: (name: string) => string;
  sizes?: Record<WidgetSize, string>;
  gallery?: Partial<WidgetGalleryLabels>;
}

export const WIDGET_GRID_LABELS: WidgetGridLabels = {
  region: 'Widgets',
  empty: 'No widgets',
  add: 'Add widget',
  retry: 'Retry',
  undo: 'Undo',
  move: 'Move',
  remove: (name) => `Remove ${name}`,
  moveUp: (name) => `Move ${name} up`,
  moveDown: (name) => `Move ${name} down`,
  size: (name) => `${name} size`,
  restored: (name) => `${name} restored`,
  moved: movedMessage,
  resized: resizedMessage,
  removed: removedMessage,
  added: addedMessage,
  sizes: SIZE_LABEL,
};
