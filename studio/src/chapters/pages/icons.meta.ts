// Lightweight metadata for the /icons route so studio/src/shell/routes.ts never pulls the
// 240 SVG path bodies into the main entry chunk (bundle budget <= 150 kB gzip).
export const ICON_COUNT = 240;

export const ICON_SECTIONS = [
  { id: 'library', label: 'Icon library' },
  { id: 'surface-proof', label: 'In interface' },
] as const;
