/**
 * Select logic and built-in words (react/select.tsx & react/field.tsx). Pure and React-free,
 * so node --test and server components can import it directly (erasable TypeScript only).
 */

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  /** Optional status tone dot ('ok' | 'warn' | 'err' | 'info' | 'neutral'). */
  tone?: 'ok' | 'warn' | 'err' | 'info' | 'neutral';
  /** Optional leading icon element rendered beside the label (ignored in pure state helpers). */
  icon?: unknown;
  /** Optional trailing metadata hint (e.g., region code, rate, shortcut). */
  hint?: string;
}

export interface SelectGroup {
  group: string;
  items: readonly SelectOption[];
}

export type SelectEntry = SelectOption | SelectGroup;

export interface SelectLabels {
  placeholder: string;
  empty: string;
  loading: string;
  error: string;
  retry: string;
  close: string;
  listbox: string;
}

export const SELECT_LABELS: SelectLabels = {
  placeholder: 'Select an option',
  empty: 'No options available',
  loading: 'Loading options',
  error: 'Could not load options.',
  retry: 'Retry',
  close: 'Close',
  listbox: 'Options',
};

export function isSelectGroup(entry: SelectEntry): entry is SelectGroup {
  return typeof entry === 'object' && entry !== null && 'group' in entry && Array.isArray(entry.items);
}

/** Flatten mixed options and groups into one ordered option list. */
export function flattenSelectOptions(entries: readonly SelectEntry[]): SelectOption[] {
  const out: SelectOption[] = [];
  for (const entry of entries) {
    if (isSelectGroup(entry)) {
      for (const item of entry.items) out.push(item);
    } else {
      out.push(entry);
    }
  }
  return out;
}

/** Find the option matching a value. */
export function findSelectedOption(options: readonly SelectOption[], value: string | undefined): SelectOption | undefined {
  if (value === undefined) return undefined;
  return options.find((o) => o.value === value);
}

/** Next enabled index from current by delta, wrapping; -1 when none enabled. */
export function moveSelectIndex(current: number, delta: number, options: readonly { disabled?: boolean }[]): number {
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

export function firstEnabledSelectIndex(options: readonly { disabled?: boolean }[]): number {
  return moveSelectIndex(-1, 1, options);
}

export function lastEnabledSelectIndex(options: readonly { disabled?: boolean }[]): number {
  return moveSelectIndex(-1, -1, options);
}

function normalizeLabel(s: string): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Prefix typeahead matching enabled options. When query is a single char, search starts
 * after `currentIndex` so repeated presses cycle through matching labels.
 */
export function matchSelectTypeahead(
  options: readonly SelectOption[],
  query: string,
  currentIndex: number,
): number {
  const n = options?.length ?? 0;
  const needle = normalizeLabel(query);
  if (!n || !needle) return -1;
  const start = needle.length === 1
    ? (Number.isInteger(currentIndex) && currentIndex >= 0 ? (currentIndex + 1) % n : 0)
    : (Number.isInteger(currentIndex) && currentIndex >= 0 ? currentIndex : 0);
  for (let step = 0; step < n; step++) {
    const idx = (start + step) % n;
    const opt = options[idx];
    if (!opt || opt.disabled) continue;
    if (normalizeLabel(opt.label).startsWith(needle)) return idx;
  }
  return -1;
}
