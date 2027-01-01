// Pure math and state tests for the 10 high-craft interaction primitives
// (react/high-craft-state.ts): spring stepping, gooey clustering, audio RMS,
// voice ring radial contours, elastic follow-through paths, 48-particle orb
// projections, and confirmation distortion wave envelope.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp01,
  createSpring1D,
  stepSpring,
  gooeyClusters,
  computeRmsLevel,
  syntheticSpeechBins,
  voiceRingPoints,
  voiceRingPath,
  followThroughPath,
  followThroughClipPath,
  thinkingOrbTarget,
  distortionScaleAt,
  levelToDb,
} from '../react/high-craft-state.ts';

test('clamp01 bounds values cleanly and guards NaN', () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(0), 0);
  assert.equal(clamp01(0.42), 0.42);
  assert.equal(clamp01(1.8), 1);
  assert.equal(clamp01(Number.NaN), 0);
});

test('stepSpring converges smoothly, clamps dt <= 0.032s, and snaps under reduced motion', () => {
  const s = createSpring1D(0);
  const bigStep = stepSpring(s, 1, 140, 18, 2.0, false);
  const clampedStep = stepSpring(createSpring1D(0), 1, 140, 18, 0.032, false);
  assert.equal(bigStep.value, clampedStep.value, 'dt must clamp to 0.032s for frame stability');
  assert.equal(bigStep.velocity, clampedStep.velocity);

  let cur = createSpring1D(0);
  for (let i = 0; i < 180; i++) {
    cur = stepSpring(cur, 1, 180, 26, 1 / 60, false);
  }
  assert.ok(Math.abs(cur.value - 1) < 0.002, `expected convergence near 1, got ${cur.value}`);
  assert.ok(Math.abs(cur.velocity) < 0.01, `expected velocity near 0, got ${cur.velocity}`);

  const snapped = stepSpring(createSpring1D(0.1, 4.2), 0.85, 140, 18, 1 / 60, true);
  assert.equal(snapped.value, 0.85);
  assert.equal(snapped.velocity, 0);
});

test('gooeyClusters computes connected components across pairwise distances', () => {
  const separate = gooeyClusters(
    [
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 200, y: 0 },
      { id: 'c', x: 400, y: 0 },
    ],
    76,
  );
  assert.equal(separate.clusters, 3);
  assert.equal(separate.mergedPairs, 0);

  const pair = gooeyClusters(
    [
      { id: 'a', x: 20, y: 20 },
      { id: 'b', x: 60, y: 20 },
      { id: 'c', x: 220, y: 20 },
    ],
    76,
  );
  assert.equal(pair.clusters, 2);
  assert.equal(pair.mergedPairs, 1);

  const chain = gooeyClusters(
    [
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 60, y: 0 },
      { id: 'c', x: 120, y: 0 },
    ],
    76,
  );
  assert.equal(chain.clusters, 1);
  assert.equal(chain.mergedPairs, 2);

  const empty = gooeyClusters([], 76);
  assert.equal(empty.clusters, 0);
  assert.equal(empty.mergedPairs, 0);
});

test('computeRmsLevel returns 0 for silence (128), scales linearly, and clamps to 1', () => {
  const silence = new Uint8Array(64).fill(128);
  assert.equal(computeRmsLevel(silence), 0);
  assert.equal(computeRmsLevel(new Uint8Array(0)), 0);

  const half = new Uint8Array(64);
  half.fill(160); // (160 - 128) / 128 = 0.25 -> * 3 = 0.75
  assert.ok(Math.abs(computeRmsLevel(half) - 0.75) < 0.001);

  const loud = new Uint8Array(64).fill(255);
  assert.equal(computeRmsLevel(loud), 1);
});

test('syntheticSpeechBins and voiceRingPoints produce deterministic closed finite contours', () => {
  const binsA = syntheticSpeechBins(1.25, 64);
  const binsB = syntheticSpeechBins(1.25, 64);
  assert.equal(binsA.length, 64);
  assert.deepEqual([...binsA], [...binsB]);
  assert.ok(binsA.every((v) => v >= 0 && v <= 255));

  const flatPts = voiceRingPoints(new Uint8Array(64).fill(0), 64, 64, 38, 18, 64);
  const activePts = voiceRingPoints(new Uint8Array(64).fill(255), 64, 64, 38, 18, 64);
  assert.equal(flatPts.length, 64);
  assert.equal(activePts.length, 64);
  for (let i = 0; i < 64; i++) {
    assert.ok(Number.isFinite(flatPts[i].x) && Number.isFinite(flatPts[i].y));
    const rFlat = Math.hypot(flatPts[i].x - 64, flatPts[i].y - 64);
    const rActive = Math.hypot(activePts[i].x - 64, activePts[i].y - 64);
    assert.ok(rActive > rFlat + 16, `expected active radius > flat radius at bin ${i}`);
  }

  const d = voiceRingPath(activePts);
  assert.ok(d.startsWith('M '));
  assert.ok(d.endsWith(' Z'));
});

test('followThroughPath and followThroughClipPath emit exact quadratic curves and vertical fallback', () => {
  assert.equal(followThroughPath(0.5, 0.5, 0.5), 'M 50 0 Q 50 50 50 100');
  assert.equal(followThroughPath(0.4, 0.65, 0.35), 'M 40 0 Q 65 50 35 100');
  assert.equal(followThroughClipPath(0.4, 0.65, 0.35), 'M 40 0 Q 65 50 35 100 L 100 100 L 100 0 Z');
  assert.equal(followThroughPath(-1, 2, 0.5), 'M 0 0 Q 100 50 50 100');
});

test('thinkingOrbTarget handles idle, working ring, and 3D Fibonacci globe bounds', () => {
  const idle = thinkingOrbTarget(0, 48, 'idle', 0, 36);
  assert.equal(idle.x, 0);
  assert.equal(idle.y, 0);

  const radii = [];
  for (let i = 0; i < 48; i++) {
    const p = thinkingOrbTarget(i, 48, 'working', 0.8, 36);
    radii.push(Math.hypot(p.x, p.y));
    assert.ok(p.alpha > 0 && p.alpha <= 1);
    assert.ok(p.scale > 0);
  }
  for (const r of radii) {
    assert.ok(Math.abs(r - 36) < 0.01, `working ring radius drifted: ${r}`);
  }

  let minDepth = Infinity;
  let maxDepth = -Infinity;
  let alphaAtMin = 0;
  let alphaAtMax = 0;
  for (let i = 0; i < 48; i++) {
    const p = thinkingOrbTarget(i, 48, 'searching', 1.2, 36);
    assert.ok(Math.abs(p.x) <= 36.1 && Math.abs(p.y) <= 36.1, `globe point out of bounds: ${p.x}, ${p.y}`);
    if (p.z < minDepth) { minDepth = p.z; alphaAtMin = p.alpha; }
    if (p.z > maxDepth) { maxDepth = p.z; alphaAtMax = p.alpha; }
  }
  assert.ok(maxDepth > minDepth, 'expected non-flat z depth on Fibonacci globe');
  assert.ok(alphaAtMax > alphaAtMin, 'front particles must have higher opacity than back particles');

  const listening = thinkingOrbTarget(10, 48, 'listening', 0.5, 36);
  assert.ok(Number.isFinite(listening.x) && Number.isFinite(listening.y) && listening.scale > 0);
});

test('distortionScaleAt envelopes smoothly from 0 -> peak -> 0', () => {
  assert.equal(distortionScaleAt(0, 28), 0);
  assert.equal(distortionScaleAt(1, 28), 0);
  assert.ok(Math.abs(distortionScaleAt(0.5, 28) - 28) < 0.001);
  assert.ok(Math.abs(distortionScaleAt(0.25, 28) - Math.SQRT1_2 * 28) < 0.01);
  assert.equal(distortionScaleAt(-0.4, 28), 0);
  assert.equal(distortionScaleAt(1.4, 28), 0);
});

test('levelToDb formats normalized [0, 1] RMS audio levels into bounded tabular dB readouts', () => {
  assert.equal(levelToDb(0), '-60.0 dB');
  assert.equal(levelToDb(-1), '-60.0 dB');
  assert.equal(levelToDb(Number.NaN), '-60.0 dB');
  assert.equal(levelToDb(1), '0.0 dB');
  assert.equal(levelToDb(0.5), '-6.0 dB');
});
