import type { Coordinate } from '@/lib/location';

/** The maths of web maps: places on Earth to pixels, and pixels to 256 px tiles. */
export const TILE = 256;
export const MIN_ZOOM = 3;
export const MAX_ZOOM = 17;

export interface Point {
  x: number;
  y: number;
}

/** Position in pixels on a flat world that is 256 x 2^zoom wide. */
export function project({ latitude, longitude }: Coordinate, zoom: number): Point {
  const world = TILE * 2 ** zoom;
  const s = Math.min(0.9999, Math.max(-0.9999, Math.sin((latitude * Math.PI) / 180)));
  return { x: ((longitude + 180) / 360) * world, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world };
}

export function unproject({ x, y }: Point, zoom: number): Coordinate {
  const world = TILE * 2 ** zoom;
  const n = Math.PI * (1 - (2 * y) / world);
  return { latitude: (Math.atan(Math.sinh(n)) * 180) / Math.PI, longitude: (x / world) * 360 - 180 };
}

export interface TileId {
  key: string;
  x: number;
  y: number;
}

/** Tiles that cover a screen centred on a point, plus a small margin so short drags show no gaps. */
export function tilesAround(centre: Point, width: number, height: number, zoom: number, margin = TILE / 2): TileId[] {
  const count = 2 ** zoom;
  const list: TileId[] = [];
  const from = (c: number, size: number) => Math.floor((c - size / 2 - margin) / TILE);
  const to = (c: number, size: number) => Math.floor((c + size / 2 + margin) / TILE);
  for (let y = Math.max(0, from(centre.y, height)); y <= Math.min(count - 1, to(centre.y, height)); y++) {
    for (let x = from(centre.x, width); x <= to(centre.x, width); x++) list.push({ key: `${zoom}/${x}/${y}`, x, y });
  }
  return list;
}

/** Closest view that shows every place inside the padding. */
export function fit(places: Coordinate[], width: number, height: number, padding: number) {
  const room = { w: Math.max(80, width - padding * 2), h: Math.max(80, height - padding * 2) };
  for (let zoom = 16; ; zoom--) {
    const p = places.map((c) => project(c, zoom));
    const xs = p.map((q) => q.x);
    const ys = p.map((q) => q.y);
    const box = { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
    if (zoom === MIN_ZOOM || (box.r - box.l <= room.w && box.b - box.t <= room.h)) {
      return { center: unproject({ x: (box.l + box.r) / 2, y: (box.t + box.b) / 2 }, zoom), zoom };
    }
  }
}

export const metresToPixels = (metres: number, latitude: number, zoom: number) =>
  metres / ((156543.034 * Math.cos((latitude * Math.PI) / 180)) / 2 ** zoom);
