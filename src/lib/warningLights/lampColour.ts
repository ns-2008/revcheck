import type { LampColour } from './classes';

export interface LampReading {
  colour: LampColour;
  /** Share of the framed area that is lit in this colour, 0–1. */
  area: number;
}

/** What each lamp colour generally means on a dashboard (ISO 2575 convention). */
export const COLOUR_MEANING: Record<LampColour, string> = {
  red: 'Red usually means stop as soon as it is safe.',
  amber: 'Amber usually means have it checked soon.',
  green: 'Green usually means a system is switched on, not a fault.',
  blue: 'Blue usually means a system is switched on, such as high beam.',
};

const band = (hue: number): LampColour | null => {
  if (hue >= 340 || hue < 17) return 'red';
  if (hue < 60) return 'amber';
  if (hue >= 80 && hue < 170) return 'green';
  if (hue >= 190 && hue < 256) return 'blue';
  return null;
};

/**
 * Read the lamp colour from real photo pixels (RGB, row-major).
 *
 * A lit dashboard lamp is a small, strongly coloured, bright area on a darker
 * background. When the picture does not look like that, this returns null
 * instead of guessing. It says nothing about which symbol is lit.
 */
export function readLampColour(rgb: Uint8Array): LampReading | null {
  const pixels = Math.floor(rgb.length / 3);
  if (pixels === 0) return null;
  const weight: Record<LampColour, number> = { red: 0, amber: 0, green: 0, blue: 0 };
  const count: Record<LampColour, number> = { red: 0, amber: 0, green: 0, blue: 0 };
  const brightness = new Uint32Array(256);
  let coloured = 0;
  let colouredWeight = 0;
  let colouredValue = 0;

  for (let i = 0; i < pixels * 3; i += 3) {
    const r = rgb[i]!;
    const g = rgb[i + 1]!;
    const b = rgb[i + 2]!;
    const max = Math.max(r, g, b);
    const chroma = max - Math.min(r, g, b);
    brightness[max]!++;
    if (max < 110 || chroma < max * 0.55) continue; // dim, grey or washed out
    let hue = max === r ? ((g - b) / chroma) * 60 : max === g ? (2 + (b - r) / chroma) * 60 : (4 + (r - g) / chroma) * 60;
    if (hue < 0) hue += 360;
    coloured++;
    colouredValue += max;
    const w = (chroma / 255) * (max / 255);
    colouredWeight += w;
    const c = band(hue);
    if (!c) continue;
    weight[c] += w;
    count[c]++;
  }

  const area = coloured / pixels;
  if (area < 0.004 || area > 0.6) return null; // nothing lit, or the whole scene is coloured

  // The lamp must stand out from its surroundings.
  let seen = 0;
  let median = 0;
  while (median < 255 && (seen += brightness[median]!) < pixels / 2) median++;
  if (median > (colouredValue / coloured) * 0.65) return null;

  const colour = (Object.keys(weight) as LampColour[]).reduce((a, b) => (weight[b] > weight[a] ? b : a));
  if (weight[colour] < colouredWeight * 0.6) return null; // several colours at once
  return { colour, area: count[colour] / pixels };
}
