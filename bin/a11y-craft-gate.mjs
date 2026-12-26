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
 *  - action-footer-order: primary/destructive preceding Cancel/Close/Keep in .ft/.drawer-ft/.popover-ft/.form-ft, or overlay Cancel using .btn-ghost beside a primary/destructive CTA
 *  - achromatic-neutrality: non-accent neutral surface/glass/shadow tokens with RGB channel spread > 6 (Law 1 & Law 2)
 *  - hover-blur-jank: backdrop-filter blur() inside :hover/:focus/:focus-within/:active rules (Law 8 60fps lock)
 *  - table-align-mismatch: <td> explicit alignment (.num or data-align) differs from its column <th>
 *  - table-blanket-center: table/tbody centers all cells or every column including column 0 is centered
 *  - table-stacked-ungrouped: 2+ tables in one file share the same >=3-column header signature without data-layout="fixed" or <colgroup>
 *  - table-unwrapped: .table without a wrapping .table-wrap/.table-frame/.tscroll/.doc-scroll/.pin/.bounded ancestor
 *  - table-row-word-buttons: repeating word buttons inside .table-actions or <TableActions> instead of icon-only buttons in .btn-group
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
import { parseColor } from './token-resolver.mjs';

const NAME = 'verseva-a11y-craft-gate';
const pkgRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_EXT = new Set(['.css', '.scss', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.html']);
const STYLE_EXT = new Set(['.css', '.scss']);
const MARKUP_EXT = new Set(['.html', '.jsx', '.tsx']);
const WAIVER_RE = /craft-ok:[ \t]*[^\s>*/-]/;
const LAZY_CONFIRM_RE = /\bare\s+you\s+sure\b\??/i;
const EM_DASH = '\u2014';
const FOOTER_CLASS_RE = /^(?:ft|drawer-ft|popover-ft|form-ft)$/;
const OVERLAY_CLASS_RE = /^(?:modal|sheet|drawer)$/;
const CANCEL_LABEL_RE = /^(?:cancel|close|keep\b|dismiss|back$|not\s+now|never\s*mind|stay\b|go\s+back)/i;
const ACHROMATIC_DELTA_MAX = 6;
const NEUTRAL_TOKEN_RE = /^(?:bg|surface(?:-sunken|-2|-3|-body|-reading)?|scrim|hairline(?:-[\w-]+)?|text-[123]|disabled-(?:bg|ink|border)|btn-(?:inset|shadow)|glass(?:-[\w-]+)?|z0(?:-[\w-]+)?|nav-(?:frame|main|pill-inset)|e-[123])$/;
const BRAND_PRESET_SELECTOR_RE = /\[data-brand=(["']?)(?:cobalt|forest|violet|slate)\1\]/i;
const INTERACTIVE_BLUR_STATE_RE = /:(?:hover|focus(?:-within)?|active)(?![\w-])/i;
const LITERAL_COLOR_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?|oklch)\(\s*(?:\d|\.\d)[^)]*\)/gi;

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

function splitDeclsWithOffsets(text) {
  const out = [];
  let start = 0;
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    else if (ch === ';' && depth === 0) {
      out.push({ text: text.slice(start, i), offset: start });
      start = i + 1;
    }
  }
  if (start < text.length) out.push({ text: text.slice(start), offset: start });
  return out;
}

function blankUrls(text) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    if ((text[i] === 'u' || text[i] === 'U') && /^url\(/i.test(text.slice(i, i + 4)) && !/[\w-]/.test(text[i - 1] ?? '')) {
      let j = i + 4;
      let quote = null;
      for (; j < text.length; j++) {
        const ch = text[j];
        if (quote) {
          if (ch === '\\') { j++; continue; }
          if (ch === quote) quote = null;
          continue;
        }
        if (ch === '"' || ch === "'") { quote = ch; continue; }
        if (ch === ')') break;
      }
      const end = Math.min(text.length, j + 1);
      out += text.slice(i, end).replace(/[^\n]/g, ' ');
      i = end;
      continue;
    }
    out += text[i++];
  }
  return out;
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

    /* 9. achromatic-neutrality: non-accent neutral tokens must stay within RGB channel spread <= 6. */
    if (!BRAND_PRESET_SELECTOR_RE.test(r.sel)) {
      for (const part of r.ownParts) {
        for (const decl of splitDeclsWithOffsets(part.text)) {
          const dm = decl.text.match(/^(\s*--([\w-]+)\s*:)([\s\S]*)$/);
          if (!dm) continue;
          const tokenName = dm[2];
          if (!NEUTRAL_TOKEN_RE.test(tokenName)) continue;
          const valOffset = decl.offset + dm[1].length;
          const scanVal = blankUrls(dm[3]);
          for (const cm of scanVal.matchAll(LITERAL_COLOR_RE)) {
            const c = parseColor(cm[0]);
            if (!c || c.a === 0) continue;
            const rCh = Math.round(c.r);
            const gCh = Math.round(c.g);
            const bCh = Math.round(c.b);
            const delta = Math.max(rCh, gCh, bCh) - Math.min(rCh, gCh, bCh);
            if (delta <= ACHROMATIC_DELTA_MAX) continue;
            const line = lineOf(baseOffset + part.offset + valOffset + cm.index);
            if (isWaived(rawLines, line)) continue;
            findings.push({
              gate: 'a11y-craft',
              severity,
              file,
              line,
              rule: 'achromatic-neutrality',
              message: `neutral token --${tokenName} uses tinted color ${cm[0]} (RGB channel delta ${delta} > ${ACHROMATIC_DELTA_MAX})`,
              fixHint: `Keep neutral surface, text, hairline, glass, and shadow tokens strictly achromatic (max(R,G,B) - min(R,G,B) <= ${ACHROMATIC_DELTA_MAX}), or add /* craft-ok: <reason> */.`,
            });
          }
        }
      }
    }

    /* 10. hover-blur-jank: forbid backdrop-filter blur() in interactive pseudo-state rules. */
    const stateMatch = r.sel.match(INTERACTIVE_BLUR_STATE_RE);
    if (stateMatch) {
      const flaggedLines = new Set();
      for (const part of r.ownParts) {
        for (const bm of part.text.matchAll(/(?:^|[;\s])(?:-webkit-)?backdrop-filter\s*:\s*([^;{}]+)/gi)) {
          const val = bm[1].trim();
          if (!/(?:\bblur\s*\(|var\(\s*--glass-[\w-]*blur\b)/i.test(val)) continue;
          const propRel = bm[0].search(/(?:-webkit-)?backdrop-filter/i);
          const line = lineOf(baseOffset + part.offset + bm.index + Math.max(0, propRel));
          if (flaggedLines.has(line) || isWaived(rawLines, line)) continue;
          flaggedLines.add(line);
          findings.push({
            gate: 'a11y-craft',
            severity,
            file,
            line,
            rule: 'hover-blur-jank',
            message: `backdrop-filter blur inside ${stateMatch[0]} rule triggers per-frame GPU backdrop re-rasterization`,
            fixHint: 'Keep backdrop-filter blur constant per Z-tier (30px Z2 / 20px Z1 / 12px pill) and animate only transform, opacity, or border-color on interaction, or add /* craft-ok: <reason> */.',
          });
        }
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

function findTagEnd(text, openIndex) {
  let quote = null;
  let braces = 0;
  for (let i = openIndex + 1; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') { braces++; continue; }
    if (ch === '}') { if (braces > 0) braces--; continue; }
    if (ch === '>' && braces === 0) return i;
  }
  return -1;
}

function findMatchingClose(text, tagName, contentStart, maxLen = 6000) {
  const limit = Math.min(text.length, contentStart + maxLen);
  const tagRe = new RegExp(`<(/?)(${tagName})(?=[\\s/>])`, 'gi');
  tagRe.lastIndex = contentStart;
  let depth = 1;
  let m;
  while ((m = tagRe.exec(text)) && m.index < limit) {
    const end = findTagEnd(text, m.index);
    if (end === -1) return -1;
    const isClose = m[1] === '/';
    const selfClosing = !isClose && text[end - 1] === '/';
    if (isClose) {
      depth--;
      if (depth === 0) return m.index;
    } else if (!selfClosing) {
      depth++;
    }
    tagRe.lastIndex = end + 1;
  }
  return -1;
}

function extractClasses(attrs) {
  const classes = new Set();
  for (const m of attrs.matchAll(/\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([\s\S]*?)\})/g)) {
    const raw = m[1] ?? m[2];
    if (raw !== undefined) {
      for (const c of raw.split(/\s+/).filter(Boolean)) classes.add(c);
    } else if (m[3]) {
      for (const lit of m[3].matchAll(/['"`]([^'"`]*)['"`]/g)) {
        for (const c of lit[1].split(/\s+/).filter(Boolean)) classes.add(c);
      }
    }
  }
  return classes;
}

function isInsideOverlay(clean, footerStart) {
  const winStart = Math.max(0, footerStart - 2500);
  const re = /<(div|dialog|section|form|Modal|Sheet|Drawer|ConfirmDialog|EraseDialog)(?=[\s/>])/g;
  re.lastIndex = winStart;
  let m;
  while ((m = re.exec(clean)) && m.index < footerStart) {
    const end = findTagEnd(clean, m.index);
    if (end === -1 || end >= footerStart) continue;
    if (clean[end - 1] === '/') continue;
    const tag = m[1];
    const attrs = clean.slice(m.index + 1 + tag.length, end);
    const isOverlayTag = /^(?:dialog|Modal|Sheet|Drawer|ConfirmDialog|EraseDialog)$/.test(tag);
    const hasOverlayClass = [...extractClasses(attrs)].some((c) => OVERLAY_CLASS_RE.test(c));
    if (!isOverlayTag && !hasOverlayClass) continue;
    const closeIdx = findMatchingClose(clean, tag, end + 1, 8000);
    if (closeIdx === -1 || closeIdx > footerStart) return true;
  }
  return false;
}

function scanActionFooters(clean, file, lineOf, rawLines, severity) {
  const findings = [];
  const containerRe = /<(div|footer|section|form)(?=[\s/>])/gi;
  let m;
  while ((m = containerRe.exec(clean))) {
    const tag = m[1];
    const tagEnd = findTagEnd(clean, m.index);
    if (tagEnd === -1) break;
    if (clean[tagEnd - 1] === '/') continue;
    const attrs = clean.slice(m.index + 1 + tag.length, tagEnd);
    const classes = extractClasses(attrs);
    const isFooter = [...classes].some((c) => FOOTER_CLASS_RE.test(c));
    if (!isFooter || classes.has('ft-cluster')) continue;

    const closeIdx = findMatchingClose(clean, tag, tagEnd + 1);
    if (closeIdx === -1) continue;
    const footerLine = lineOf(m.index);
    const isOverlayFooter = classes.has('drawer-ft') || (classes.has('ft') && isInsideOverlay(clean, m.index));

    /* Track explicit .ft-start / .ft-end slot ranges so 3-button danger+pair footers group accurately. */
    const slots = [];
    const slotRe = /<(div|span)(?=[\s/>])/gi;
    slotRe.lastIndex = tagEnd + 1;
    let sm;
    while ((sm = slotRe.exec(clean)) && sm.index < closeIdx) {
      const sEnd = findTagEnd(clean, sm.index);
      if (sEnd === -1 || sEnd >= closeIdx) break;
      if (clean[sEnd - 1] === '/') continue;
      const sClasses = extractClasses(clean.slice(sm.index + 1 + sm[1].length, sEnd));
      const kind = sClasses.has('ft-start') ? 'start' : sClasses.has('ft-end') ? 'end' : null;
      if (!kind) continue;
      const sClose = findMatchingClose(clean, sm[1], sEnd + 1, closeIdx - sEnd);
      if (sClose !== -1 && sClose <= closeIdx) slots.push({ kind, start: sEnd + 1, end: sClose });
    }

    const buttons = [];
    const btnRe = /<(button|Button|a)(?=[\s/>])/g;
    btnRe.lastIndex = tagEnd + 1;
    let bm;
    while ((bm = btnRe.exec(clean)) && bm.index < closeIdx) {
      const bTag = bm[1];
      const bEnd = findTagEnd(clean, bm.index);
      if (bEnd === -1 || bEnd >= closeIdx) break;
      const bAttrs = clean.slice(bm.index + 1 + bTag.length, bEnd);
      const bClasses = extractClasses(bAttrs);
      const variant = bAttrs.match(/\bvariant\s*=\s*["']([^"']+)["']/)?.[1] ?? '';
      if (bTag === 'a' && !bClasses.has('btn') && ![...bClasses].some((c) => c.startsWith('btn-'))) continue;

      let inner = '';
      if (clean[bEnd - 1] !== '/') {
        const bClose = findMatchingClose(clean, bTag, bEnd + 1, closeIdx - bEnd);
        if (bClose !== -1 && bClose <= closeIdx) inner = clean.slice(bEnd + 1, bClose);
      }
      let stripped = '';
      for (let i = 0, tagDepth = 0, exprDepth = 0; i < inner.length; i++) {
        const ch = inner[i];
        if (ch === '<') { tagDepth++; stripped += ' '; }
        else if (ch === '>' && tagDepth > 0) tagDepth--;
        else if (ch === '{' && tagDepth === 0) { exprDepth++; stripped += ' '; }
        else if (ch === '}' && exprDepth > 0) exprDepth--;
        else if (tagDepth === 0 && exprDepth === 0) stripped += ch;
      }
      const label = (stripped.replace(/\s+/g, ' ').trim()
        || bAttrs.match(/\baria-label\s*=\s*["']([^"']+)["']/)?.[1]?.trim()
        || '');

      const isMain = bClasses.has('btn-primary') || bClasses.has('btn-destructive') || variant === 'primary' || variant === 'destructive';
      const isGhost = bClasses.has('btn-ghost') || variant === 'ghost';
      const isCancel = !isMain && CANCEL_LABEL_RE.test(label);
      const slot = slots.find((s) => bm.index >= s.start && bm.index < s.end)?.kind ?? 'root';
      buttons.push({ offset: bm.index, isMain, isGhost, isCancel, slot });
    }

    /* 8a. Primary/destructive action must not precede a Cancel/Close/Keep button in the same slot group. */
    for (const slotKind of ['root', 'start', 'end']) {
      const group = buttons.filter((b) => b.slot === slotKind);
      const firstMainIdx = group.findIndex((b) => b.isMain);
      if (firstMainIdx !== -1) {
        const trailingCancel = group.slice(firstMainIdx + 1).find((b) => b.isCancel);
        if (trailingCancel) {
          const line = lineOf(group[firstMainIdx].offset);
          if (!isWaived(rawLines, line) && !isWaived(rawLines, footerLine)) {
            findings.push({
              gate: 'a11y-craft',
              severity,
              file,
              line,
              rule: 'action-footer-order',
              message: 'primary or destructive action precedes Cancel/Close/Keep button in action footer DOM order',
              fixHint: 'Place Cancel (.btn-secondary) first and primary/destructive last in DOM order so Split-End footers push Cancel to inline-start and primary to inline-end (or top on mobile).',
            });
          }
        }
      }
    }

    /* 8b. Modal/sheet/drawer Cancel beside a primary/destructive CTA must use .btn-secondary, not .btn-ghost (Law 8). */
    if (isOverlayFooter && buttons.some((b) => b.isMain)) {
      for (const b of buttons) {
        if (b.isCancel && b.isGhost) {
          const line = lineOf(b.offset);
          if (!isWaived(rawLines, line) && !isWaived(rawLines, footerLine)) {
            findings.push({
              gate: 'a11y-craft',
              severity,
              file,
              line,
              rule: 'action-footer-order',
              message: 'overlay Cancel button uses .btn-ghost beside a primary/destructive CTA instead of .btn-secondary',
              fixHint: 'Use .btn.btn-secondary for Cancel in modals, sheets, and drawers (Law 8 equal-size bordered secondary); reserve .btn-ghost for inline micro-actions.',
            });
          }
        }
      }
    }
  }
  return findings;
}

const TABLE_WRAP_CLASS_RE = /^(?:table-wrap|table-frame|tscroll|doc-scroll|pin|bounded|sr-only)$/;
const TABLE_HEADER_ALIGN_MAP = { left: 'left', start: 'left', center: 'center', right: 'right', end: 'right' };

function normalizeTableAlign(attrs, classes) {
  const m = attrs.match(/\bdata-align\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*['"]([^'"]*)['"]\s*\})/i);
  const raw = (m?.[1] ?? m?.[2] ?? m?.[3] ?? '').trim().toLowerCase();
  if (raw && TABLE_HEADER_ALIGN_MAP[raw]) return { align: TABLE_HEADER_ALIGN_MAP[raw], explicit: true };
  if (classes.has('num')) return { align: 'right', explicit: true };
  return { align: 'left', explicit: false };
}

function stripInnerMarkup(html) {
  let out = '';
  for (let i = 0, tagDepth = 0, exprDepth = 0; i < html.length; i++) {
    const ch = html[i];
    if (ch === '<') { tagDepth++; out += ' '; }
    else if (ch === '>' && tagDepth > 0) tagDepth--;
    else if (ch === '{' && tagDepth === 0) { exprDepth++; out += ' '; }
    else if (ch === '}' && exprDepth > 0) exprDepth--;
    else if (tagDepth === 0 && exprDepth === 0) out += ch;
  }
  return out.replace(/\s+/g, ' ').trim().toLowerCase();
}

function hasTableWrapperAncestor(clean, tableStart) {
  const winStart = Math.max(0, tableStart - 3000);
  const re = /<(div|section|article|main|aside|GlassWell|DataTable)(?=[\s/>])/g;
  re.lastIndex = winStart;
  let m;
  while ((m = re.exec(clean)) && m.index < tableStart) {
    const end = findTagEnd(clean, m.index);
    if (end === -1 || end >= tableStart) continue;
    if (clean[end - 1] === '/') continue;
    const tag = m[1];
    if (tag === 'DataTable') return true;
    const attrs = clean.slice(m.index + 1 + tag.length, end);
    const classes = extractClasses(attrs);
    let wrapped = [...classes].some((c) => TABLE_WRAP_CLASS_RE.test(c));
    if (!wrapped) {
      const varRef = attrs.match(/\bclassName\s*=\s*\{([a-zA-Z_$][\w$]*)\}/)?.[1];
      if (varRef) {
        const declRe = new RegExp(`\\b(?:const|let|var)\\s+${varRef}\\s*=([^;\\n]+)`, 'm');
        const decl = clean.match(declRe)?.[1] ?? '';
        if (/\b(?:table-wrap|table-frame|tscroll|doc-scroll|pin|bounded)\b/.test(decl)) wrapped = true;
      }
    }
    if (!wrapped) continue;
    const closeIdx = findMatchingClose(clean, tag, end + 1, 12000);
    if (closeIdx === -1 || closeIdx > tableStart) return true;
  }
  return false;
}

function scanTables(clean, file, lineOf, rawLines, severity) {
  const findings = [];
  const headerSigs = new Map();
  const tableRe = /<table(?=[\s/>])/gi;
  let m;
  while ((m = tableRe.exec(clean))) {
    const tEnd = findTagEnd(clean, m.index);
    if (tEnd === -1) break;
    if (clean[tEnd - 1] === '/') continue;
    const tAttrs = clean.slice(m.index + 6, tEnd);
    const tClasses = extractClasses(tAttrs);
    if (!tClasses.has('table')) continue;
    if (/\brole\s*=\s*["']presentation["']/i.test(tAttrs)) continue;

    const closeIdx = findMatchingClose(clean, 'table', tEnd + 1, 20000);
    if (closeIdx === -1) continue;
    const tableLine = lineOf(m.index);
    const body = clean.slice(tEnd + 1, closeIdx);
    const hasTableWaiver = isWaived(rawLines, tableLine);

    /* 1. table-unwrapped */
    if (!hasTableWaiver && !hasTableWrapperAncestor(clean, m.index)) {
      findings.push({
        gate: 'a11y-craft',
        severity,
        file,
        line: tableLine,
        rule: 'table-unwrapped',
        message: '.table is not wrapped inside .table-wrap, .table-frame, .tscroll, .doc-scroll, .pin, or .bounded',
        fixHint: 'Wrap the table in <div class="table-frame"><div class="table-wrap">...</div></div> (or use <DataTable>), or waive with craft-ok: <reason>.',
      });
    }

    /* Check table-level blanket center */
    const tableCentered = tClasses.has('text-center') || /text-align\s*:\s*center/i.test(tAttrs);
    if (!hasTableWaiver && tableCentered) {
      findings.push({
        gate: 'a11y-craft',
        severity,
        file,
        line: tableLine,
        rule: 'table-blanket-center',
        message: 'table applies blanket center alignment across all columns including lead text',
        fixHint: 'Keep lead text/identity columns left-aligned (data-align="left") and opt in per column with data-align="center" or data-align="right".',
      });
    }

    /* Parse thead first row <th> alignments & signature */
    const thInfos = [];
    const theadMatch = body.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i);
    if (theadMatch) {
      const trMatch = theadMatch[1].match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/i);
      if (trMatch) {
        const thRe = /<th\b([^>]*)>([\s\S]*?)<\/th>/gi;
        let tm;
        while ((tm = thRe.exec(trMatch[1]))) {
          const attrs = tm[1];
          const classes = extractClasses(attrs);
          const { align, explicit } = normalizeTableAlign(attrs, classes);
          thInfos.push({ align, explicit, text: stripInnerMarkup(tm[2]) });
        }
      }
    }

    /* 2. table-blanket-center when >= 3 columns and ALL including col 0 are explicitly centered */
    if (!hasTableWaiver && !tableCentered && thInfos.length >= 3 && thInfos.every((th) => th.explicit && th.align === 'center')) {
      findings.push({
        gate: 'a11y-craft',
        severity,
        file,
        line: tableLine,
        rule: 'table-blanket-center',
        message: 'every column header including column 0 is explicitly centered',
        fixHint: 'Left-align lead text/identity columns (data-align="left") and center only short status/tier badges intentionally.',
      });
    }

    /* 3. table-stacked-ungrouped: 2+ tables in one file sharing same >=3-col header signature without fixed layout or <colgroup> */
    const isFixed = /data-layout\s*=\s*["']fixed["']/i.test(tAttrs);
    const hasColgroup = /<colgroup\b/i.test(body);
    if (!hasTableWaiver && !isFixed && !hasColgroup && thInfos.length >= 3) {
      const sig = thInfos.map((t) => t.text).join('|');
      if (sig.replace(/\|/g, '').length > 0) {
        if (headerSigs.has(sig)) {
          findings.push({
            gate: 'a11y-craft',
            severity,
            file,
            line: tableLine,
            rule: 'table-stacked-ungrouped',
            message: 'multiple tables in one file share the same column headers without data-layout="fixed" or <colgroup>',
            fixHint: 'Combine grouped sections inside ONE <DataTable groups={...}> / <tbody class="table-group"> wrapped in .table-frame, or apply data-layout="fixed" with explicit <colgroup> widths.',
          });
        } else {
          headerSigs.set(sig, tableLine);
        }
      }
    }

    /* 4. table-align-mismatch + tbody-level blanket center */
    const flaggedCols = new Set();
    const tbodyRe = /<tbody\b([^>]*)>([\s\S]*?)<\/tbody>/gi;
    let tb;
    while ((tb = tbodyRe.exec(body))) {
      const tbAttrs = tb[1];
      const tbClasses = extractClasses(tbAttrs);
      const tbOffset = tEnd + 1 + tb.index;
      if (!hasTableWaiver && !tableCentered && (tbClasses.has('text-center') || /text-align\s*:\s*center/i.test(tbAttrs))) {
        const tbLine = lineOf(tbOffset);
        if (!isWaived(rawLines, tbLine)) {
          findings.push({
            gate: 'a11y-craft',
            severity,
            file,
            line: tbLine,
            rule: 'table-blanket-center',
            message: 'tbody applies blanket center alignment across all columns',
            fixHint: 'Set data-align per column on both <th> and <td> instead of centering the whole <tbody>.',
          });
        }
      }

      if (!thInfos.length) continue;
      const trRe = /<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi;
      let tr;
      while ((tr = trRe.exec(tb[2]))) {
        const trClasses = extractClasses(tr[1]);
        if (trClasses.has('table-group-row')) continue;
        if (/\bcolspan\s*=/i.test(tr[2])) continue;
        const cellRe = /<(td|th)\b([^>]*)>/gi;
        let cm;
        let colIdx = 0;
        while ((cm = cellRe.exec(tr[2]))) {
          const cAttrs = cm[2];
          const cClasses = extractClasses(cAttrs);
          const { align, explicit } = normalizeTableAlign(cAttrs, cClasses);
          const th = thInfos[colIdx];
          if (th && explicit && align !== th.align && !flaggedCols.has(colIdx)) {
            const cellLine = lineOf(tbOffset + tb[0].indexOf(tr[0]) + tr[0].indexOf(cm[0]));
            if (!hasTableWaiver && !isWaived(rawLines, cellLine)) {
              flaggedCols.add(colIdx);
              findings.push({
                gate: 'a11y-craft',
                severity,
                file,
                line: cellLine,
                rule: 'table-align-mismatch',
                message: `column ${colIdx + 1} (${th.text || 'column'}) cell alignment (${align}) does not match header (${th.align})`,
                fixHint: `Set data-align="${align}" on both <th> and <td> (or align: '${align}' on DataTableColumn) so header and cells share one edge.`,
              });
            }
          }
          colIdx++;
        }
      }
    }
  }

  /* 5. table-row-word-buttons: trailing row actions inside .table-actions / <TableActions> must be icon buttons */
  const actRe = /<(div|TableActions)\b([^>]*)>/g;
  let am;
  while ((am = actRe.exec(clean))) {
    const aTag = am[1];
    const aEnd = findTagEnd(clean, am.index);
    if (aEnd === -1) break;
    if (clean[aEnd - 1] === '/') continue;
    const aAttrs = am[2];
    if (aTag === 'div' && !extractClasses(aAttrs).has('table-actions')) continue;
    const aClose = findMatchingClose(clean, aTag, aEnd + 1, 4000);
    if (aClose === -1) continue;
    const aLine = lineOf(am.index);
    if (isWaived(rawLines, aLine)) continue;
    const inner = clean.slice(aEnd + 1, aClose);
    const btnRe = /<(button|Button)\b([^>]*)>([\s\S]*?)<\/\1>/g;
    let bm;
    while ((bm = btnRe.exec(inner))) {
      const bAttrs = bm[2];
      const bClasses = extractClasses(bAttrs);
      if (bClasses.has('icon') || bClasses.has('ibtn') || bClasses.has('menu-item')) continue;
      if (/\brole\s*=\s*["']menuitem(?:radio|checkbox)?["']/i.test(bAttrs)) continue;
      const text = stripInnerMarkup(bm[3]);
      if (!text) continue;
      const bLine = lineOf(aEnd + 1 + bm.index);
      if (isWaived(rawLines, bLine)) continue;
      findings.push({
        gate: 'a11y-craft',
        severity,
        file,
        line: bLine,
        rule: 'table-row-word-buttons',
        message: `row action button "${text}" repeats a word label inside .table-actions instead of an icon button`,
        fixHint: 'Use icon-only buttons (.btn.btn-ghost.sm.icon or .ibtn) with aria-label and title inside <TableActions> (.btn-group) instead of repeating word buttons across table rows.',
      });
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
    /* 8. Split-End action footer order & overlay Cancel variant */
    findings.push(...scanActionFooters(clean, file, lineOf, rawLines, severity));
    /* 11. Table alignment, blanket centering, collective wrapping & unified grouping */
    findings.push(...scanTables(clean, file, lineOf, rawLines, severity));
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
