import '../chapters/page-styles';
import React from 'react';
import { FrontDoorPage, SECTIONS as FRONT } from '../front/FrontDoorPage';
import { FoundationsPage, SECTIONS as FOUNDATIONS } from '../foundations/FoundationsPage';
import { ChapterPage } from '../chapters/ChapterPage';
import { PAGE_SLUGS, usePage } from '../chapters/pages';
import { WidgetsPage, SECTIONS as WIDGETS } from '../widgets/WidgetsPage';
import { ICON_COUNT, ICON_SECTIONS } from '../chapters/pages/icons.meta';
import { NATIVE_SECTIONS } from '../native/types';
import { useNativePage, type NativeSlug } from '../native/pages';
import { ChunkError } from './chunk';
import { NotFoundPage } from './NotFoundPage';
import { NOT_FOUND_HEAD } from './head';
import { GalleryExamplePage } from '../gallery/GalleryExamplePage';
import { GalleryCodePage } from '../gallery/GalleryCodePage';
import { GALLERY } from '../gallery/examples';
import { GROUPS, LIVE_ROUTES, topOf, type Group, type RouteMeta } from './routes-table';
import tokens from '../data/tokens.json';
import chapters from '../data/chapters.json';

export { GROUPS, topOf, type Group };
export interface SectionChild { id: string; label: string }
export interface Section { id: string; label: string; icon?: string; children?: ReadonlyArray<SectionChild> }
export interface Route extends RouteMeta { sections: ReadonlyArray<Section>; count: number | null; Page: () => React.ReactElement }
type View = Pick<Route, 'sections' | 'count' | 'Page'>;

function nativeRoute(slug: NativeSlug): () => React.ReactElement {
  return function NativeRoute() {
    const { page, failed, retry } = useNativePage(slug);
    if (page) return React.createElement(page.Page);
    return failed ? React.createElement(ChunkError, { label: 'Page did not load', onRetry: retry }) : React.createElement(React.Fragment);
  };
}

const STUDIO_VIEWS: Record<string, View> = {
  '/': { sections: FRONT, count: null, Page: FrontDoorPage },
  '/foundations': { sections: FOUNDATIONS, count: tokens.length || null, Page: FoundationsPage },
  '/icons': { sections: ICON_SECTIONS, count: ICON_COUNT, Page: chapterRoute('icons') },
  '/widgets': { sections: WIDGETS, count: null, Page: WidgetsPage },
  '/swift': { sections: NATIVE_SECTIONS, count: null, Page: nativeRoute('swift') },
  '/react-native': { sections: NATIVE_SECTIONS, count: null, Page: nativeRoute('react-native') },
  '/kotlin': { sections: NATIVE_SECTIONS, count: null, Page: nativeRoute('kotlin') },
};

/* Ported chapters: one module per chapter at chapters/pages/<slug>.tsx, exporting Page
   and FROZEN (the sha256 of the site/*.html it was ported from; see NativeChapter.tsx).
   Each page is its own chunk (chapters/pages.ts): the route renders it once it is here.
   The router and boot load it before the route shows, so this is the page on every normal
   path; a chunk that failed shows what did not load, and Retry. */
function chapterRoute(slug: string): () => React.ReactElement {
  return function ChapterRoute() {
    const { page, failed, retry } = usePage(slug);
    if (page) return React.createElement(page.Page);
    return failed ? React.createElement(ChunkError, { label: 'Page did not load', onRetry: retry }) : React.createElement(React.Fragment);
  };
}
export const NATIVE_CHAPTERS: Readonly<Record<string, () => React.ReactElement>> = Object.fromEntries(
  PAGE_SLUGS.map((slug) => [slug, chapterRoute(slug)]),
);

/* The legacy chapters, folded in: same shell, same URL scheme, anchors from their h2s.
   A ported chapter renders its own page; any other keeps the iframe embed as the fallback. */
const CHAPTER_VIEWS: Record<string, View> = Object.fromEntries(chapters.map((c) => [`/${c.slug}`, {
  sections: c.sections,
  count: null,
  Page: NATIVE_CHAPTERS[c.slug] ?? (() => React.createElement(ChapterPage, { chapter: c })),
}]));

/* Each gallery example and its source, under /gallery (rows with a parent in routes.json). */
const GALLERY_VIEWS: Record<string, View> = Object.fromEntries(GALLERY.flatMap((g) => [
  [`/gallery/${g.slug}`, { sections: [], count: null, Page: () => React.createElement(GalleryExamplePage, { slug: g.slug }) }],
  [`/gallery/${g.slug}/code`, { sections: [], count: null, Page: () => React.createElement(GalleryCodePage, { slug: g.slug }) }],
]));

function viewFor(m: RouteMeta): View {
  const v = STUDIO_VIEWS[m.path] ?? CHAPTER_VIEWS[m.path] ?? GALLERY_VIEWS[m.path];
  if (!v) throw new Error(`routes: no page for ${m.path}`);
  return v;
}

export const ROUTES: ReadonlyArray<Route> = LIVE_ROUTES.map((m) => ({ ...m, ...viewFor(m) }));

/* Any path outside the table: 404.html pre-renders it at /404, Vercel serves it with a 404. */
export const NOT_FOUND: Route = { path: '/404', label: 'Not found', group: 'Studio', ...NOT_FOUND_HEAD, sections: [], count: null, Page: NotFoundPage };

export const routeFor = (path: string): Route => ROUTES.find((r) => r.path === path) ?? NOT_FOUND;
