// The chapter pages' CSS, imported here so it stays in the one stylesheet the HTML links.
// Each page is its own chunk (pages.ts); left to the pages alone, their CSS would split off
// with them, and a pre-rendered chapter would paint unstyled until its chunk ran.
// The order is the stylesheet's rule order: keep it. A new pages/<slug>.css goes on this
// list (test/page-chunks.test.tsx fails until it does).
import './chapters.css';
import './native.css';
import '../tiles/tiles.css';
import './pages/components.css';
import './pages/icons.css';
import './pages/data-viz.css';
import './pages/decks.css';
import './pages/distribute.css';
import './pages/docs-pdf.css';
import '../gallery/gallery.css';
import './pages/gallery.css';
import './pages/motion.css';
import './pages/web-ui.css';
import '../native/native.css';
