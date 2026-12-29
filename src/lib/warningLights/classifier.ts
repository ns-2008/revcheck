import { TurboModuleRegistry } from 'react-native';
import type { TfliteModel } from 'react-native-fast-tflite';

import { MIN_CONFIDENCE, WARNING_LIGHT_CLASSES, type WarningLightClass } from './classes';
import { MODEL_ASSET } from './modelAsset';
import { preparePhoto, type PhotoInfo } from './photo';

export { preparePhoto, reticleCropFraction } from './photo';

export interface Prediction {
  cls: WarningLightClass;
  probability: number;
}

export type Classification =
  | { status: 'recognised'; top: Prediction; alternatives: Prediction[] }
  | { status: 'unsure'; alternatives: Prediction[] }
  | { status: 'not-a-light'; top: Prediction };

let modelPromise: Promise<TfliteModel> | null = null;

type FastTflite = typeof import('react-native-fast-tflite');
let tflite: FastTflite | null | undefined;

/**
 * Load the TFLite native module lazily. Expo Go does not include it, and
 * importing it there throws, so the scanner checks availability first.
 */
function getTflite(): FastTflite | null {
  if (tflite !== undefined) return tflite;
  // Check for the native module first: requiring the library without it (Expo Go)
  // throws inside module init, which the dev error overlay reports even when caught.
  if (!TurboModuleRegistry.get('NitroModules')) {
    tflite = null;
    return tflite;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    tflite = require('react-native-fast-tflite') as FastTflite;
  } catch {
    tflite = null;
  }
  return tflite;
}

export type Availability = 'ready' | 'no-native-runtime' | 'no-model';

/** Whether recognition can run in this build. */
export function recognitionAvailability(): Availability {
  // Checked first: without a model there is no reason to load native AI code,
  // which could take the whole app down as soon as the camera screen opens.
  if (MODEL_ASSET === null) return 'no-model';
  if (!getTflite()) return 'no-native-runtime';
  return 'ready';
}

export function isModelInstalled() {
  return MODEL_ASSET !== null;
}

function getModel() {
  if (MODEL_ASSET === null) throw new Error('Warning-light model is not installed.');
  const lib = getTflite();
  if (!lib) throw new Error('Recognition needs the RevCheck development build.');
  modelPromise ??= lib.loadTensorflowModel(MODEL_ASSET, []).then((m) => {
    const out = m.outputs[0]?.shape ?? [];
    const n = out[out.length - 1];
    if (n !== WARNING_LIGHT_CLASSES.length) {
      throw new Error(`Model has ${n} outputs but RevCheck knows ${WARNING_LIGHT_CLASSES.length} classes. Retrain or update classes.ts.`);
    }
    return m;
  });
  modelPromise.catch(() => {
    modelPromise = null;
  });
  return modelPromise;
}

export function toProbabilities(raw: Float32Array) {
  // Accept either logits or probabilities.
  const sum = raw.reduce((a, b) => a + b, 0);
  const isProb = raw.every((v) => v >= 0 && v <= 1) && Math.abs(sum - 1) < 0.01;
  if (isProb) return Array.from(raw);
  const max = Math.max(...raw);
  const exps = Array.from(raw, (v) => Math.exp(v - max));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / total);
}

export interface ClassifyResult {
  classification: Classification;
  prepareMs: number;
  inferenceMs: number;
}

/** Classify a captured photo. Runs fully on the device. */
export async function classifyPhoto(photo: PhotoInfo, cropFraction = 0.6): Promise<ClassifyResult> {
  const model = await getModel();
  const { rgb, prepareMs } = await preparePhoto(photo, cropFraction);

  const inputType = model.inputs[0]?.dataType;
  // The notebook bakes normalisation into the model, so it takes raw 0–255 values.
  const input = inputType === 'uint8' ? rgb : Float32Array.from(rgb);
  const t0 = Date.now();
  const [output] = await model.run([input.buffer as ArrayBuffer]);
  const inferenceMs = Date.now() - t0;
  if (!output) throw new Error('The model returned no output.');

  return { classification: interpretOutput(output, model.outputs[0]?.dataType), prepareMs, inferenceMs };
}

/** Turn the model's raw output into a decision. Pure, so it is unit-tested. */
export function interpretOutput(output: ArrayBuffer, outType?: string): Classification {
  const raw = outType === 'uint8' ? Float32Array.from(new Uint8Array(output), (v) => v / 255) : new Float32Array(output);
  const probs = toProbabilities(raw);

  const ranked = probs
    .map((probability, i) => ({ cls: WARNING_LIGHT_CLASSES[i]!, probability }))
    .sort((a, b) => b.probability - a.probability);
  const top = ranked[0]!;
  const alternatives = ranked.filter((r) => r.cls.id !== 'other').slice(0, 3);

  if (top.cls.id === 'other' && top.probability >= MIN_CONFIDENCE) return { status: 'not-a-light', top };
  if (top.probability < MIN_CONFIDENCE) return { status: 'unsure', alternatives };
  return { status: 'recognised', top, alternatives: alternatives.filter((a) => a.cls.id !== top.cls.id) };
}