import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  splitOtpPaste,
  scorePassword,
  diffMorphChars,
  snapMagneticValue,
  splitMiddleTruncate,
} from '../react/craft-controls-state.ts';

describe('splitOtpPaste', () => {
  test('strips non-digits, truncates overflow, and pads shorter input', () => {
    assert.deepEqual(splitOtpPaste('12-34 56', 6), ['1', '2', '3', '4', '5', '6']);
    assert.deepEqual(splitOtpPaste('987654321', 6), ['9', '8', '7', '6', '5', '4']);
    assert.deepEqual(splitOtpPaste('42a', 4), ['4', '2', '', '']);
    assert.deepEqual(splitOtpPaste('abc', 4), ['', '', '', '']);
  });
});

describe('scorePassword', () => {
  test('scores empty string at 0 with zero error flags and escalates deterministically', () => {
    const empty = scorePassword('');
    assert.equal(empty.score, 0);
    assert.equal(empty.strong, false);
    assert.equal(empty.checks.length, 4);

    const weak = scorePassword('short');
    assert.ok(weak.score <= 1);
    assert.equal(weak.strong, false);

    const mid = scorePassword('LongerPass1');
    assert.ok(mid.score >= 3);
    assert.equal(mid.strong, true);

    const strong = scorePassword('Correct-Horse-92!');
    assert.equal(strong.score, 4);
    assert.equal(strong.strong, true);
  });
});

describe('diffMorphChars', () => {
  test('keys repeated characters deterministically by occurrence so shared letters keep stable keys', () => {
    const tokens = diffMorphChars('Saving...', 'Saved');
    assert.equal(tokens.length, 5);
    assert.equal(tokens.map((t) => t.char).join(''), 'Saved');
    const keys = tokens.map((t) => t.key);
    assert.equal(new Set(keys).size, keys.length, 'every char token key must be unique');
    assert.equal(tokens[0].kept, true);
    assert.equal(tokens[1].kept, true);
    assert.equal(tokens[2].kept, true);
    assert.equal(tokens[3].kept, false);
    assert.equal(tokens[4].kept, false);

    const repeated = diffMorphChars('ababa', 'baabb');
    assert.equal(new Set(repeated.map((t) => t.key)).size, 5);
    assert.equal(repeated.filter((t) => t.kept).length, 4);
  });
});

describe('snapMagneticValue', () => {
  test('snaps near stops, applies 0.5 rubber-band pull outside range, and clamps committed value', () => {
    const snapped = snapMagneticValue(49, 0, 100, [0, 25, 50, 75, 100], 3, 20);
    assert.equal(snapped.value, 50);
    assert.equal(snapped.snapped, true);
    assert.equal(snapped.pullPx, 0);

    const free = snapMagneticValue(37, 0, 100, [0, 25, 50, 75, 100], 3, 20);
    assert.equal(free.value, 37);
    assert.equal(free.snapped, false);
    assert.equal(free.pullPx, 0);

    const over = snapMagneticValue(120, 0, 100, [0, 50, 100], 3, 18);
    assert.equal(over.value, 100);
    assert.equal(over.pullPx, 10);

    const under = snapMagneticValue(-100, 0, 100, [0, 50, 100], 3, 12);
    assert.equal(under.value, 0);
    assert.equal(under.pullPx, -12);
  });
});

describe('splitMiddleTruncate', () => {
  test('preserves trailing extension or ID suffix and skips split for short strings', () => {
    const longFile = splitMiddleTruncate('quarterly-board-metrics-summary-2027.pdf', 10);
    assert.equal(longFile.head, 'quarterly-board-metrics-summar');
    assert.equal(longFile.tail, 'y-2027.pdf');

    const shortFile = splitMiddleTruncate('notes.md', 10);
    assert.equal(shortFile.head, 'notes.md');
    assert.equal(shortFile.tail, '');
  });
});
