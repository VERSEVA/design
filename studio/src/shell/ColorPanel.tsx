// The color popover body (loaded lazily on first open): header with 44px Close,
// Dark | Light | System mode selector, the five presets + Custom with 360-deg Hue spectrum
// and Hex input, live WCAG 2.1 + APCA pass telemetry across all themes, Density & Material
// simulation controls, Reset, and Breakthrough #4 cross-platform exporter (CSS | Tailwind v4 | Swift 6).
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { isRtl } from '../../../react/inert';
import tokens from '../data/tokens.json';
import {
  BRANDS,
  applySurfacePrefs,
  applyTheme,
  resolveMode,
  useSurfacePrefs,
  useTheme,
  type Brand,
  type Mode,
} from '../theme';
import { applyCustom, storedCustom, type Roles } from './accent-store';
import {
  deriveAccent,
  evaluateRoles,
  hueBase,
  normalizeHex,
  pickAtHue,
  presetCss,
  swiftThemeTokens,
  tailwindThemeCss,
  themeCss,
  type Check,
  type Derived,
  type HueBase,
  type ModeResult,
} from './accent';
import { trapTab } from './chunk';
import { CloseIcon } from './icons';

type Row = { name: string; dark: string; light: string; brands: Record<string, { dark: string; light: string }> };
type ExportFmt = 'css' | 'tailwind' | 'swift';

const TOKEN_ROWS = tokens as ReadonlyArray<Row>;
const rowOf = (name: string) => TOKEN_ROWS.find((t) => t.name === name)!;
const ACCENT = rowOf('--accent');
const ACCENT_HOVER = rowOf('--accent-hover');
const ACCENT_INK = rowOf('--accent-ink');

const presetVal = (row: Row, brand: Brand, mode: 'dark' | 'light') => (brand && row.brands[brand] ? row.brands[brand][mode] : row[mode]);
const presetAccent = (brand: Brand, mode: 'dark' | 'light') => presetVal(ACCENT, brand, mode);
const presetRoles = (brand: Brand, mode: 'dark' | 'light'): Roles => ({
  accent: presetVal(ACCENT, brand, mode),
  hover: presetVal(ACCENT_HOVER, brand, mode),
  ink: presetVal(ACCENT_INK, brand, mode),
});

const OPTIONS: ReadonlyArray<{ value: Brand; label: string }> = [...BRANDS, { value: 'custom', label: 'Custom' }];
const MODES: ReadonlyArray<{ value: Mode; label: string }> = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
];
const EXPORT_FMTS: ReadonlyArray<{ value: ExportFmt; label: string }> = [
  { value: 'css', label: 'CSS' },
  { value: 'tailwind', label: 'Tailwind v4' },
  { value: 'swift', label: 'Swift 6' },
];

async function copyString(text: string, fallbackFocus: HTMLElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* Clipboard API refused: fall back to off-screen textarea. */
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.className = 'sr-only';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  fallbackFocus?.focus();
  return ok;
}

function ModeBlock({ mode, r, pick }: { mode: 'dark' | 'light'; r: ModeResult; pick: string }) {
  const ink = r.checks[0];
  return (
    <section className="moderesult" data-mode-result={mode} aria-label={mode === 'dark' ? 'Dark' : 'Light'}>
      <div className="mr-hd">
        <b>{mode === 'dark' ? 'Dark' : 'Light'}</b>
        <span className="inkchip" style={{ background: r.accent, color: r.ink }} aria-hidden="true">Aa</span>
        <code className="mono">{r.accent}</code>
        <span className={`badge ${ink.pass ? 'ok' : 'bad'}`}>Lc {Math.round(ink.apca)}</span>
        {r.adjusted && <span className="badge neutral">Adjusted</span>}
        {r.adjusted && <span className="mono muted">from {pick}</span>}
      </div>
      <ul className="checks">
        {r.checks.map((c, i) => {
          const p = r.pickChecks[i];
          return (
            <li key={c.id} data-check={c.id}>
              <span className="ck-l">{c.label}</span>
              {r.adjusted && <span className={`ck-v${p.pass ? '' : ' fail'}`}>{p.ratio.toFixed(2)} {p.pass ? 'Pass' : 'Fail'}</span>}
              <span className={`ck-v${c.pass ? '' : ' fail'}`}>{c.ratio.toFixed(2)} {c.pass ? 'Pass' : 'Fail'}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PresetSummary({ mode, roles, checks }: { mode: 'dark' | 'light'; roles: Roles; checks: Check[] }) {
  const ink = checks[0];
  const allPass = checks.every((c) => c.pass);
  return (
    <div className="cpop-proof-row" data-preset-proof={mode}>
      <span className="cpop-proof-mode">{mode === 'dark' ? 'Dark' : 'Light'}</span>
      <span className="inkchip" style={{ background: roles.accent, color: roles.ink }} aria-hidden="true">Aa</span>
      <code className="mono">{roles.accent}</code>
      <span className="cpop-proof-metrics mono">
        {ink.ratio.toFixed(1)}:1 · Lc {Math.round(ink.apca)}
      </span>
      <span className={`badge ${allPass ? 'ok' : 'bad'}`}>{allPass ? 'Pass' : 'Fail'}</span>
    </div>
  );
}

function CustomControls({ d, onPick }: { d: Derived; onPick: (hex: string) => void }) {
  const [text, setText] = useState(d.pick);
  const [invalid, setInvalid] = useState(false);
  const hueId = useId();
  const hexId = useId();
  const [base, setBase] = useState<HueBase>(() => hueBase(d.pick));
  const [hue, setHue] = useState(() => hueBase(d.pick).slider);
  const fromSlider = useRef<string | null>(null);

  useEffect(() => {
    setText((t) => (normalizeHex(t) === d.pick ? t : d.pick));
    setInvalid(false);
    if (fromSlider.current === d.pick) return;
    const b = hueBase(d.pick);
    setBase(b);
    setHue(b.slider);
  }, [d.pick]);

  const onHue = (v: number) => {
    setHue(v);
    const next = pickAtHue(base, v);
    fromSlider.current = next;
    if (next !== d.pick) onPick(next);
  };
  const onHex = (v: string) => {
    setText(v);
    const full = /^#?[0-9a-fA-F]{6}$/.test(v.trim()) ? normalizeHex(v) : null;
    setInvalid(!normalizeHex(v));
    if (full && full !== d.pick) onPick(full);
  };
  const commitHex = () => {
    const hex = normalizeHex(text);
    setInvalid(!hex);
    if (hex && hex !== d.pick) onPick(hex);
  };

  return (
    <div className="custom">
      <div className="custom-in">
        <div className="field">
          <label htmlFor={hueId}>Hue</label>
          <input
            id={hueId}
            className="cpop-hue"
            type="range"
            min={0}
            max={359}
            step={1}
            value={hue}
            aria-label="Hue"
            aria-valuetext={`${hue} degrees`}
            onChange={(e) => onHue(Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor={hexId}>Hex</label>
          <input
            id={hexId}
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={7}
            value={text}
            aria-label="Hex"
            aria-invalid={invalid || undefined}
            onChange={(e) => onHex(e.target.value)}
            onBlur={commitHex}
            onKeyDown={(e) => { if (e.key === 'Enter') commitHex(); }}
          />
        </div>
      </div>
      <ModeBlock mode="dark" r={d.dark} pick={d.pick} />
      <ModeBlock mode="light" r={d.light} pick={d.pick} />
    </div>
  );
}

export default function ColorPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const theme = useTheme();
  const prefs = useSurfacePrefs();
  const [derived, setDerived] = useState<Derived | null>(() => {
    const s = theme.brand === 'custom' ? storedCustom() : null;
    return s ? deriveAccent(s.pick) : null;
  });
  const [fmt, setFmt] = useState<ExportFmt>('css');
  const [copied, setCopied] = useState('');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyBtn = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);

  /* Mounted = opened: focus the checked swatch radio. */
  useEffect(() => { group.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus(); }, []);
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);

  const pickCustom = (hex: string) => {
    const d = deriveAccent(hex);
    setDerived(d);
    applyCustom(d);
  };

  const choose = (b: Brand) => {
    if (b !== 'custom') { applyTheme({ ...theme, brand: b }); return; }
    const s = storedCustom();
    pickCustom(s?.pick ?? presetAccent(theme.brand === 'custom' ? '' : theme.brand, 'dark'));
  };

  const onRadioKey = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const dir = isRtl(group.current) ? -1 : 1;
    const step = e.key === 'ArrowRight' ? dir : e.key === 'ArrowLeft' ? -dir : e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? OPTIONS.length - 1 : step ? (i + step + OPTIONS.length) % OPTIONS.length : -1;
    if (to < 0) return;
    e.preventDefault();
    choose(OPTIONS[to].value);
    group.current?.querySelectorAll<HTMLElement>('[role="radio"]')[to]?.focus();
  };

  const resolvedMode = resolveMode(theme.mode);
  const swatch = (b: Brand) => {
    if (b !== 'custom') return presetAccent(b, resolvedMode);
    const s = storedCustom();
    return s ? s[resolvedMode].accent : undefined;
  };
  const d = theme.brand === 'custom' ? derived : null;

  const activeRoles = useMemo(() => {
    if (d) return { slug: 'custom', dark: d.dark as Roles, light: d.light as Roles };
    const b: Brand = theme.brand === 'custom' ? '' : theme.brand;
    return { slug: b, dark: presetRoles(b, 'dark'), light: presetRoles(b, 'light') };
  }, [d, theme.brand]);

  const presetProof = useMemo(() => {
    if (d) return null;
    return {
      dark: evaluateRoles('dark', activeRoles.dark),
      light: evaluateRoles('light', activeRoles.light),
    };
  }, [d, activeRoles]);

  const exportText = useMemo(() => {
    if (fmt === 'css') return d ? themeCss(d) : presetCss(activeRoles.slug, activeRoles.dark, activeRoles.light);
    if (fmt === 'tailwind') return tailwindThemeCss(activeRoles.slug, activeRoles.dark, activeRoles.light);
    return swiftThemeTokens(activeRoles.slug, activeRoles.dark, activeRoles.light);
  }, [fmt, d, activeRoles]);

  const setNotice = (msg: string) => {
    setCopied(msg);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(''), 1600);
  };

  const onCopy = async () => {
    const ok = await copyString(exportText, copyBtn.current);
    setNotice(ok ? 'Copied' : 'Copy failed');
  };

  const onReset = () => {
    applyTheme({ brand: '', mode: 'dark' });
    applySurfacePrefs({ density: 'default', reducedTransparency: false, highContrast: false, gazeOff: false });
    setNotice('Reset');
  };

  return (
    <div
      id={id}
      ref={box}
      className="menu-list panel colorpop"
      role="dialog"
      aria-modal="true"
      aria-label="Accent and Theme"
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; } trapTab(e, box.current); }}
    >
      <div className="grab" aria-hidden="true" />
      <div className="popover-hd cpop-hd">
        <span className="cpop-title">Accent &amp; Theme</span>
        <button type="button" className="btn btn-ghost icon cpop-close" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className="cpop-group">
        <span className="grouplabel">Accent</span>
        <div className="swatches" role="radiogroup" aria-label="Accent" ref={group}>
          {OPTIONS.map((o, i) => {
            const on = theme.brand === o.value;
            const bg = swatch(o.value);
            return (
              <button
                // recipe-ok: accent swatch radio; the contract has no swatch picker part
                key={o.value || 'signature'}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                className="swatchbtn"
                onClick={() => choose(o.value)}
                onKeyDown={(e) => onRadioKey(e, i)}
              >
                <i className={`swatch${bg ? '' : ' swatch-none'}`} style={bg ? { background: bg } : undefined} aria-hidden="true" />
                <span>{o.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {d ? (
        <CustomControls d={d} onPick={pickCustom} />
      ) : (
        presetProof && (
          <div className="cpop-proof" aria-label="Contrast proof">
            <PresetSummary mode="dark" roles={activeRoles.dark} checks={presetProof.dark} />
            <PresetSummary mode="light" roles={activeRoles.light} checks={presetProof.light} />
          </div>
        )
      )}

      <div className="cpop-group">
        <span className="grouplabel">Mode</span>
        <div className="seg cpop-seg" role="group" aria-label="Color mode">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={theme.mode === m.value}
              className={theme.mode === m.value ? 'on' : undefined}
              onClick={() => applyTheme({ ...theme, mode: m.value })}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="cpop-group cpop-material">
        <span className="grouplabel">Material</span>
        <div className="seg cpop-seg" role="group" aria-label="Material">
          <button
            type="button"
            aria-pressed={!prefs.reducedTransparency}
            className={!prefs.reducedTransparency ? 'on' : undefined}
            onClick={() => applySurfacePrefs({ ...prefs, reducedTransparency: false })}
          >
            Spatial Glass
          </button>
          <button
            type="button"
            aria-pressed={prefs.reducedTransparency}
            className={prefs.reducedTransparency ? 'on' : undefined}
            onClick={() => applySurfacePrefs({ ...prefs, reducedTransparency: true })}
          >
            Reduced
          </button>
        </div>
      </div>

      <div className="cpop-prefs">
        <div className="cpop-group">
          <span className="grouplabel">Density</span>
          <div className="seg cpop-seg" role="group" aria-label="Density">
            <button
              type="button"
              aria-pressed={prefs.density === 'default'}
              className={prefs.density === 'default' ? 'on' : undefined}
              onClick={() => applySurfacePrefs({ ...prefs, density: 'default' })}
            >
              Default
            </button>
            <button
              type="button"
              aria-pressed={prefs.density === 'compact'}
              className={prefs.density === 'compact' ? 'on' : undefined}
              onClick={() => applySurfacePrefs({ ...prefs, density: 'compact' })}
            >
              Compact
            </button>
          </div>
        </div>
        <div className="cpop-group">
          <span className="grouplabel">Gaze optics</span>
          <div className="seg cpop-seg" role="group" aria-label="Gaze optics">
            <button
              type="button"
              aria-pressed={!prefs.gazeOff}
              className={!prefs.gazeOff ? 'on' : undefined}
              onClick={() => applySurfacePrefs({ ...prefs, gazeOff: false })}
            >
              On
            </button>
            <button
              type="button"
              aria-pressed={!!prefs.gazeOff}
              className={prefs.gazeOff ? 'on' : undefined}
              onClick={() => applySurfacePrefs({ ...prefs, gazeOff: true })}
            >
              Off
            </button>
          </div>
        </div>
      </div>

      <div className="cpop-group cpop-export">
        <span className="grouplabel">Export tokens</span>
        <div className="seg cpop-seg" role="group" aria-label="Token export format">
          {EXPORT_FMTS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={fmt === f.value}
              className={fmt === f.value ? 'on' : undefined}
              onClick={() => setFmt(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
        {fmt === 'swift' && (
          <div className="cpop-d12">
            <span className="badge neutral">D12</span>
            <span className="muted">Web glass omitted · Apple native Liquid Glass</span>
          </div>
        )}
        <pre className="cpop-code"><code>{exportText}</code></pre>
      </div>

      <div className="colorpop-ft">
        <button type="button" className="btn btn-ghost sm" onClick={onReset}>Reset</button>
        <span className="muted cpop-status" role="status" aria-live="polite">{copied}</span>
        <button ref={copyBtn} type="button" className="btn btn-secondary sm" onClick={onCopy}>Copy theme</button>
      </div>
    </div>
  );
}
