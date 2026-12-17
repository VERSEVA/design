#!/usr/bin/env node
// Folds the chapter pages into the studio: one route per chapter, with each
// chapter's rail sections drawn from the ported TSX page (falling back to
// site/*.html for any unported chapter). Writes src/data/chapters.json at build
// time so the sidebar and On this page rail never drift from the pages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '../../site');
const pages = path.resolve(here, '../src/chapters/pages');
const out = path.resolve(here, '../src/data/chapters.json');

export const CHAPTERS = [
  { slug: 'components', file: 'components.html', label: 'Components' },
  { slug: 'web-ui', file: 'web-ui.html', label: 'Web UI' },
  { slug: 'data-viz', file: 'data-viz.html', label: 'Data viz' },
  { slug: 'motion', file: 'motion.html', label: 'Motion' },
  { slug: 'decks', file: 'decks.html', label: 'Decks' },
  { slug: 'docs-pdf', file: 'docs-pdf.html', label: 'Docs & PDF' },
  { slug: 'distribute', file: 'distribute.html', label: 'Distribute' },
  { slug: 'gallery', file: 'examples.html', label: 'Gallery' },
];

export const slug = (s) => s.toLowerCase().replace(/&[a-z]+;/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

/* One anchor per h2, in page order: the enclosing <section id> when it has one, else a slug of the heading. */
export function sectionsOf(html) {
  const sections = [];
  const seen = new Set();
  const re = /<section\b[^>]*\bid="([^"]+)"[^>]*>|<h2\b[^>]*>([\s\S]*?)<\/h2>/g;
  let pending = null;
  let m;
  while ((m = re.exec(html))) {
    if (m[1]) { pending = m[1]; continue; }
    const full = text(m[2]);
    const label = full.split(' · ')[0].trim();
    let id = pending ?? slug(label);
    pending = null;
    for (let n = 2; seen.has(id); n++) id = `${slug(label)}-${n}`;
    seen.add(id);
    sections.push({ id, label });
  }
  return sections;
}

const SECTION_ICONS = {
  'dv-framing': 'dv-framing',
  'dv-charts': 'dv-charts',
  'dv-honesty': 'dv-honesty',
  'dv-selection': 'dv-selection',
};

/* Extracts rail sections from a ported chapter TSX module:
   - Anchored top-level <section id="...">...<h2>Title</h2> groups emit one top-level section
     and collect any nested <SpecimenTile id="..." name="..."> inside `children` for the
     Tree-Rail PageToc navigator instead of dumping dozens of flat tiles into the rail.
   - <section className="ch"><h2 id="...">Title</h2> (e.g. /gallery) emits the h2 anchor.
   - Top-level <SpecimenTile id="..." name="..."> outside an anchored section (e.g. /web-ui,
     /decks, /motion, /distribute, /docs-pdf) emits each tile anchor as before. */
export function sectionsOfTsx(tsx) {
  const sections = [];
  const seen = new Set();
  const cleanLabel = (raw, stripSuffix = true) => {
    const cleaned = text(
      raw
        .replace(/<span\b[^>]*className="[^"]*\b(?:badge|sr-only)\b[^"]*"[^>]*>[\s\S]*?<\/span>/g, '')
        .replace(/\{[^}]*\}/g, ''),
    );
    return stripSuffix ? cleaned.split(/\s+·(?:\s+|$)/)[0].trim() : cleaned;
  };

  const tokenRe = /<section\b((?:[^>"']|"[^"]*"|'[^']*')*)>|<\/section>|<h2\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/h2>|<SpecimenTile\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let depth = 0;
  let groupDepth = 0;
  let groupId = null;
  let groupIcon = null;
  let groupIsCh = false;
  let groupEntry = null;
  let groupChildren = null;
  let groupChildSeen = null;
  let m;

  while ((m = tokenRe.exec(tsx))) {
    const full = m[0];
    if (full.startsWith('<section')) {
      const attrs = m[1];
      if (/\/\s*$/.test(attrs)) continue;
      depth++;
      if (groupDepth === 0) {
        const idMatch = /\bid="([^"]+)"/.exec(attrs);
        const clsMatch = /\bclassName="([^"]+)"/.exec(attrs);
        const iconMatch = /\bdata-icon="([^"]+)"/.exec(attrs);
        const isCh = Boolean(clsMatch && /\bch\b/.test(clsMatch[1]));
        if (idMatch || isCh) {
          groupDepth = depth;
          groupId = idMatch ? idMatch[1] : null;
          groupIcon = iconMatch ? iconMatch[1] : null;
          groupIsCh = isCh;
          groupEntry = null;
          groupChildren = [];
          groupChildSeen = new Set();
        }
      }
      continue;
    }
    if (full === '</section>') {
      if (depth === groupDepth) {
        if (groupEntry && groupChildren && groupChildren.length > 0) {
          groupEntry.children = groupChildren;
        }
        groupDepth = 0;
        groupId = null;
        groupIcon = null;
        groupIsCh = false;
        groupEntry = null;
        groupChildren = null;
        groupChildSeen = null;
      }
      if (depth > 0) depth--;
      continue;
    }
    if (full.startsWith('<h2')) {
      if (groupDepth > 0 && depth === groupDepth && !groupEntry) {
        const h2Attrs = m[2];
        const h2Body = m[3];
        const h2IdMatch = /\bid="([^"]+)"/.exec(h2Attrs);
        const id = groupId || (groupIsCh && h2IdMatch ? h2IdMatch[1] : null);
        const label = cleanLabel(h2Body, true);
        if (id && label && !seen.has(id)) {
          seen.add(id);
          const icon = groupIcon || SECTION_ICONS[id] || null;
          groupEntry = icon ? { id, label, icon } : { id, label };
          sections.push(groupEntry);
        }
      }
      continue;
    }
    // <SpecimenTile ...>
    const attrs = m[4];
    const idMatch = /\bid="([^"]+)"/.exec(attrs);
    const nameMatch = /\bname="([^"]+)"/.exec(attrs);
    if (!idMatch || !nameMatch) continue;
    const id = idMatch[1];
    if (groupDepth === 0) {
      const label = cleanLabel(nameMatch[1], true);
      if (label && !seen.has(id)) {
        seen.add(id);
        sections.push({ id, label });
      }
    } else if (groupChildren && groupChildSeen && !groupChildSeen.has(id)) {
      const label = cleanLabel(nameMatch[1], false);
      if (label) {
        groupChildSeen.add(id);
        groupChildren.push({ id, label });
      }
    }
  }
  return sections;
}

export function tileCountOfTsx(tsx) {
  const seen = new Set();
  const re = /<SpecimenTile\b(?:[^>"']|"[^"]*"|'[^']*')*\bid="([^"]+)"/g;
  let m;
  while ((m = re.exec(tsx))) seen.add(m[1]);
  return seen.size;
}

export function buildChapters() {
  return CHAPTERS.map((c) => {
    const tsxPath = path.join(pages, `${c.slug}.tsx`);
    if (fs.existsSync(tsxPath)) {
      const src = fs.readFileSync(tsxPath, 'utf8');
      const fromTsx = sectionsOfTsx(src);
      if (fromTsx.length > 0) {
        const tiles = tileCountOfTsx(src);
        return tiles > fromTsx.length ? { ...c, tiles, sections: fromTsx } : { ...c, sections: fromTsx };
      }
    }
    return { ...c, sections: sectionsOf(fs.readFileSync(path.join(site, c.file), 'utf8')) };
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const chapters = buildChapters();
  fs.writeFileSync(out, JSON.stringify(chapters, null, 2) + '\n');
  console.log(`chapters-model: ${chapters.length} chapters, ${chapters.reduce((n, c) => n + c.sections.length, 0)} sections -> src/data/chapters.json`);
}
