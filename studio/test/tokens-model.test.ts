import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildTokens, FAMILIES } from '../scripts/tokens-model.mjs';

const repo = path.resolve(__dirname, '../..');
const read = (p: string) => fs.readFileSync(path.join(repo, p), 'utf8');
const themes = Object.fromEntries(['cobalt', 'forest', 'slate', 'violet'].map((s) => [s, read(`themes/${s}.css`)]));

describe('token model', () => {
  it('throws on an unsectioned token', () => {
    const css = ':root { --bg: #000; --zz-unknown: 1px; }';
    expect(() => buildTokens(css, {})).toThrow('unsectioned token --zz-unknown');
  });

  it('models the real tokens.css as 205 tokens, each in exactly one family', () => {
    const model = buildTokens(read('tokens.css'), themes);
    expect(model).toHaveLength(205);
    const ids = FAMILIES.map((f: { id: string }) => f.id);
    for (const t of model) {
      expect(ids).toContain(t.family);
      const hits = FAMILIES.filter((f: { match: RegExp }) => f.match.test(t.name.slice(2)));
      expect(hits, t.name).toHaveLength(1);
    }
    const size = (id: string) => model.filter((t: { family: string }) => t.family === id).length;
    expect(Object.fromEntries(ids.map((id: string) => [id, size(id)]))).toEqual({
      canvas: 21, accent: 12, status: 14, data: 15, material: 40,
      radius: 10, spacing: 15, type: 33, motion: 22, layout: 23,
    });
  });

  it('carries per-mode and per-brand values', () => {
    const model = buildTokens(read('tokens.css'), themes);
    const get = (n: string) => model.find((t: { name: string }) => t.name === n)!;
    const bg = get('--bg');
    expect(bg.family).toBe('canvas');
    expect(bg.dark).toBe('#070809');
    expect(bg.light).toBe('#F6F7F8');
    expect(bg.brands).toEqual({});
    const caustic = get('--tactile-caustic');
    expect(caustic.family).toBe('motion');
    expect(caustic.dark).toBe('rgba(255, 255, 255, 0.22)');
    expect(caustic.light).toBe('rgba(15, 16, 19, 0.09)');
    expect(get('--tactile-press-scale').dark).toBe('0.972');
    expect(get('--tactile-icon-scale').dark).toBe('0.92');
    expect(get('--tactile-shake').dark).toBe('4px');
    const accent = get('--accent');
    expect(accent.brands.cobalt).toEqual({ dark: '#4D9FFF', light: '#1D4ED8' });
    expect(Object.keys(accent.brands)).toEqual(['cobalt', 'forest', 'slate', 'violet']);
    expect(get('--s-4').light).toBe('16px');
  });

  it('writes the committed tokens.json from the real sources', () => {
    const json = JSON.parse(fs.readFileSync(path.join(repo, 'studio/src/data/tokens.json'), 'utf8'));
    expect(json).toEqual(buildTokens(read('tokens.css'), themes));
  });
});
