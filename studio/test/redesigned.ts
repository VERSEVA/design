// Chapters whose presentation was redesigned on purpose, so the element-for-element
// parity with their frozen site/*.html is retired for them (markup, <style> and the
// FROZEN pin). What stays: the anchors, cold deep links, the specimen markup against its
// generated code samples, and the chapter script's behaviour. Each entry says why and where.
export const REDESIGNED: Readonly<Record<string, string>> = {
  components: 'studio specimen tiles in the /widgets language (1.7.0, feat/studio-tiles); tested by specimen-tile.test.tsx',
  'web-ui': 'studio specimen tiles: ladders, type and radius tables plus four contract specimens (1.7.0, feat/tiles-chapters-a); tested by chapter-tiles.test.tsx',
  distribute: 'studio specimen tiles: commands, agent tools and theme presets as tiles (1.7.0, feat/tiles-chapters-a); tested by chapter-tiles.test.tsx',
  'docs-pdf': 'studio specimen tiles: the memo anatomy as one XL tile (1.7.0, feat/tiles-chapters-a); tested by chapter-tiles.test.tsx',
  gallery: 'a bento of example tiles with lazy, inert live thumbnails (1.7.0, feat/tiles-gallery); tested by gallery-tiles.test.tsx',
  'data-viz': 'studio specimen tiles with one focus tile (law 3), specimens as the recipe source and samples generated from them (1.7.0, feat/tiles-chapters-b); tested by chapter-tiles.test.tsx and specimen-code.test.tsx',
  motion: 'studio specimen tiles, demo controls in the tile footers, samples still from the frozen page (1.7.0, feat/tiles-chapters-b); tested by chapter-tiles.test.tsx and chapter-scripts.test.tsx',
  decks: 'studio specimen tiles: the slide and the structure table side by side (1.7.0, feat/tiles-chapters-b); tested by chapter-tiles.test.tsx',
  icons: 'studio-native 240-icon browser and optical inspector (no legacy site/icons.html); tested by test/icons.test.mjs and test/served/page-chunks.test.mjs',
};

/* Routes that are not chapters but were ported element for element from a frozen page, and
   whose parity is retired the same way: the frozen pin, the markup and the <style> comparison. */
export const REDESIGNED_ROUTES: Readonly<Record<string, string>> = {
  '/gallery/<slug>/code': 'site/code.html parity retired: the source sits in a studio tile (1.7.0, feat/tiles-gallery); tested by gallery-tiles.test.tsx and gallery-frames.test.tsx',
};
