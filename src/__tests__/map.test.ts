import { describe, expect, it } from '@jest/globals';

import { DEFAULT_USER_PIN, MECHANICS } from '@/data/revcheck';
import { distanceKm } from '@/lib/location';
import { isFarFromSamples, pinHint, samplesAround } from '@/lib/mapHint';
import { fit, metresToPixels, project, TILE, tilesAround, unproject } from '@/lib/mercator';

const BENGALURU = { latitude: 12.9716, longitude: 77.5946 };

describe('map maths', () => {
  it('puts a known place on the right OpenStreetMap tile', () => {
    // Null Island is the middle of the world; the tile numbers follow OpenStreetMap's published formula.
    expect(project({ latitude: 0, longitude: 0 }, 1)).toEqual({ x: TILE, y: TILE });
    const p = project(BENGALURU, 13);
    const rad = (BENGALURU.latitude * Math.PI) / 180;
    expect(Math.floor(p.x / TILE)).toBe(Math.floor(((BENGALURU.longitude + 180) / 360) * 2 ** 13));
    expect(Math.floor(p.y / TILE)).toBe(Math.floor(((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * 2 ** 13));
  });

  it('goes to pixels and back without moving', () => {
    const back = unproject(project(BENGALURU, 15), 15);
    expect(back.latitude).toBeCloseTo(BENGALURU.latitude, 6);
    expect(back.longitude).toBeCloseTo(BENGALURU.longitude, 6);
  });

  it('covers the whole screen with tiles', () => {
    const centre = project(BENGALURU, 14);
    const tiles = tilesAround(centre, 390, 500, 14);
    for (const [dx, dy] of [[-195, -250], [195, -250], [-195, 250], [195, 250]] as const) {
      const x = Math.floor((centre.x + dx) / TILE);
      const y = Math.floor((centre.y + dy) / TILE);
      expect(tiles.some((t) => t.x === x && t.y === y)).toBe(true);
    }
    expect(new Set(tiles.map((t) => t.key)).size).toBe(tiles.length);
  });

  it('frames every place inside the padding, and copes with places far apart', () => {
    const near = [BENGALURU, { latitude: 12.93, longitude: 77.65 }];
    const view = fit(near, 390, 500, 56);
    const c = project(view.center, view.zoom);
    for (const place of near) {
      const p = project(place, view.zoom);
      expect(Math.abs(p.x - c.x)).toBeLessThanOrEqual(390 / 2 - 56 + 1);
      expect(Math.abs(p.y - c.y)).toBeLessThanOrEqual(500 / 2 - 56 + 1);
    }
    expect(fit([BENGALURU, { latitude: 51.5, longitude: -0.12 }], 390, 500, 56).zoom).toBe(3);
  });

  it('draws distances to scale', () => {
    const a = project(BENGALURU, 15);
    const b = project({ ...BENGALURU, longitude: BENGALURU.longitude + 0.01 }, 15);
    const metres = 0.01 * 111_320 * Math.cos((BENGALURU.latitude * Math.PI) / 180);
    expect(metresToPixels(metres, BENGALURU.latitude, 15)).toBeCloseTo(b.x - a.x, 0);
  });

  it('leaves the sample mechanics alone near Bengaluru', () => {
    expect(samplesAround(MECHANICS, BENGALURU)).toBe(MECHANICS);
  });

  it('places them around a driver far away, at the same distances, and says so', () => {
    const london = { latitude: 51.5072, longitude: -0.1276 };
    samplesAround(MECHANICS, london).forEach((m, i) => {
      const original = distanceKm(MECHANICS[i]!.coordinate, DEFAULT_USER_PIN);
      expect(Math.abs(distanceKm(m.coordinate, london) - original)).toBeLessThan(0.1);
      expect(m.routeToPin).toHaveLength(MECHANICS[i]!.routeToPin.length);
    });
    expect(pinHint('found', isFarFromSamples(london))).toBe('Your location · Sample mechanics, placed around you');
    expect(pinHint('found', isFarFromSamples(BENGALURU))).toBe('Your location · Sample mechanics');
  });

  it('only mentions phone settings on a phone', () => {
    expect(pinHint('denied', false)).toMatch(/Settings/);
    expect(pinHint('denied', false, true)).not.toMatch(/Settings/);
  });
});
