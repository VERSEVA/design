'use client';
import * as React from 'react';
import { cx } from './cx';
import { isReducedMotion, triggerHaptic } from './haptics';
import { AI_UX_LABELS, type AiUxLabels } from './labels';
import {
  citationOrigin,
  dotMatrixCellOpacity,
  summarizeAgentSteps,
  visibleReasoningLines,
  type AgentStepItem,
  type DotMatrixPattern,
} from './ai-ux-state';

export { AI_UX_LABELS, type AiUxLabels } from './labels';
export type {
  AgentStepItem,
  AgentStepStatus,
  AgentStepsSummary,
  AnchorBox,
  CitationOriginResult,
  DotMatrixPattern,
  ReasoningWindow,
  ViewportSize,
} from './ai-ux-state';

function isMotionHalted(el: Element | null): boolean {
  if (isReducedMotion(el)) return true;
  const g = globalThis as { document?: Document };
  if (g.document?.documentElement?.dataset.motion === 'paused') return true;
  if (el?.closest('[data-motion-sim="reduced"]')) return true;
  return false;
}

function readMotionScale(el: Element | null): number {
  if (!el || isMotionHalted(el)) return 0;
  const g = globalThis as { getComputedStyle?: typeof getComputedStyle };
  if (typeof g.getComputedStyle !== 'function') return 1;
  const raw = g.getComputedStyle(el).getPropertyValue('--motion-scale').trim();
  const parsed = Number.parseFloat(raw);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  return 1;
}

function useTabVisible(): boolean {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const g = globalThis as { document?: Document };
    const doc = g.document;
    if (!doc) return;
    const sync = () => setVisible(!doc.hidden);
    sync();
    doc.addEventListener('visibilitychange', sync);
    return () => doc.removeEventListener('visibilitychange', sync);
  }, []);
  return visible;
}

/* =========================================================================
   1. SuggestedPrompts (.ai-prompts): Clear Crystal chips for empty composers
   ========================================================================= */
export interface SuggestedPromptsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  prompts: ReadonlyArray<string>;
  onSelect?: (prompt: string) => void;
  labels?: Partial<AiUxLabels>;
}

export function SuggestedPrompts({
  prompts,
  onSelect,
  labels,
  className,
  ...rest
}: SuggestedPromptsProps) {
  const copy = { ...AI_UX_LABELS, ...labels };
  const btnRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (prompts.length === 0) return;
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % prompts.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + prompts.length) % prompts.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = prompts.length - 1;
    if (next >= 0) {
      e.preventDefault();
      btnRefs.current[next]?.focus({ preventScroll: true });
    }
  };

  return (
    <div
      {...rest}
      role={rest.role ?? 'group'}
      aria-label={rest['aria-label'] ?? copy.promptsLabel}
      className={cx('ai-prompts', className)}
    >
      {prompts.map((prompt, idx) => (
        <button
          key={`${prompt}-${idx}`}
          ref={(node) => { btnRefs.current[idx] = node; }}
          type="button"
          className="cmd-pill ai-prompt-chip"
          onClick={() => onSelect?.(prompt)}
          onKeyDown={(e) => onKeyDown(e, idx)}
        >
          <span>{prompt}</span>
        </button>
      ))}
    </div>
  );
}

/* =========================================================================
   2. AgentSteps (.ai-steps): truthful labor-illusion step list
   ========================================================================= */
export interface AgentStepsProps extends React.HTMLAttributes<HTMLDivElement> {
  steps: ReadonlyArray<AgentStepItem>;
  labels?: Partial<AiUxLabels>;
}

export function AgentSteps({
  steps,
  labels,
  className,
  ...rest
}: AgentStepsProps) {
  const copy = { ...AI_UX_LABELS, ...labels };
  const summary = summarizeAgentSteps(steps);
  const statusText = summary.activeLabel
    ? `${summary.activeLabel} (${summary.done} of ${summary.total})`
    : `${summary.done} of ${summary.total}`;

  return (
    <div
      {...rest}
      className={cx('ai-steps', className)}
      data-done={summary.ratio === 1 ? 'true' : 'false'}
      data-error={summary.error > 0 ? 'true' : 'false'}
    >
      <div className="ai-steps-hd">
        <span className="ai-steps-title">{copy.stepsLabel}</span>
        <span className="ai-steps-count">{summary.done}/{summary.total}</span>
      </div>
      <ol className="ai-steps-list">
        {steps.map((step) => (
          <li key={step.id} className="ai-step" data-status={step.status}>
            <span className="ai-step-mark" aria-hidden="true">
              {step.status === 'done' && (
                <svg viewBox="0 0 16 16" width="12" height="12" fill="none">
                  <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              {step.status === 'error' && (
                <svg viewBox="0 0 16 16" width="12" height="12" fill="none">
                  <path d="M5 5l6 6M11 5l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </span>
            <span className="ai-step-body">
              <span className="ai-step-label">{step.label}</span>
              {step.detail && <span className="ai-step-detail">{step.detail}</span>}
            </span>
          </li>
        ))}
      </ol>
      <span className="sr-only" role="status" aria-live="polite">
        {statusText}
      </span>
    </div>
  );
}

/* =========================================================================
   3. ReasoningScroll (.ai-reason): bounded masked trace window
   ========================================================================= */
export interface ReasoningScrollProps extends React.HTMLAttributes<HTMLDivElement> {
  lines: ReadonlyArray<string>;
  maxVisible?: number;
  labels?: Partial<AiUxLabels>;
}

export function ReasoningScroll({
  lines,
  maxVisible = 4,
  labels,
  className,
  ...rest
}: ReasoningScrollProps) {
  const copy = { ...AI_UX_LABELS, ...labels };
  const view = visibleReasoningLines(lines, maxVisible);

  return (
    <div
      {...rest}
      role={rest.role ?? 'region'}
      aria-label={rest['aria-label'] ?? copy.reasoningLabel}
      className={cx('ai-reason', className)}
    >
      <div className="ai-reason-track">
        {view.lines.map((line, i) => {
          const isLatest = i === view.lines.length - 1;
          return (
            <div
              key={`${view.offsetIndex + i}-${line}`}
              className="ai-reason-line"
              data-latest={isLatest ? 'true' : undefined}
            >
              {line}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================================
   4. ApprovalCard (.ai-approve): human-in-the-loop gate before AI mutation
   ========================================================================= */
export interface ApprovalChangeItem {
  label: string;
  value: string;
}

export interface ApprovalCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  actionLabel?: string;
  dismissLabel?: string;
  changes: ReadonlyArray<ApprovalChangeItem>;
  onApprove?: () => void | Promise<void>;
  onDismiss?: () => void;
  labels?: Partial<AiUxLabels>;
}

export function ApprovalCard({
  title,
  description,
  actionLabel,
  dismissLabel,
  changes,
  onApprove,
  onDismiss,
  labels,
  className,
  ...rest
}: ApprovalCardProps) {
  const copy = { ...AI_UX_LABELS, ...labels };
  const mountedRef = React.useRef(true);
  const doneRef = React.useRef<HTMLDivElement>(null);
  const [phase, setPhase] = React.useState<'idle' | 'pending' | 'approved' | 'dismissed' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  React.useEffect(() => {
    if (phase === 'approved' || phase === 'dismissed') {
      doneRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const handleApprove = async () => {
    if (phase === 'pending' || phase === 'approved' || phase === 'dismissed') return;
    setErrorMsg('');
    setPhase('pending');
    try {
      await onApprove?.();
      if (!mountedRef.current) return;
      triggerHaptic('success');
      setPhase('approved');
    } catch {
      if (!mountedRef.current) return;
      setErrorMsg(copy.approvalFailed);
      setPhase('error');
    }
  };

  const handleDismiss = () => {
    if (phase === 'pending' || phase === 'approved' || phase === 'dismissed') return;
    onDismiss?.();
    setPhase('dismissed');
  };

  const approveText = actionLabel ?? copy.approve;
  const dismissText = dismissLabel ?? copy.dismiss;
  const settled = phase === 'approved' || phase === 'dismissed';

  return (
    <div
      {...rest}
      className={cx('glass-z1 ai-approve', className)}
      data-phase={phase}
    >
      <div className="ai-approve-hd">
        <b className="ai-approve-title">{title}</b>
        {description && <p className="ai-approve-desc">{description}</p>}
      </div>

      {changes.length > 0 && (
        <dl className="glass-well ai-approve-changes">
          {changes.map((item, idx) => (
            <div key={`${item.label}-${idx}`} className="ai-approve-row">
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {phase === 'error' && errorMsg && (
        <p className="ai-approve-err" role="alert">
          {errorMsg}
        </p>
      )}

      {settled ? (
        <div ref={doneRef} tabIndex={-1} className="ai-approve-done" role="status" aria-live="polite">
          <span className="ai-approve-dot" data-kind={phase} aria-hidden="true" />
          <b>{phase === 'approved' ? copy.approved : copy.dismissed}</b>
        </div>
      ) : (
        <div className="form-ft ai-approve-ft">
          <button
            type="button"
            className="btn btn-secondary sm"
            disabled={phase === 'pending'}
            onClick={handleDismiss}
          >
            {dismissText}
          </button>
          <button
            type="button"
            className="btn btn-primary sm"
            disabled={phase === 'pending'}
            aria-busy={phase === 'pending' ? 'true' : undefined}
            onClick={() => void handleApprove()}
          >
            {phase === 'pending' ? copy.approving : approveText}
          </button>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   5. CitationPopover (.ai-cite): trigger-anchored origin-aware citation
   ========================================================================= */
export interface CitationPopoverProps extends React.HTMLAttributes<HTMLSpanElement> {
  index: number;
  title: string;
  excerpt: string;
  meta?: string;
  href?: string;
  labels?: Partial<AiUxLabels>;
}

export function CitationPopover({
  index,
  title,
  excerpt,
  meta,
  href,
  labels,
  className,
  ...rest
}: CitationPopoverProps) {
  const copy = { ...AI_UX_LABELS, ...labels };
  const hostRef = React.useRef<HTMLSpanElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const dialogId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [originState, setOriginState] = React.useState<{
    placement: 'top' | 'bottom';
    align: 'start' | 'end';
    origin: string;
  }>({ placement: 'bottom', align: 'start', origin: '0% 0%' });

  const close = React.useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const toggle = () => {
    if (open) {
      close(false);
      return;
    }
    const trigger = triggerRef.current;
    const g = globalThis as { window?: Window; getComputedStyle?: typeof getComputedStyle };
    if (trigger && g.window) {
      const rect = trigger.getBoundingClientRect();
      const rtl = typeof g.getComputedStyle === 'function'
        && g.getComputedStyle(trigger).direction === 'rtl';
      const computed = citationOrigin(
        { top: rect.top, bottom: rect.bottom, start: rect.left, end: rect.right },
        { width: g.window.innerWidth || 1024, height: g.window.innerHeight || 768 },
        rtl,
      );
      setOriginState(computed);
    }
    setOpen(true);
  };

  React.useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus({ preventScroll: true });
    const onPointerDown = (e: PointerEvent) => {
      if (hostRef.current && e.target instanceof Node && !hostRef.current.contains(e.target)) {
        close(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, close]);

  const onBlur = (e: React.FocusEvent<HTMLSpanElement>) => {
    rest.onBlur?.(e);
    if (open && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
      close(false);
    }
  };

  const safeHref = href && /^(https?:|mailto:|\/|#)/i.test(href.trim()) ? href.trim() : undefined;

  return (
    <span
      {...rest}
      ref={hostRef}
      className={cx('ai-cite', className)}
      onBlur={onBlur}
      onKeyDown={(e) => {
        rest.onKeyDown?.(e);
        if (open && e.key === 'Escape') {
          e.preventDefault();
          close(true);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="ai-cite-btn"
        aria-label={copy.citation(index)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        onClick={toggle}
      >
        {index}
      </button>

      {open && (
        <div
          ref={dialogRef}
          id={dialogId}
          role="dialog"
          tabIndex={-1}
          aria-label={title}
          className="ai-cite-pop"
          data-placement={originState.placement}
          data-align={originState.align}
          style={{ ['--popover-origin' as string]: originState.origin }}
        >
          <div className="ai-cite-hd">
            <b>{title}</b>
            {meta && <span className="ai-cite-meta">{meta}</span>}
          </div>
          <p className="ai-cite-excerpt">{excerpt}</p>
          {safeHref && (
            <a className="ai-cite-link" href={safeHref} target="_blank" rel="noopener noreferrer">
              {copy.openSource}
            </a>
          )}
        </div>
      )}
    </span>
  );
}

/* =========================================================================
   6. DotMatrixLoader (.ai-matrix): compact 3x3 patterned busy indicator
   ========================================================================= */
export interface DotMatrixLoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  pattern?: DotMatrixPattern;
  label?: string;
  labels?: Partial<AiUxLabels>;
}

const MATRIX_CELLS = Array.from({ length: 9 }, (_, i) => ({
  idx: i,
  row: Math.floor(i / 3),
  col: i % 3,
}));

export function DotMatrixLoader({
  pattern = 'pulse',
  label,
  labels,
  className,
  ...rest
}: DotMatrixLoaderProps) {
  const copy = { ...AI_UX_LABELS, ...labels };
  const hostRef = React.useRef<HTMLDivElement>(null);
  const dotRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const tabVisible = useTabVisible();

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const paint = (phase: number, reduced: boolean) => {
      for (const cell of MATRIX_CELLS) {
        const node = dotRefs.current[cell.idx];
        if (!node) continue;
        node.style.opacity = dotMatrixCellOpacity(cell.row, cell.col, pattern, phase, reduced).toFixed(2);
      }
    };
    if (isMotionHalted(host) || !tabVisible) {
      paint(0.25, true);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const reduced = isMotionHalted(host);
      const scale = readMotionScale(host);
      if (reduced || scale === 0) {
        paint(0.25, true);
        return;
      }
      const elapsedSec = ((now - start) / 1000) / scale;
      paint(elapsedSec * 0.72, false);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pattern, tabVisible]);

  return (
    <div
      {...rest}
      ref={hostRef}
      role={rest.role ?? 'status'}
      aria-live="polite"
      className={cx('ai-matrix', className)}
      data-pattern={pattern}
    >
      <span className="ai-matrix-grid" aria-hidden="true">
        {MATRIX_CELLS.map((cell) => (
          <span
            key={cell.idx}
            ref={(node) => { dotRefs.current[cell.idx] = node; }}
            className="ai-matrix-dot"
            style={{ opacity: dotMatrixCellOpacity(cell.row, cell.col, pattern, 0.25, true).toFixed(2) }}
          />
        ))}
      </span>
      <span className="ai-matrix-label">{label ?? copy.loading}</span>
    </div>
  );
}
