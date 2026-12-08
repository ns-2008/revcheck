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

export function isModelInstalled() {
  return false;
}

export async function classifyPhoto(): Promise<Classification> {
  throw new Error('Warning-light recognition runs on the phone app only.');
}
