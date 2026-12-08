/**
 * Signal processing for engine-sound analysis. Pure functions, no React,
 * so they run anywhere and are unit-tested with synthetic signals.
 *
 * What this can measure from a phone microphone:
 *  - loudness and clipping (recording quality)
 *  - the frequency spectrum and MFCCs (a compact "timbre" fingerprint)
 *  - the dominant low-frequency periodicity, which for a running engine is
 *    usually the firing frequency, and from it an RPM estimate
 *  - how much that frequency and the loudness wander over the recording
 *
 * What it cannot do: identify a mechanical fault. Different faults can sound
 * alike and phone microphones vary, so results are measurements, not diagnoses.
 */

// ── FFT ───────────────────────────────────────────────────────────────

/** In-place iterative radix-2 FFT. `re`/`im` length must be a power of two. */
export function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  if (n & (n - 1)) throw new Error('FFT size must be a power of two');
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b]! * cr - im[b]! * ci;
        const ti = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - tr;
        im[b] = im[a]! - ti;
        re[a] = re[a]! + tr;
        im[a] = im[a]! + ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

export function nextPow2(n: number) {
  return 1 << Math.ceil(Math.log2(Math.max(2, n)));
}

/** Hann-windowed power spectrum of `x` (zero-padded to `size`). Returns size/2+1 bins. */
export function powerSpectrum(x: ArrayLike<number>, size = nextPow2(x.length)) {
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  const n = Math.min(x.length, size);
  for (let i = 0; i < n; i++) re[i] = x[i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  fft(re, im);
  const out = new Float64Array(size / 2 + 1);
  for (let k = 0; k < out.length; k++) out[k] = (re[k]! * re[k]! + im[k]! * im[k]!) / n;
  return out;
}

// ── Level and quality ─────────────────────────────────────────────────

export function rms(x: ArrayLike<number>, start = 0, end = x.length) {
  let s = 0;
  for (let i = start; i < end; i++) s += x[i]! * x[i]!;
  return Math.sqrt(s / Math.max(1, end - start));
}

/** Level relative to digital full scale. 0 dBFS is the loudest the microphone can record. */
export function dbfs(value: number) {
  return 20 * Math.log10(Math.max(value, 1e-9));
}

export function clippingRatio(x: ArrayLike<number>, threshold = 0.99) {
  let c = 0;
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]!) >= threshold) c++;
  return c / Math.max(1, x.length);
}

// ── Resampling ────────────────────────────────────────────────────────

/** Downsample by an integer factor with a moving-average anti-alias filter. */
export function decimate(x: ArrayLike<number>, factor: number) {
  const out = new Float64Array(Math.floor(x.length / factor));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let j = 0; j < factor; j++) s += x[i * factor + j]!;
    out[i] = s / factor;
  }
  return out;
}

// ── Fundamental (firing) frequency ────────────────────────────────────

export interface PitchEstimate {
  /** Hz; null when no clear periodicity was found. */
  hz: number | null;
  /** 0..1, how much the chosen peak stands above the rest of the search band. */
  clarity: number;
}

/**
 * Harmonic summation over [minHz, maxHz]: each candidate frequency scores the
 * summed magnitude of its first `harmonics` multiples. Engine sound is rich
 * in harmonics of the firing frequency and phone microphones attenuate the
 * lowest frequencies, so this recovers the fundamental even when it is quiet.
 * The true fundamental collects all its harmonics; double it collects only
 * the even ones, and half of it only half of them, so octave errors are rare.
 *
 * `clarity` compares the winning score with the median candidate: noise has
 * no harmonic structure and scores close to 0.
 */
export function estimateFundamental(
  x: ArrayLike<number>,
  sampleRate: number,
  { minHz = 15, maxHz = 200, harmonics = 8 } = {},
): PitchEstimate {
  const size = nextPow2(x.length);
  const spec = powerSpectrum(x, size);
  const mag = spec.map(Math.sqrt);
  const binHz = sampleRate / size;
  const lo = Math.max(1, Math.floor(minHz / binHz));
  const hi = Math.min(Math.floor(maxHz / binHz), Math.floor((mag.length - 2) / harmonics));
  if (hi <= lo + 2) return { hz: null, clarity: 0 };

  const scores = new Float64Array(hi + 1);
  for (let k = lo; k <= hi; k++) {
    let s = 0;
    for (let h = 1; h <= harmonics; h++) {
      // Allow for slight smearing: take the strongest bin near each harmonic.
      const c = k * h;
      const r = Math.max(1, Math.round(h / 2));
      let m = 0;
      for (let j = c - r; j <= c + r; j++) if (mag[j]! > m) m = mag[j]!;
      s += m;
    }
    scores[k] = s;
  }
  let best = lo;
  for (let k = lo; k <= hi; k++) if (scores[k]! > scores[best]!) best = k;

  const sorted = Array.from(scores.subarray(lo, hi + 1)).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  const ratio = median > 0 ? scores[best]! / median : 0;
  const clarity = Math.max(0, Math.min(1, (ratio - 1.6) / 2.4));

  // Parabolic interpolation between neighbouring candidates for sub-bin accuracy.
  const a = scores[best - 1] ?? scores[best]!;
  const b = scores[best]!;
  const c = scores[best + 1] ?? scores[best]!;
  const denom = a - 2 * b + c;
  const offset = denom === 0 ? 0 : Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom));
  return { hz: clarity > 0 ? (best + offset) * binHz : null, clarity };
}

/** Four-stroke engine: each cylinder fires once every two revolutions. */
export function firingHzToRpm(hz: number, cylinders: number) {
  return (hz * 120) / cylinders;
}

// ── Mel filterbank and MFCC ───────────────────────────────────────────

const hzToMel = (hz: number) => 2595 * Math.log10(1 + hz / 700);
const melToHz = (mel: number) => 700 * (10 ** (mel / 2595) - 1);

export function melFilterbank(nFilters: number, fftSize: number, sampleRate: number, fMin = 20, fMax = sampleRate / 2) {
  const bins = fftSize / 2 + 1;
  const mMin = hzToMel(fMin);
  const mMax = hzToMel(fMax);
  const points = Array.from({ length: nFilters + 2 }, (_, i) =>
    Math.floor(((fftSize + 1) * melToHz(mMin + ((mMax - mMin) * i) / (nFilters + 1))) / sampleRate),
  );
  return Array.from({ length: nFilters }, (_, m) => {
    const f = new Float64Array(bins);
    const [l, c, r] = [points[m]!, points[m + 1]!, points[m + 2]!];
    for (let k = l; k < c; k++) f[k] = (k - l) / Math.max(1, c - l);
    for (let k = c; k <= r && k < bins; k++) f[k] = (r - k) / Math.max(1, r - c);
    return f;
  });
}

/** MFCCs of one frame (DCT-II of log mel energies). */
export function mfcc(frame: ArrayLike<number>, sampleRate: number, nCoeffs = 13, nFilters = 26, bank?: Float64Array[]) {
  const size = nextPow2(frame.length);
  const spec = powerSpectrum(frame, size);
  const filters = bank ?? melFilterbank(nFilters, size, sampleRate);
  const logE = filters.map((f) => {
    let s = 0;
    for (let k = 0; k < f.length; k++) s += f[k]! * spec[k]!;
    return Math.log(s + 1e-12);
  });
  const n = logE.length;
  return Array.from({ length: nCoeffs }, (_, i) => {
    let s = 0;
    for (let j = 0; j < n; j++) s += logE[j]! * Math.cos((Math.PI * i * (j + 0.5)) / n);
    return s;
  });
}

// ── Statistics ────────────────────────────────────────────────────────

export function mean(xs: number[]) {
  return xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
}

/** Coefficient of variation (standard deviation / mean). */
export function coefficientOfVariation(xs: number[]) {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  const v = xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1);
  return m === 0 ? 0 : Math.sqrt(v) / Math.abs(m);
}
