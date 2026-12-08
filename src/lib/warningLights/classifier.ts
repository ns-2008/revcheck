import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';
import type { TfliteModel } from 'react-native-fast-tflite';

import { MIN_CONFIDENCE, WARNING_LIGHT_CLASSES, type WarningLightClass } from './classes';
import { MODEL_ASSET } from './modelAsset';

export const INPUT_SIZE = 224;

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
  if (!getTflite()) return 'no-native-runtime';
  if (MODEL_ASSET === null) return 'no-model';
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

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64ToBytes(b64: string) {
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n =
      (B64.indexOf(clean[i]!) << 18) |
      (B64.indexOf(clean[i + 1]!) << 12) |
      ((B64.indexOf(clean[i + 2] ?? 'A') & 63) << 6) |
      (B64.indexOf(clean[i + 3] ?? 'A') & 63);
    out[o++] = (n >> 16) & 255;
    if (i + 2 < clean.length) out[o++] = (n >> 8) & 255;
    if (i + 3 < clean.length) out[o++] = n & 255;
  }
  return out.subarray(0, o);
}

/**
 * Crop the centre of the photo (the area inside the on-screen reticle),
 * resize to the model's input and return RGB pixels, row-major.
 */
async function photoToRgb(uri: string, width: number, height: number, cropFraction: number) {
  const side = Math.round(Math.min(width, height) * cropFraction);
  const ctx = ImageManipulator.manipulate(uri)
    .crop({ originX: Math.round((width - side) / 2), originY: Math.round((height - side) / 2), width: side, height: side })
    .resize({ width: INPUT_SIZE, height: INPUT_SIZE });
  const ref = await ctx.renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 1, base64: true });
  if (!saved.base64) throw new Error('Could not read the photo.');
  const decoded = jpeg.decode(base64ToBytes(saved.base64), { useTArray: true, formatAsRGBA: true });
  const rgb = new Uint8Array(INPUT_SIZE * INPUT_SIZE * 3);
  for (let p = 0, q = 0; p < decoded.data.length; p += 4) {
    rgb[q++] = decoded.data[p]!;
    rgb[q++] = decoded.data[p + 1]!;
    rgb[q++] = decoded.data[p + 2]!;
  }
  return rgb;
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

/** Classify a captured photo. Runs fully on the device. */
export async function classifyPhoto(
  photo: { uri: string; width: number; height: number },
  cropFraction = 0.6,
): Promise<Classification> {
  const model = await getModel();
  const rgb = await photoToRgb(photo.uri, photo.width, photo.height, cropFraction);

  const inputType = model.inputs[0]?.dataType;
  // The notebook bakes normalisation into the model, so it takes raw 0–255 values.
  const input = inputType === 'uint8' ? rgb : Float32Array.from(rgb);
  const [output] = await model.run([input.buffer as ArrayBuffer]);
  if (!output) throw new Error('The model returned no output.');

  return interpretOutput(output, model.outputs[0]?.dataType);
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