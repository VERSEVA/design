// The skeleton a thumbnail shows until its example has loaded: that example's own page, as the
// blocks it lays out at 1280px wide (the width a thumbnail's frame is laid out at), measured from
// the served file. One list per example, keyed by slug; each block is [x, y, width, height] in
// that page's px, down to SKELETON_H. The thumbnail scales them with its box, so a block sits
// where the part it stands for lands. An example with no list shows the plain box.
export type Block = readonly [x: number, y: number, w: number, h: number];

/** The page width the blocks are measured on, and how far down the page they go: a 5:6 box, past
    the tallest a thumbnail gets (an S tile stretched to its row shows about 1510px of its page). */
export const SKELETON_W = 1280;
export const SKELETON_H = 1536;

/* The bar every example opens with: the trail on the left, Code on the right. */
const TRAIL: ReadonlyArray<Block> = [[24, 20, 300, 18], [1178, 14, 78, 30]];
const row = (xs: ReadonlyArray<number>, y: number, w: number, h: number): Block[] => xs.map((x) => [x, y, w, h] as const);

export const SKELETON: Readonly<Record<string, ReadonlyArray<Block>>> = {
  /* A full-bleed scene: the kicker, a two-line headline, the paragraph, two buttons. */
  'three-hero': [
    ...TRAIL,
    [96, 300, 220, 16], [96, 336, 640, 64], [96, 416, 520, 64],
    [96, 508, 456, 18], [96, 538, 400, 18], [96, 568, 300, 18],
    [96, 618, 169, 48], [277, 618, 147, 48],
  ],
  /* A dashboard: title and range, four stats, the chart beside two panels, three panels below. */
  pulse: [
    ...TRAIL,
    [88, 92, 300, 24], [888, 81, 183, 43], [1087, 91, 105, 24],
    ...row([88, 368, 648, 928], 148, 264, 120),
    [88, 292, 635, 343], [739, 292, 453, 166], [739, 474, 453, 116],
    [88, 659, 357, 179], [461, 659, 357, 272], [835, 659, 357, 272],
  ],
  /* A centred launch page: two headline lines, the sub, the action, three stats, three cards. */
  launch: [
    ...TRAIL,
    [200, 200, 880, 56], [280, 271, 720, 56],
    [430, 345, 421, 18], [470, 375, 340, 18],
    [448, 450, 182, 48], [646, 466, 186, 17],
    ...row([272, 523, 773], 610, 235, 83),
    ...row([136, 477, 819], 805, 325, 150),
  ],
  /* A console: the rail, search, the page title and its action, four stats, chart and list, the table. */
  console: [
    ...TRAIL,
    [12, 69, 252, 879], [600, 67, 360, 39],
    [296, 146, 320, 24], [1153, 141, 95, 32],
    ...row([296, 538, 780, 1022], 197, 226, 121),
    [296, 342, 511, 258], [823, 342, 425, 258],
    [296, 624, 952, 308],
  ],
  /* A tool: the title and its mode switch, the form card, the result card. The page ends there. */
  'quote-tool': [
    ...TRAIL,
    [152, 100, 300, 24], [871, 89, 257, 43],
    [152, 156, 499, 494], [675, 156, 453, 517],
  ],
  /* A product page: the shot on the left; badge, name, price, options, quantity and buy, three
     details; then the reviews and the footer line. */
  store: [
    ...TRAIL,
    [120, 78, 112, 22], [1081, 73, 79, 32],
    [120, 153, 508, 653],
    [676, 153, 141, 25], [676, 198, 460, 36], [676, 242, 360, 36], [676, 300, 140, 30],
    [676, 351, 94, 32], [676, 402, 126, 42], [814, 399, 346, 48],
    [676, 463, 484, 48], [676, 527, 484, 48], [676, 592, 484, 48],
    [120, 874, 300, 28], [120, 921, 1040, 214], [120, 1199, 379, 21],
  ],
  /* A portfolio: the hero image, the section line, three project covers. */
  studio: [
    ...TRAIL,
    [88, 56, 1104, 420],
    [88, 534, 620, 32],
    ...row([88, 461, 835], 623, 357, 317),
  ],
  /* A landing page: the nav action, headline, three lines of copy, two buttons, three cards, three stats. */
  landing: [
    ...TRAIL,
    [1104, 73, 88, 32],
    [88, 222, 640, 52], [88, 290, 539, 18], [88, 320, 500, 18], [88, 350, 380, 18],
    [88, 404, 121, 48], [221, 404, 172, 48],
    ...row([88, 461, 835], 532, 357, 159),
    ...row([88, 467, 845], 739, 347, 91),
  ],
};
