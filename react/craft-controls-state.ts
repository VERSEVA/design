/**
 * Pure, server-importable state and math helpers for craft controls
 * (`react/craft-controls.tsx`). Zero browser globals, hooks, or client directives.
 */

export function splitOtpPaste(raw: string, length = 6): string[] {
  const size = Math.max(1, Math.floor(length));
  const digits = raw.replace(/\D/g, '').slice(0, size);
  return Array.from({ length: size }, (_, i) => digits[i] ?? '');
}

export interface PasswordCheckItem {
  id: 'length' | 'case' | 'number' | 'symbol';
  label: string;
  met: boolean;
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  strong: boolean;
  checks: PasswordCheckItem[];
}

export function scorePassword(value: string): PasswordStrengthResult {
  const checks: PasswordCheckItem[] = [
    { id: 'length', label: 'At least 10 characters', met: value.length >= 10 },
    { id: 'case', label: 'Upper and lower case', met: /[a-z]/.test(value) && /[A-Z]/.test(value) },
    { id: 'number', label: 'Includes a number', met: /\d/.test(value) },
    { id: 'symbol', label: 'Includes a symbol', met: /[^A-Za-z0-9]/.test(value) },
  ];
  const metCount = checks.reduce((n, item) => n + (item.met ? 1 : 0), 0);
  const score = (value.length === 0 ? 0 : Math.min(4, Math.max(0, metCount))) as 0 | 1 | 2 | 3 | 4;
  return {
    score,
    strong: score >= 3,
    checks,
  };
}

export interface MorphCharToken {
  key: string;
  char: string;
  kept: boolean;
}

/**
 * Keys repeated characters by occurrence count so shared glyphs between `from`
 * and `to` preserve stable React keys across label morph transitions.
 */
export function diffMorphChars(from: string, to: string): MorphCharToken[] {
  const fromCounts = new Map<string, number>();
  for (const ch of from) {
    fromCounts.set(ch, (fromCounts.get(ch) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  return [...to].map((char) => {
    const occ = seen.get(char) ?? 0;
    seen.set(char, occ + 1);
    const available = fromCounts.get(char) ?? 0;
    return {
      key: `${char}:${occ}`,
      char,
      kept: occ < available,
    };
  });
}

export interface MagneticSnapResult {
  value: number;
  snapped: boolean;
  /** Elastic 0.5x overscroll pull offset in px when dragging past [min, max]. */
  pullPx: number;
}

export function snapMagneticValue(
  raw: number,
  min: number,
  max: number,
  stops: ReadonlyArray<number> = [],
  snapRadius = 3,
  pullLimit = 14,
): MagneticSnapResult {
  const safeMin = Math.min(min, max);
  const safeMax = Math.max(min, max);
  if (raw < safeMin) {
    const pull = Math.max(-pullLimit, (raw - safeMin) * 0.5);
    return { value: safeMin, snapped: true, pullPx: Number(pull.toFixed(2)) };
  }
  if (raw > safeMax) {
    const pull = Math.min(pullLimit, (raw - safeMax) * 0.5);
    return { value: safeMax, snapped: true, pullPx: Number(pull.toFixed(2)) };
  }
  let best: number | null = null;
  let bestDist = Infinity;
  for (const stop of stops) {
    if (stop < safeMin || stop > safeMax) continue;
    const d = Math.abs(raw - stop);
    if (d <= snapRadius && d < bestDist) {
      best = stop;
      bestDist = d;
    }
  }
  if (best !== null) {
    return { value: best, snapped: true, pullPx: 0 };
  }
  return { value: raw, snapped: false, pullPx: 0 };
}

export interface MiddleTruncateParts {
  head: string;
  tail: string;
}

export function splitMiddleTruncate(value: string, tailChars = 10): MiddleTruncateParts {
  const keep = Math.max(0, Math.floor(tailChars));
  if (keep === 0 || value.length <= keep + 4) {
    return { head: value, tail: '' };
  }
  return {
    head: value.slice(0, value.length - keep),
    tail: value.slice(value.length - keep),
  };
}
