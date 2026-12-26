import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SELECT_LABELS,
  findSelectedOption,
  firstEnabledSelectIndex,
  flattenSelectOptions,
  isSelectGroup,
  matchSelectTypeahead,
  moveSelectIndex,
} from '../react/select-state.ts';

const ENTRIES = [
  { value: 'm12', label: 'Line 12 · 500ml', description: 'Calibrated' },
  {
    group: 'Production',
    items: [
      { value: 'us-w', label: 'US West Production', description: 'us-west-prod-01' },
      { value: 'eu-c', label: 'EU Central Production', description: 'eu-central-prod-01', disabled: true },
      { value: 'us-e', label: 'US East Replica', description: 'us-east-prod-02' },
    ],
  },
  {
    group: 'Staging',
    items: [
      { value: 'stg-1', label: 'AP South Staging', description: 'ap-south-stg-01' },
    ],
  },
];

describe('select-state pure helpers', () => {
  test('SELECT_LABELS provides default accessible labels', () => {
    assert.equal(typeof SELECT_LABELS.placeholder, 'string');
    assert.equal(typeof SELECT_LABELS.empty, 'string');
    assert.equal(typeof SELECT_LABELS.loading, 'string');
    assert.equal(typeof SELECT_LABELS.close, 'string');
  });

  test('isSelectGroup and flattenSelectOptions handle mixed options and groups', () => {
    assert.equal(isSelectGroup(ENTRIES[0]), false);
    assert.equal(isSelectGroup(ENTRIES[1]), true);
    const flat = flattenSelectOptions(ENTRIES);
    assert.deepEqual(flat.map((o) => o.value), ['m12', 'us-w', 'eu-c', 'us-e', 'stg-1']);
  });

  test('findSelectedOption returns matching option or undefined', () => {
    const flat = flattenSelectOptions(ENTRIES);
    assert.equal(findSelectedOption(flat, 'us-e')?.label, 'US East Replica');
    assert.equal(findSelectedOption(flat, 'missing'), undefined);
  });

  test('moveSelectIndex wraps cleanly and skips disabled options', () => {
    const flat = flattenSelectOptions(ENTRIES);
    assert.equal(firstEnabledSelectIndex(flat), 0);
    assert.equal(moveSelectIndex(1, 1, flat), 3, 'skips disabled eu-c at index 2');
    assert.equal(moveSelectIndex(3, -1, flat), 1, 'skips disabled eu-c going up');
    assert.equal(moveSelectIndex(4, 1, flat), 0, 'wraps from end to start');
    assert.equal(moveSelectIndex(0, -1, flat), 4, 'wraps from start to end');
    assert.equal(moveSelectIndex(-1, 1, [{ value: 'x', label: 'X', disabled: true }]), -1);
  });

  test('matchSelectTypeahead matches prefix and cycles on repeated single char', () => {
    const flat = flattenSelectOptions(ENTRIES);
    assert.equal(matchSelectTypeahead(flat, 'us', 0), 1);
    assert.equal(matchSelectTypeahead(flat, 'u', 1), 3, 'second u advances to US East Replica');
    assert.equal(matchSelectTypeahead(flat, 'ap', 0), 4);
    assert.equal(matchSelectTypeahead(flat, 'eu', 0), -1, 'skips disabled EU Central Production');
    assert.equal(matchSelectTypeahead(flat, 'zzz', 0), -1);
  });
});
