#!/usr/bin/env node
/**
 * verseva-hex-gate: fails the build on any hardcoded color literal (hex, rgb,
 * rgba, hsl, hsla, oklch) not drawn from tokens. "No hand-picked hexes" as
 * pipeline, not doctrine (VERSEVA Design, ratified 2026-08-22).
 *
 * Usage:
 *   verseva-hex-gate --tokens <tokens.css> [--tokens <theme.css>]...
 *                    [--allow <path-substring>]... [--exclude <dir>]... [--json] <file-or-dir>...
 *
 * Rules:
 * - The allowed set is every hex literal and functional color literal found in
 *   the --tokens files, normalized (lowercase, #rgb/#rgba expanded to
 *   #rrggbb/#rrggbbaa; functional colors normalized to rounded RGBA channels).
 * - Scans .css .scss .ts .tsx .js .jsx .mjs .cjs .html under the given
 *   paths; node_modules, .git, .next, dist, build, out are skipped.
 * - A line containing "hex-ok" is exempt (use for ratified third-party
 *   values, with a reason in the adjacent comment).
 * - All-digit 3/4-char matches (#123) are ignored: issue-ref guard.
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
import { parseColor } from './token-resolver.mjs';

const SCAN_EXT = new Set(['.css', '.scss', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.html']);
const HEX_RE = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g;
const COLOR_FN_RE = /\b(?:rgba?|hsla?|oklch)\(\s*(?:\d|\.\d)[^)]*\)/gi;

function normalizeHex(hex) {
  const h = hex.toLowerCase();
  if (h.length === 3 || h.length === 4) return [...h].map((c) => c + c).join('');
  return h;
}

function fnColorKey(raw) {
  const c = parseColor(raw);
  if (!c) return null;
  return `${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${Number(c.a.toFixed(4))}`;
}

function hexesIn(text) {
  const found = [];
  for (const m of text.matchAll(HEX_RE)) {
    const raw = m[1];
    if (raw.length <= 4 && /^[0-9]+$/.test(raw)) continue; // issue-ref guard
    found.push({ raw: m[0], norm: normalizeHex(raw) });
  }
  return found;
}

function fnColorsIn(text) {
  const found = [];
  for (const m of text.matchAll(COLOR_FN_RE)) {
    const raw = m[0];
    const key = fnColorKey(raw);
    if (key) found.push({ raw, key });
  }
  return found;
}

export function loadAllowedColors(tokenPaths) {
  const hexes = new Set();
  const fnColors = new Set();
  for (const t of tokenPaths) {
    const text = fs.readFileSync(t, 'utf8');
    for (const { norm } of hexesIn(text)) hexes.add(norm);
    for (const { key } of fnColorsIn(text)) fnColors.add(key);
  }
  return { hexes, fnColors };
}

export function scanHexText(text, file, allowed) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.includes('hex-ok')) return;
    for (const { raw, norm } of hexesIn(line)) {
      if (!allowed.hexes.has(norm)) {
        findings.push({
          gate: 'hex',
          severity: 'error',
          file,
          line: i + 1,
          rule: 'off-token-hex',
          raw,
          message: `Off-token hex literal ${raw}`,
          fixHint: `Replace ${raw} with a semantic token from tokens.css (or add hex-ok with a reason if ratified).`,
        });
      }
    }
    for (const { raw, key } of fnColorsIn(line)) {
      if (!allowed.fnColors.has(key)) {
        findings.push({
          gate: 'hex',
          severity: 'error',
          file,
          line: i + 1,
          rule: 'off-token-color-fn',
          raw,
          message: `Off-token color literal ${raw}`,
          fixHint: `Replace ${raw} with a semantic token or color-mix() from tokens.css (or add hex-ok with a reason if ratified).`,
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
    if (vals.includes(undefined)) { console.error(`verseva-hex-gate: ${flag} needs a value`); process.exit(2); }
  }
  for (const p of [...tokens, ...paths]) {
    if (!fs.existsSync(p)) { console.error(`verseva-hex-gate: no such file: ${p}`); process.exit(2); }
  }
  if (tokens.length === 0 || paths.length === 0) {
    console.error('usage: verseva-hex-gate --tokens <tokens.css> [--tokens ...] [--allow <substr>] [--exclude <dir>] [--json] <paths...>');
    process.exit(2);
  }

  const allowed = loadAllowedColors(tokens);
  const tokenFiles = new Set(tokens.map((t) => path.resolve(t)));

  const findings = [];
  for (const root of paths) {
    for (const file of walk(root, { exts: SCAN_EXT, exclude })) {
      const abs = path.resolve(file);
      if (tokenFiles.has(abs)) continue;
      if (allow.some((a) => abs.includes(a))) continue;
      findings.push(...scanHexText(fs.readFileSync(file, 'utf8'), file, allowed));
    }
  }

  const summary = findings.length
    ? `${findings.length} off-token color${findings.length === 1 ? '' : 's'}`
    : `clean (${allowed.hexes.size} token hexes authorized)`;

  if (json) {
    process.stdout.write(`${JSON.stringify({
      ok: findings.length === 0,
      gate: 'hex',
      advisory: false,
      summary,
      findings: findings.map(({ raw: _raw, ...rest }) => rest),
    }, null, 2)}\n`);
    process.exit(findings.length ? 1 : 0);
  }

  if (findings.length) {
    console.error(`verseva-hex-gate: ${findings.length} off-token hex${findings.length === 1 ? '' : 'es'}\n`);
    for (const v of findings) console.error(`  ${v.file}:${v.line}  ${v.raw}`);
    console.error('\nDraw the value from tokens.css / the brand theme, or mark a ratified exception with "hex-ok".');
    process.exit(1);
  }
  console.log(`verseva-hex-gate: ${summary}`);
}
