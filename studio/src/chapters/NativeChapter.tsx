// A ported chapter: the legacy page's body as studio markup, inside the same
// stage the iframe used, so the shell, anchors and theme behave as on native
// studio pages. Render-safe: nothing here touches window or storage until mount.
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { jumpTo, navigate } from '../shell/router';
import { SparkIcon } from '../shell/icons';
import { resolveChapterLink } from './links';
import chapters from '../data/chapters.json';
import { version } from '../../../package.json';
import './chapters.css';
import './native.css';

/* A chapter's inline script, ported: runs after mount against the chapter root.
   Listeners take the signal, timers register with onCleanup, so a remount
   (route change, StrictMode) leaves nothing behind. */
export type ChapterScript = (root: HTMLElement, signal: AbortSignal, onCleanup: (fn: () => void) => void) => void;

/* One delegated handler for every link in the chapter: studio paths and legacy
   chapter URLs go through the router, same-page anchors scroll, and anything
   else (files, mail, other sites, modified or new-tab clicks) stays native. */
function onChapterClick(e: MouseEvent<HTMLElement>, file: string) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest?.('a');
  if (!a || !e.currentTarget.contains(a) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const href = a.getAttribute('href');
  if (!href) return;
  const hasExt = /\.[\w-]+$/.test(href.split(/[?#]/)[0].split('/').pop() ?? '');
  if (href.startsWith('/') && !href.startsWith('//') && !hasExt) {
    e.preventDefault();
    navigate(href);
    return;
  }
  const t = resolveChapterLink(href, window.location.origin, file);
  if (t.kind === 'route') { e.preventDefault(); navigate(t.to); }
  else if (t.kind === 'anchor') { e.preventDefault(); jumpTo(document.getElementById(t.id)); }
}

function buildChapterBrief(slug: string, title: string, sections: ReadonlyArray<{ id: string; label: string }>): string {
  const secLines = sections.map((s) => `- #${s.id}: ${s.label}`);
  return [
    `# VERSEVA Design ${version} Chapter Brief: ${title} (/${slug})`,
    '',
    '## Install',
    '```sh',
    'npm i @verseva/design',
    'npx verseva init',
    '```',
    '',
    '## Sections',
    ...secLines,
    '',
    '## Machine-Readable Endpoints',
    '- Summary: https://design.verseva.com/llms.txt',
    '- Components: https://design.verseva.com/llms-components.txt',
    '- Tokens: https://design.verseva.com/llms-tokens.txt',
    '- Full: https://design.verseva.com/llms-full.txt',
    '',
    '## Hard Constraints',
    '- Zero off-token hex/rgb/hsl/oklch literals (use tokens.css semantic roles).',
    '- Zero inline spacing styles (use --s-* tokens and layout recipes).',
    '- Overlay footers: Cancel (.btn-secondary) first, Primary/Destructive last (split-ends).',
    '- Logical CSS only (inline-start, inset-inline, margin-block); zero em dashes.',
    '',
    '## Verify Before Ship',
    '```sh',
    'npx verseva-gate --strict-recipe',
    'npx verseva-a11y-craft-gate --strict',
    '```',
  ].join('\n');
}

export function NativeChapter({ slug, script, children }: { slug: string; script?: ChapterScript; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [copied, setCopied] = useState(false);
  const meta = chapters.find((c) => c.slug === slug);
  const file = meta?.file ?? `${slug}.html`;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ac = new AbortController();
    const cleanups: Array<() => void> = [];
    script?.(el, ac.signal, (fn) => cleanups.push(fn));
    return () => { ac.abort(); cleanups.forEach((fn) => fn()); };
  }, [script]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const copyForAi = async () => {
    const h1 = root.current?.querySelector('h1')?.textContent?.trim() || meta?.label || slug;
    const brief = buildChapterBrief(slug, h1, meta?.sections ?? []);
    try {
      await navigator.clipboard.writeText(brief);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = brief;
      ta.setAttribute('readonly', '');
      ta.className = 'sr-only';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      ta.remove();
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section className="chapter" data-chapter={slug}>
      <div className="chapter-stage">
        <div className="chapter-ai-bar">
          <button
            type="button"
            className="btn btn-ghost sm chapter-ai-btn"
            onClick={copyForAi}
            aria-label={`Copy ${meta?.label ?? slug} agent brief`}
          >
            <SparkIcon />
            <span>{copied ? 'Copied brief' : 'Copy for AI'}</span>
          </button>
        </div>
        {/* craft-ok: delegated click router for descendant <a> links */}
        <div ref={root} className="chap" onClick={(e) => onChapterClick(e, file)}>{children}</div>
      </div>
    </section>
  );
}
