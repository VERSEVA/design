// Chapter pages as route chunks, over out/ in headless Chrome (chrome.mjs). A cold load of a
// chapter route fetches its page chunk and hydrates the pre-rendered page with no error; a
// click to a chapter from another route switches in place, with no reload and no empty page
// area on the way; a chunk that fails shows the route's error and Retry, and Retry loads the
// page; and a cold load whose chunk fails leaves the pre-rendered page as it is.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { root, start } from './chrome.mjs';

const SLUGS = fs.readdirSync(path.join(root, 'studio/src/chapters/pages')).filter((f) => f.endsWith('.tsx')).map((f) => f.replace(/\.tsx$/, '')).sort();

let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

/* Before any page script: every uncaught error, unhandled rejection and console.error is kept. */
const WATCH = `window.__errs = [];
addEventListener('error', (e) => __errs.push('error: ' + e.message));
addEventListener('unhandledrejection', (e) => __errs.push('rejection: ' + (e.reason && e.reason.message || e.reason)));
const ce = console.error; console.error = (...a) => { __errs.push('console: ' + a.map(String).join(' ')); ce.apply(console, a); };`;

async function watched(opts) {
  const page = await run.page(opts);
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH });
  await page.send('Network.enable');
  return page;
}
/* Hydrated: the mode button has settled (it ships pending and only React takes that away). */
const HYDRATED = `new Promise((res, rej) => { const t0 = Date.now(); (function poll() {
  const b = document.querySelector('.modebtn');
  if (b && !b.hasAttribute('data-pending')) return res(true);
  if (Date.now() - t0 > 15000) return rej(new Error('not hydrated after 15s'));
  setTimeout(poll, 50);
})(); })`;
const until = (cond, what) => `new Promise((res, rej) => { const t0 = Date.now(); (function poll() {
  let v; try { v = (${cond}); } catch (e) { v = false; }
  if (v) return res(true);
  if (Date.now() - t0 > 15000) return rej(new Error(${JSON.stringify(`timed out: ${what}`)}));
  setTimeout(poll, 30);
})(); })`;
const chunkLoaded = (slug) => `performance.getEntriesByType('resource').some((r) => new RegExp('/_s/${slug}-[\\\\w-]{8}\\\\.js$').test(new URL(r.name).pathname))`;

test('a cold load of each chapter route fetches its page chunk and hydrates with no error (1440px, dark)', { timeout: 240000 }, async () => {
  assert.ok(SLUGS.length > 0, 'no studio/src/chapters/pages/*.tsx');
  const page = await watched({ width: 1440, height: 900, scheme: 'dark' });
  for (const slug of SLUGS) {
    await page.goto(`/${slug}`);
    await page.evaluate(HYDRATED);
    const r = JSON.parse(await page.evaluate(`JSON.stringify({
      errs: __errs, chunk: ${chunkLoaded(slug)},
      chapter: !!document.querySelector('.studio-main [data-chapter="${slug}"]'),
      h1: !!document.querySelector('.studio-main h1'),
      others: performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname).filter((p) => ${JSON.stringify(SLUGS.filter((s) => s !== slug))}.some((s) => new RegExp('/_s/' + s + '-[\\\\w-]{8}\\\\.js$').test(p))),
    })`));
    assert.deepEqual(r.errs, [], `/${slug}: errors on a cold load`);
    assert.ok(r.chunk, `/${slug}: its page chunk was fetched`);
    assert.ok(r.chapter && r.h1, `/${slug}: the chapter is on the page`);
    assert.deepEqual(r.others, [], `/${slug}: no other chapter's chunk was fetched`);
  }
  await page.close();
});

test('a click from / to a chapter switches in place: no reload, no empty page area, the chunk fetched on the click (1440px, light)', { timeout: 120000 }, async () => {
  const page = await watched({ width: 1440, height: 900, scheme: 'light' });
  await page.goto('/');
  await page.evaluate(HYDRATED);
  const r = JSON.parse(await page.evaluate(`(async () => {
    window.__same = true;
    const before = ${chunkLoaded('components')};
    const main = document.querySelector('.studio-main');
    /* every state the page area passes through between the click and the chapter */
    let empty = 0;
    const mo = new MutationObserver(() => { if (!main.querySelector('h1')) empty++; });
    mo.observe(main, { childList: true, subtree: true });
    window.scrollTo(0, 400);
    const a = document.querySelector('.studio a[href="/components"]');
    a.click();
    const urlRightAfter = location.pathname;
    await ${until(`location.pathname === '/components' && document.querySelector('.studio-main [data-chapter="components"]')`, 'the chapter after the click')};
    mo.disconnect();
    return JSON.stringify({
      before, after: ${chunkLoaded('components')}, same: window.__same === true, empty, urlRightAfter,
      scrollY: window.scrollY, focus: document.activeElement && document.activeElement.tagName,
      current: document.querySelector('.snav-page [aria-current="page"]')?.getAttribute('href'),
      title: document.title, errs: __errs,
    });
  })()`));
  assert.equal(r.before, false, 'the components chunk is not fetched on /');
  assert.equal(r.after, true, 'the components chunk is fetched on the click');
  assert.equal(r.same, true, 'the document was not reloaded');
  assert.equal(r.empty, 0, 'the page area was never without a page');
  assert.equal(r.scrollY, 0, 'the chapter opens at the top');
  assert.equal(r.focus, 'H1', 'focus lands on the chapter heading');
  assert.equal(r.current, '/components');
  assert.match(r.title, /Components/);
  assert.deepEqual(r.errs, []);
  await page.close();
});

test('a page chunk that fails on a click shows the error and Retry in the page area, and Retry loads the page (375px, dark)', { timeout: 120000 }, async () => {
  const page = await watched({ width: 375, scheme: 'dark' });
  await page.goto('/foundations');
  await page.evaluate(HYDRATED);
  await page.send('Network.setBlockedURLs', { urls: ['*/_s/motion-*.js'] });
  const failed = JSON.parse(await page.evaluate(`(async () => {
    window.__same = true;
    /* a link in the DOM, shown or not at this width: the studio routes its click either way */
    const link = document.querySelector('.studio a[href="/motion"]');
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, view: window }));
    await ${until(`document.querySelector('.studio-main .chunkerr')`, 'the error in the page area')};
    const main = document.querySelector('.studio-main');
    return JSON.stringify({
      path: location.pathname, text: main.textContent, head: !!document.querySelector('.studio-head'),
      focus: document.activeElement === main.querySelector('.chunkerr button'), same: window.__same === true,
      wide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    });
  })()`));
  assert.equal(failed.path, '/motion');
  assert.equal(failed.text, 'Page did not loadRetry');
  assert.ok(failed.head, 'the studio header stays');
  assert.ok(failed.focus, 'Retry takes focus');
  assert.ok(failed.same, 'the document was not reloaded');
  assert.equal(failed.wide, false, 'the error does not scroll the page sideways');

  await page.send('Network.setBlockedURLs', { urls: [] });
  const retried = JSON.parse(await page.evaluate(`(async () => {
    document.querySelector('.studio-main .chunkerr button').click();
    await ${until(`document.querySelector('.studio-main [data-chapter="motion"]')`, 'the chapter after Retry')};
    return JSON.stringify({ err: !!document.querySelector('.studio-main .chunkerr'), same: window.__same === true });
  })()`));
  assert.equal(retried.err, false);
  assert.ok(retried.same, 'Retry did not reload the document');
  await page.close();
});

test('a cold load whose page chunk fails leaves the pre-rendered chapter as it is (1440px, light)', { timeout: 120000 }, async () => {
  const page = await watched({ width: 1440, height: 900, scheme: 'light' });
  await page.send('Network.setBlockedURLs', { urls: ['*/_s/web-ui-*.js'] });
  await page.goto('/web-ui');
  await page.evaluate('new Promise((r) => setTimeout(r, 1500))');
  const r = JSON.parse(await page.evaluate(`JSON.stringify({
    chapter: !!document.querySelector('.studio-main [data-chapter="web-ui"]'),
    h1: document.querySelector('.studio-main h1')?.textContent,
    err: !!document.querySelector('.chunkerr'),
    pending: document.querySelector('.modebtn')?.hasAttribute('data-pending'),
    loud: __errs.filter((e) => !/Failed to load resource|ERR_BLOCKED_BY_CLIENT/.test(e)),
  })`));
  assert.ok(r.chapter && r.h1, 'the pre-rendered chapter is still on the page');
  assert.equal(r.err, false, 'no error replaced it');
  assert.equal(r.pending, true, 'the page was left as rendered, not hydrated without its page');
  assert.deepEqual(r.loud, [], 'nothing thrown, nothing left unhandled');
  await page.close();
});
