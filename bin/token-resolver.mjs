/**
 * Token resolver: turns tokens.css plus brand theme files into plain values,
 * the way a browser would compute them on <html>, for every theme (the
 * signature and each [data-brand]) in both modes. Shared by the CLI
 * (bin/resolve-tokens.mjs), the Swift emitter and the Node gates.
 * Browser-safe: no node: imports; it takes CSS text.
 *
 * What it emulates:
 * - The cascade. Every block whose selector matches the context
 *   (brand, mode) applies, ordered by specificity and then source order
 *   across the files as given. `:root`, `[data-theme="light"]` and
 *   `[data-brand="x"]` all weigh (0,1,0), so source order decides between
 *   them; `[data-brand="x"][data-theme="light"]` weighs (0,2,0) and wins.
 *   Both attributes are taken to sit on the root element (docs/theming.md).
 *   Dark is the ABSENCE of data-theme; light is data-theme="light". A
 *   [data-theme] selector with any other value (including "dark") throws.
 * - var(), after the cascade (late binding): a token redefined by a later
 *   layer moves every token that references it. Fallbacks apply when the
 *   reference is missing or invalid; a missing reference with no fallback
 *   is UNRESOLVED. A token that references itself, directly or through a
 *   loop (fallback references count), is invalid even when it carries a
 *   fallback, as in CSS: UNRESOLVED itself, and a referrer takes its own
 *   fallback.
 * - color-mix(in srgb, ...) per CSS Color 5: percentage normalisation
 *   (omitted, summing over or under 100, the under-100 alpha multiplier) and
 *   premultiplied-alpha interpolation.
 *
 * Output: { themes: { <signature|slug>: { dark: {...}, light: {...} } },
 * unresolved: [...] }. Each token (keyed without the leading --) is one of
 *   { type: 'color', r, g, b, a }      8-bit channels, alpha 0..1 (4 places)
 *   { type: 'string', value }          var() substituted, otherwise verbatim
 *   { type: 'unresolved', value, reason }
 * Nothing is guessed: a color syntax this file does not implement (lab, lch,
 * oklab, color-mix in another space), a malformed hex and `currentcolor` are
 * 'unresolved', and a selector or at-rule it cannot place in the cascade
 * throws. So does a stylesheet that ends inside a quote, a url(, a comment
 * or a block: malformed input fails loudly, it never resolves partially.
 *
 * KNOWN LIMITATION: only `transparent` and the 16 basic named colors are
 * recognised. Any other CSS named color (rebeccapurple, tomato, ...) and the
 * system colors cannot be told apart from an ordinary keyword (none, normal,
 * a font name) without the full table, which this file does not carry; such
 * a value is emitted as { type: 'string' }, NOT as a color and NOT flagged.
 */

export const SIGNATURE = 'signature';
export const MODES = ['dark', 'light'];

// CSS named colors: `transparent` plus the 16 basic keywords. Any other named
// color stays a string (the full table is not carried; see KNOWN LIMITATION).
const NAMED = {
  transparent: [0, 0, 0, 0],
  black: [0, 0, 0], silver: [192, 192, 192], gray: [128, 128, 128], white: [255, 255, 255],
  maroon: [128, 0, 0], red: [255, 0, 0], purple: [128, 0, 128], fuchsia: [255, 0, 255],
  green: [0, 128, 0], lime: [0, 255, 0], olive: [128, 128, 0], yellow: [255, 255, 0],
  navy: [0, 0, 128], blue: [0, 0, 255], teal: [0, 128, 128], aqua: [0, 255, 255],
};
// Color keywords with no fixed value: never a plain string, always unresolved.
const UNRESOLVABLE_KEYWORDS = new Set(['currentcolor']);
const VAR_REF = /(?<![\w-])var\(\s*--([\w-]+)/gi;
const COLOR_FN = /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/i;
const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)%?$/;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/**
 * Opaque runs are text no scanner may look inside: a quoted string (a
 * backslash escapes the next character) and the body of an unquoted url().
 * Returns the index of the last character of the run starting at `i`, or `i`
 * itself when none starts there. Throws when the run never closes.
 */
function skipOpaque(text, i) {
  const ch = text[i];
  if (ch === '"' || ch === "'") {
    for (let j = i + 1; j < text.length; j++) {
      if (text[j] === '\\') j++;
      else if (text[j] === ch) return j;
    }
    throw new Error('unclosed quote');
  }
  if ((ch === 'u' || ch === 'U') && /^url\($/i.test(text.slice(i, i + 4)) && !/[\w-]/.test(text[i - 1] ?? '')) {
    let j = i + 4;
    while (/\s/.test(text[j] ?? '')) j++;
    if (text[j] === '"' || text[j] === "'") return i; // url("..."): the string rule covers it
    for (; j < text.length; j++) {
      if (text[j] === '\\') j++;
      else if (text[j] === ')') return j;
    }
    throw new Error('unclosed url(');
  }
  return i;
}

/** Splits on `sep` outside parentheses and opaque runs. A whitespace `sep` drops empty parts. */
function splitTop(text, sep) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const end = skipOpaque(text, i);
    if (end !== i) { i = end; continue; }
    const ch = text[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0 && (sep === ' ' ? /\s/.test(ch) : ch === sep)) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return sep === ' ' ? parts.filter(Boolean) : parts;
}

/** Index of the parenthesis closing the one at `open`, or -1. */
function closing(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    // An opaque run (a quoted string, an unquoted url()) carries its own closer: step over all of it.
    const end = skipOpaque(text, i);
    if (end !== i) { i = end; continue; }
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return i;
  }
  return -1;
}

// ---- cascade ---------------------------------------------------------------

/**
 * Rule blocks in source order, comments removed. One pass that knows whether
 * it is inside an opaque run, a comment or a block, so a brace or a comment
 * opener inside a string is text. Throws, naming `label`, when the input ends
 * with a quote, a url(, a comment or a block still open: a malformed
 * stylesheet fails loudly, it never resolves partially.
 */
function collectBlocks(raw, label) {
  const fail = (what) => { throw new Error(`token-resolver: ${label}: ${what}; refusing to resolve a malformed stylesheet`); };
  const blocks = [];
  let css = ''; // the comment-free text so far; selStart and open index into it
  let selStart = 0;
  let open = -1;
  let depth = 0;
  let nested = false;
  for (let i = 0; i < raw.length; i++) {
    let end;
    try { end = skipOpaque(raw, i); } catch (e) { fail(e.message); }
    if (end !== i) { css += raw.slice(i, end + 1); i = end; continue; }
    if (raw.startsWith('/*', i)) {
      const close = raw.indexOf('*/', i + 2);
      if (close === -1) fail('unclosed comment');
      i = close + 1;
      continue;
    }
    const ch = raw[i];
    if (ch === '{') {
      if (depth++ === 0) { open = css.length; nested = false; } else nested = true;
    } else if (ch === '}') {
      if (depth > 0 && --depth === 0) blocks.push({ selector: css.slice(selStart, open).trim(), body: css.slice(open + 1), nested });
      if (depth === 0) selStart = css.length + 1;
    }
    css += ch;
  }
  if (depth > 0) fail('unclosed {');
  return blocks;
}

/** Custom-property declarations of a block body, in order. */
function declarationsOf(body) {
  const decls = [];
  for (const decl of splitTop(body, ';')) {
    const m = decl.match(/^\s*--([\w-]+)\s*:([\s\S]*)$/);
    if (m) decls.push([m[1], m[2].trim()]);
  }
  return decls;
}

/**
 * One selector to the contexts it matches: a list (comma alternatives) of
 * { brand, theme, specificity }, or null when any alternative is not built
 * only from :root, html, [data-theme="light"] and [data-brand="..."]. Throws
 * on any other data-theme value: dark is the absence of the attribute, so a
 * [data-theme="dark"] block would not apply where this resolver calls it dark.
 */
function parseSelector(selector) {
  const alternatives = [];
  for (const alt of splitTop(selector, ',')) {
    const attrs = {};
    let ids = 0;
    let rest = alt.trim().replace(/\[data-(theme|brand)=(["']?)([^"'\]]+)\2\]/g, (_, key, _q, value) => {
      if (key === 'theme' && value !== 'light') {
        throw new Error(`token-resolver: unsupported selector "${selector}": [data-theme="${value}"] is not modelled. Dark means no data-theme attribute (:root) and light means [data-theme="light"]; a block for any other value cannot be placed in either mode`);
      }
      if (key in attrs && attrs[key] !== value) attrs.never = true;
      attrs[key] = value;
      ids++;
      return '';
    });
    rest = rest.replace(/:root/g, () => { ids++; return ''; });
    const type = rest === 'html' ? 1 : 0;
    if (rest !== '' && rest !== 'html') return null;
    if (ids + type === 0) return null;
    alternatives.push({ brand: attrs.brand, theme: attrs.theme, never: attrs.never, specificity: ids * 10 + type });
  }
  return alternatives;
}

/**
 * Runtime non-color modifier selectors allowed in tokens.css (`[data-density="compact"]`,
 * `[data-tactile="subtle"]`, `[data-tactile="expressive"]`,
 * `[data-reduced-transparency="true"]`, `[data-reduced-motion="true"]`, `[data-gaze="off"]`,
 * `:dir(rtl)`, `[dir="rtl"]`, optionally combined with `:root`, `html`,
 * `[data-theme="light"]`, or `[data-brand="..."]`). They validate declarations (no
 * !important, no contrast-gated tokens) without altering the default dark/light cascade.
 */
function isRuntimeModifierSelector(selector) {
  const alts = splitTop(selector, ',');
  if (alts.length === 0) return false;
  for (const alt of alts) {
    let modifiers = 0;
    let rest = alt.trim().replace(/\[data-(theme|brand|density|tactile|reduced-transparency|reduced-motion|gaze)=(["']?)([^"'\]]+)\2\]/g, (_, key, _q, value) => {
      if (key === 'theme' && value !== 'light') {
        throw new Error(`token-resolver: unsupported selector "${selector}": [data-theme="${value}"] is not modelled. Dark means no data-theme attribute (:root) and light means [data-theme="light"]; a block for any other value cannot be placed in either mode`);
      }
      if (key === 'density') {
        if (value !== 'compact') return '[invalid]';
        modifiers++;
      } else if (key === 'tactile') {
        if (value !== 'subtle' && value !== 'expressive') return '[invalid]';
        modifiers++;
      } else if (key === 'reduced-transparency') {
        if (value !== 'true') return '[invalid]';
        modifiers++;
      } else if (key === 'reduced-motion') {
        if (value !== 'true') return '[invalid]';
        modifiers++;
      } else if (key === 'gaze') {
        if (value !== 'off') return '[invalid]';
        modifiers++;
      }
      return '';
    });
    rest = rest.replace(/\[dir=(["']?)rtl\1\]|:dir\(\s*rtl\s*\)/gi, () => {
      modifiers++;
      return '';
    });
    rest = rest.replace(/:root/g, '');
    if (rest === 'html') rest = '';
    if (rest !== '' || modifiers === 0) return false;
  }
  return true;
}

// Assistive and display-capability media features allowed in tokens.css.
// They overlay the default dark/light cascade at runtime without changing
// default resolved token values; prefers-color-scheme stays unsupported
// because light mode is modelled strictly via [data-theme="light"].
const CONDITIONAL_MEDIA_FEATURES = new Set([
  'prefers-reduced-transparency',
  'prefers-reduced-motion',
  'prefers-contrast',
  'forced-colors',
  'color-gamut',
  'dynamic-range',
  'inverted-colors',
]);
const COLOR_CAPABILITY_MEDIA_FEATURES = new Set([
  'prefers-contrast',
  'forced-colors',
  'color-gamut',
  'dynamic-range',
  'inverted-colors',
]);
// Contrast-gated palette tokens may not be silently overridden inside @supports
// or non-color assistive blocks (prefers-reduced-motion / prefers-reduced-transparency).
const CONTRAST_GATED_TOKENS = new Set([
  'bg', 'surface', 'surface-2', 'surface-3', 'surface-sunken',
  'text-1', 'text-2', 'text-3',
  'accent', 'accent-hover', 'accent-active', 'accent-ink', 'focus',
  'success', 'success-bg', 'warn', 'warn-bg',
  'danger', 'danger-bg', 'danger-solid', 'danger-ink',
  'info', 'info-bg', 'data-alt',
]);

/** Validates that `cond` consists strictly of balanced `(...)` clauses joined by `and` (no `not`, `or`, or commas). */
function isPositiveSupportsCondition(cond) {
  let i = 0;
  let clauses = 0;
  while (i < cond.length) {
    while (i < cond.length && /\s/.test(cond[i])) i++;
    if (cond[i] !== '(') return false;
    const close = closing(cond, i);
    if (close === -1) return false;
    const inner = cond.slice(i + 1, close).trim();
    if (!inner || /^not\b/i.test(inner)) return false;
    clauses++;
    i = close + 1;
    while (i < cond.length && /\s/.test(cond[i])) i++;
    if (i < cond.length) {
      if (!/^and\b/i.test(cond.slice(i))) return false;
      i += 3;
      if (i >= cond.length || !/\s|\(/.test(cond[i])) return false;
    }
  }
  return clauses > 0;
}

/**
 * Classifies an allowed assistive/capability @media or @supports at-rule, or returns null.
 * Rejects commas, `not`/`only`, bare media types, `or`, and range syntax in @media.
 */
function classifyConditionalAtRule(selector) {
  if (splitTop(selector, ';').length > 1) return null;
  const sup = selector.match(/^@supports\s+([\s\S]+)$/i);
  if (sup) {
    return isPositiveSupportsCondition(sup[1].trim()) ? { kind: 'supports', allowsColorOverride: false } : null;
  }
  const med = selector.match(/^@media\s+([\s\S]+)$/i);
  if (!med) return null;
  const cond = med[1].trim();
  if (!cond || cond.includes(',')) return null;
  const clauses = cond.split(/\s+and\s+/i);
  const features = [];
  for (const clause of clauses) {
    const m = clause.trim().match(/^\(\s*([a-z-]+)\s*(?::\s*([a-z0-9-]+)\s*)?\)$/i);
    if (!m) return null;
    const feature = m[1].toLowerCase();
    if (!CONDITIONAL_MEDIA_FEATURES.has(feature)) return null;
    features.push(feature);
  }
  if (features.length === 0) return null;
  return {
    kind: 'media',
    features,
    isPrefersContrastMore: clauses.length === 1 && /^\(\s*prefers-contrast\s*:\s*more\s*\)$/i.test(clauses[0].trim()),
    allowsColorOverride: features.some((f) => COLOR_CAPABILITY_MEDIA_FEATURES.has(f)),
  };
}

/** Validates blocks nested inside an allowed conditional at-rule, optionally collecting rules in source order. */
function validateConditionalBody(body, label, parentSelector, allowsColorOverride, collector = null, nextOrder = null) {
  for (const { selector, body: inner, nested } of collectBlocks(body, label)) {
    const decls = declarationsOf(inner);
    if (nested ? !/(^|[\s;{])--[\w-]+\s*:/.test(inner) : decls.length === 0) continue;
    if (selector.startsWith('@')) {
      const cond = nested ? classifyConditionalAtRule(selector) : null;
      if (cond) {
        validateConditionalBody(inner, label, selector, allowsColorOverride || cond.allowsColorOverride, null, nextOrder);
        continue;
      }
      throw new Error(`token-resolver: unsupported at-rule "${selector.split(/[;{]/)[0].trim()}" precedes or wraps custom properties; the cascade cannot place it`);
    }
    if (isRuntimeModifierSelector(selector) && !nested) {
      for (const [name, value] of decls) {
        if (/!\s*important\s*$/i.test(value)) throw new Error(`token-resolver: --${name} uses !important, which is not supported`);
        if (CONTRAST_GATED_TOKENS.has(name)) {
          throw new Error(`token-resolver: --${name} is contrast-gated and cannot be overridden inside "${selector}"`);
        }
      }
      continue;
    }
    const alternatives = parseSelector(selector);
    if (!alternatives || nested) {
      throw new Error(`token-resolver: unsupported selector "${selector}" declares custom properties; the cascade cannot place it`);
    }
    for (const [name, value] of decls) {
      if (/!\s*important\s*$/i.test(value)) throw new Error(`token-resolver: --${name} uses !important, which is not supported`);
      if (!allowsColorOverride && CONTRAST_GATED_TOKENS.has(name)) {
        throw new Error(`token-resolver: --${name} is contrast-gated and cannot be overridden inside "${parentSelector.split(/[;{]/)[0].trim()}"`);
      }
    }
    if (collector) {
      for (const alt of alternatives) {
        if (alt.never) continue;
        collector.push({ ...alt, decls, order: nextOrder ? nextOrder() : collector.length });
      }
    }
  }
}

/** The rules of every file, flattened in source order, plus the brand slugs seen and per-file counts. */
function collectRules(cssTexts, labels, { includeHighContrast = false } = {}) {
  const rules = [];
  const highContrastRules = [];
  const brands = [];
  const contributed = cssTexts.map(() => 0);
  let seq = 0;
  const nextOrder = () => seq++;
  for (const [index, css] of cssTexts.entries()) {
    const label = labels[index] ?? `input ${index}`;
    for (const { selector, body, nested } of collectBlocks(css, label)) {
      const decls = declarationsOf(body);
      if (nested ? !/(^|[\s;{])--[\w-]+\s*:/.test(body) : decls.length === 0) continue;
      if (selector.startsWith('@')) {
        const cond = nested ? classifyConditionalAtRule(selector) : null;
        if (cond) {
          const collected = includeHighContrast && cond.isPrefersContrastMore ? highContrastRules : null;
          validateConditionalBody(body, label, selector, cond.allowsColorOverride, collected, nextOrder);
          continue;
        }
        throw new Error(`token-resolver: unsupported at-rule "${selector.split(/[;{]/)[0].trim()}" precedes or wraps custom properties; the cascade cannot place it`);
      }
      if (isRuntimeModifierSelector(selector) && !nested) {
        for (const [name, value] of decls) {
          if (/!\s*important\s*$/i.test(value)) throw new Error(`token-resolver: --${name} uses !important, which is not supported`);
          if (CONTRAST_GATED_TOKENS.has(name)) {
            throw new Error(`token-resolver: --${name} is contrast-gated and cannot be overridden inside "${selector}"`);
          }
        }
        continue;
      }
      const alternatives = parseSelector(selector);
      if (!alternatives || nested) {
        throw new Error(`token-resolver: unsupported selector "${selector}" declares custom properties; the cascade cannot place it`);
      }
      for (const [name, value] of decls) {
        if (/!\s*important\s*$/i.test(value)) throw new Error(`token-resolver: --${name} uses !important, which is not supported`);
      }
      contributed[index] += decls.length;
      for (const alt of alternatives) {
        if (alt.never) continue;
        if (alt.brand && !brands.includes(alt.brand)) brands.push(alt.brand);
        rules.push({ ...alt, decls, order: nextOrder() });
      }
    }
  }
  return { rules, highContrastRules, brands, contributed };
}

/** Declared (pre-var) values for one context, cascade applied. dark = no data-theme attribute. */
function cascade(rules, brand, mode) {
  const matching = rules.filter((r) => (r.brand === undefined || r.brand === brand) && (r.theme === undefined || r.theme === mode));
  matching.sort((a, b) => a.specificity - b.specificity || a.order - b.order);
  const declared = new Map();
  for (const { decls } of matching) for (const [name, value] of decls) declared.set(name, value);
  return declared;
}

// ---- var() -----------------------------------------------------------------

/**
 * The tokens that are invalid because they reference themselves, directly or
 * through a loop. Every var() in a value counts, fallbacks included.
 */
function cyclic(declared) {
  const deps = new Map();
  for (const [name, value] of declared) deps.set(name, [...value.matchAll(VAR_REF)].map((m) => m[1]));
  const invalid = new Set();
  for (const name of declared.keys()) {
    const seen = new Set();
    const todo = [...deps.get(name)];
    while (todo.length) {
      const dep = todo.pop();
      if (dep === name) { invalid.add(name); break; }
      if (seen.has(dep) || !deps.has(dep)) continue;
      seen.add(dep);
      todo.push(...deps.get(dep));
    }
  }
  return invalid;
}

/**
 * The substituted value of token `name` in one context, or null when it is
 * undeclared or invalid. Cached per context ({ declared, invalid, cache }), so
 * each token is substituted once however many tokens reference it.
 */
function lookup(name, ctx) {
  if (!ctx.declared.has(name) || ctx.invalid.has(name)) return null;
  if (!ctx.cache.has(name)) ctx.cache.set(name, substitute(ctx.declared.get(name), ctx));
  return ctx.cache.get(name);
}

/** `value` with every var() substituted, or null when invalid (a missing or cyclic reference with no fallback). */
function substitute(value, ctx) {
  let out = '';
  let i = 0;
  for (;;) {
    const at = value.slice(i).search(/(?<![\w-])var\(/i);
    if (at === -1) return out + value.slice(i);
    const open = i + at + 3;
    const close = closing(value, open);
    if (close === -1) return null;
    const inner = value.slice(open + 1, close);
    const comma = splitTop(inner, ',')[0].length;
    const name = inner.slice(0, comma).trim().replace(/^--/, '');
    let resolved = lookup(name, ctx);
    if (resolved === null && comma < inner.length) resolved = substitute(inner.slice(comma + 1).trim(), ctx);
    if (resolved === null) return null;
    out += value.slice(i, i + at) + resolved;
    i = close + 1;
  }
}

// ---- color -----------------------------------------------------------------

const ANGLE = /^([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?$/i;

function parseAngle(token) {
  if (token.toLowerCase() === 'none') return 0;
  const m = token.match(ANGLE);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const unit = (m[2] ?? 'deg').toLowerCase();
  if (unit === 'rad') return (n * 180) / Math.PI;
  if (unit === 'grad') return n * 0.9;
  if (unit === 'turn') return n * 360;
  return n;
}

function hslToRgb(hDeg, sPct, lPct) {
  const h = ((hDeg % 360) + 360) % 360;
  const s = clamp(sPct, 0, 100) / 100;
  const l = clamp(lPct, 0, 100) / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: 255 * f(0), g: 255 * f(8), b: 255 * f(4) };
}

/** CSS Color 4 OKLCH -> OKLab -> LMS -> linear sRGB -> gamma sRGB (0..255). */
function oklchToRgb(L, C, hDeg) {
  const enc = (c) => {
    if (c <= 0) return 0;
    if (c >= 1) return 255;
    return (c <= 0.0031308 ? 12.92 * c : 1.055 * (c ** (1 / 2.4)) - 0.055) * 255;
  };
  if (C === 0) {
    const v = enc(L * L * L);
    return { r: v, g: v, b: v };
  }
  const rad = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return { r: enc(rLin), g: enc(gLin), b: enc(bLin) };
}

/**
 * A CSS color to { r, g, b, a } with unrounded 0..255 channels and 0..1
 * alpha, or null when `text` is not a color this file can evaluate.
 */
export function parseColor(text) {
  const v = text.trim();
  const lower = v.toLowerCase();
  if (Object.hasOwn(NAMED, lower)) {
    const [r, g, b, a = 1] = NAMED[lower];
    return { r, g, b, a };
  }
  const hex = v.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hex) {
    const h = hex[1].length <= 4 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    const n = (o) => parseInt(h.slice(o, o + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  const fn = lower.match(/^(rgba?|hsla?|oklch|color-mix)\(/);
  if (!fn || closing(v, fn[0].length - 1) !== v.length - 1) return null;
  const inner = v.slice(fn[0].length, -1);
  if (fn[1] === 'color-mix') return colorMix(inner);
  const num = (s, scale) => (s.endsWith('%') ? (parseFloat(s) / 100) * scale : parseFloat(s));
  if (fn[1] === 'hsl' || fn[1] === 'hsla') {
    const parts = inner.trim().split(/\s*[,/]\s*|\s+/);
    if (parts.length !== 3 && parts.length !== 4) return null;
    const h = parseAngle(parts[0]);
    if (h === null || !NUMBER.test(parts[1]) || !parts[1].endsWith('%') || !NUMBER.test(parts[2]) || !parts[2].endsWith('%')) return null;
    if (parts[3] !== undefined && !NUMBER.test(parts[3])) return null;
    const { r, g, b } = hslToRgb(h, parseFloat(parts[1]), parseFloat(parts[2]));
    return { r, g, b, a: parts[3] === undefined ? 1 : clamp(num(parts[3], 1), 0, 1) };
  }
  if (fn[1] === 'oklch') {
    const slash = inner.split('/');
    if (slash.length > 2) return null;
    const chans = slash[0].trim().split(/\s+/).filter(Boolean);
    if (chans.length !== 3) return null;
    const alphaRaw = slash[1]?.trim();
    if (alphaRaw !== undefined && !NUMBER.test(alphaRaw)) return null;
    const lRaw = chans[0].toLowerCase() === 'none' ? '0' : chans[0];
    const cRaw = chans[1].toLowerCase() === 'none' ? '0' : chans[1];
    if (!NUMBER.test(lRaw) || !NUMBER.test(cRaw)) return null;
    const h = parseAngle(chans[2]);
    if (h === null) return null;
    const L = clamp(num(lRaw, 1), 0, 1);
    const C = Math.max(0, num(cRaw, 0.4));
    const { r, g, b } = oklchToRgb(L, C, h);
    return { r, g, b, a: alphaRaw === undefined ? 1 : clamp(num(alphaRaw, 1), 0, 1) };
  }
  const parts = inner.trim().split(/\s*[,/]\s*|\s+/);
  if ((parts.length !== 3 && parts.length !== 4) || !parts.every((p) => NUMBER.test(p))) return null;
  const [r, g, b] = parts.slice(0, 3).map((p) => clamp(num(p, 255), 0, 255));
  return { r, g, b, a: parts[3] === undefined ? 1 : clamp(num(parts[3], 1), 0, 1) };
}

/** The arguments of color-mix(), evaluated per CSS Color 5 section 3 (srgb only). */
function colorMix(inner) {
  const args = splitTop(inner, ',').map((a) => a.trim());
  if (args.length !== 3 || !/^in\s+srgb$/i.test(args[0])) return null;
  const sides = [];
  for (const arg of args.slice(1)) {
    const words = splitTop(arg, ' ');
    const at = words.findIndex((w) => /^(\d+\.?\d*|\.\d+)%$/.test(w));
    const pct = at === -1 ? null : parseFloat(words[at]);
    if (at !== -1) words.splice(at, 1);
    const color = words.length === 1 ? parseColor(words[0]) : null;
    if (!color || (pct !== null && pct > 100)) return null;
    sides.push({ color, pct });
  }
  let [p1, p2] = sides.map((s) => s.pct);
  if (p1 === null && p2 === null) p1 = p2 = 50;
  else if (p1 === null) p1 = 100 - p2;
  else if (p2 === null) p2 = 100 - p1;
  const sum = p1 + p2;
  if (sum === 0) return null;
  const w1 = p1 / sum;
  const w2 = p2 / sum;
  const [c1, c2] = sides.map((s) => s.color);
  const alpha = c1.a * w1 + c2.a * w2;
  const channel = (k) => (alpha === 0 ? 0 : (c1[k] * c1.a * w1 + c2[k] * c2.a * w2) / alpha);
  return { r: channel('r'), g: channel('g'), b: channel('b'), a: alpha * Math.min(1, sum / 100) };
}

/** One declared value to its emitted form. */
function emit(raw, ctx, name) {
  if (ctx.invalid.has(name)) return { type: 'unresolved', value: raw, reason: 'var() cycle: the token references itself, directly or through other tokens' };
  const value = lookup(name, ctx);
  if (value === null) return { type: 'unresolved', value: raw, reason: 'var() reference is missing or invalid, with no usable fallback' };
  const color = parseColor(value);
  if (color) {
    const [r, g, b] = [color.r, color.g, color.b].map((c) => Math.round(c));
    return { type: 'color', r, g, b, a: Number(color.a.toFixed(4)) };
  }
  if (COLOR_FN.test(value) && closing(value, value.indexOf('(')) === value.length - 1) {
    return { type: 'unresolved', value, reason: 'color syntax not implemented by the resolver' };
  }
  if (/^#\S*$/.test(value)) return { type: 'unresolved', value, reason: 'malformed hex color (not 3, 4, 6 or 8 hex digits)' };
  if (UNRESOLVABLE_KEYWORDS.has(value.toLowerCase())) return { type: 'unresolved', value, reason: 'color keyword with no fixed value' };
  return { type: 'string', value };
}

function materializeThemes(rules, brands) {
  const themes = {};
  const unresolved = [];
  for (const theme of [SIGNATURE, ...brands]) {
    themes[theme] = {};
    for (const mode of MODES) {
      const declared = cascade(rules, theme === SIGNATURE ? undefined : theme, mode);
      const ctx = { declared, invalid: cyclic(declared), cache: new Map() };
      const tokens = {};
      for (const [name, raw] of declared) {
        tokens[name] = emit(raw, ctx, name);
        if (tokens[name].type === 'unresolved') unresolved.push({ theme, mode, token: name, ...tokens[name] });
      }
      themes[theme][mode] = tokens;
    }
  }
  return { themes, unresolved };
}

/**
 * Resolves token CSS to plain values.
 * @param {string[]} cssTexts CSS source texts in cascade (load) order: tokens.css first, then theme files.
 * @param {string[]} [labels] A name per text (a file path) for error messages; defaults to "input <index>".
 * @returns {{ themes: Record<string, Record<'dark'|'light', Record<string, object>>>, unresolved: object[] }}
 */
export function resolveTokens(cssTexts, labels = []) {
  const { rules, brands } = collectRules(cssTexts, labels);
  if (brands.includes(SIGNATURE)) throw new Error(`token-resolver: "${SIGNATURE}" is reserved for the unbranded theme`);
  return materializeThemes(rules, brands);
}

/**
 * Resolves token CSS for contrast gating: returns base themes, per-file declaration counts,
 * and (when `@media (prefers-contrast: more)` blocks exist) high-contrast resolved themes.
 */
export function resolveForContrast(cssTexts, labels = []) {
  const { rules, highContrastRules, brands, contributed } = collectRules(cssTexts, labels, { includeHighContrast: true });
  if (brands.includes(SIGNATURE)) throw new Error(`token-resolver: "${SIGNATURE}" is reserved for the unbranded theme`);
  const base = materializeThemes(rules, brands);
  let highContrast = null;
  if (highContrastRules.length > 0) {
    /* @media (prefers-contrast: more) participates in the normal CSS cascade: real specificity and source order decide, never a synthetic boost. */
    const hcAll = [...rules, ...highContrastRules];
    highContrast = materializeThemes(hcAll, brands);
  }
  return { ...base, highContrast, contributed };
}
