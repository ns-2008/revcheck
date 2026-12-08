import type { WarningLightClass } from './classes';

/** On-device TFLite is native only. The web preview reports the model as unavailable. */
export const INPUT_SIZE = 224;

export interface Prediction {
  cls: WarningLightClass;
  probability: number;
}

export type Classification =
  | { status: 'recognised'; top: Prediction; alternatives: Prediction[] }
  | { status: 'unsure'; alternatives: Prediction[] }
  | { status: 'not-a-light'; top: Prediction };

export type Availability = 'ready' | 'no-native-runtime' | 'no-model';
export function recognitionAvailability(): Availability {
  return 'no-native-runtime';
}

export function isModelInstalled() {
  return false;
}

export interface PhotoInfo {
  uri: string;
  width: number;
  height: number;
}

export function reticleCropFraction(
  photo: { width: number; height: number },
  viewport: { width: number; height: number },
  reticle: number,
) {
  if (!viewport.width || !viewport.height || !photo.width || !photo.height) return 0.6;
  const scale = Math.max(viewport.width / photo.width, viewport.height / photo.height);
  return Math.min(1, Math.max(0.05, reticle / scale / Math.min(photo.width, photo.height)));
}

export interface PreparedPhoto {
  rgb: Uint8Array;
  prepareMs: number;
}

export async function preparePhoto(): Promise<PreparedPhoto> {
  throw new Error('Warning-light recognition runs on the phone app only.');
}

export interface ClassifyResult {
  classification: Classification;
  prepareMs: number;
  inferenceMs: number;
}

export async function classifyPhoto(): Promise<ClassifyResult> {
  throw new Error('Warning-light recognition runs on the phone app only.');
}
