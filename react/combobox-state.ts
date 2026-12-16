/**
 * Combobox logic and built-in words (react/combobox.tsx). Pure and React-free,
 * so node --test and server components can import it directly (erasable TypeScript only).
 */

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

/** Lowercase, accents stripped, whitespace collapsed and trimmed. */
export function normalizeComboboxQuery(s: string): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Multi-word case/accent-insensitive match across label, value, description and keywords. */
export function filterComboboxOptions<T extends ComboboxOption>(options: readonly T[], query: string): T[] {
  if (!Array.isArray(options)) return [];
  const words = normalizeComboboxQuery(query).split(' ').filter(Boolean);
  if (words.length === 0) return options.slice();
  return options.filter((opt) => {
    const hay = normalizeComboboxQuery([opt.label, opt.value, opt.description ?? '', ...(opt.keywords ?? [])].join(' '));
    return words.every((w) => hay.includes(w));
  });
}

/** Next enabled index from current by delta, wrapping; -1 when none enabled. */
export function moveComboboxIndex(current: number, delta: number, options: readonly { disabled?: boolean }[]): number {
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

/** Toggle a value in a multi-select list while preserving order. */
export function toggleComboboxValue(values: readonly string[], value: string): string[] {
  const idx = values.indexOf(value);
  if (idx >= 0) return [...values.slice(0, idx), ...values.slice(idx + 1)];
  return [...values, value];
}

/** Remove the last selected value (Backspace when input is empty). */
export function removeLastComboboxValue(values: readonly string[]): string[] {
  if (!values.length) return [];
  return values.slice(0, -1);
}

/** Resolve selected option objects in selection order. */
export function selectedComboboxOptions<T extends ComboboxOption>(options: readonly T[], values: readonly string[]): T[] {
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
