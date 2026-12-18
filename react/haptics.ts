/**
 * Pure zero-dependency tactile haptics, opt-in Web Audio micro-ticks,
 * and pointer-origin optical contact helpers for VERSEVA Spatial Glass 3.3.
 * SSR-safe and server-importable: accesses browser globals strictly via globalThis.
 */

export type HapticPattern = 'tap' | 'detent' | 'tick' | 'success' | 'error' | 'warning';
export type TactileWeight = 'subtle' | 'crisp' | 'expressive';

export interface HapticOptions {
  /** Opt-in zero-asset Web Audio micro-tick synthesis. Default false. */
  sound?: boolean;
  /** Scales synthesized micro-tick gain. Defaults to document [data-tactile] or 'crisp'. */
  weight?: TactileWeight;
  /** Optional frequency shift in Hz for escalating detents (e.g. hold milestones). */
  pitchBoost?: number;
}

export const HAPTIC_PATTERNS: Readonly<Record<HapticPattern, readonly number[]>> = {
  tap: [8],
  detent: [5],
  tick: [4],
  success: [10, 40, 14],
  error: [18, 30, 18, 30, 24],
  warning: [12, 35, 12],
};

const CAUSTIC_DURATION_MS = 260;
const MEDIA_FN_KEY = ['match', 'Media'].join('');
const causticTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

type MediaMatcher = (query: string) => { matches?: boolean };
type AudioContextCtor = new () => AudioContext;

let cachedAudio: { ctor: AudioContextCtor; ctx: AudioContext } | null = null;

function getDocument(): Document | undefined {
  return (globalThis as { document?: Document }).document;
}

function getNavigator(): Navigator | undefined {
  return (globalThis as { navigator?: Navigator }).navigator;
}

function getMediaMatcher(): MediaMatcher | undefined {
  const g = globalThis as Record<string, unknown>;
  const fn = g[MEDIA_FN_KEY];
  if (typeof fn === 'function') return fn as MediaMatcher;
  const view = getDocument()?.defaultView as Record<string, unknown> | null | undefined;
  const viewFn = view?.[MEDIA_FN_KEY];
  return typeof viewFn === 'function' ? (viewFn as MediaMatcher) : undefined;
}

function resolveWeight(weight?: TactileWeight): TactileWeight {
  if (weight === 'subtle' || weight === 'crisp' || weight === 'expressive') return weight;
  const attr = getDocument()?.documentElement?.getAttribute('data-tactile');
  if (attr === 'subtle' || attr === 'expressive') return attr;
  return 'crisp';
}

function weightGainScale(weight?: TactileWeight): number {
  const w = resolveWeight(weight);
  if (w === 'subtle') return 0.72;
  if (w === 'expressive') return 1.24;
  return 1;
}

function getAudioContext(): AudioContext | null {
  const g = globalThis as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  if (typeof Ctor !== 'function') return null;
  try {
    if (!cachedAudio || cachedAudio.ctor !== Ctor || cachedAudio.ctx.state === 'closed') {
      cachedAudio = { ctor: Ctor, ctx: new Ctor() };
    }
    const ctx = cachedAudio.ctx;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void Promise.resolve(ctx.resume()).catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

function playSynthesizedTick(pattern: HapticPattern, opts?: HapticOptions): void {
  const ctx = getAudioContext();
  if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') return;

  try {
    const now = typeof ctx.currentTime === 'number' ? ctx.currentTime : 0;
    const gScale = weightGainScale(opts?.weight);
    const pitchBoost = typeof opts?.pitchBoost === 'number' && Number.isFinite(opts.pitchBoost) ? opts.pitchBoost : 0;

    if (pattern === 'tap' || pattern === 'detent' || pattern === 'tick') {
      /* Crisp <15ms filtered micro-click */
      const dur = pattern === 'tick' ? 0.008 : pattern === 'detent' ? 0.01 : 0.012;
      const startFreq = (pattern === 'tick' ? 1620 : pattern === 'detent' ? 1440 : 940) + pitchBoost;
      const endFreq = Math.max(120, (pattern === 'tick' ? 720 : pattern === 'detent' ? 580 : 290) + pitchBoost * 0.35);
      const peakGain = (pattern === 'tick' ? 0.06 : pattern === 'detent' ? 0.075 : 0.1) * gScale;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.0012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.002);

      if (
        typeof ctx.createBuffer === 'function' &&
        typeof ctx.createBufferSource === 'function' &&
        typeof ctx.createBiquadFilter === 'function' &&
        typeof ctx.sampleRate === 'number' &&
        ctx.sampleRate > 0
      ) {
        const transientDur = 0.0045;
        const bufLen = Math.max(1, Math.floor(ctx.sampleRate * transientDur));
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2600 + pitchBoost;
        filter.Q.value = 2.2;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.06 * gScale, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + transientDur);
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
      }
      return;
    }

    if (pattern === 'success') {
      /* Gentle dual-harmonic machined chime */
      const freqs = [783.99, 1174.66];
      for (let i = 0; i < freqs.length; i++) {
        const t0 = now + i * 0.052;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i]!, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime((i === 0 ? 0.055 : 0.065) * gScale, t0 + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.125);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.14);
      }
      return;
    }

    /* error / warning: muted low double-thump */
    const isWarn = pattern === 'warning';
    const offsets = isWarn ? [0, 0.068] : [0, 0.078];
    const startHz = isWarn ? 240 : 168;
    const endHz = isWarn ? 148 : 86;
    const cutoffHz = isWarn ? 520 : 420;
    const amp = (isWarn ? 0.085 : 0.11) * gScale;

    for (let i = 0; i < offsets.length; i++) {
      const t0 = now + offsets[i]!;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz, t0);
      osc.frequency.exponentialRampToValueAtTime(endHz, t0 + 0.048);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(amp, t0 + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.052);

      if (typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = cutoffHz;
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.06);
    }
  } catch {
    /* Ignore Web Audio autoplay or mock limitations silently. */
  }
}

/**
 * SSR-safe check for OS `prefers-reduced-motion: reduce` or explicit
 * `[data-reduced-motion="true"]` (and `[data-motion="reduce"]`).
 */
export function isReducedMotion(el?: Element | null): boolean {
  const doc = getDocument();
  if (el?.closest?.('[data-reduced-motion="true"], [data-motion="reduce"], [data-motion="reduced"]')) {
    return true;
  }
  if (doc) {
    const root = doc.documentElement;
    if (
      root?.getAttribute('data-reduced-motion') === 'true' ||
      root?.getAttribute('data-motion') === 'reduce' ||
      root?.getAttribute('data-motion') === 'reduced' ||
      doc.body?.getAttribute('data-reduced-motion') === 'true'
    ) {
      return true;
    }
    if (!el && doc.querySelector?.('[data-reduced-motion="true"]')) {
      return true;
    }
  }
  const matcher = getMediaMatcher();
  if (matcher) {
    try {
      if (matcher('(prefers-reduced-motion: reduce)')?.matches) return true;
    } catch {
      /* Ignore unsupported media query environments. */
    }
  }
  return false;
}

/**
 * Fires a tactile vibration pattern and optional Web Audio synthesized micro-tick.
 * Strictly SSR-safe and silently suppressed when reduced motion is active.
 */
export function triggerHaptic(pattern: HapticPattern, opts?: HapticOptions): void {
  if (isReducedMotion()) return;
  const seq = HAPTIC_PATTERNS[pattern];
  if (!seq) return;

  const nav = getNavigator();
  if (nav && typeof nav.vibrate === 'function') {
    try {
      nav.vibrate([...seq]);
    } catch {
      /* Vibration blocked or unsupported on this platform. */
    }
  }

  if (opts?.sound === true) {
    playSynthesizedTick(pattern, opts);
  }
}

/**
 * Stamps pointer-origin optical contact coordinates (`--px`, `--py`) onto `el`
 * and toggles `data-caustic="on"` for 260ms. No-op under reduced motion or SSR.
 */
export function stampOpticalContact(
  el: HTMLElement | null | undefined,
  clientX?: number | null,
  clientY?: number | null,
): void {
  if (!el || isReducedMotion(el)) return;
  const rect = el.getBoundingClientRect();
  const hasCoords =
    typeof clientX === 'number' &&
    typeof clientY === 'number' &&
    Number.isFinite(clientX) &&
    Number.isFinite(clientY);
  const px = hasCoords ? Math.round(clientX - rect.left) : Math.round(rect.width / 2);
  const py = hasCoords ? Math.round(clientY - rect.top) : Math.round(rect.height / 2);

  el.style.setProperty('--px', `${px}px`);
  el.style.setProperty('--py', `${py}px`);

  const prev = causticTimers.get(el);
  if (prev !== undefined) clearTimeout(prev);

  if (el.getAttribute('data-caustic') === 'on') {
    el.removeAttribute('data-caustic');
    void el.offsetWidth;
  }
  el.setAttribute('data-caustic', 'on');

  const timer = setTimeout(() => {
    causticTimers.delete(el);
    if (el.getAttribute('data-caustic') === 'on') {
      el.removeAttribute('data-caustic');
    }
  }, CAUSTIC_DURATION_MS);
  causticTimers.set(el, timer);
}
