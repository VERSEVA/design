#!/usr/bin/env node
/**
 * verseva-gate: the full suite. Runs the hex, contrast, spacing, and
 * type gates with one shared argument set and reports per-gate results.
 * Ratified 2026-08-31 (enforcement ruling: full gate suite).
 *
 * Usage:
 *   verseva-gate --tokens <tokens.css> [--tokens <theme.css>]...
 *                [--allow <path-substring>]... [--exclude <dir>]...
 *                [--strict-recipe] [--no-advisory] [--json]
 *                <file-or-dir>...
 *
 * Exit 1 when any enforcing gate finds violations; exit 2 when none does but one
 * errored (usage or config, e.g. a missing path); exit 0 when all enforcing gates
 * are clean.
 *
 * After the enforcing gates and their summary, advisory gates (recipe and
 * a11y-craft) run: their findings print under an "advisory" heading and never
 * change the exit code, even when they error or hang (stopped after 60 seconds).
 * --strict-recipe promotes recipe into enforcing; --no-advisory skips advisory gates.
 * --json emits structured diagnostics: { ok, gates, findings }.
 */
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const tokens = [];
  const allow = [];
  const exclude = [];
  const paths = [];
  let advisory = true;
  let strictRecipe = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--') { paths.push(...argv.slice(i + 1)); break; }
    if (argv[i] === '--no-advisory') advisory = false;
    else if (argv[i] === '--strict-recipe') strictRecipe = true;
    else if (argv[i] === '--json') json = true;
    else if (argv[i] === '--tokens') tokens.push(argv[++i]);
    else if (argv[i] === '--allow') allow.push(argv[++i]);
    else if (argv[i] === '--exclude') exclude.push(argv[++i]);
    else paths.push(argv[i]);
  }
  return { tokens, allow, exclude, paths, advisory, strictRecipe, json };
}

function configStrictRecipe() {
  try {
    if (!fs.existsSync('verseva.json')) return false;
    const cfg = JSON.parse(fs.readFileSync('verseva.json', 'utf8'));
    return cfg?.strictRecipe === true;
  } catch {
    return false;
  }
}

const parsed = parseArgs(process.argv.slice(2));
const { tokens, allow, exclude, paths, advisory, json } = parsed;
const strictRecipe = parsed.strictRecipe || configStrictRecipe();

for (const [flag, vals] of [['--tokens', tokens], ['--allow', allow], ['--exclude', exclude]]) {
  if (vals.includes(undefined)) { console.error(`verseva-gate: ${flag} needs a value`); process.exit(2); }
}
if (tokens.length === 0 || paths.length === 0) {
  console.error('usage: verseva-gate --tokens <tokens.css> [--tokens ...] [--allow <substr>] [--exclude <dir>] [--strict-recipe] [--no-advisory] [--json] <paths...>');
  process.exit(2);
}

const tokenArgs = tokens.flatMap((t) => ['--tokens', t]);
const allowArgs = allow.flatMap((a) => ['--allow', a]);
const excludeArgs = exclude.flatMap((x) => ['--exclude', x]);
const jsonArg = json ? ['--json'] : [];

const GATES = [
  ['hex', 'hex-gate.mjs', [...tokenArgs, ...allowArgs, ...excludeArgs, ...jsonArg, '--', ...paths]],
  ['contrast', 'contrast-gate.mjs', [...tokenArgs, ...jsonArg]],
  ['spacing', 'spacing-gate.mjs', [...allowArgs, ...excludeArgs, ...jsonArg, '--', ...paths]],
  ['type', 'type-gate.mjs', [...tokenArgs, ...allowArgs, ...excludeArgs, ...jsonArg, '--', ...paths]],
];
if (strictRecipe) {
  GATES.push(['recipe', 'recipe-gate.mjs', [...allowArgs, ...excludeArgs, '--strict', ...jsonArg, '--', ...paths]]);
}

/* Advisory gates: printed after the summary, never counted, never in the exit code. */
const ADVISORY_TIMEOUT_MS = Number(process.env.VERSEVA_ADVISORY_TIMEOUT_MS) || 60000;
const ADVISORY = [
  ...(!strictRecipe ? [['recipe', 'recipe-gate.mjs', [...allowArgs, ...excludeArgs, ...jsonArg, '--', ...paths]]] : []),
  ['a11y-craft', 'a11y-craft-gate.mjs', [...tokenArgs, ...allowArgs, ...excludeArgs, ...jsonArg, '--', ...paths]],
];

if (json) {
  let failed = 0;
  let errored = 0;
  const gates = {};
  const findings = [];
  for (const [name, bin, args] of GATES) {
    const r = spawnSync(process.execPath, [path.join(here, bin), ...args], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024,
    });
    const code = r.status ?? 2;
    let payload = null;
    try { payload = r.stdout ? JSON.parse(r.stdout) : null; } catch { payload = null; }
    if (code === 2 || !payload) {
      errored++;
      gates[name] = { ok: false, advisory: false, exitCode: 2, summary: (r.stderr || r.stdout || 'gate errored').trim(), findings: 0 };
    } else {
      if (code !== 0) failed++;
      const list = Array.isArray(payload.findings) ? payload.findings : [];
      findings.push(...list);
      gates[name] = { ok: code === 0, advisory: false, exitCode: code, summary: payload.summary ?? '', findings: list.length };
    }
  }
  for (const [name, bin, args] of advisory ? ADVISORY : []) {
    const r = spawnSync(process.execPath, [path.join(here, bin), ...args], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: ADVISORY_TIMEOUT_MS, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024,
    });
    let payload = null;
    try { payload = r.stdout ? JSON.parse(r.stdout) : null; } catch { payload = null; }
    if (r.error?.code === 'ETIMEDOUT' || !payload) {
      gates[name] = {
        ok: false,
        advisory: true,
        exitCode: r.status ?? 2,
        summary: r.error?.code === 'ETIMEDOUT' ? 'timed out' : (r.stderr || 'advisory gate errored').trim(),
        findings: 0,
      };
    } else {
      const list = Array.isArray(payload.findings) ? payload.findings : [];
      findings.push(...list);
      gates[name] = { ok: payload.ok !== false, advisory: true, exitCode: r.status ?? 0, summary: payload.summary ?? '', findings: list.length };
    }
  }
  const ok = failed === 0 && errored === 0;
  process.stdout.write(`${JSON.stringify({ ok, gates, findings }, null, 2)}\n`);
  process.exit(failed ? 1 : errored ? 2 : 0);
}

let failed = 0;
let errored = 0;
for (const [name, bin, args] of GATES) {
  try {
    const out = execFileSync(process.execPath, [path.join(here, bin), ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    process.stdout.write(out);
  } catch (e) {
    process.stdout.write(`${e.stdout ?? ''}`);
    process.stderr.write(`${e.stderr ?? ''}`);
    if (e.status === 2 || e.status === undefined) {
      errored++;
      console.error(`gate errored: ${name} (usage or config, not a violation)\n`);
    } else {
      failed++;
      console.error(`gate failed: ${name}\n`);
    }
  }
}

if (failed) {
  console.error(`verseva-gate: ${failed} of ${GATES.length} gates failed`);
  process.exitCode = 1;
} else if (errored) {
  console.error(`verseva-gate: ${errored} of ${GATES.length} gates errored`);
  process.exitCode = 2;
} else {
  console.log(`verseva-gate: all ${GATES.length} gates clean`);
}

for (const [name, bin, args] of advisory ? ADVISORY : []) {
  console.log(`\nadvisory: ${name} gate (never changes the exit code)`);
  const r = spawnSync(process.execPath, [path.join(here, bin), ...args], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: ADVISORY_TIMEOUT_MS, killSignal: 'SIGKILL',
  });
  process.stdout.write(r.stdout ?? '');
  process.stderr.write(r.stderr ?? '');
  if (r.error?.code === 'ETIMEDOUT') console.error(`advisory gate errored: ${name} (timed out; exit code unchanged)`);
  else if (r.status !== 0) console.error(`advisory gate errored: ${name} (exit code unchanged)`);
}
