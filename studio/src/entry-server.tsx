// The pre-render entry (vite build --ssr): every live route to HTML, with its own head.
// scripts/prerender.mjs writes each document to dist/<route>/index.html.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';
import { setServerPath } from './shell/router';
import { LIVE_ROUTES } from './shell/routes-table';
import { headFor } from './shell/head';
import { primeSources } from './gallery/sources';
import { primePages, type PageModule } from './chapters/pages';
import { primeNativePages } from './native/pages';
import { SwiftPage } from './native/SwiftPage';
import { ReactNativePage } from './native/ReactNativePage';
import { KotlinPage } from './native/KotlinPage';

/* The pre-render holds every gallery source, so each code page ships its full text in the HTML. */
primeSources(import.meta.glob<string>('../../site/examples/*.html', { query: '?raw', import: 'default', eager: true }));
/* And every chapter page, so each chapter route ships its full page in the HTML. */
primePages(import.meta.glob<PageModule>('./chapters/pages/*.tsx', { eager: true }));
/* And every native showcase page, so /swift, /react-native, and /kotlin ship complete HTML. */
primeNativePages({
  swift: { Page: SwiftPage },
  'react-native': { Page: ReactNativePage },
  kotlin: { Page: KotlinPage },
});

export const PRERENDER_PATHS: ReadonlyArray<string> = LIVE_ROUTES.map((r) => r.path);

export function renderApp(path: string): string {
  setServerPath(path);
  return renderToString(<StrictMode><App /></StrictMode>);
}

const HEAD_RE = /<title>[^<]*<\/title>\s*<meta name="description" content="[^"]*">/;
const ROOT = '<div id="studio-root"></div>';

/** The template (index.html, source or built) with this route's head and pre-rendered root. */
export function renderDocument(template: string, path: string): string {
  if (!PRERENDER_PATHS.includes(path)) throw new Error(`prerender: ${path} is not a live route`);
  return fill(template, path, headFor(path));
}

/** 404.html: the shell at /404 (not a route, so the router shows the not-found page). */
export function renderNotFound(template: string): string {
  return fill(template, '/404', headFor(null));
}

function fill(template: string, path: string, head: string): string {
  if (!HEAD_RE.test(template)) throw new Error('prerender: template has no <title> + description pair');
  if (!template.includes(ROOT)) throw new Error(`prerender: template has no ${ROOT}`);
  const attr = path.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return template
    .replace(HEAD_RE, () => head)
    .replace(ROOT, () => `<div id="studio-root" data-path="${attr}">${renderApp(path)}</div>`);
}
