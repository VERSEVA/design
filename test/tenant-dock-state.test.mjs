// Tenant dock rule (react/console-state.ts): the dock exists if and only if the user can switch
// between two or more top-level tenants. dockTenants is that rule as a pure function, so server
// code and the shell decide the same way. Node strips the types on import.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { DOCK_MIN, dockTenants, TENANT_DOCK_LABELS } from '../react/console-state.ts';

const t = (id, name = id) => ({ id, name });

describe('constants', () => {
  test('the dock needs two tenants and is named "Groups"', () => {
    assert.equal(DOCK_MIN, 2);
    assert.deepEqual(TENANT_DOCK_LABELS, { nav: 'Groups' });
  });
});

describe('dockTenants', () => {
  test('nothing to switch to: no list, an empty list and one tenant give []', () => {
    assert.deepEqual(dockTenants(undefined), []);
    assert.deepEqual(dockTenants(null), []);
    assert.deepEqual(dockTenants([]), []);
    assert.deepEqual(dockTenants([t('a')]), []);
  });

  test('two entries sharing one id are one tenant, so []', () => {
    assert.deepEqual(dockTenants([t('a', 'First'), t('a', 'Second')]), []);
  });

  test('two or more distinct ids come back in the order given', () => {
    const list = [t('c'), t('a'), t('b')];
    assert.deepEqual(dockTenants(list), list);
    assert.deepEqual(dockTenants([t('a'), t('b')]).map((x) => x.id), ['a', 'b']);
  });

  test('a repeated id keeps its first occurrence and its place', () => {
    const first = t('a', 'First');
    const out = dockTenants([first, t('b'), t('a', 'Again'), t('c'), t('b', 'Again')]);
    assert.deepEqual(out.map((x) => x.id), ['a', 'b', 'c']);
    assert.equal(out[0], first, 'the entry itself, not a copy');
  });

  test('returns a new array and leaves the input alone', () => {
    const list = Object.freeze([t('a'), t('b')]);
    const out = dockTenants(list);
    assert.notEqual(out, list);
    assert.deepEqual(out, [...list]);
  });

  test('an entry with an empty id is not a tenant: it is dropped and does not count', () => {
    assert.deepEqual(dockTenants([t('', 'Blank'), t('a')]), []);
    assert.deepEqual(dockTenants([t('a'), t('', 'Blank'), t('b'), t('', 'Blank again')]).map((x) => x.id), ['a', 'b']);
    /* Ids are opaque: one that is only whitespace, or differs only by case, is still an id. */
    assert.deepEqual(dockTenants([t(' '), t('a'), t('A')]).map((x) => x.id), [' ', 'a', 'A']);
  });

  test('never throws on a value that is not a list of tenants', () => {
    assert.deepEqual(dockTenants('ab'), []);
    assert.deepEqual(dockTenants({ length: 2 }), []);
    assert.deepEqual(dockTenants([null, undefined, {}, { id: 7 }]), []);
    assert.deepEqual(dockTenants([null, t('a'), undefined, t('b')]).map((x) => x.id), ['a', 'b']);
  });
});
