#!/usr/bin/env node
/**
 * verseva-type-gate: enforces the TYPE LAW's mechanical half
 * (docs/laws.md, laws 4-5). Fails on:
 *  (a) a font-family declaration or font shorthand not drawn from the type trio tokens,
 *  (b) a font-size (CSS or Tailwind arbitrary text-[...]) below the 11px consumer floor
 *      (preserving Law 4's 9.5px-10.5px band for chart/data var(--font-mono) microlabels),
 *  (c) uppercase tracked monospace (Law 4: mono is for machines, never uppercase).
 *
 * Usage:
 *   verseva-type-gate --tokens <tokens.css> [--tokens <theme.css>]...
 *                     [--allow <path-substring>]... [--exclude <dir>]... [--json] <file-or-dir>...
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk } from './gate-walk.mjs';

const SCAN_EXT = new Set(['.css', '.scss', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.html']);
export const FLOOR_PX = 11;
export const MICRO_FLOOR_PX = 9.5;

const toPx = (value, unit) => {
  const n = parseFloat(value);
  if (unit === 'px') return n;
  if (unit === 'pt') return n * (96 / 72);
  return n * 16;
};

/** CSS rule block spans { startLine, endLine, hasMono, hasUppercase } for multi-line CSS awareness. */
function cssBlockMeta(text) {
  const blocks = [];
  const lineOf = [];
  let lineNo = 1;
  for (let i = 0; i < text.length; i++) {
    lineOf[i] = lineNo;
    if (text[i] === '\n') lineNo++;
  }
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const stack = [];
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === '{') stack.push(i);
    else if (clean[i] === '}' && stack.length) {
      const start = stack.pop();
      const body = clean.slice(start + 1, i);
      if (body.includes('{')) continue; // skip outer @media wrapper
      const hasMono = /font(?:-family)?\s*:[^;{}]*var\(--font-mono\)/i.test(body);
      const hasUppercase = /text-transform\s*:\s*uppercase\b/i.test(body);
      blocks.push({ startLine: lineOf[start], endLine: lineOf[i], hasMono, hasUppercase });
    }
  }
  return blocks;
}

export function scanTypeText(text, file) {
  const findings = [];
  const ext = path.extname(file).toLowerCase();
  const isStyle = ext === '.css' || ext === '.scss' || ext === '.html';
  const blocks = isStyle ? cssBlockMeta(text) : [];
  const monoLines = new Set();
  const upperMonoLines = new Set();
  for (const b of blocks) {
    if (b.hasMono) {
      for (let l = b.startLine; l <= b.endLine; l++) monoLines.add(l);
      if (b.hasUppercase) {
        for (let l = b.startLine; l <= b.endLine; l++) upperMonoLines.add(l);
      }
    }
  }

  const lines = text.split(/\r?\n/);
  const flaggedUpperBlock = new Set();
  lines.forEach((line, i) => {
    const lineNo = i + 1;
    if (line.includes('type-ok')) return;
    if (/font-family\s*:/.test(line) && !/var\(--font-|inherit/.test(line)) {
      findings.push({
        gate: 'type',
        severity: 'error',
        file,
        line: lineNo,
        rule: 'off-token-font-family',
        message: 'off-token font-family',
        fixHint: 'Use var(--font-sans), var(--font-display), or var(--font-mono) from tokens.css.',
      });
    }
    for (const m of line.matchAll(/(?:^|[;{])\s*font\s*:\s*([^;{}]+)/g)) {
      if (!/var\(--font-|inherit/.test(m[1])) {
        findings.push({
          gate: 'type',
          severity: 'error',
          file,
          line: lineNo,
          rule: 'off-token-font-shorthand',
          message: 'off-token font shorthand',
          fixHint: 'Reference var(--font-sans), var(--font-display), var(--font-mono), or inherit in font shorthand.',
        });
      }
    }
    const lineHasMono = /var\(--font-mono\)/.test(line) || monoLines.has(lineNo);
    const lineHasUpper = /text-transform\s*:\s*uppercase\b/i.test(line);
    const floor = lineHasMono && !lineHasUpper && !upperMonoLines.has(lineNo) ? MICRO_FLOOR_PX : FLOOR_PX;
    for (const m of line.matchAll(/\bfont(?:-size)?\s*:\s*([^;{}]+)/g)) {
      for (const u of m[1].matchAll(/([\d.]+)(px|rem|em|pt)\b/g)) {
        const px = toPx(u[1], u[2]);
        if (px < floor) {
          findings.push({
            gate: 'type',
            severity: 'error',
            file,
            line: lineNo,
            rule: 'font-size-floor',
            message: `${u[1]}${u[2]} below ${floor}px floor`,
            fixHint: `Raise font-size to at least ${floor}px (or use a --fs-* token from tokens.css).`,
          });
        }
      }
    }
    /* Tailwind arbitrary font sizes (e.g. text-[Npx], text-[Nrem]). */
    for (const m of line.matchAll(/(?<![\w-])text-\[\s*([\d.]+)(px|rem|em|pt)\s*\]/g)) {
      const px = toPx(m[1], m[2]);
      if (px < FLOOR_PX) {
        findings.push({
          gate: 'type',
          severity: 'error',
          file,
          line: lineNo,
          rule: 'tailwind-font-size-floor',
          message: `${m[0]} (${m[1]}${m[2]}) below ${FLOOR_PX}px floor`,
          fixHint: `Replace ${m[0]} with a readable --fs-* token at or above ${FLOOR_PX}px.`,
        });
      }
    }
    /* Law 4: uppercase monospace in CSS rules or Tailwind class strings. */
    if (lineHasUpper && lineHasMono) {
      const blockId = blocks.find((b) => lineNo >= b.startLine && lineNo <= b.endLine)?.startLine ?? lineNo;
      if (!flaggedUpperBlock.has(blockId)) {
        flaggedUpperBlock.add(blockId);
        findings.push({
          gate: 'type',
          severity: 'error',
          file,
          line: lineNo,
          rule: 'uppercase-mono',
          message: 'uppercase monospace violates Law 4',
          fixHint: 'Mono is for machines only and never uppercase; use sentence-case var(--font-sans) for headings and footnotes.',
        });
      }
    }
    for (const cm of line.matchAll(/\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*`([^`]*)`\s*\})/g)) {
      const cls = cm[1] ?? cm[2] ?? cm[3] ?? '';
      if (/\bfont-mono\b/.test(cls) && /\buppercase\b/.test(cls)) {
        findings.push({
          gate: 'type',
          severity: 'error',
          file,
          line: lineNo,
          rule: 'uppercase-mono',
          message: 'uppercase font-mono class violates Law 4',
          fixHint: 'Remove uppercase from font-mono or switch to sentence-case body type.',
        });
      }
    }
  });
  return findings;
}

function parseArgs(argv) {
  const tokens = [];
  const allow = [];
  const exclude = [];
  const paths = [];
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--') { paths.push(...argv.slice(i + 1)); break; }
    if (argv[i] === '--tokens') tokens.push(argv[++i]);
    else if (argv[i] === '--allow') allow.push(argv[++i]);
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
    if (vals.includes(undefined)) { console.error(`verseva-type-gate: ${flag} needs a value`); process.exit(2); }
  }
  for (const p of [...tokens, ...paths]) {
    if (!fs.existsSync(p)) { console.error(`verseva-type-gate: no such file: ${p}`); process.exit(2); }
  }
  if (paths.length === 0) {
    console.error('usage: verseva-type-gate [--tokens <tokens.css>] [--allow <substr>] [--exclude <dir>] [--json] <paths...>');
    process.exit(2);
  }
  const tokenFiles = new Set(tokens.map((t) => path.resolve(t)));

  const findings = [];
  for (const root of paths) {
    for (const file of walk(root, { exts: SCAN_EXT, exclude })) {
      const abs = path.resolve(file);
      if (tokenFiles.has(abs)) continue;
      if (allow.some((a) => abs.includes(a))) continue;
      findings.push(...scanTypeText(fs.readFileSync(file, 'utf8'), file));
    }
  }

  const summary = findings.length
    ? `${findings.length} type violation${findings.length === 1 ? '' : 's'}`
    : 'clean (trio faces, sizes on floor)';

  if (json) {
    process.stdout.write(`${JSON.stringify({
      ok: findings.length === 0,
      gate: 'type',
      advisory: false,
      summary,
      findings,
    }, null, 2)}\n`);
    process.exit(findings.length ? 1 : 0);
  }

  if (findings.length) {
    console.error(`verseva-type-gate: ${summary}\n`);
    for (const v of findings) console.error(`  ${v.file}:${v.line}  ${v.message}`);
    console.error('\nTYPE LAW: faces come from the trio tokens; nothing renders below the contract floor. Mark a ratified exception with "type-ok".');
    process.exit(1);
  }
  console.log(`verseva-type-gate: ${summary}`);
}
