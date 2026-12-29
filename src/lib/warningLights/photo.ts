import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';

/** From a captured photo to raw pixels. Works on phones and in browsers. */
export const INPUT_SIZE = 224;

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

export interface PhotoInfo {
  uri: string;
  width: number;
  height: number;
}

/**
 * Fraction of the photo's short side that the on-screen reticle covers.
 * The preview fills the viewport ("cover"), so part of the photo is off-screen.
 * Pure, so it is unit-tested.
 */
export function reticleCropFraction(
  photo: { width: number; height: number },
  viewport: { width: number; height: number },
  reticle: number,
) {
  if (!viewport.width || !viewport.height || !photo.width || !photo.height) return 0.6;
  const scale = Math.max(viewport.width / photo.width, viewport.height / photo.height);
  const side = reticle / scale;
  return Math.min(1, Math.max(0.05, side / Math.min(photo.width, photo.height)));
}

export interface PreparedPhoto {
  rgb: Uint8Array;
  prepareMs: number;
}

/** Crop and resize a captured photo into model input. Works without the model, so the camera path can be tested in Expo Go. */
export async function preparePhoto(photo: PhotoInfo, cropFraction = 0.6): Promise<PreparedPhoto> {
  const t0 = Date.now();
  const rgb = await photoToRgb(photo.uri, photo.width, photo.height, cropFraction);
  return { rgb, prepareMs: Date.now() - t0 };
}

/** The smallest size on offer that is still sharp enough, such as "1920x1080". */
export function modestPictureSize(sizes: string[]): string | undefined {
  return sizes
    .map((size) => ({ size, sides: size.split('x').map(Number) }))
    .filter(({ sides }) => sides.length === 2 && Math.min(...sides) >= 1000)
    .sort((a, b) => a.sides[0]! * a.sides[1]! - b.sides[0]! * b.sides[1]!)[0]?.size;
}
