import { describe, expect, it } from '@jest/globals';

import { analyseEngineRecording, steadinessOf } from '../engineAnalysis';
import { coefficientOfVariation, estimateFundamental, fft, firingHzToRpm, mfcc } from '../dsp';

const SR = 48000;

/** Seeded PRNG so tests are deterministic. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32 - 0.5;
  };
}

/**
 * Synthetic idling engine: harmonics of the firing frequency with a weak
 * fundamental (as a phone mic would capture), plus noise. `wobble` makes the
 * firing frequency wander sinusoidally by that fraction.
 */
function engine({ hz, seconds = 10, wobble = 0, amp = 0.2, noise = 0.02, seed = 1 }: {
  hz: number;
  seconds?: number;
  wobble?: number;
  amp?: number;
  noise?: number;
  seed?: number;
}) {
  const n = Math.round(seconds * SR);
  const out = new Float32Array(n);
  const r = rng(seed);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = hz * (1 + wobble * Math.sin(2 * Math.PI * 0.4 * t));
    phase += (2 * Math.PI * f) / SR;
    let s = 0.15 * Math.sin(phase);
    for (let h = 2; h <= 8; h++) s += (1 / h) * Math.sin(h * phase + h);
    out[i] = amp * s * 0.5 + noise * r();
  }
  return out;
}

describe('fft', () => {
  it('finds a pure tone in the right bin', () => {
    const n = 1024;
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = Math.cos((2 * Math.PI * 64 * i) / n);
    fft(re, im);
    const mags = Array.from(re, (v, i) => Math.hypot(v, im[i]!));
    expect(mags.indexOf(Math.max(...mags.slice(0, n / 2)))).toBe(64);
  });
});

describe('firing frequency and RPM', () => {
  it('converts firing frequency to four-stroke RPM', () => {
    expect(firingHzToRpm(27.5, 4)).toBeCloseTo(825);
    expect(firingHzToRpm(40, 6)).toBeCloseTo(800);
  });

  it.each([
    [27.5, 4, 825],
    [40, 6, 800],
    [55, 4, 1650],
  ])('recovers %d Hz (%d cyl) from harmonics with a weak fundamental', (hz: number, cyl: number, rpm: number) => {
    const a = analyseEngineRecording(engine({ hz }), SR, cyl);
    expect(a.issues).toEqual([]);
    expect(a.firingHz).not.toBeNull();
    expect(Math.abs(a.firingHz! - hz) / hz).toBeLessThan(0.03);
    expect(Math.abs(a.rpm! - rpm) / rpm).toBeLessThan(0.03);
  });

  it('reports a steady idle as steady', () => {
    const a = analyseEngineRecording(engine({ hz: 27.5 }), SR, 4);
    expect(a.steadiness).toBe('steady');
  });

  it('reports a wandering idle as irregular', () => {
    const a = analyseEngineRecording(engine({ hz: 30, wobble: 0.12 }), SR, 4);
    expect(a.firingVariation).toBeGreaterThan(0.05);
    expect(a.steadiness).toBe('irregular');
  });

  it('does not invent a frequency from pure noise', () => {
    const r = rng(7);
    const noise = Float32Array.from({ length: SR * 8 }, () => 0.1 * r());
    const est = estimateFundamental(noise, SR / 24);
    expect(est.clarity).toBeLessThan(0.15);
    const a = analyseEngineRecording(noise, SR, 4);
    expect(a.rpm).toBeNull();
    expect(a.issues.map((i) => i.code)).toContain('no-periodicity');
  });
});

describe('quality gates', () => {
  it('rejects a recording that is too quiet', () => {
    const a = analyseEngineRecording(engine({ hz: 27.5, amp: 0.0002, noise: 0.00001 }), SR, 4);
    expect(a.issues.map((i) => i.code)).toContain('too-quiet');
    expect(a.rpm).toBeNull();
  });

  it('rejects a clipped recording', () => {
    const x = engine({ hz: 27.5, amp: 6 }).map((v) => Math.max(-1, Math.min(1, v)));
    const a = analyseEngineRecording(x, SR, 4);
    expect(a.issues.map((i) => i.code)).toContain('clipped');
    expect(a.rpm).toBeNull();
  });

  it('rejects a recording that is too short', () => {
    const a = analyseEngineRecording(engine({ hz: 27.5, seconds: 2 }), SR, 4);
    expect(a.issues.map((i) => i.code)).toContain('too-short');
  });
});

describe('features', () => {
  it('produces 13 finite MFCCs and 32 spectrum bands', () => {
    const a = analyseEngineRecording(engine({ hz: 27.5 }), SR, 4);
    expect(a.mfcc).toHaveLength(13);
    expect(a.mfcc.every(Number.isFinite)).toBe(true);
    expect(a.bands).toHaveLength(32);
  });

  it('MFCCs differ between different sounds', () => {
    const lowTone = Float32Array.from({ length: 2048 }, (_, i) => Math.sin((2 * Math.PI * 200 * i) / SR));
    const highTone = Float32Array.from({ length: 2048 }, (_, i) => Math.sin((2 * Math.PI * 3000 * i) / SR));
    const a = mfcc(lowTone, SR);
    const b = mfcc(highTone, SR);
    const dist = Math.hypot(...a.map((v, i) => v - b[i]!));
    expect(dist).toBeGreaterThan(5);
  });

  it('classifies steadiness thresholds', () => {
    expect(steadinessOf(0.01)).toBe('steady');
    expect(steadinessOf(0.03)).toBe('some-variation');
    expect(steadinessOf(0.08)).toBe('irregular');
    expect(coefficientOfVariation([10, 10, 10])).toBe(0);
  });
});
