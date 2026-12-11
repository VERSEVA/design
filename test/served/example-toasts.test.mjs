// Example toasts render dynamic strings as text nodes, never parsed HTML.
// Verifies both tag-bearing inert strings and standard toast messages across
// desktop/mobile widths and light/dark color schemes.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

const SAMPLE_TAG_TEXT = '<b>Acme</b>';

test('/examples/quote-tool.html renders Client formatting tags as literal text in toast', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900, scheme: 'light' });
  await page.goto('/examples/quote-tool.html');
  const res = JSON.parse(await page.evaluate(`(() => {
    const client = document.getElementById('q-client');
    const date = document.getElementById('q-date');
    client.value = ${JSON.stringify(SAMPLE_TAG_TEXT)};
    date.value = '2026-09-20';
    date.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('issue').click();
    const toast = document.querySelector('#toastwrap .toast');
    if (!toast) return JSON.stringify({ found: false });
    const first = toast.children[0] || null;
    return JSON.stringify({
      found: true,
      className: toast.className,
      text: toast.textContent,
      elementChildCount: toast.children.length,
      firstTag: first ? first.tagName : null,
      firstClass: first ? first.className : null,
    });
  })()`));
  await page.close();

  assert.equal(res.found, true, 'expected toast to render after pressing Issue quote');
  assert.equal(res.className, 'toast ok');
  assert.ok(res.text.includes(SAMPLE_TAG_TEXT), `expected toast text ${JSON.stringify(res.text)} to include literal ${JSON.stringify(SAMPLE_TAG_TEXT)}`);
  assert.equal(res.elementChildCount, 1, `expected toast to have exactly 1 element child (.dot), got ${res.elementChildCount}`);
  assert.equal(res.firstTag, 'SPAN');
  assert.equal(res.firstClass, 'dot');
});

test('/examples/store.html renders active flavor chip formatting tags as literal text in toast', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900, scheme: 'light' });
  await page.goto('/examples/store.html');
  const res = JSON.parse(await page.evaluate(`(() => {
    const chip = document.querySelector('#flavors .fchip[aria-pressed="true"]');
    chip.textContent = ${JSON.stringify(SAMPLE_TAG_TEXT)};
    document.getElementById('addcart').click();
    const toast = document.querySelector('#toastwrap .toast');
    if (!toast) return JSON.stringify({ found: false });
    const first = toast.children[0] || null;
    return JSON.stringify({
      found: true,
      className: toast.className,
      text: toast.textContent,
      elementChildCount: toast.children.length,
      firstTag: first ? first.tagName : null,
      firstClass: first ? first.className : null,
    });
  })()`));
  await page.close();

  assert.equal(res.found, true, 'expected toast to render after pressing Add to cart');
  assert.equal(res.className, 'toast ok');
  assert.ok(res.text.includes(SAMPLE_TAG_TEXT), `expected toast text ${JSON.stringify(res.text)} to include literal ${JSON.stringify(SAMPLE_TAG_TEXT)}`);
  assert.equal(res.elementChildCount, 1, `expected toast to have exactly 1 element child (.dot), got ${res.elementChildCount}`);
  assert.equal(res.firstTag, 'SPAN');
  assert.equal(res.firstClass, 'dot');
});

for (const [width, scheme] of [[1440, 'light'], [1440, 'dark'], [375, 'light'], [375, 'dark']]) {
  test(`example toasts keep expected copy and .dot structure at ${width}px ${scheme}`, { timeout: 60000 }, async () => {
    const page = await run.page({ width, height: 900, scheme });

    await page.goto('/examples/quote-tool.html');
    const qt = JSON.parse(await page.evaluate(`(() => {
      const readToast = () => {
        const t = document.querySelector('#toastwrap .toast');
        if (!t) return null;
        const r = t.getBoundingClientRect();
        const dot = t.children[0];
        return {
          className: t.className,
          text: t.textContent,
          childCount: t.children.length,
          dotTag: dot ? dot.tagName : null,
          dotClass: dot ? dot.className : null,
          visible: r.width > 0 && r.height > 0,
        };
      };
      const out = {};
      document.getElementById('price-it').click();
      out.priceIt = readToast();
      document.getElementById('save-draft').click();
      out.saveDraft = readToast();
      document.getElementById('provenance').click();
      out.provenance = readToast();
      document.getElementById('issue').click();
      out.issueBlocked = readToast();
      const date = document.getElementById('q-date');
      date.value = '2026-09-20';
      date.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('issue').click();
      out.issueOk = readToast();
      return JSON.stringify(out);
    })()`));

    assert.deepEqual(qt.priceIt, { className: 'toast ok', text: 'Priced: every line carries provenance.', childCount: 1, dotTag: 'SPAN', dotClass: 'dot', visible: true });
    assert.deepEqual(qt.saveDraft, { className: 'toast ok', text: 'Draft saved to the desk.', childCount: 1, dotTag: 'SPAN', dotClass: 'dot', visible: true });
    assert.deepEqual(qt.provenance, { className: 'toast ok', text: '4 sources attached · rate card v18, 3 vendor quotes.', childCount: 1, dotTag: 'SPAN', dotClass: 'dot', visible: true });
    assert.deepEqual(qt.issueBlocked, { className: 'toast err', text: 'Blocked: rush ruling still open.', childCount: 1, dotTag: 'SPAN', dotClass: 'dot', visible: true });
    assert.deepEqual(qt.issueOk, { className: 'toast ok', text: 'Quote issued to Northline Foods.', childCount: 1, dotTag: 'SPAN', dotClass: 'dot', visible: true });

    await page.goto('/examples/store.html');
    const st = JSON.parse(await page.evaluate(`(() => {
      document.getElementById('addcart').click();
      const t = document.querySelector('#toastwrap .toast');
      if (!t) return JSON.stringify(null);
      const r = t.getBoundingClientRect();
      const dot = t.children[0];
      return JSON.stringify({
        className: t.className,
        text: t.textContent,
        childCount: t.children.length,
        dotTag: dot ? dot.tagName : null,
        dotClass: dot ? dot.className : null,
        visible: r.width > 0 && r.height > 0,
      });
    })()`));

    await page.close();

    assert.deepEqual(st, { className: 'toast ok', text: 'Added 1 × Unflavored · $38.00', childCount: 1, dotTag: 'SPAN', dotClass: 'dot', visible: true });
  });
}
