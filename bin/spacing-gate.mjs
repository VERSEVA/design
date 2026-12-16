#!/usr/bin/env node
/**
 * verseva-spacing-gate: enforces the SEAM LAW's mechanical half, "rhythm
 * at class level, never per-screen inline margins" (docs/laws.md, law 6).
 * Fails on inline spacing: margin/padding/gap set in a style attribute
 * (HTML) or a style object (JSX). Stylesheet values are class-level and
 * are the contract's business, not this gate's.
 *
 * Usage:
 *   verseva-spacing-gate [--allow <path-substring>]... [--exclude <dir>]... [--json] <file-or-dir>...
 *
 * Rules:
 * - Scans .css .scss .ts .tsx .js .jsx .mjs .cjs .html; node_modules,
 *   .git, .next, dist, build, out are skipped.
 * - A line containing "sp-ok" is exempt (ratified exception, reason in
 *   the adjacent comment).
 * - --allow skips any file whose path contains the given substring.
 * - --exclude skips every directory of that name, at any depth under a
 *   scan path.
 * - Symlinked files and directories are never followed, and no file whose
 *   real path is outside the scan path is read (bin/gate-walk.mjs).
 * - Exit 1 with file:line listings on violations; exit 0 clean.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk } from './gate-walk.mjs';

const SCAN_EXT = new Set(['.css', '.scss', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.html']);
const ATTR_RE = /(?<![\w-])style\s*=\s*(["'])[^"']*(?:margin|padding|gap)\s*[-:][^"']*\1/i;
const OPEN_RE = /(?<![\w-])style=\{\{/;
const KEY_RE = /\b(?:margin|padding)(?:-[a-z]+|[A-Z][A-Za-z]*)?\s*:|(?<![\w-])(?:gap|rowGap|columnGap)\s*:/;

export function scanSpacingText(text, file) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  let styleDepth = 0;
  lines.forEach((line, i) => {
    const exempt = line.includes('sp-ok');
    let scanFrom = null;
    if (styleDepth > 0) {
      scanFrom = line;
    } else {
      const open = line.match(OPEN_RE);
      if (open) scanFrom = line.slice(open.index);
    }
    if (scanFrom !== null) {
      if (!exempt && KEY_RE.test(scanFrom)) {
        findings.push({
          gate: 'spacing',
          severity: 'error',
          file,
          line: i + 1,
          rule: 'inline-spacing',
          message: 'inline spacing',
          fixHint: 'Move margin/padding/gap out of inline style into a class on the --s-* scale (or mark a ratified exception with sp-ok).',
        });
      }
      const opens = (scanFrom.match(/\{/g) ?? []).length;
      const closes = (scanFrom.match(/\}/g) ?? []).length;
      styleDepth = Math.max(0, styleDepth + opens - closes);
    } else if (!exempt && ATTR_RE.test(line)) {
      findings.push({
        gate: 'spacing',
        severity: 'error',
        file,
        line: i + 1,
        rule: 'inline-spacing',
        message: 'inline spacing',
        fixHint: 'Move margin/padding/gap out of inline style into a class on the --s-* scale (or mark a ratified exception with sp-ok).',
      });
    }
  });
  return findings;
}

function parseArgs(argv) {
  const tokens = []; // accepted for runner symmetry, unused
  const allow = [];
  const exclude = [];
  const paths = [];
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--') { paths.push(...argv.slice(i + 1)); break; }
    if (argv[i] === '--allow') allow.push(argv[++i]);
    else if (argv[i] === '--tokens') tokens.push(argv[++i]);
    else if (argv[i] === '--exclude') exclude.push(argv[++i]);
    else if (argv[i] === '--json') json = true;
    else paths.push(argv[i]);
  }
  return { tokens, allow, exclude, paths, json };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { tokens, allow, exclude, paths, json } = parseArgs(process.argv.slice(2));
  for (const [flag, vals] of [['--tokens', tokens], ['--allow', allow], ['--exclude', exclude]]) {
    if (vals.includes(undefined)) { console.error(`verseva-spacing-gate: ${flag} needs a value`); process.exit(2); }
  }
  for (const p of [...tokens, ...paths]) {
    if (!fs.existsSync(p)) { console.error(`verseva-spacing-gate: no such file: ${p}`); process.exit(2); }
  }
  if (paths.length === 0) {
    console.error('usage: verseva-spacing-gate [--allow <substr>] [--exclude <dir>] [--json] <paths...>');
    process.exit(2);
  }

  const findings = [];
  for (const root of paths) {
    for (const file of walk(root, { exts: SCAN_EXT, exclude })) {
      const abs = path.resolve(file);
      if (allow.some((a) => abs.includes(a))) continue;
      findings.push(...scanSpacingText(fs.readFileSync(file, 'utf8'), file));
    }
  }

  const summary = findings.length
    ? `${findings.length} inline-spacing violation${findings.length === 1 ? '' : 's'}`
    : 'clean (no inline spacing)';

  if (json) {
    process.stdout.write(`${JSON.stringify({
      ok: findings.length === 0,
      gate: 'spacing',
      advisory: false,
      summary,
      findings,
    }, null, 2)}\n`);
    process.exit(findings.length ? 1 : 0);
  }

  if (findings.length) {
    console.error(`verseva-spacing-gate: ${summary}\n`);
    for (const v of findings) console.error(`  ${v.file}:${v.line}  ${v.message}`);
    console.error('\nSEAM LAW: rhythm lives at class level. Move the spacing into a class on the scale, or mark a ratified exception with "sp-ok".');
    process.exit(1);
  }
  console.log(`verseva-spacing-gate: ${summary}`);
}
