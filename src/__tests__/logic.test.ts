import { describe, expect, it, jest } from '@jest/globals';

import { CRANK_R, PHASE, pistonHeight, ROD_L } from '@/components/three/kinematics';
import { resultSeverity, resultSeverityLabel, resultSource } from '@/data/diagnostics';
import { ACOUSTIC_SCENARIOS, WARNING_LIGHT_PRESETS, type DiagnosticResult } from '@/data/revcheck';
import { MIN_CONFIDENCE, WARNING_LIGHT_CLASSES } from '@/lib/warningLights/classes';

// The classifier imports native modules lazily; mock the image/JPEG libs so the pure parts load in Jest.
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));
// eslint-disable-next-line import/first
import { interpretOutput, reticleCropFraction, toProbabilities } from '@/lib/warningLights/classifier';

function probs(map: Record<string, number>) {
  const arr = new Float32Array(WARNING_LIGHT_CLASSES.length);
  const rest = 1 - Object.values(map).reduce((a, b) => a + b, 0);
  const others = WARNING_LIGHT_CLASSES.length - Object.keys(map).length;
  WARNING_LIGHT_CLASSES.forEach((c, i) => (arr[i] = map[c.id] ?? rest / others));
  return arr.buffer;
}

describe('engine kinematics', () => {
  it('piston is highest at top dead centre and lowest at bottom dead centre', () => {
    expect(pistonHeight(0)).toBeCloseTo(CRANK_R + ROD_L);
    expect(pistonHeight(Math.PI)).toBeCloseTo(ROD_L - CRANK_R);
  });
  it('stroke equals twice the crank throw', () => {
    expect(pistonHeight(0) - pistonHeight(Math.PI)).toBeCloseTo(2 * CRANK_R);
  });
  it('connecting rod length stays constant through the cycle', () => {
    for (let t = 0; t < 2 * Math.PI; t += 0.3) {
      const pinY = CRANK_R * Math.cos(t);
      const pinZ = CRANK_R * Math.sin(t);
      expect(Math.hypot(pistonHeight(t) - pinY, pinZ)).toBeCloseTo(ROD_L);
    }
  });
  it('uses the inline-four firing layout (pistons 1+4 opposite 2+3)', () => {
    expect(PHASE).toEqual([0, Math.PI, Math.PI, 0]);
  });
});

describe('warning-light classes', () => {
  it('are in alphabetical order, matching the training notebook', () => {
    const ids = WARNING_LIGHT_CLASSES.map((c) => c.id);
    expect(ids).toEqual([...ids].sort());
  });
  it('include an "other" class for rejecting non-warning images', () => {
    expect(WARNING_LIGHT_CLASSES.some((c) => c.id === 'other')).toBe(true);
  });
});

describe('model output interpretation', () => {
  it('names a light only above the confidence threshold', () => {
    const r = interpretOutput(probs({ oil_pressure: 0.9 }));
    expect(r.status).toBe('recognised');
    if (r.status === 'recognised') expect(r.top.cls.id).toBe('oil_pressure');
  });
  it('says it is unsure below the threshold', () => {
    const r = interpretOutput(probs({ oil_pressure: MIN_CONFIDENCE - 0.1, battery: 0.3 }));
    expect(r.status).toBe('unsure');
  });
  it('reports "not a light" when the other class wins', () => {
    expect(interpretOutput(probs({ other: 0.8 })).status).toBe('not-a-light');
  });
  it('accepts logits as well as probabilities', () => {
    const logits = new Float32Array(WARNING_LIGHT_CLASSES.length).fill(-2);
    logits[WARNING_LIGHT_CLASSES.findIndex((c) => c.id === 'abs')] = 6;
    const p = toProbabilities(logits);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    const r = interpretOutput(logits.buffer);
    expect(r.status === 'recognised' && r.top.cls.id).toBe('abs');
  });
});

describe('result labelling', () => {
  const base = ACOUSTIC_SCENARIOS[1]!;
  it('demo samples are always labelled demo', () => {
    expect(resultSource({ ...base, simulated: true })).toBe('demo');
    expect(resultSource({ ...WARNING_LIGHT_PRESETS[0]!.diagnostic, simulated: true })).toBe('demo');
  });
  it('warning-light presets stay demo even without the simulated flag', () => {
    expect(resultSource(WARNING_LIGHT_PRESETS[0]!.diagnostic)).toBe('demo');
  });
  it('model-recognised lights are labelled as estimates', () => {
    const r: DiagnosticResult = { ...WARNING_LIGHT_PRESETS[0]!.diagnostic, id: 'diag-model-abs', simulated: false };
    expect(resultSource(r)).toBe('estimate');
  });
  it('engine measurements are labelled measured and are never warnings', () => {
    const r: DiagnosticResult = {
      ...base,
      simulated: false,
      isCritical: false,
      measurements: { levelDbfs: -30, dominantHz: 110, firingHz: 27.5, rpm: 825, cylinders: 4, firingVariation: 0.01, mfcc: [] },
    };
    expect(resultSource(r)).toBe('measured');
    expect(resultSeverity(r)).toBe('info');
    expect(resultSeverityLabel(r)).toBe('Measurement');
  });
});

describe('reticle crop', () => {
  it('maps the on-screen reticle to the photo when the preview is cropped (cover)', () => {
    // 3024x4032 portrait photo in a 360x480 viewport: scale = 360/3024, reticle 220pt -> 1848px
    const f = reticleCropFraction({ width: 3024, height: 4032 }, { width: 360, height: 480 }, 220);
    expect(f * 3024).toBeCloseTo(1848, 0);
  });
  it('accounts for the hidden edges of a wide viewport', () => {
    const f = reticleCropFraction({ width: 3024, height: 4032 }, { width: 360, height: 300 }, 220);
    expect(f * 3024).toBeCloseTo(1848, 0); // width still governs the scale
  });
  it('falls back before layout is known', () => {
    expect(reticleCropFraction({ width: 100, height: 100 }, { width: 0, height: 0 }, 220)).toBe(0.6);
  });
});