import {
  clippingRatio,
  coefficientOfVariation,
  dbfs,
  decimate,
  estimateFundamental,
  firingHzToRpm,
  mean,
  melFilterbank,
  mfcc,
  nextPow2,
  powerSpectrum,
  rms,
} from './dsp';

export const MIN_SECONDS = 5;
export const RECORD_SECONDS = 10;
const TOO_QUIET_DBFS = -50;
const MAX_CLIPPING = 0.01;
const MIN_CLARITY = 0.15;
/** Analysis rate after decimation: plenty for firing frequencies up to 200 Hz. */
const LOW_RATE_TARGET = 2000;

export type Steadiness = 'steady' | 'some-variation' | 'irregular';

export interface QualityIssue {
  code: 'too-short' | 'too-quiet' | 'clipped' | 'no-periodicity';
  message: string;
}

export interface EngineAnalysis {
  durationSec: number;
  sampleRate: number;
  /** Measured: average level in dBFS. */
  levelDbfs: number;
  /** Measured: share of samples at full scale. */
  clipping: number;
  /** Measured: strongest frequency in the audible spectrum, Hz. */
  dominantHz: number;
  /** Measured: dominant low-frequency periodicity, Hz (usually the firing frequency). */
  firingHz: number | null;
  firingClarity: number;
  /** Estimate: needs the cylinder count and assumes a four-stroke engine. */
  rpm: number | null;
  /** Measured: how much the firing frequency drifts between 1 s windows (0.02 = 2%). */
  firingVariation: number | null;
  /** Measured: how much loudness fluctuates between 100 ms windows. */
  levelVariation: number;
  steadiness: Steadiness | null;
  /** Measured: average MFCC vector, a fingerprint for comparing later recordings. */
  mfcc: number[];
  /** Coarse spectrum for display: 32 log-spaced bands from 20 Hz to 8 kHz, in dB. */
  bands: number[];
  issues: QualityIssue[];
}

export function steadinessOf(variation: number): Steadiness {
  if (variation < 0.02) return 'steady';
  if (variation < 0.05) return 'some-variation';
  return 'irregular';
}

export const STEADINESS_TEXT: Record<Steadiness, { title: string; note: string }> = {
  steady: { title: 'Steady', note: 'The firing rhythm stayed consistent through the recording.' },
  'some-variation': {
    title: 'Some variation',
    note: 'The rhythm wandered a little. This is common, for example while idle speed settles or the A/C cycles.',
  },
  irregular: {
    title: 'Irregular',
    note: 'The rhythm varied noticeably. An uneven idle has many possible causes; only an inspection can tell which.',
  },
};

/** Log-spaced band energies in dB for a compact spectrum display. */
export function spectrumBands(frame: ArrayLike<number>, sampleRate: number, count = 32, fMin = 20, fMax = 8000) {
  const size = nextPow2(frame.length);
  const spec = powerSpectrum(frame, size);
  const binHz = sampleRate / size;
  const top = Math.min(fMax, sampleRate / 2);
  return Array.from({ length: count }, (_, i) => {
    const a = fMin * (top / fMin) ** (i / count);
    const b = fMin * (top / fMin) ** ((i + 1) / count);
    let s = 0;
    let n = 0;
    for (let k = Math.max(1, Math.floor(a / binHz)); k <= Math.ceil(b / binHz) && k < spec.length; k++) {
      s += spec[k]!;
      n++;
    }
    return 10 * Math.log10(s / Math.max(1, n) + 1e-12);
  });
}

/** Analyse a mono recording. `cylinders` turns the firing frequency into an RPM estimate. */
export function analyseEngineRecording(samples: Float32Array, sampleRate: number, cylinders: number): EngineAnalysis {
  const durationSec = samples.length / sampleRate;
  const issues: QualityIssue[] = [];
  const levelDbfs = dbfs(rms(samples));
  const clipping = clippingRatio(samples);

  if (durationSec < MIN_SECONDS) issues.push({ code: 'too-short', message: `Record at least ${MIN_SECONDS} seconds.` });
  if (levelDbfs < TOO_QUIET_DBFS)
    issues.push({ code: 'too-quiet', message: 'Too quiet to analyse. Hold the phone closer to the engine bay.' });
  if (clipping > MAX_CLIPPING)
    issues.push({ code: 'clipped', message: 'Too loud: the microphone overloaded. Move the phone a little further away.' });

  // Dominant frequency and MFCC over 2048-sample frames (about 43 ms at 48 kHz).
  const frame = 2048;
  const hop = 4096;
  const bank = melFilterbank(26, frame, sampleRate);
  const coeffs: number[][] = [];
  const bandFrames: number[][] = [];
  let peakBinSum = new Float64Array(frame / 2 + 1);
  for (let i = 0; i + frame <= samples.length; i += hop) {
    const slice = samples.subarray(i, i + frame);
    coeffs.push(mfcc(slice, sampleRate, 13, 26, bank));
    const spec = powerSpectrum(slice, frame);
    peakBinSum = peakBinSum.map((v, k) => v + spec[k]!);
    if (bandFrames.length < 64) bandFrames.push(spectrumBands(slice, sampleRate));
  }
  let peak = 1;
  for (let k = 2; k < peakBinSum.length; k++) if (peakBinSum[k]! > peakBinSum[peak]!) peak = k;
  const dominantHz = (peak * sampleRate) / frame;
  const avgMfcc = coeffs.length ? coeffs[0]!.map((_, c) => mean(coeffs.map((v) => v[c]!))) : [];
  const bands = bandFrames.length ? bandFrames[0]!.map((_, b) => mean(bandFrames.map((f) => f[b]!))) : [];

  // Firing frequency: decimate, then harmonic summation over the whole
  // recording, and again on 1 s windows to measure drift.
  const factor = Math.max(1, Math.floor(sampleRate / LOW_RATE_TARGET));
  const low = decimate(samples, factor);
  const lowRate = sampleRate / factor;
  const overall = estimateFundamental(low, lowRate);
  let firingHz = overall.clarity >= MIN_CLARITY ? overall.hz : null;
  let firingVariation: number | null = null;
  if (firingHz) {
    const win = Math.round(lowRate);
    const perWindow: number[] = [];
    for (let i = 0; i + win <= low.length; i += Math.round(win / 2)) {
      const est = estimateFundamental(low.subarray(i, i + win), lowRate, {
        minHz: firingHz * 0.75,
        maxHz: firingHz * 1.33,
      });
      if (est.hz && est.clarity >= MIN_CLARITY / 2) perWindow.push(est.hz);
    }
    if (perWindow.length >= 3) {
      firingHz = mean(perWindow);
      firingVariation = coefficientOfVariation(perWindow);
    }
  } else if (!issues.length) {
    issues.push({
      code: 'no-periodicity',
      message: 'No clear engine rhythm found. Background noise may be masking it; try again with the engine idling.',
    });
  }

  // Loudness fluctuation over 100 ms windows.
  const w = Math.round(sampleRate / 10);
  const levels: number[] = [];
  for (let i = 0; i + w <= samples.length; i += w) levels.push(rms(samples, i, i + w));

  const usable = !issues.some((i) => i.code !== 'no-periodicity');
  return {
    durationSec,
    sampleRate,
    levelDbfs,
    clipping,
    dominantHz,
    firingHz: usable ? firingHz : null,
    firingClarity: overall.clarity,
    rpm: usable && firingHz ? firingHzToRpm(firingHz, cylinders) : null,
    firingVariation: usable ? firingVariation : null,
    levelVariation: coefficientOfVariation(levels),
    steadiness: usable && firingVariation !== null ? steadinessOf(firingVariation) : null,
    mfcc: avgMfcc,
    bands,
    issues,
  };
}
