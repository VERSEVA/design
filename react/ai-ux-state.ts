/**
 * Pure, server-importable state and geometry helpers for AI & agent ergonomics
 * primitives (`react/ai-ux.tsx`). Zero browser globals, hooks, or client directives.
 */

export type AgentStepStatus = 'pending' | 'active' | 'done' | 'error';

export interface AgentStepItem {
  id: string;
  label: string;
  detail?: string;
  status: AgentStepStatus;
}

export interface AgentStepsSummary {
  done: number;
  active: number;
  error: number;
  pending: number;
  total: number;
  /** Progress ratio in [0, 1]; reaches 1 strictly when every step is done. */
  ratio: number;
  /** Label of the active step, or first error step if none active. */
  activeLabel: string;
}

export function summarizeAgentSteps(steps: ReadonlyArray<AgentStepItem>): AgentStepsSummary {
  const total = steps.length;
  if (total === 0) {
    return { done: 0, active: 0, error: 0, pending: 0, total: 0, ratio: 0, activeLabel: '' };
  }
  let done = 0;
  let active = 0;
  let error = 0;
  let pending = 0;
  let firstActive = '';
  let firstError = '';

  for (const step of steps) {
    if (step.status === 'done') done++;
    else if (step.status === 'active') {
      active++;
      if (!firstActive) firstActive = step.label;
    } else if (step.status === 'error') {
      error++;
      if (!firstError) firstError = step.label;
    } else {
      pending++;
    }
  }

  const ratio = done === total ? 1 : Math.min(0.99, done / total);
  return {
    done,
    active,
    error,
    pending,
    total,
    ratio,
    activeLabel: firstActive || firstError,
  };
}

export interface ReasoningWindow {
  lines: string[];
  offsetIndex: number;
}

export function visibleReasoningLines(
  lines: ReadonlyArray<string>,
  maxVisible = 4,
): ReasoningWindow {
  const cap = Math.max(1, Math.floor(maxVisible));
  if (lines.length <= cap) {
    return { lines: [...lines], offsetIndex: 0 };
  }
  const offsetIndex = lines.length - cap;
  return {
    lines: lines.slice(offsetIndex),
    offsetIndex,
  };
}

export type DotMatrixPattern = 'pulse' | 'wave' | 'spiral' | 'scan';

const SPIRAL_ORDER = [0, 1, 2, 5, 8, 7, 6, 3, 4];

/**
 * Computes deterministic cell opacity in [0.15, 1] for a 3x3 dot-matrix loader.
 * Returns a calm static distribution when `reduced` is true.
 */
export function dotMatrixCellOpacity(
  row: number,
  col: number,
  pattern: DotMatrixPattern,
  phase: number,
  reduced = false,
): number {
  const r = Math.max(0, Math.min(2, row));
  const c = Math.max(0, Math.min(2, col));
  const p = reduced ? 0.25 : ((phase % 1) + 1) % 1;
  const clamp = (v: number) => Math.max(0.15, Math.min(1, v));

  if (pattern === 'pulse') {
    const dist = Math.hypot(r - 1, c - 1) / Math.SQRT2;
    const wave = 0.5 + 0.5 * Math.cos((p * Math.PI * 2) - dist * 2.2);
    return clamp(0.2 + 0.8 * wave);
  }
  if (pattern === 'wave') {
    const offset = (r * 0.22 + c * 0.28);
    const wave = 0.5 + 0.5 * Math.sin(((p + offset) * Math.PI * 2));
    return clamp(0.18 + 0.82 * wave);
  }
  if (pattern === 'spiral') {
    const idx = r * 3 + c;
    const pos = SPIRAL_ORDER.indexOf(idx);
    const norm = pos >= 0 ? pos / 9 : 0;
    const delta = Math.abs(((p - norm + 1.5) % 1) - 0.5);
    return clamp(1 - delta * 2.4);
  }
  // scan
  const colPos = p * 2;
  const dist = Math.abs(c - colPos);
  return clamp(1 - dist * 0.45);
}

export interface AnchorBox {
  top: number;
  bottom: number;
  /** Physical viewport X coordinates from `getBoundingClientRect()` (left / right). */
  start: number;
  end: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface CitationOriginResult {
  placement: 'top' | 'bottom';
  align: 'start' | 'end';
  /** Percentage-based physical CSS transform-origin aligned with the logical popover anchor. */
  origin: string;
}

export function citationOrigin(
  anchor: AnchorBox,
  viewport: ViewportSize,
  rtl = false,
): CitationOriginResult {
  const spaceBelow = viewport.height - anchor.bottom;
  const placement: 'top' | 'bottom' = spaceBelow < 180 && anchor.top > spaceBelow ? 'top' : 'bottom';
  const midX = (anchor.start + anchor.end) / 2;
  const isTrailing = rtl ? midX < viewport.width * 0.35 : midX > viewport.width * 0.65;
  const align: 'start' | 'end' = isTrailing ? 'end' : 'start';
  const physEnd = rtl ? align === 'start' : align === 'end';
  const xPct = physEnd ? '100%' : '0%';
  const yPct = placement === 'top' ? '100%' : '0%';
  return {
    placement,
    align,
    origin: `${xPct} ${yPct}`,
  };
}
