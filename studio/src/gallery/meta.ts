// What each gallery example shows on its tile: its bento size, the filter tags it
// answers to, and the capability tags its header carries as neutral badges. Keyed by slug.
// Static 'dark'/'light' mode words stay in filters (so mode filtering works) and are omitted
// from header tags so badges never contradict a live theme toggle.
import type { TileSize } from '../tiles/SpecimenTile';

export interface ExampleMeta { size: TileSize; filters: ReadonlyArray<string>; tags: ReadonlyArray<string> }

export const META: Readonly<Record<string, ExampleMeta>> = {
  'three-hero': { size: 'xl', filters: ['dark', '3d'], tags: ['three.js', 'spatial chrome'] },
  pulse: { size: 'm', filters: ['dark', 'data', 'console'], tags: ['data storytelling', 'crosshair hover'] },
  console: { size: 'm', filters: ['dark', 'console'], tags: ['spatial shell', 'org switcher'] },
  launch: { size: 'm', filters: ['dark', 'motion'], tags: ['spatial bento', 'line reveal'] },
  pricing: { size: 'm', filters: ['light', 'commerce'], tags: ['glass tiers', 'split-end modal'] },
  'crud-detail': { size: 'xl', filters: ['dark', 'console'], tags: ['glass well table', 'detail drawer'] },
};

/** Examples whose image assets live in the repo rather than the npm CLI block bundle. */
export const REPO_ONLY: ReadonlySet<string> = new Set();

/** Copyable install command (or repo path for asset-backed examples). */
export function blockInstallCmd(slug: string): string {
  return REPO_ONLY.has(slug) ? `site/examples/${slug}.html` : `npx verseva block add ${slug}`;
}

/** The filter chips after All, in order: [tag, label]. */
export const FILTERS: ReadonlyArray<readonly [string, string]> = [
  ['data', 'Data'], ['motion', 'Motion'], ['console', 'Console'], ['commerce', 'Commerce'],
  ['3d', '3D'], ['dark', 'Dark'], ['light', 'Light'],
];

/* Column spans on the bento (.wgrid 4 columns, 2 under 1100px; XL takes the M span there, one row). */
const SPANS: Record<number, Record<string, number>> = { 4: { s: 1, m: 2, l: 2, xl: 4 }, 2: { s: 1, m: 2, l: 2, xl: 2 } };
const fits = (sizes: ReadonlyArray<TileSize>, cols: number) => {
  let used = 0;
  for (const s of sizes) { const w = SPANS[cols][s]; if (used + w > cols) { if (used) return false; } used = (used + w) % cols; }
  return used === 0;
};

/** The sizes for the examples a filter shows: their own when those fill every row at 4 and 2
    columns, else a reflow that does (an XL first on an odd count, then Ms in pairs). */
export function bentoSizes(slugs: ReadonlyArray<string>): TileSize[] {
  const own = slugs.map((s) => META[s].size);
  if (fits(own, 4) && fits(own, 2)) return own;
  return slugs.map((_, i) => (slugs.length % 2 && i === 0 ? 'xl' : 'm'));
}
