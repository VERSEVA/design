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

test('/examples/pricing.html renders workspace formatting tags as literal text in toast', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900, scheme: 'light' });
  await page.goto('/examples/pricing.html');
  const res = JSON.parse(await page.evaluate(`(() => {
    document.querySelector('[data-plan="Team"]').click();
    document.getElementById('co-email').value = 'kai@northwind.example';
    document.getElementById('co-org').value = ${JSON.stringify(SAMPLE_TAG_TEXT)};
    document.getElementById('co-submit').click();
    const toast = document.querySelector('#toastwrap .toast');
    if (!toast) return JSON.stringify({ found: false });
    const first = toast.children[0] || null;
    return JSON.stringify({
      found: true,
      className: toast.className,
      text: toast.textContent,
      hasBold: !!toast.querySelector('b'),
      firstTag: first ? first.tagName : null,
      firstClass: first ? first.className : null,
    });
  })()`));
  await page.close();

  assert.equal(res.found, true, 'expected toast to render after submitting checkout');
  assert.equal(res.className, 'toast ok');
  assert.ok(res.text.includes(SAMPLE_TAG_TEXT), `expected toast text ${JSON.stringify(res.text)} to include literal ${JSON.stringify(SAMPLE_TAG_TEXT)}`);
  assert.equal(res.hasBold, false, 'toast must never parse HTML tags');
  assert.equal(res.firstTag, 'SPAN');
  assert.equal(res.firstClass, 'dot');
});

test('/blocks/quote-tool.html renders Client formatting tags as literal text in toast', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900, scheme: 'light' });
  await page.goto('/blocks/quote-tool.html');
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

for (const [width, scheme] of [[1440, 'light'], [1440, 'dark'], [375, 'light'], [375, 'dark']]) {
  test(`example toasts keep expected copy and .dot structure at ${width}px ${scheme}`, { timeout: 60000 }, async () => {
    const page = await run.page({ width, height: 900, scheme });

    await page.goto('/examples/pricing.html');
    const pr = JSON.parse(await page.evaluate(`(() => {
      document.querySelector('[data-plan="Team"]').click();
      document.getElementById('co-email').value = 'kai@northwind.example';
      document.getElementById('co-org').value = 'Northline Foods';
      document.getElementById('co-submit').click();
      const t = document.querySelector('#toastwrap .toast');
      if (!t) return JSON.stringify(null);
      const r = t.getBoundingClientRect();
      const dot = t.children[0];
      return JSON.stringify({
        className: t.className,
        text: t.children[1]?.textContent ?? '',
        dotTag: dot ? dot.tagName : null,
        dotClass: dot ? dot.className : null,
        visible: r.width > 0 && r.height > 0,
      });
    })()`));

    assert.deepEqual(pr, {
      className: 'toast ok',
      text: 'Team trial workspace created for Northline Foods.',
      dotTag: 'SPAN',
      dotClass: 'dot',
      visible: true,
    });

    await page.goto('/examples/crud-detail.html');
    const cd = JSON.parse(await page.evaluate(`(() => {
      document.getElementById('new-shipment').click();
      const t = document.querySelector('#toastwrap .toast');
      if (!t) return JSON.stringify(null);
      const r = t.getBoundingClientRect();
      const dot = t.children[0];
      return JSON.stringify({
        className: t.className,
        text: t.children[1]?.textContent ?? '',
        dotTag: dot ? dot.tagName : null,
        dotClass: dot ? dot.className : null,
        visible: r.width > 0 && r.height > 0,
      });
    })()`));

    await page.close();

    assert.deepEqual(cd, {
      className: 'toast ok',
      text: 'Created SHP-4120.',
      dotTag: 'SPAN',
      dotClass: 'dot',
      visible: true,
    });
  });
}
