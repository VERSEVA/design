#!/usr/bin/env node
/**
 * verseva-a11y-craft-gate: advisory static accessibility and craft gate.
 * Flags:
 *  - outline: none / outline: 0 without a paired :focus-visible replacement
 *  - undefined var(--*) references (without a fallback) against tokens.css + local declarations
 *  - <div onClick> / <span onClick> without keyboard role / handler
 *  - custom animations or backdrop-filter lacking prefers-reduced-motion / prefers-reduced-transparency
 *  - em dashes (\u2014)
 *  - retired .stop accent full stop class (Law 3 amendment 2026-09-12)
 *  - generic confirmation prompts violating the Confirmation Modal standing rule
 *
 * Usage:
 *   verseva-a11y-craft-gate [--tokens <tokens.css>]... [--allow <substr>]...
 *                           [--exclude <dir>]... [--strict] [--json] [--] <paths...>
 *
 * Waiver: "craft-ok: <reason>" on the same line or the line immediately above.
 * Advisory by default (exit 0); --strict exits 1 on findings; exit 2 on usage/config error.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk } from './gate-walk.mjs';

const NAME = 'verseva-a11y-craft-gate';
const pkgRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_EXT = new Set(['.css', '.scss', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.html']);
const STYLE_EXT = new Set(['.css', '.scss']);
const MARKUP_EXT = new Set(['.html', '.jsx', '.tsx']);
const WAIVER_RE = /craft-ok:[ \t]*[^\s>*/-]/;
const LAZY_CONFIRM_RE = /\bare\s+you\s+sure\b\??/i;
const EM_DASH = '\u2014';

function blankComments(text, isCss) {
  let out = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  if (!isCss) {
    out = out.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
    out = out.replace(/(^|[^:\\])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length));
  }
  return out;
}

export function collectDefinedTokens(tokenPaths = [path.join(pkgRoot, 'tokens.css')]) {
  const names = new Set();
  for (const p of tokenPaths) {
    if (!fs.existsSync(p)) continue;
    const text = fs.readFileSync(p, 'utf8');
    for (const m of text.matchAll(/--([\w-]+)\s*:/g)) names.add(m[1]);
  }
  return names;
}

function collectLocalTokens(text) {
  const names = new Set();
  for (const m of text.matchAll(/--([\w-]+)\s*:/g)) names.add(m[1]);
  return names;
}

function lineIndexTable(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  };
}

function isWaived(rawLines, lineNo) {
  const cur = rawLines[lineNo - 1] ?? '';
  if (WAIVER_RE.test(cur)) return true;
  const prev = rawLines[lineNo - 2] ?? '';
  return WAIVER_RE.test(prev);
}

/** Extract CSS chunks (full stylesheet or <style> contents in HTML) with byte offsets. */
function styleChunks(text, ext) {
  if (STYLE_EXT.has(ext)) return [{ css: text, offset: 0 }];
  if (ext !== '.html') return [];
  const chunks = [];
  for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const bodyStart = m.index + m[0].indexOf('>') + 1;
    chunks.push({ css: m[1], offset: bodyStart });
  }
  return chunks;
}

function selectorRoots(sel) {
  return [...sel.matchAll(/\.([a-zA-Z_-][\w-]*)/g)].map((m) => m[1]);
}

function resolveNestedSelector(parentSel, rawSel) {
  if (!parentSel) return rawSel;
  if (rawSel.includes('&')) {
    return parentSel
      .split(',')
      .map((p) => rawSel.replace(/&/g, p.trim()))
      .join(', ');
  }
  return `${parentSel} ${rawSel}`;
}

function scanCssChunk(css, baseOffset, file, lineOf, rawLines, severity, { skipMediaGuards = false } = {}) {
  const findings = [];
  const clean = blankComments(css, true);
  /* Gather all style rules (including inside @media/@layer/@supports and CSS nesting)
     so nested outline: none and paired :focus-visible rules are accurately tracked. */
  const focusVisibleClasses = new Set();
  const rules = [];
  let stmtStart = 0;
  let quote = null;
  const stack = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === ';') {
      stmtStart = i + 1;
    } else if (ch === '{') {
      const parent = stack[stack.length - 1];
      if (parent && stmtStart > parent.bodyCursor) {
        parent.ownParts.push({ text: clean.slice(parent.bodyCursor, stmtStart), offset: parent.bodyCursor });
      }
      const rawSlice = clean.slice(stmtStart, i);
      const leadWs = rawSlice.match(/^\s*/)[0].length;
      const rawSel = rawSlice.trim();
      const selOffset = stmtStart + leadWs;
      const isAtRule = rawSel.startsWith('@');
      const parentEnclosing = parent ? parent.enclosingSelector : null;
      const effectiveSel = isAtRule ? rawSel : resolveNestedSelector(parentEnclosing, rawSel);
      const enclosingSelector = isAtRule ? parentEnclosing : effectiveSel;
      stack.push({
        rawSel,
        effectiveSel,
        enclosingSelector,
        selOffset,
        isAtRule,
        bodyCursor: i + 1,
        ownParts: [],
      });
      stmtStart = i + 1;
    } else if (ch === '}' && stack.length) {
      const top = stack.pop();
      if (i > top.bodyCursor) {
        top.ownParts.push({ text: clean.slice(top.bodyCursor, i), offset: top.bodyCursor });
      }
      const parent = stack[stack.length - 1];
      if (parent) parent.bodyCursor = i + 1;
      stmtStart = i + 1;

      const ruleSel = top.isAtRule ? top.enclosingSelector : top.effectiveSel;
      if (!ruleSel) continue;
      const hasOwn = top.ownParts.some((p) => p.text.trim().length > 0);
      if (!hasOwn && top.isAtRule) continue;
      const rule = {
        sel: ruleSel,
        rawSel: top.isAtRule ? '' : top.rawSel,
        selOffset: top.selOffset,
        ownParts: top.ownParts,
      };
      rules.push(rule);
      if (
        rule.sel.includes(':focus-visible')
        && rule.ownParts.some((p) => /(?:outline\s*:\s*(?!none\b|0\b)|box-shadow\s*:\s*(?!none\b))/i.test(p.text))
      ) {
        for (const c of selectorRoots(rule.sel)) focusVisibleClasses.add(c);
      }
    }
  }

  for (const r of rules) {
    /* 1. outline: none / outline: 0 without :focus-visible replacement. */
    const hasInlineReplacement = r.ownParts.some((p) => /box-shadow\s*:\s*(?!none\b)/i.test(p.text));
    const roots = selectorRoots(r.sel);
    for (const part of r.ownParts) {
      for (const m of part.text.matchAll(/\boutline\s*:\s*(none|0)\b/gi)) {
        const line = lineOf(baseOffset + part.offset + m.index);
        if (isWaived(rawLines, line)) continue;
        if (/:focus:not\(:focus-visible\)/i.test(r.sel)) continue;
        if (hasInlineReplacement && r.sel.includes(':focus-visible')) continue;
        if (roots.length > 0 && roots.some((c) => focusVisibleClasses.has(c)) && !r.sel.includes(':focus-visible')) continue;
        findings.push({
          gate: 'a11y-craft',
          severity,
          file,
          line,
          rule: 'outline-none',
          message: `outline: ${m[1]} removes focus indicator without a paired :focus-visible replacement`,
          fixHint: 'Pair with a visible :focus-visible rule (outline: 2px solid var(--focus); outline-offset: 2px;), or add /* craft-ok: <reason> */.',
        });
      }
    }
    /* 6. retired .stop selector. */
    if (r.rawSel && /\.stop(?![\w-])/.test(r.rawSel)) {
      const line = lineOf(baseOffset + r.selOffset);
      if (!isWaived(rawLines, line)) {
        findings.push({
          gate: 'a11y-craft',
          severity,
          file,
          line,
          rule: 'retired-stop',
          message: 'retired .stop accent full stop selector (Law 3 amendment 2026-09-12)',
          fixHint: 'Remove the retired .stop device; use plain terminal punctuation or structure.',
        });
      }
    }
  }

  /* 4. Missing prefers-reduced-motion / prefers-reduced-transparency guards on custom CSS. */
  if (!skipMediaGuards) {
    const hasMotionGuard = /prefers-reduced-motion/i.test(clean);
    if (!hasMotionGuard) {
      const anim = clean.match(/@keyframes\s+[\w-]+|\banimation(?:-name)?\s*:\s*(?!none\b|initial\b|inherit\b)/i);
      if (anim) {
        const line = lineOf(baseOffset + anim.index);
        if (!isWaived(rawLines, line)) {
          findings.push({
            gate: 'a11y-craft',
            severity,
            file,
            line,
            rule: 'missing-motion-guard',
            message: 'custom animation declared without a @media (prefers-reduced-motion: reduce) guard',
            fixHint: 'Add @media (prefers-reduced-motion: reduce) to disable motion or crossfade with --dur-fade.',
          });
        }
      }
    }
    const hasTransparencyGuard = /prefers-reduced-transparency/i.test(clean);
    if (!hasTransparencyGuard) {
      const blur = clean.match(/\bbackdrop-filter\s*:\s*(?!none\b|initial\b|inherit\b)/i);
      if (blur) {
        const line = lineOf(baseOffset + blur.index);
        if (!isWaived(rawLines, line)) {
          findings.push({
            gate: 'a11y-craft',
            severity,
            file,
            line,
            rule: 'missing-transparency-guard',
            message: 'backdrop-filter declared without a @media (prefers-reduced-transparency: reduce) guard',
            fixHint: 'Add @media (prefers-reduced-transparency: reduce) { backdrop-filter: none; } or rely on --glass-blur from tokens.css.',
          });
        }
      }
    }
  }
  return findings;
}

export function scanA11yCraftText(text, file, {
  definedTokens = collectDefinedTokens(),
  extraDefinedTokens = null,
  strict = false,
  skipMediaGuards = false,
} = {}) {
  const findings = [];
  const severity = strict ? 'error' : 'warning';
  const ext = path.extname(file).toLowerCase();
  const rawLines = text.split(/\r?\n/);
  const lineOf = lineIndexTable(text);
  const localTokens = collectLocalTokens(text);
  const allDefined = new Set(definedTokens);
  for (const t of localTokens) allDefined.add(t);
  if (extraDefinedTokens) for (const t of extraDefinedTokens) allDefined.add(t);

  /* 1, 4, 6 (CSS): outline:none, motion/transparency guards, retired .stop selector */
  for (const chunk of styleChunks(text, ext)) {
    findings.push(...scanCssChunk(chunk.css, chunk.offset, file, lineOf, rawLines, severity, { skipMediaGuards }));
  }

  const clean = blankComments(text, STYLE_EXT.has(ext));

  /* 2. Undefined var(--*) without a fallback */
  if (STYLE_EXT.has(ext) || MARKUP_EXT.has(ext)) {
    for (const m of clean.matchAll(/var\(\s*--([\w-]+)\s*\)/g)) {
      const tok = m[1];
      if (allDefined.has(tok)) continue;
      const line = lineOf(m.index);
      if (isWaived(rawLines, line)) continue;
      findings.push({
        gate: 'a11y-craft',
        severity,
        file,
        line,
        rule: 'undefined-token',
        message: `undefined CSS token var(--${tok}) with no fallback`,
        fixHint: `Replace var(--${tok}) with a token from tokens.css, declare --${tok}, or supply a fallback value.`,
      });
    }
  }

  /* 3 & 6 (markup): non-semantic clickable <div>/<span> and retired class="... stop ..." */
  if (MARKUP_EXT.has(ext)) {
    for (const m of clean.matchAll(/<(div|span)\b([^>]*)>/gi)) {
      const tag = m[1].toLowerCase();
      const attrs = m[2];
      if (/\bonClick\s*=|\bonclick\s*=/i.test(attrs) && !/\brole\s*=/i.test(attrs)) {
        const line = lineOf(m.index);
        if (!isWaived(rawLines, line)) {
          findings.push({
            gate: 'a11y-craft',
            severity,
            file,
            line,
            rule: 'non-semantic-click',
            message: `<${tag} onClick> without semantic role or keyboard support`,
            fixHint: `Use <button type="button" className="btn ..."> instead of clickable <${tag}>, or add role="button", tabIndex={0}, and onKeyDown.`,
          });
        }
      }
    }
    for (const m of clean.matchAll(/\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*`([^`]*)`\s*\})/g)) {
      const cls = (m[1] ?? m[2] ?? m[3] ?? '').split(/\s+/);
      if (cls.includes('stop')) {
        const line = lineOf(m.index);
        if (!isWaived(rawLines, line)) {
          findings.push({
            gate: 'a11y-craft',
            severity,
            file,
            line,
            rule: 'retired-stop',
            message: 'retired .stop accent full stop class (Law 3 amendment 2026-09-12)',
            fixHint: 'Remove the retired .stop class from headings and copy.',
          });
        }
      }
    }
  }

  /* 5. Em dashes (\u2014) and 7. generic confirmation copy */
  const cleanLines = clean.split(/\r?\n/);
  rawLines.forEach((line, i) => {
    const lineNo = i + 1;
    if (isWaived(rawLines, lineNo)) return;
    if (line.includes(EM_DASH)) {
      findings.push({
        gate: 'a11y-craft',
        severity,
        file,
        line: lineNo,
        rule: 'em-dash',
        message: 'em dash character found',
        fixHint: 'Replace the em dash with a colon, comma, parentheses, or period.',
      });
    }
    if (LAZY_CONFIRM_RE.test(cleanLines[i] ?? '')) {
      findings.push({
        gate: 'a11y-craft',
        severity,
        file,
        line: lineNo,
        rule: 'lazy-confirm',
        message: 'generic confirmation copy violates Confirmation Modal standing rule',
        fixHint: 'Use a verb + object title naming the action and target (e.g. "Delete project?"), never a generic confirmation prompt.',
      });
    }
  });

  findings.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
  return findings;
}

function parseArgs(argv) {
  const tokens = [];
  const allow = [];
  const exclude = [];
  const paths = [];
  let strict = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--') { paths.push(...argv.slice(i + 1)); break; }
    if (argv[i] === '--tokens') tokens.push(argv[++i]);
    else if (argv[i] === '--allow') allow.push(argv[++i]);
    else if (argv[i] === '--exclude') exclude.push(argv[++i]);
    else if (argv[i] === '--strict') strict = true;
    else if (argv[i] === '--json') json = true;
    else if (argv[i].startsWith('-')) { console.error(`${NAME}: unknown option: ${argv[i]}`); process.exit(2); }
    else paths.push(argv[i]);
  }
  return { tokens, allow, exclude, paths, strict, json };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { tokens, allow, exclude, paths, strict, json } = parseArgs(process.argv.slice(2));
  for (const [flag, vals] of [['--tokens', tokens], ['--allow', allow], ['--exclude', exclude]]) {
    if (vals.includes(undefined)) { console.error(`${NAME}: ${flag} needs a value`); process.exit(2); }
  }
  if (paths.length === 0) {
    console.error(`usage: ${NAME} [--tokens <tokens.css>] [--allow <substr>] [--exclude <dir>] [--strict] [--json] [--] <paths...>`);
    process.exit(2);
  }
  for (const p of [...tokens, ...paths]) {
    if (!fs.existsSync(p)) { console.error(`${NAME}: no such file: ${p}`); process.exit(2); }
  }

  const tokenList = tokens.length ? tokens : [path.join(pkgRoot, 'tokens.css')];
  const definedTokens = collectDefinedTokens(tokenList);
  const tokenFiles = new Set(tokenList.map((t) => path.resolve(t)));
  const pkgComponents = path.resolve(pkgRoot, 'components.css');

  /* Two-pass scan: collect project-wide custom property declarations first so cross-file var(--foo) works. */
  const scannedFiles = [];
  const seen = new Set();
  const projectTokens = new Set();
  for (const root of paths) {
    for (const file of walk(root, { exts: SCAN_EXT, exclude, sort: true })) {
      const abs = path.resolve(file);
      if (seen.has(abs)) continue;
      seen.add(abs);
      if (tokenFiles.has(abs)) continue;
      if (allow.some((a) => abs.includes(a))) continue;
      const text = fs.readFileSync(file, 'utf8');
      for (const t of collectLocalTokens(text)) projectTokens.add(t);
      scannedFiles.push({ file, abs, text });
    }
  }

  const findings = [];
  for (const { file, abs, text } of scannedFiles) {
    const skipMediaGuards = abs === pkgComponents || path.basename(abs) === 'components.css';
    findings.push(...scanA11yCraftText(text, file, {
      definedTokens,
      extraDefinedTokens: projectTokens,
      strict,
      skipMediaGuards,
    }));
  }

  const advisory = strict ? '' : ' (advisory)';
  const summary = findings.length
    ? `${findings.length} craft/a11y finding${findings.length === 1 ? '' : 's'}${advisory}`
    : `clean (${scannedFiles.length} file${scannedFiles.length === 1 ? '' : 's'} checked)`;

  if (json) {
    process.stdout.write(`${JSON.stringify({
      ok: findings.length === 0,
      gate: 'a11y-craft',
      advisory: !strict,
      summary,
      filesScanned: scannedFiles.length,
      findings,
    }, null, 2)}\n`);
    process.exit(strict && findings.length ? 1 : 0);
  }

  const log = strict && findings.length ? console.error : console.log;
  if (findings.length) {
    log(`${NAME}: ${summary}\n`);
    for (const f of findings) log(`  ${f.file}:${f.line}  [${f.rule}] ${f.message}`);
    log('\nFix each item or waive a ratified exception with "craft-ok: <reason>".');
  } else {
    log(`${NAME}: ${summary}`);
  }
  process.exit(strict && findings.length ? 1 : 0);
}
