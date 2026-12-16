// The skeleton a thumbnail shows until its example has loaded: that example's own page, as the
// blocks it lays out at 1280px wide (the width a thumbnail's frame is laid out at), measured from
// the served file. Where each block sits is layout, so it lives in gallery.css (one rule per
// block, in the page's own px); here is only how many blocks each example has, keyed by slug.
// The first two are the bar every example opens with. An example not listed shows the plain box.
export const SKELETON_BLOCKS: Readonly<Record<string, number>> = {
  'three-hero': 10, pulse: 15, launch: 14, console: 13, 'quote-tool': 6, store: 18, studio: 7, landing: 15,
  pricing: 12, 'crud-detail': 9, 'system-states': 8,
};
