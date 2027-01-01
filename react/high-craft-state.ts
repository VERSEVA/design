/**
 * Pure math and geometry helpers for the 10 VERSEVA Design high-craft
 * interaction primitives. Zero DOM, zero React, zero browser globals:
 * safe to import in Node tests and Server Components.
 */

export interface Spring1D {
  value: number;
  velocity: number;
}

export interface GooeyPoint {
  id: string;
  x: number;
  y: number;
}

export interface GooeyClusterSummary {
  clusters: number;
  mergedPairs: number;
  groups: string[][];
}

export interface RingPoint {
  x: number;
  y: number;
}

export type ThinkingOrbsState = 'idle' | 'working' | 'searching' | 'listening';

export interface OrbProjectedPoint {
  x: number;
  y: number;
  z: number;
  alpha: number;
  scale: number;
}

const GOLDEN_ANGLE = 2.399963229728653;
const MAX_DT_SEC = 0.032;

/** Clamp any finite number into [0, 1]; NaN becomes 0. */
export function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  if (n <= 0) return 0;
  if (n >= 1) return 1;
  return n;
}

/** Construct a 1D damped-spring state. */
export function createSpring1D(value = 0, velocity = 0): Spring1D {
  return { value, velocity };
}

/**
 * Semi-implicit Euler step for a 2nd-order damped spring.
 * Clamps dt <= 0.032s so backgrounded tabs never explode.
 * When reduced is true, snaps immediately to target with zero velocity.
 */
export function stepSpring(
  current: Spring1D,
  target: number,
  stiffness: number,
  damping: number,
  dtSec: number,
  reduced = false,
): Spring1D {
  if (reduced) return { value: target, velocity: 0 };
  const dt = Math.min(MAX_DT_SEC, Math.max(0, Number.isFinite(dtSec) ? dtSec : 0));
  if (dt === 0) return current;
  const force = (target - current.value) * stiffness;
  const drag = current.velocity * damping;
  const velocity = current.velocity + (force - drag) * dt;
  const value = current.value + velocity * dt;
  return { value, velocity };
}

/** Compute connected components of points whose Euclidean distance <= mergeThreshold. */
export function gooeyClusters(
  points: ReadonlyArray<GooeyPoint>,
  mergeThreshold: number,
): GooeyClusterSummary {
  const n = points.length;
  if (n === 0) return { clusters: 0, mergedPairs: 0, groups: [] };
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    let r = x;
    while (true) {
      const pr = parent[r];
      if (pr === undefined || pr === r) break;
      r = pr;
    }
    let cur = x;
    while (true) {
      const next = parent[cur];
      if (next === undefined || next === r) break;
      parent[cur] = r;
      cur = next;
    }
    return r;
  };
  let mergedPairs = 0;
  const thresholdSq = mergeThreshold * mergeThreshold;
  for (let i = 0; i < n; i++) {
    const pi = points[i];
    if (!pi) continue;
    for (let j = i + 1; j < n; j++) {
      const pj = points[j];
      if (!pj) continue;
      const dx = pi.x - pj.x;
      const dy = pi.y - pj.y;
      if (dx * dx + dy * dy <= thresholdSq) {
        const ra = find(i);
        const rb = find(j);
        if (ra !== rb) {
          parent[rb] = ra;
          mergedPairs++;
        }
      }
    }
  }
  const buckets = new Map<number, string[]>();
  for (let i = 0; i < n; i++) {
    const pi = points[i];
    if (!pi) continue;
    const root = find(i);
    const list = buckets.get(root);
    if (list) list.push(pi.id);
    else buckets.set(root, [pi.id]);
  }
  const groups = [...buckets.values()];
  return { clusters: groups.length, mergedPairs, groups };
}

/** Compute normalized [0, 1] RMS level from Web Audio byte time-domain samples (128 = silence). */
export function computeRmsLevel(samples: ArrayLike<number>, gain = 3): number {
  const len = samples.length;
  if (len === 0) return 0;
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const sample = samples[i] ?? 128;
    const centered = (sample - 128) / 128;
    sum += centered * centered;
  }
  return clamp01(Math.sqrt(sum / len) * gain);
}

/** Deterministic procedural speech-envelope spectrum used when no HTMLMediaElement is attached. */
export function syntheticSpeechBins(timeSec: number, binCount = 64): Uint8Array {
  const count = Math.max(8, Math.floor(binCount));
  const out = new Uint8Array(count);
  const cadence = 0.52 + 0.34 * Math.sin(timeSec * 3.1) + 0.14 * Math.sin(timeSec * 7.4);
  for (let i = 0; i < count; i++) {
    const u = (i / count) * Math.PI * 2;
    const lobeA = 0.5 + 0.5 * Math.sin(u * 3 - timeSec * 4.2);
    const lobeB = 0.5 + 0.5 * Math.sin(u * 5 + timeSec * 2.7);
    const energy = clamp01(cadence * (0.45 * lobeA + 0.35 * lobeB + 0.2));
    out[i] = Math.round(energy * 235);
  }
  return out;
}

/** Project frequency bins [0..255] onto closed circular contour coordinates. */
export function voiceRingPoints(
  bins: ArrayLike<number>,
  cx: number,
  cy: number,
  baseRadius: number,
  amplitude: number,
  segments = 64,
): RingPoint[] {
  const seg = Math.max(8, Math.floor(segments));
  const binLen = bins.length;
  const points: RingPoint[] = [];
  for (let i = 0; i < seg; i++) {
    const angle = (i / seg) * Math.PI * 2 - Math.PI / 2;
    const raw = binLen > 0 ? (bins[i % binLen] ?? 0) : 0;
    const norm = clamp01(raw / 255);
    const r = baseRadius + norm * amplitude;
    points.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }
  return points;
}

/** Serialize closed ring points as an SVG path string. */
export function voiceRingPath(points: ReadonlyArray<RingPoint>): string {
  const first = points[0];
  if (!first) return '';
  const fmt = (n: number) => Number(n.toFixed(2));
  const parts = [`M ${fmt(first.x)} ${fmt(first.y)}`];
  for (let i = 1; i < points.length; i++) {
    const pt = points[i];
    if (!pt) continue;
    parts.push(`L ${fmt(pt.x)} ${fmt(pt.y)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

/** Quadratic divider path across a 0..100 normalized viewBox (top, mid, bot in [0, 1]). */
export function followThroughPath(top: number, mid: number, bot: number): string {
  const fmt = (n: number) => Number((clamp01(n) * 100).toFixed(2));
  return `M ${fmt(top)} 0 Q ${fmt(mid)} 50 ${fmt(bot)} 100`;
}

/** Closed SVG clip-path covering the right-hand "after" region of the split stage. */
export function followThroughClipPath(top: number, mid: number, bot: number): string {
  return `${followThroughPath(top, mid, bot)} L 100 100 L 100 0 Z`;
}

/** Target coordinates and depth styling for one particle in the ThinkingOrbs formation. */
export function thinkingOrbTarget(
  index: number,
  total: number,
  state: ThinkingOrbsState,
  timeSec: number,
  radius = 36,
): OrbProjectedPoint {
  if (state === 'idle' || total <= 0) {
    return { x: 0, y: 0, z: 0, alpha: 0, scale: 0.6 };
  }
  if (state === 'working') {
    const angle = (index / total) * Math.PI * 2 + timeSec * 1.45;
    const wave = (index / total + timeSec * 0.45) % 1;
    const alpha = 0.28 + 0.72 * (0.5 + 0.5 * Math.cos(wave * Math.PI * 2));
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: 0,
      alpha: clamp01(alpha),
      scale: 0.78 + 0.34 * (0.5 + 0.5 * Math.cos(wave * Math.PI * 2)),
    };
  }
  const denom = Math.max(1, total - 1);
  const yNorm = 1 - (index / denom) * 2;
  const ringR = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
  const yawSpeed = state === 'listening' ? 0.55 : 0.42;
  const breath = state === 'listening' ? 1 + 0.08 * Math.sin(timeSec * 3.4) : 1;
  const theta = index * GOLDEN_ANGLE + timeSec * yawSpeed;
  const x3 = Math.cos(theta) * ringR;
  const z3 = Math.sin(theta) * ringR;
  const tilt = 0.32;
  const yTilt = yNorm * Math.cos(tilt) - z3 * Math.sin(tilt);
  const zTilt = yNorm * Math.sin(tilt) + z3 * Math.cos(tilt);
  const depth = clamp01((zTilt + 1) * 0.5);
  return {
    x: x3 * radius * breath,
    y: yTilt * radius * breath,
    z: zTilt,
    alpha: 0.26 + depth * 0.74,
    scale: 0.62 + depth * 0.58,
  };
}

/** Smooth sine displacement scale envelope over normalized progress t in [0, 1]. */
export function distortionScaleAt(progress: number, maxScale = 28): number {
  if (!Number.isFinite(progress) || progress <= 0 || progress >= 1) return 0;
  return Math.sin(progress * Math.PI) * maxScale;
}

/** Format normalized [0, 1] RMS level into a bounded tabular decibel readout. */
export function levelToDb(level: number): string {
  const clamped = clamp01(level);
  if (clamped <= 0.001) return '-60.0 dB';
  const db = Math.max(-60, 20 * Math.log10(clamped));
  return `${db.toFixed(1)} dB`;
}
