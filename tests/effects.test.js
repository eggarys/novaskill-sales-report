import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleSpectrum, computeRingIntensity } from '../src/effects.js';

test('sampleSpectrum returns valid RGB channels across wrapping phase', () => {
  for (const t of [-0.4, 0, 0.25, 0.5, 0.75, 1.3]) {
    const rgb = sampleSpectrum(t);
    assert.equal(rgb.length, 3);
    for (const ch of rgb) {
      assert.ok(Number.isInteger(ch) && ch >= 0 && ch <= 255, `invalid channel ${ch} for t=${t}`);
    }
  }
});

test('computeRingIntensity peaks at ring radius and decays cleanly inward and outward', () => {
  const atPeak = computeRingIntensity(200, 200, 50, 80);
  const inside = computeRingIntensity(80, 200, 50, 80);
  const outside = computeRingIntensity(380, 200, 50, 80);
  assert.equal(atPeak, 1);
  assert.ok(inside < 0.01, `expected deep decay at center, got ${inside}`);
  assert.ok(outside < 0.01, `expected deep decay far outside, got ${outside}`);
});
