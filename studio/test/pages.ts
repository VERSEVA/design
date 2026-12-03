// The chapter page modules themselves, for the suites that read what a page exports
// (FROZEN, the sha256 of the site/*.html a port was made from). The studio loads each page
// as its own chunk (src/chapters/pages.ts) and never holds them all.
import type { PageModule } from '../src/chapters/pages';

const MODULES = import.meta.glob<PageModule>('../src/chapters/pages/*.tsx', { eager: true });
const slugOf = (file: string) => file.replace(/^.*\/|\.tsx$/g, '');

export const NATIVE_FROZEN: Readonly<Record<string, string | undefined>> = Object.fromEntries(
  Object.entries(MODULES).map(([file, mod]) => [slugOf(file), mod.FROZEN]),
);
