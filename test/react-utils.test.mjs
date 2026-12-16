// Small React utilities (react/cx.ts, react/inert.ts). Node strips the types on import.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';
import { cx } from '../react/cx.ts';

// react/inert.ts imports 'react', which the root package does not install.
// When Node supports module.registerHooks, stub 'react' so inert helpers run directly;
// otherwise fall back to skipping if 'react' cannot be resolved.
let inertFor;
let hasOpenModal;
let inertSiblings;
let isRtl;
let readMotionToken;
let inertSkip = false;
try {
  if (typeof module.registerHooks === 'function') {
    module.registerHooks({
      resolve(specifier, context, nextResolve) {
        if (specifier === 'react') return { shortCircuit: true, url: 'data:text/javascript,export const version="19.0.0";' };
        return nextResolve(specifier, context);
      },
    });
  }
  ({ inertFor, hasOpenModal, inertSiblings, isRtl, readMotionToken } = await import('../react/inert.ts'));
} catch (err) {
  inertSkip = `react/inert.ts not importable by the root test runner (${err.code ?? err.message})`;
}

describe('cx', () => {
  test('joins strings with a space', () => {
    assert.equal(cx('a', 'b', 'c'), 'a b c');
  });
  test('drops false, null, undefined and empty strings', () => {
    assert.equal(cx('a', false, null, undefined, '', 'b'), 'a b');
  });
  test('returns an empty string for no args', () => {
    assert.equal(cx(), '');
  });
});

describe('inertFor', { skip: inertSkip }, () => {
  test('off returns no props', () => {
    assert.deepEqual(inertFor('18.3.1', false), {});
    assert.deepEqual(inertFor('19.0.0', false), {});
  });
  test('React 18 gets an empty string', () => {
    assert.deepEqual(inertFor('18.3.1', true), { inert: '' });
  });
  test('React 19 gets a boolean', () => {
    assert.deepEqual(inertFor('19.0.0', true), { inert: true });
  });
});

function makeEl(tag, attrs = {}) {
  const map = new Map(Object.entries(attrs));
  const el = {
    tagName: tag.toUpperCase(),
    parentElement: null,
    children: [],
    inert: map.has('inert'),
    getAttribute: (k) => (map.has(k) ? map.get(k) : null),
    hasAttribute: (k) => map.has(k),
    setAttribute: (k, v) => { map.set(k, String(v)); if (k === 'inert') el.inert = true; },
    removeAttribute: (k) => { map.delete(k); if (k === 'inert') el.inert = false; },
    contains(other) {
      if (other === el) return true;
      return el.children.some((c) => c.contains(other));
    },
    append(...nodes) {
      for (const n of nodes) {
        n.parentElement = el;
        el.children.push(n);
      }
      return el;
    },
  };
  return el;
}

describe('hasOpenModal and inertSiblings', { skip: inertSkip }, () => {
  test('hasOpenModal is SSR-safe and detects both dialog[open] and visible aria-modal', () => {
    const prev = globalThis.document;
    try {
      delete globalThis.document;
      assert.equal(hasOpenModal(), false);

      const dlg = makeEl('dialog', { open: '' });
      const aria = makeEl('div', { 'aria-modal': 'true' });
      globalThis.document = {
        querySelectorAll(sel) {
          assert.match(sel, /dialog\[open\]/);
          assert.match(sel, /\[aria-modal="true"\]:not\(\[hidden\]\)/);
          return [dlg];
        },
      };
      assert.equal(hasOpenModal(), true);
      assert.equal(hasOpenModal(dlg), false);

      globalThis.document = { querySelectorAll: () => [aria] };
      assert.equal(hasOpenModal(), true);
      assert.equal(hasOpenModal(aria), false);

      globalThis.document = { querySelectorAll: () => [] };
      assert.equal(hasOpenModal(), false);
    } finally {
      if (prev === undefined) delete globalThis.document;
      else globalThis.document = prev;
    }
  });

  test('inertSiblings marks sibling branches up to body, keeps companion scrim, preserves pre-inert nodes, and refcounts nested calls', () => {
    const prev = globalThis.document;
    try {
      const body = makeEl('body');
      const app = makeEl('div');
      const main = makeEl('main');
      const already = makeEl('aside', { inert: '' });
      const script = makeEl('script');
      const scrim = makeEl('div');
      const drawer = makeEl('div');
      const portal = makeEl('div');
      app.append(main, already, script, scrim, drawer);
      body.append(app, portal);
      globalThis.document = { body };

      const release1 = inertSiblings(drawer, scrim);
      assert.equal(main.hasAttribute('inert'), true);
      assert.equal(portal.hasAttribute('inert'), true);
      assert.equal(already.hasAttribute('inert'), true);
      assert.equal(script.hasAttribute('inert'), false);
      assert.equal(scrim.hasAttribute('inert'), false);
      assert.equal(drawer.hasAttribute('inert'), false);

      // Nested call keeps shared siblings inert until both release.
      const release2 = inertSiblings(drawer, scrim);
      release1();
      release1(); // idempotent
      assert.equal(main.hasAttribute('inert'), true);
      assert.equal(portal.hasAttribute('inert'), true);

      release2();
      assert.equal(main.hasAttribute('inert'), false);
      assert.equal(portal.hasAttribute('inert'), false);
      assert.equal(already.hasAttribute('inert'), true, 'pre-existing inert node is never stripped');
    } finally {
      if (prev === undefined) delete globalThis.document;
      else globalThis.document = prev;
    }
  });

  test('inertSiblings temporarily clears inert on ancestors of a nested overlay and restores cleanly on both LIFO and out-of-order close', () => {
    const prev = globalThis.document;
    try {
      const body = makeEl('body');
      const main = makeEl('main');
      const pageContent = makeEl('div');
      const nestedOverlay = makeEl('div');
      const outerOverlay = makeEl('div');
      main.append(pageContent, nestedOverlay);
      body.append(main, outerOverlay);
      globalThis.document = { body };

      // LIFO close: outer opens -> main inert; nested opens inside main -> main temporarily un-inerted.
      const releaseOuter = inertSiblings(outerOverlay);
      assert.equal(main.hasAttribute('inert'), true);

      const releaseNested = inertSiblings(nestedOverlay);
      assert.equal(main.hasAttribute('inert'), false, 'nested overlay ancestor is un-inerted while open');
      assert.equal(pageContent.hasAttribute('inert'), true);
      assert.equal(outerOverlay.hasAttribute('inert'), true);

      releaseNested();
      assert.equal(main.hasAttribute('inert'), true, 'main restores inert while outer overlay remains open');
      assert.equal(pageContent.hasAttribute('inert'), false);
      assert.equal(outerOverlay.hasAttribute('inert'), false);

      releaseOuter();
      assert.equal(main.hasAttribute('inert'), false);

      // Out-of-order close: outer closes before nested -> main must stay non-inert when nested finally closes.
      const releaseOuter2 = inertSiblings(outerOverlay);
      const releaseNested2 = inertSiblings(nestedOverlay);
      assert.equal(main.hasAttribute('inert'), false);
      releaseOuter2();
      releaseNested2();
      assert.equal(main.hasAttribute('inert'), false, 'main stays non-inert when outer already closed');
    } finally {
      if (prev === undefined) delete globalThis.document;
      else globalThis.document = prev;
    }
  });
});

describe('isRtl and readMotionToken', { skip: inertSkip }, () => {
  test('isRtl is SSR-safe, reads computed direction, and falls back to ancestor dir attributes', () => {
    const prevDoc = globalThis.document;
    const prevGcs = globalThis.getComputedStyle;
    try {
      delete globalThis.document;
      delete globalThis.getComputedStyle;
      assert.equal(isRtl(), false);

      const html = makeEl('html', { dir: 'rtl' });
      const innerLtr = makeEl('div', { dir: 'ltr' });
      const leaf = makeEl('span');
      const rtlLeaf = makeEl('span');
      innerLtr.append(leaf);
      html.append(innerLtr, rtlLeaf);
      globalThis.document = { documentElement: html };

      assert.equal(isRtl(), true);
      assert.equal(isRtl(rtlLeaf), true);
      assert.equal(isRtl(leaf), false);

      globalThis.getComputedStyle = (node) => ({
        direction: node === leaf ? 'rtl' : 'ltr',
        getPropertyValue: () => '',
      });
      assert.equal(isRtl(leaf), true);
      assert.equal(isRtl(rtlLeaf), false);
    } finally {
      if (prevDoc === undefined) delete globalThis.document;
      else globalThis.document = prevDoc;
      if (prevGcs === undefined) delete globalThis.getComputedStyle;
      else globalThis.getComputedStyle = prevGcs;
    }
  });

  test('readMotionToken parses ms and s values, auto-prefixes --, and falls back cleanly', () => {
    const prevDoc = globalThis.document;
    const prevGcs = globalThis.getComputedStyle;
    try {
      delete globalThis.document;
      delete globalThis.getComputedStyle;
      assert.equal(readMotionToken('--dur-4', 480), 480);

      const html = makeEl('html');
      globalThis.document = { documentElement: html };
      const values = { '--dur-2': '240ms', '--dur-4': '0.48s', '--bad': 'auto' };
      globalThis.getComputedStyle = () => ({
        direction: 'ltr',
        getPropertyValue: (p) => values[p] ?? '',
      });
      assert.equal(readMotionToken('--dur-2', 100), 240);
      assert.equal(readMotionToken('dur-4', 100), 480);
      assert.equal(readMotionToken('--missing', 320), 320);
      assert.equal(readMotionToken('--bad', 320), 320);
    } finally {
      if (prevDoc === undefined) delete globalThis.document;
      else globalThis.document = prevDoc;
      if (prevGcs === undefined) delete globalThis.getComputedStyle;
      else globalThis.getComputedStyle = prevGcs;
    }
  });
});
