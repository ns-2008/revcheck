import type { WarningLightClass } from './classes';
import type { PhotoInfo } from './photo';

export { preparePhoto, reticleCropFraction } from './photo';

/** The AI model is native only. Browsers read the lamp's colour, then the driver matches the symbol. */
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

export interface ClassifyResult {
  classification: Classification;
  prepareMs: number;
  inferenceMs: number;
}

export async function classifyPhoto(_photo: PhotoInfo, _cropFraction?: number): Promise<ClassifyResult> {
  throw new Error('Automatic recognition runs in the phone app only.');
}
