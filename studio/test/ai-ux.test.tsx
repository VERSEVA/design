import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, screen, act, cleanup } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as React from 'react';
import axe from 'axe-core';
import {
  SuggestedPrompts,
  AgentSteps,
  ReasoningScroll,
  ApprovalCard,
  CitationPopover,
  DotMatrixLoader,
} from '../../react/ai-ux';

async function expectNoA11yViolations(node: Element) {
  const res = await axe.run(node, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

const origMatchMedia = window.matchMedia;

beforeEach(() => {
  document.documentElement.removeAttribute('data-reduced-motion');
  window.matchMedia = vi.fn((q: string) => ({
    matches: false,
    media: q,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.matchMedia = origMatchMedia;
});

describe('ai-ux SSR safety', () => {
  it('renders all 6 AI & agent ergonomics primitives cleanly via renderToStaticMarkup', () => {
    const html = renderToStaticMarkup(
      <div>
        <SuggestedPrompts prompts={['Summarize notes', 'Draft update']} />
        <AgentSteps steps={[{ id: '1', label: 'Read docs', status: 'done' }, { id: '2', label: 'Compare metrics', status: 'active' }]} />
        <ReasoningScroll lines={['Checking latency', 'Comparing baseline', 'Preparing summary']} />
        <ApprovalCard
          title="Publish summary?"
          actionLabel="Publish summary"
          changes={[{ label: 'Target', value: 'Weekly digest' }]}
        />
        <CitationPopover index={1} title="Q4 Report" excerpt="Latency dropped 18%." />
        <DotMatrixLoader pattern="wave" label="Checking sources" />
      </div>,
    );
    expect(html).toContain('ai-prompts');
    expect(html).toContain('ai-steps');
    expect(html).toContain('ai-reason');
    expect(html).toContain('ai-approve');
    expect(html).toContain('ai-cite');
    expect(html).toContain('ai-matrix');
  });
});

describe('SuggestedPrompts', () => {
  it('selects on click and roves focus with ArrowRight/Home/End', async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <SuggestedPrompts prompts={['Draft brief', 'Audit contrast', 'List tasks']} onSelect={onSelect} />,
    );
    const chips = screen.getAllByRole('button');
    expect(chips).toHaveLength(3);
    fireEvent.click(chips[1]);
    expect(onSelect).toHaveBeenCalledWith('Audit contrast');

    chips[0].focus();
    fireEvent.keyDown(chips[0], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(chips[1]);
    fireEvent.keyDown(chips[1], { key: 'End' });
    expect(document.activeElement).toBe(chips[2]);
    fireEvent.keyDown(chips[2], { key: 'Home' });
    expect(document.activeElement).toBe(chips[0]);
    await expectNoA11yViolations(container);
  });
});

describe('AgentSteps', () => {
  it('renders truthful done/active/error states with polite status readout', async () => {
    const { container } = render(
      <AgentSteps
        steps={[
          { id: '1', label: 'Gather sources', status: 'done' },
          { id: '2', label: 'Cross-check numbers', status: 'active' },
          { id: '3', label: 'Format output', status: 'pending' },
        ]}
      />,
    );
    expect(container.querySelectorAll('.ai-step')).toHaveLength(3);
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Cross-check numbers');
    await expectNoA11yViolations(container);
  });
});

describe('ReasoningScroll', () => {
  it('shows bounded trailing lines inside a masked container', async () => {
    const { container } = render(
      <ReasoningScroll lines={['Line 1', 'Line 2', 'Line 3', 'Line 4', 'Line 5']} maxVisible={3} />,
    );
    const rows = container.querySelectorAll('.ai-reason-line');
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toBe('Line 3');
    expect(rows[2].textContent).toBe('Line 5');
    await expectNoA11yViolations(container);
  });
});

describe('ApprovalCard (Law 10 honesty)', () => {
  it('awaits onApprove before transitioning to approved and stays retryable on rejection', async () => {
    let resolveApprove!: () => void;
    const onApprove = vi.fn(() => new Promise<void>((res) => { resolveApprove = res; }));
    const onDismiss = vi.fn();
    const { container } = render(
      <ApprovalCard
        title="Send invoice?"
        description="Emails invoice INV-204 to the client."
        actionLabel="Send invoice"
        changes={[{ label: 'Amount', value: '2,400.00' }]}
        onApprove={onApprove}
        onDismiss={onDismiss}
      />,
    );
    const root = container.querySelector<HTMLElement>('.ai-approve')!;
    fireEvent.click(screen.getByRole('button', { name: 'Send invoice' }));
    expect(root.dataset.phase).toBe('pending');
    expect(screen.getByRole('button', { name: /Approving/i })).toHaveProperty('disabled', true);

    await act(async () => {
      resolveApprove();
      await Promise.resolve();
    });
    expect(root.dataset.phase).toBe('approved');
    await expectNoA11yViolations(container);

    cleanup();
    const failApprove = vi.fn().mockRejectedValue(new Error('network error'));
    const { container: errContainer } = render(
      <ApprovalCard
        title="Send invoice?"
        actionLabel="Send invoice"
        changes={[{ label: 'Amount', value: '2,400.00' }]}
        onApprove={failApprove}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Send invoice' }));
    await act(async () => { await Promise.resolve(); });
    expect(errContainer.querySelector('[role="alert"]')).not.toBeNull();
    expect(errContainer.querySelector<HTMLElement>('.ai-approve')?.dataset.phase).toBe('error');
    expect(screen.getByRole('button', { name: 'Send invoice' })).toHaveProperty('disabled', false);
  });
});

describe('CitationPopover', () => {
  it('opens anchored dialog with --popover-origin and restores focus on Escape', async () => {
    const { container } = render(
      <CitationPopover index={2} title="Benchmark doc" excerpt="Median TTFB measured 112ms." meta="p. 14" />,
    );
    const trigger = screen.getByRole('button', { name: /Citation 2/i });
    fireEvent.click(trigger);
    const pop = screen.getByRole('dialog');
    expect(pop.style.getPropertyValue('--popover-origin')).not.toBe('');
    await expectNoA11yViolations(container);

    fireEvent.keyDown(pop, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('DotMatrixLoader', () => {
  it('renders 9 deterministic cells inside a polite status container', async () => {
    const { container } = render(<DotMatrixLoader pattern="spiral" label="Synthesizing" />);
    expect(container.querySelectorAll('.ai-matrix-dot')).toHaveLength(9);
    expect(screen.getByRole('status').textContent).toContain('Synthesizing');
    await expectNoA11yViolations(container);
  });
});
