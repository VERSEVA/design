import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  summarizeAgentSteps,
  visibleReasoningLines,
  dotMatrixCellOpacity,
  citationOrigin,
} from '../react/ai-ux-state.ts';

describe('summarizeAgentSteps', () => {
  test('never reports 100% completion while any step is active or pending', () => {
    const res = summarizeAgentSteps([
      { id: '1', label: 'Read files', status: 'done' },
      { id: '2', label: 'Check tests', status: 'active' },
      { id: '3', label: 'Write report', status: 'pending' },
    ]);
    assert.equal(res.done, 1);
    assert.equal(res.active, 1);
    assert.equal(res.error, 0);
    assert.equal(res.total, 3);
    assert.equal(res.activeLabel, 'Check tests');
    assert.ok(res.ratio > 0 && res.ratio < 1, `expected partial ratio, got ${res.ratio}`);
  });

  test('reports ratio 1 only when all steps are done, and handles errors and empty lists', () => {
    const allDone = summarizeAgentSteps([
      { id: '1', label: 'Plan', status: 'done' },
      { id: '2', label: 'Verify', status: 'done' },
    ]);
    assert.equal(allDone.ratio, 1);
    assert.equal(allDone.activeLabel, '');

    const withError = summarizeAgentSteps([
      { id: '1', label: 'Fetch', status: 'done' },
      { id: '2', label: 'Parse', status: 'error' },
    ]);
    assert.equal(withError.error, 1);
    assert.equal(withError.ratio, 0.5);
    assert.equal(withError.activeLabel, 'Parse');

    const empty = summarizeAgentSteps([]);
    assert.deepEqual(empty, { done: 0, active: 0, error: 0, pending: 0, total: 0, ratio: 0, activeLabel: '' });
  });
});

describe('visibleReasoningLines', () => {
  test('returns bounded trailing slice and stable vertical offset count', () => {
    const lines = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'];
    const view = visibleReasoningLines(lines, 3);
    assert.deepEqual(view.lines, ['L4', 'L5', 'L6']);
    assert.equal(view.offsetIndex, 3);

    const short = visibleReasoningLines(['A', 'B'], 4);
    assert.deepEqual(short.lines, ['A', 'B']);
    assert.equal(short.offsetIndex, 0);
  });
});

describe('dotMatrixCellOpacity', () => {
  test('stays deterministically within [0.15, 1] across all patterns and returns static snapshot when reduced', () => {
    for (const pattern of ['pulse', 'wave', 'spiral', 'scan']) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const v = dotMatrixCellOpacity(r, c, pattern, 0.37, false);
          assert.ok(v >= 0.15 && v <= 1, `${pattern} (${r},${c}) out of range: ${v}`);
          const s1 = dotMatrixCellOpacity(r, c, pattern, 0.1, true);
          const s2 = dotMatrixCellOpacity(r, c, pattern, 0.9, true);
          assert.equal(s1, s2, `${pattern} reduced motion must ignore phase`);
        }
      }
    }
  });
});

describe('citationOrigin', () => {
  test('computes trigger-aware transform-origin without leaking physical left/right declarations', () => {
    const below = citationOrigin({ top: 100, bottom: 124, start: 80, end: 104 }, { width: 1024, height: 768 }, false);
    assert.equal(below.placement, 'bottom');
    assert.match(below.origin, /^0% 0%$|^50% 0%$|^100% 0%$/);

    const above = citationOrigin({ top: 700, bottom: 724, start: 960, end: 984 }, { width: 1024, height: 768 }, false);
    assert.equal(above.placement, 'top');
    assert.match(above.origin, /100%$/);
    assert.equal(above.align, 'end');

    const rtl = citationOrigin({ top: 100, bottom: 124, start: 80, end: 104 }, { width: 1024, height: 768 }, true);
    assert.equal(rtl.placement, 'bottom');
    assert.equal(rtl.align, 'end');
    assert.equal(rtl.origin, '0% 0%');
  });
});
