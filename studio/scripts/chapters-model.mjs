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

/* Extracts rail sections from a ported chapter TSX module (SpecimenTile id+name, section id+h2, or section.ch > h2 id). */
export function sectionsOfTsx(tsx) {
  const sections = [];
  const seen = new Set();
  const re = /<SpecimenTile\b[^>]*\bid="([^"]+)"[^>]*\bname="([^"]+)"|<section\b[^>]*\bid="([^"]+)"[^>]*>\s*<h2>([^<]+)<\/h2>|<section\b[^>]*className="ch"[^>]*>\s*<h2\b[^>]*\bid="([^"]+)"[^>]*>([^<]+)<\/h2>/g;
  let m;
  while ((m = re.exec(tsx))) {
    const id = m[1] || m[3] || m[5];
    const raw = m[2] || m[4] || m[6];
    if (!id || !raw || seen.has(id)) continue;
    seen.add(id);
    sections.push({ id, label: text(raw).split(' · ')[0].trim() });
  }
  return sections;
}

export function buildChapters() {
  return CHAPTERS.map((c) => {
    const tsxPath = path.join(pages, `${c.slug}.tsx`);
    if (fs.existsSync(tsxPath)) {
      const fromTsx = sectionsOfTsx(fs.readFileSync(tsxPath, 'utf8'));
      if (fromTsx.length > 0) return { ...c, sections: fromTsx };
    }
    return { ...c, sections: sectionsOf(fs.readFileSync(path.join(site, c.file), 'utf8')) };
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const chapters = buildChapters();
  fs.writeFileSync(out, JSON.stringify(chapters, null, 2) + '\n');
  console.log(`chapters-model: ${chapters.length} chapters, ${chapters.reduce((n, c) => n + c.sections.length, 0)} sections -> src/data/chapters.json`);
}
