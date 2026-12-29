/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'fs';
import jpeg from 'jpeg-js';
import { join } from 'path';

import { resultSeverity, resultSource } from '@/data/diagnostics';
import { WARNING_LIGHT_CLASSES } from '@/lib/warningLights/classes';
import { readLampColour } from '@/lib/warningLights/lampColour';
import { matchedResult, symbolChoices } from '@/lib/warningLights/symbolMatch';

const SIZE = 224;
type RGB = [number, number, number];

/** A lamp-like disc with a soft edge and sensor noise on a dark panel. */
function lamp(colour: RGB, { radius = 40, background = [18, 18, 20] as RGB, noise = 12 } = {}) {
  const out = new Uint8Array(SIZE * SIZE * 3);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * noise;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const d = Math.hypot(x - SIZE / 2, y - SIZE / 2);
      const t = Math.min(1, Math.max(0, (radius + 8 - d) / 16));
      for (let c = 0; c < 3; c++) {
        const v = background[c]! + (colour[c]! - background[c]!) * t + random();
        out[(y * SIZE + x) * 3 + c] = Math.max(0, Math.min(255, v));
      }
    }
  }
  return out;
}

/** Square crop of a photograph in the app, sampled to the same size the camera uses. */
function photo(file: string, cx: number, cy: number, side: number) {
  const img = jpeg.decode(readFileSync(join(__dirname, '../../assets/images', file)), { useTArray: true, maxMemoryUsageInMB: 1024 });
  const out = new Uint8Array(SIZE * SIZE * 3);
  const s = side * Math.min(img.width, img.height);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const sx = Math.floor(cx * img.width + (x / SIZE - 0.5) * s);
      const sy = Math.floor(cy * img.height + (y / SIZE - 0.5) * s);
      const i = (Math.min(img.height - 1, Math.max(0, sy)) * img.width + Math.min(img.width - 1, Math.max(0, sx))) * 4;
      out.set([img.data[i]!, img.data[i + 1]!, img.data[i + 2]!], (y * SIZE + x) * 3);
    }
  }
  return out;
}

describe('reading a lamp colour from pixels', () => {
  it.each([
    ['red', [235, 40, 30]],
    ['red', [240, 30, 70]], // red LEDs often photograph slightly pink
    ['amber', [250, 160, 30]],
    ['amber', [255, 200, 60]],
    ['green', [40, 220, 90]],
    ['blue', [40, 90, 245]],
  ] as [string, RGB][])('reads %s from %j', (name, rgb) => {
    expect(readLampColour(lamp(rgb))?.colour).toBe(name);
  });
  it('still reads a small lamp', () => {
    expect(readLampColour(lamp([235, 40, 30], { radius: 12 }))?.colour).toBe('red');
  });

  it('refuses to guess when no lamp is visible', () => {
    expect(readLampColour(lamp([20, 20, 22]))).toBeNull(); // dark panel
    expect(readLampColour(lamp([250, 250, 250]))).toBeNull(); // white glare
    expect(readLampColour(lamp([235, 40, 30], { radius: 400 }))).toBeNull(); // everything red
    expect(readLampColour(lamp([235, 40, 30], { background: [200, 200, 200] }))).toBeNull(); // red thing in daylight
    expect(readLampColour(new Uint8Array(0))).toBeNull();
  });
  it('refuses when two colours are equally present', () => {
    const red = lamp([235, 40, 30]);
    const blue = lamp([40, 90, 245]);
    const half = red.length / 2;
    const mixed = Uint8Array.from(red, (v, i) => (i < half ? v : blue[i]!));
    expect(readLampColour(mixed)).toBeNull();
  });
  it('works on a real photograph of red instrument lighting', () => {
    expect(readLampColour(photo('gauges-night.jpg', 0.5, 0.5, 0.6))?.colour).toBe('red');
  });
});

describe('matching a symbol', () => {
  it('offers every known symbol, with the lamp colour first', () => {
    expect(symbolChoices(null)).toHaveLength(WARNING_LIGHT_CLASSES.length - 1);
    const red = symbolChoices('red');
    expect(red).toHaveLength(WARNING_LIGHT_CLASSES.length - 1);
    expect(red[0]!.colours).toContain('red');
    expect(red.at(-1)!.colours).not.toContain('red');
    expect(symbolChoices('amber')[0]!.colours).toContain('amber');
  });
  it('is labelled an estimate and says the driver made the match', () => {
    const oil = WARNING_LIGHT_CLASSES.find((c) => c.id === 'oil_pressure')!;
    const r = matchedResult(oil, 'red');
    expect(resultSource(r)).toBe('estimate');
    expect(resultSeverity(r)).toBe('critical');
    expect(r.frequencySignature).toContain('matched by you');
    expect(JSON.stringify(r)).not.toMatch(/\d+% match/);
  });
});
