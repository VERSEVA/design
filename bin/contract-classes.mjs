/**
 * The contract class set, read from components.css at run time (no build
 * step). The recipe gate asks two things of it:
 *
 * - contractClasses(): every root part class. A root class leads a compound
 *   in some selector (".btn", ".menu-item", ".field"). A modifier that only
 *   ever rides on another class (".btn.sm") is not one, and neither are the
 *   spacing utilities or .sr-only: a utility-built element can carry those
 *   and still be built by hand.
 * - contractRoots(): the root classes keyed per kind of owned element, so a
 *   .card on a button or a .table on a select is not the contract's.
 * - contractParts(): the parent parts, keyed per element. A fixed floor,
 *   plus every ".part <element>" rule in components.css, so a part that
 *   styles its buttons does not cover an input.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_CSS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'components.css');
const TOKENS_CSS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tokens.css');

/* Elements the contract owns. role="button" and role="dialog" count as theirs. */
export const OWNED = ['button', 'table', 'input', 'textarea', 'select', 'dialog'];

/* The floor of parent parts, per element. Every name is a class components.css ships (a test holds that). */
export const PART_FLOOR = {
  button: ['seg', 'menu', 'switcher', 'pick'],
  input: ['field', 'sel', 'pick', 'switch'],
  textarea: ['field'],
  select: ['field'],
};

/* The root classes the contract names for each kind of owned element: a class counts for an element
   only when it is listed here for that element's kind, or components.css styles it on that element
   ("button.notif", "dialog.sheet"). Every name is a root class components.css ships (a test holds that). */
export const ROOT_FLOOR = {
  button: [
    'btn', 'btn-primary', 'btn-secondary', 'btn-ghost', 'btn-destructive', 'ibtn', 'menu-item', 'fchip',
    'switcher', 'collapse-row', 'platform', 'panel-ft', 'sgroup-head', 'cdock-tile', 'cdock-pin', 'cmdk-trigger', 'lact', 'tab',
    'wgrid-add', 'wstack-dot', 'wstack-pause', 'wstack-step', 'wtile-x', 'wtile-handle',
    'combo-clear', 'combo-opt', 'select-trigger', 'select-opt', 'select-sheet-close', 'table-sort', 'bulkscope-btn', 'copy-btn', 'fpill-dismiss',
    'hc-goo-item', 'hc-accord-slice', 'hc-morph-pill', 'hc-morph-item', 'hc-metal', 'hc-split-handle',
    'ai-prompt-chip', 'ai-cite-btn', 'cc-pw-toggle', 'cc-smorph-btn', 'cc-mslider-thumb', 'cc-like', 'cc-ttip-trigger',
  ],
  table: ['table'],
  field: ['cmdk-input', 'cc-otp-slot', 'cc-pw-input', 'cc-smorph-input', 'cc-mslider-edit'],
  choice: ['chk'],
  dialog: ['modal', 'sheet', 'drawer', 'cmdk', 'select-list', 'menu-list', 'lact-panel', 'popover', 'ai-cite-pop'],
};

/* The kinds of owned element an "element.class" rule styles. */
const KINDS_OF_TAG = {
  button: ['button'],
  table: ['table'],
  input: ['field', 'choice'],
  textarea: ['field'],
  select: ['field'],
  dialog: ['dialog'],
};

/* Classes a hand-built element can carry without being a contract part. */
const UTILITY_RE = /^(?:(?:mt|mb|pt|pb|gap)-\d+|sr-only)$/;

const FN_PSEUDO = '\\((?:[^()]|\\([^()]*\\))*\\)';

/* Selector preludes only: comments, declarations, at-rule heads and keyframe steps dropped. */
function selectors(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  for (const m of clean.matchAll(/([^{}]+)\{/g)) {
    const prelude = m[1].slice(m[1].lastIndexOf(';') + 1).trim();
    if (!prelude || prelude.startsWith('@') || /^(from|to|[\d.]+%)/.test(prelude)) continue;
    out.push(prelude.replace(/\[[^\]]*\]/g, ''));
  }
  return out;
}

/* The compounds of one selector list, as arrays in source order. :is() and :where() style what
   they list, so their contents are read as selectors of their own; every other functional
   pseudo-class only filters and is dropped. */
function compoundLists(sel) {
  const lifted = [];
  const flat = sel
    .replace(new RegExp(`:(?:is|where)${FN_PSEUDO}`, 'g'), (m) => { lifted.push(m.slice(m.indexOf('(') + 1, -1)); return ''; })
    .replace(new RegExp(`:[\\w-]+${FN_PSEUDO}`, 'g'), '');
  const lists = flat.split(',').map((part) => part.trim().split(/[\s>+~]+/).filter(Boolean));
  for (const inner of lifted) lists.push(...compoundLists(inner));
  return lists;
}

/* The class a compound leads with. A class on an element selector ("a.active") is a state of that element, not a part. */
const leadClass = (compound) => compound.match(/^\.([a-zA-Z_-][\w-]*)/)?.[1];

/* The material token names: every --glass-*, --nav-* and --accent-bloom that tokens.css defines,
   read at run time, so a project's own --nav-height is not one. --e-* is not material: the
   Tailwind bridge maps every shadow utility to it. */
export const MATERIAL_TOKENS = [...new Set(
  [...fs.readFileSync(TOKENS_CSS, 'utf8').matchAll(/(?:^|[;{\s])--((?:glass|nav)-[\w-]+|accent-bloom)\s*:/g)].map((m) => m[1]),
)].sort();

/* A reference to a material token. A declaration (a ban nulling a token) is not a reference. */
export const MATERIAL_RE = new RegExp(`var\\(\\s*--(?:${MATERIAL_TOKENS.join('|')})(?![\\w-])`);

/* Innermost rules: selector prelude and declaration block. Comments, at-rule heads and keyframe steps dropped. */
function rules(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const prelude = m[1].slice(m[1].lastIndexOf(';') + 1).trim();
    if (!prelude || prelude.startsWith('@') || /^(from|to|[\d.]+%)/.test(prelude)) continue;
    out.push({ selector: prelude.replace(/\[[^\]]*\]/g, ''), body: m[2] });
  }
  return out;
}

/* Root part classes whose rules consume material: every root class a compound of the rule's
   selector leads with, so ".snav a.active" counts .snav and ".tab.on" counts .tab. */
export function materialClasses(file = DEFAULT_CSS) {
  const roots = contractClasses(file);
  const found = new Set();
  for (const { selector, body } of rules(fs.readFileSync(file, 'utf8'))) {
    if (!MATERIAL_RE.test(body)) continue;
    for (const compounds of compoundLists(selector)) {
      for (const compound of compounds) {
        const lead = leadClass(compound);
        if (lead && roots.has(lead)) found.add(lead);
      }
    }
  }
  return found;
}

/* The material rules as the census matches them: one entry per selector of a rule that consumes
   material, each a list of compounds, each the classes that compound requires ("tab.on" needs
   both). Compounds with no class are dropped; a selector counts only when it names a root part. */
export function materialSelectors(file = DEFAULT_CSS) {
  const roots = contractClasses(file);
  const seen = new Map();
  for (const { selector, body } of rules(fs.readFileSync(file, 'utf8'))) {
    if (!MATERIAL_RE.test(body)) continue;
    for (const compounds of compoundLists(selector)) {
      if (!compounds.some((c) => roots.has(leadClass(c)))) continue;
      const need = compounds.map((c) => [...c.matchAll(/\.([a-zA-Z_-][\w-]*)/g)].map((m) => m[1])).filter((l) => l.length);
      seen.set(need.map((l) => l.join('.')).join(' '), need);
    }
  }
  return [...seen.values()];
}

/* Whether a stylesheet defines the material (a vendored components.css): a rule that consumes
   material under a selector led by a material class. Such a file is a definition, not a use. */
export function definesMaterial(css, material = materialClasses()) {
  return rules(css).some(({ selector, body }) => MATERIAL_RE.test(body)
    && compoundLists(selector).some((compounds) => compounds.some((c) => material.has(leadClass(c)))));
}

export function contractClasses(file = DEFAULT_CSS) {
  const classes = new Set();
  for (const sel of selectors(fs.readFileSync(file, 'utf8'))) {
    for (const compounds of compoundLists(sel)) {
      for (const compound of compounds) {
        const lead = leadClass(compound);
        if (lead && !UTILITY_RE.test(lead)) classes.add(lead);
      }
    }
  }
  return classes;
}

/* Root classes per kind of owned element: the floor, plus every class components.css styles on
   an owned element itself ("button.notif" counts .notif for buttons, "input.sw" .sw for inputs). */
export function contractRoots(file = DEFAULT_CSS) {
  const roots = {};
  for (const [kind, names] of Object.entries(ROOT_FLOOR)) roots[kind] = new Set(names);
  for (const sel of selectors(fs.readFileSync(file, 'utf8'))) {
    for (const compounds of compoundLists(sel)) {
      for (const compound of compounds) {
        const tag = compound.match(/^[a-z]+/)?.[0];
        if (!KINDS_OF_TAG[tag]) continue;
        for (const m of compound.matchAll(/\.([a-zA-Z_-][\w-]*)/g)) {
          for (const kind of KINDS_OF_TAG[tag]) roots[kind].add(m[1]);
        }
      }
    }
  }
  return roots;
}

export function contractParts(file = DEFAULT_CSS) {
  const parts = {};
  for (const tag of OWNED) parts[tag] = new Set(PART_FLOOR[tag] ?? []);
  for (const sel of selectors(fs.readFileSync(file, 'utf8'))) {
    for (const compounds of compoundLists(sel)) {
      compounds.forEach((compound, i) => {
        const tag = compound.match(/^[a-z]+/)?.[0];
        if (!OWNED.includes(tag)) return;
        for (const before of compounds.slice(0, i)) {
          const lead = leadClass(before);
          if (lead) parts[tag].add(lead);
        }
      });
    }
  }
  return parts;
}
