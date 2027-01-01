// Headless Chrome served proof for AI & agent ergonomics (#mo-ai-ux) and
// Craft controls & morphs (#mo-craft-controls) on /motion across desktop (1440px)
// and mobile (375px), light and dark themes, plus prefers-reduced-motion: reduce.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const EXPECTED_AI_IDS = [
  'suggested-prompts',
  'agent-steps',
  'reasoning-scroll',
  'approval-card',
  'citation-popover',
  'dot-matrix',
];

const EXPECTED_CC_IDS = [
  'otp-input',
  'password-strength',
  'text-morph',
  'icon-swap',
  'search-morph',
  'magnetic-slider',
  'optimistic-like',
  'traveling-tooltip',
];

for (const [width, scheme] of [[1440, 'light'], [1440, 'dark'], [375, 'light'], [375, 'dark']]) {
  test(`/motion AI UX & craft controls render cleanly (${width}px, ${scheme})`, { timeout: 60000 }, async () => {
    const page = await run.page({ width, height: 900, scheme });
    try {
      await page.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `(() => {
          window.__scErrors = [];
          window.addEventListener('error', (e) => window.__scErrors.push(String(e.message || e.error || 'error')));
          window.addEventListener('unhandledrejection', (e) => window.__scErrors.push(String(e.reason || 'rejection')));
          const origErr = console.error.bind(console);
          console.error = (...args) => { window.__scErrors.push(args.map(String).join(' ')); origErr(...args); };
        })()`,
      });
      await page.goto('/motion#mo-ai-ux');
      await sleep(900);

      const base = JSON.parse(await page.evaluate(`(() => {
        const ai = document.querySelector('#mo-ai-ux');
        const cc = document.querySelector('#mo-craft-controls');
        return JSON.stringify({
          aiIds: ai ? [...ai.querySelectorAll('section.stile')].map((t) => t.id) : [],
          ccIds: cc ? [...cc.querySelectorAll('section.stile')].map((t) => t.id) : [],
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        });
      })()`));

      await page.evaluate(`document.querySelector('#suggested-prompts .ai-prompt-chip')?.click()`);
      await sleep(120);
      const picked = await page.evaluate(`document.querySelector('#suggested-prompts .mo-hc-bar .badge')?.textContent ?? ''`);

      await page.evaluate(`document.querySelector('#approval-card .btn-primary')?.click()`);
      await sleep(160);
      const approvalPhase = await page.evaluate(`document.querySelector('#approval-card .ai-approve')?.getAttribute('data-phase') ?? ''`);

      await page.evaluate(`document.querySelector('#citation-popover .ai-cite-btn')?.click()`);
      await sleep(160);
      const citeOpen = await page.evaluate(`!!document.querySelector('#citation-popover [role="dialog"]')`);

      await page.evaluate(`document.querySelector('#search-morph .cc-smorph-btn')?.click()`);
      await sleep(160);
      const searchOpen = await page.evaluate(`!!document.querySelector('#search-morph [type="search"]')`);

      await page.evaluate(`document.querySelector('#optimistic-like .cc-like')?.click()`);
      await sleep(120);
      const liked = await page.evaluate(`document.querySelector('#optimistic-like .cc-like')?.getAttribute('aria-pressed') ?? ''`);

      const errors = JSON.parse(await page.evaluate(`JSON.stringify(window.__scErrors || [])`));

      assert.deepEqual(base.aiIds, EXPECTED_AI_IDS);
      assert.deepEqual(base.ccIds, EXPECTED_CC_IDS);
      assert.equal(picked, 'Audit contrast');
      assert.equal(approvalPhase, 'approved');
      assert.equal(citeOpen, true);
      assert.equal(searchOpen, true);
      assert.equal(liked, 'true');
      assert.ok(base.scrollWidth <= base.clientWidth, `overflow: ${base.scrollWidth} > ${base.clientWidth}`);
      assert.deepEqual(errors, [], `unexpected runtime/console errors: ${errors.join(' | ')}`);
    } finally {
      await page.close();
    }
  });
}

test('/motion AI UX & craft controls honor prefers-reduced-motion', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900, scheme: 'dark', reducedMotion: true });
  try {
    await page.goto('/motion#mo-ai-ux');
    await sleep(700);
    const r = JSON.parse(await page.evaluate(`(() => {
      const dot = document.querySelector('#dot-matrix .ai-matrix-dot');
      return JSON.stringify({
        transitionDuration: dot ? getComputedStyle(dot).transitionDuration : null,
      });
    })()`));
    assert.equal(r.transitionDuration, '0s');
  } finally {
    await page.close();
  }
});
