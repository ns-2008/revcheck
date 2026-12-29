import { type BufferGeometry } from 'three';

import { place, sheet, type Point } from './meshKit';

/**
 * The car's skin as mathematics: an original coupe, no real model copied.
 *
 * Front is +X, up is +Y, the driver's right is +Z. For every position along the
 * car, curves give the height, width and shoulder of its cross-section. Panels,
 * lamps and shut lines are all pieces cut from this one surface, so they line up.
 */

export const WHEEL = { front: 1.36, rear: -1.33, y: 0.345, radius: 0.345, track: 0.8 } as const;
const ARCH = 0.405;
const SILL = 0.17;
export const NOSE = 2.24;
export const TAIL = -2.2;
/** Where the hood, cabin opening and boot lid meet the shoulders. */
export const LID = 0.42;
export const COWL = 0.8;
export const BOOT = -1.0;

type Curve = readonly (readonly [number, number])[];

/** Smooth curve through points, without overshoot (monotone cubic). */
function through(curve: Curve, x: number) {
  const n = curve.length;
  if (x <= curve[0]![0]) return curve[0]![1];
  if (x >= curve[n - 1]![0]) return curve[n - 1]![1];
  let i = 0;
  while (x > curve[i + 1]![0]) i++;
  const slope = (k: number) => (curve[k + 1]![1] - curve[k]![1]) / (curve[k + 1]![0] - curve[k]![0]);
  const tangent = (k: number) => {
    if (k === 0) return slope(0);
    if (k === n - 1) return slope(n - 2);
    const a = slope(k - 1);
    const b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [x0, y0] = curve[i]!;
  const [x1, y1] = curve[i + 1]!;
  const h = x1 - x0;
  const t = (x - x0) / h;
  return (
    y0 * (1 + 2 * t) * (1 - t) ** 2 +
    h * tangent(i) * t * (1 - t) ** 2 +
    y1 * t * t * (3 - 2 * t) +
    h * tangent(i + 1) * t * t * (t - 1)
  );
}

const CENTRE: Curve = [[-2.2, 0.93], [-1.95, 0.97], [-1.3, 0.96], [-0.4, 0.93], [0.8, 0.92], [1.4, 0.85], [1.9, 0.74], [2.24, 0.62]];
const SHOULDER: Curve = [[-2.2, 0.8], [-1.9, 0.84], [-1.3, 0.87], [-0.5, 0.79], [0.3, 0.77], [0.9, 0.78], [1.36, 0.77], [1.9, 0.65], [2.24, 0.53]];
const WIDTH: Curve = [[-2.2, 0.86], [-1.8, 0.92], [-1.3, 0.955], [-0.5, 0.905], [0.3, 0.895], [0.9, 0.915], [1.36, 0.945], [1.8, 0.91], [2.24, 0.86]];

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** 1 along the car, falling to 0 at the ends: rounds the nose and tail in plan. */
function rounding(x: number) {
  const e = x > 1.7 ? (x - 1.7) / (NOSE - 1.7) : x < -1.95 ? (-1.95 - x) / (-1.95 - TAIL) : 0;
  return Math.sqrt(Math.max(0, 1 - Math.min(1, e) ** 2));
}

/** How far the hood has rolled over into the nose. */
function roll(x: number) {
  const e = Math.min(1, Math.max(0, (x - 1.92) / (NOSE - 1.92)));
  return 0.1 * (1 - Math.sqrt(1 - e * e));
}

const shoulder = (x: number) => through(SHOULDER, x) - 0.7 * roll(x);
const centre = (x: number) => through(CENTRE, x) - roll(x);

/** Bows the nose, so the front is curved rather than a flat plate. */
const bow = ([x, y, z]: Point): Point => [x - 0.3 * smooth((x - 1.78) / (NOSE - 1.78)) * z * z, y, z];

/** Half the car's width at a height on its side. */
function sideWidth(x: number, y: number) {
  const u = (y - SILL) / (shoulder(x) - SILL);
  const ends = x > 0 ? 0.36 : 0.2;
  let z = through(WIDTH, x) * (1 - ends + ends * rounding(x));
  z *= 1 - 0.085 * (1 - u) ** 2 - 0.045 * Math.max(0, u) ** 3; // tucked in below, leaning in above
  const door = smooth((x + 0.85) / 0.35) * (1 - smooth((x - 0.55) / 0.35));
  z -= 0.028 * door * Math.exp(-(((u - 0.4) / 0.2) ** 2)); // hollow along the doors
  for (const wheel of [WHEEL.front, WHEEL.rear]) {
    const d = Math.hypot(x - wheel, y - WHEEL.y);
    z += 0.022 * (1 - smooth((d - ARCH) / 0.16)); // flared arches
  }
  return z;
}

/** Bottom edge of the side: the sill, or the wheel arch. */
function edge(x: number, inArch: number | null) {
  if (inArch === null) return SILL;
  return WHEEL.y + Math.sqrt(Math.max(0, ARCH ** 2 - (x - inArch) ** 2));
}

/** Point on the side of the car. */
const side = (x: number, y: number): Point => bow([x, y, sideWidth(x, y)]);

/** Point on top: v runs from the shoulder (0) to the centre line (1). */
function top(x: number, v: number): Point {
  const s = shoulder(x);
  const a = Math.min(1, Math.max(0, v)) * (Math.PI / 2);
  return bow([x, s + (centre(x) - s) * Math.sin(a) ** 0.8, sideWidth(x, s) * Math.cos(a) ** 0.8]);
}

const E = 0.004;
/** Keep the sample points used for slopes on the surface. */
const ahead = (x: number) => (x > NOSE - 0.02 ? -1 : 1);

function solve(point: (x: number, t: number) => Point, x: number, t: number) {
  const d = ahead(x);
  const q = Math.min(1 - E, Math.max(E, t));
  // Slopes are taken slightly inside the edges, then moved back to the point.
  const p = point(x, t);
  const o = point(x, q);
  const along = point(x + d * E, q);
  const up = point(x, q + E * 0.5);
  const shift = (r: Point): Point => [p[0] + (r[0] - o[0]), p[1] + (r[1] - o[1]), p[2] + (r[2] - o[2])];
  const w = shift(along);
  return { point: p, along: d > 0 ? w : ([2 * p[0] - w[0], 2 * p[1] - w[1], 2 * p[2] - w[2]] as Point), up: shift(up) };
}

const span = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

/** Whole flank, from the bumper to the tail, with the wheel arches left open. */
export function flank(): BufferGeometry {
  const stations: { x: number; arch: number | null }[] = [];
  const plain = (a: number, b: number, n: number) => span(a, b, n).forEach((x) => stations.push({ x, arch: null }));
  const arch = (w: number) =>
    // Even steps round the circle, so the arch stays round at its ends.
    span(Math.PI, 0, 26).forEach((a) => stations.push({ x: w + ARCH * Math.cos(a), arch: w }));
  // Points bunch up at the ends, where the car curves fastest.
  span(Math.PI / 2, 0, 9).forEach((a) => stations.push({ x: -1.95 - (-1.95 - TAIL) * Math.sin(a), arch: null }));
  plain(-1.9, WHEEL.rear - ARCH, 3);
  arch(WHEEL.rear);
  plain(WHEEL.rear + ARCH, WHEEL.front - ARCH, 20);
  arch(WHEEL.front);
  plain(WHEEL.front + ARCH, 1.8, 1);
  span(0, Math.PI / 2, 14).forEach((a) => a > 0 && stations.push({ x: 1.8 + (NOSE - 1.8) * Math.sin(a), arch: null }));
  const rows = 14;
  return sheet(stations.length - 1, rows, (i, j) => {
    const { x, arch: w } = stations[i]!;
    const low = edge(x, w);
    const y = low + (shoulder(x) - low) * (j / rows);
    const d = ahead(x);
    const p = side(x, y);
    const q = side(x + d * E, y);
    return {
      point: p,
      along: d > 0 ? q : [2 * p[0] - q[0], 2 * p[1] - q[1], 2 * p[2] - q[2]],
      up: side(x, y + E),
    };
  });
}

/** Piece of the top skin between two stations, on the right-hand side. */
export function deck(x0: number, x1: number, v0: number, v1: number, columns = 24, rows = 10, offset = 0) {
  const ease = x1 >= NOSE ? (t: number) => Math.sin((t * Math.PI) / 2) : x0 <= TAIL ? (t: number) => 1 - Math.cos((t * Math.PI) / 2) : (t: number) => t;
  return sheet(
    columns,
    rows,
    (i, j) => solve(top, x0 + (x1 - x0) * ease(i / columns), v0 + ((v1 - v0) * j) / rows),
    offset,
  );
}

/** Patch lying on the flank, given as fractions of the height from sill to shoulder. */
export function sidePatch(x0: number, x1: number, u0: number, u1: number, offset: number, columns = 12, lean = 0) {
  return sheet(
    columns,
    3,
    (i, j) => {
      const u = u0 + ((u1 - u0) * j) / 3;
      const x = Math.min(NOSE - 0.001, Math.max(TAIL + 0.001, x0 + ((x1 - x0) * i) / columns + lean * (u - u0)));
      const y = SILL + (shoulder(x) - SILL) * u;
      const d = ahead(x);
      const p = side(x, y);
      const q = side(x + d * E, y);
      return { point: p, along: d > 0 ? q : [2 * p[0] - q[0], 2 * p[1] - q[1], 2 * p[2] - q[2]], up: side(x, y + E) };
    },
    offset,
  );
}

const BULGE = 0.05;
/** Height on the nose of a fraction of the side, so front details line up with sidePatch. */
export const noseHeight = (u: number) => SILL + (shoulder(NOSE) - SILL) * u;

/** Patch lying on the front of the car, from z0 to z1 across and y0 to y1 up. Leave z1 out to reach the corner. */
export function nosePatch(z0: number, z1: number | null, y0: number, y1: number, offset: number, columns = 16) {
  return sheet(columns, 2, (i, j) => {
    const y = y0 + ((y1 - y0) * j) / 2;
    const rim = sideWidth(NOSE, y);
    const at = (z: number, h: number): Point => bow([NOSE + BULGE * (1 - Math.min(1, (z / rim) ** 2)) + offset, h, z]);
    const right = z1 ?? rim;
    const z = right + ((z0 - right) * i) / columns;
    return { point: at(z, y), along: at(z - E, y), up: at(z, y + E) };
  });
}

/** Closes the nose (front) or tail with a gently domed panel. */
export function endCap(front: boolean): BufferGeometry {
  const x = front ? NOSE : TAIL;
  const n = 40;
  // Outline from the bottom right, over the top, to the bottom left.
  const outline = (t: number): [number, number] => {
    const right = t < 0.5;
    const k = right ? t * 2 : (1 - t) * 2;
    const s = shoulder(x);
    const p = k < 0.6 ? side(x, SILL + (s - SILL) * (k / 0.6)) : top(x, (k - 0.6) / 0.4);
    return [p[1], right ? p[2] : -p[2]];
  };
  const bulge = front ? BULGE : -0.03;
  const at = (i: number, r: number): Point => {
    const [y, z] = outline(i / n);
    const cy = 0.42;
    return bow([x + bulge * (1 - r ** 2), cy + (y - cy) * r, z * r]);
  };
  const g = sheet(n, 6, (i, j) => {
    const r = 1 - j / 6;
    const p = at(i, r);
    const flip = front ? 1 : -1;
    // Facing straight out, tipping outward near the rim so it blends into the sides.
    const tip = (front ? 0.12 : 0.3) * r ** 5;
    const [, y, z] = p;
    const len = Math.hypot(y - 0.42, z) || 1;
    const nx = flip;
    const ny = (tip * (y - 0.42)) / len;
    const nz = (tip * z) / len + (front ? 0.6 * z : 0); // 0.6 z is the slope of the bow
    // Two directions whose cross product is (nx, ny, nz).
    const a: Point = [-nz * nx, 0, 1];
    const b: Point = [ny * a[2] - nz * a[1], nz * a[0] - nx * a[2], nx * a[1] - ny * a[0]];
    return { point: p, along: [p[0] + a[0], p[1] + a[1], p[2] + a[2]], up: [p[0] - b[0], p[1] - b[1], p[2] - b[2]] };
  });
  if (front) {
    // The outline runs the other way round when seen from the front.
    const ix = g.index!;
    for (let i = 0; i < ix.count; i += 3) {
      const t = ix.getX(i + 1);
      ix.setX(i + 1, ix.getX(i + 2));
      ix.setX(i + 2, t);
    }
  }
  return place(g);
}

// ── Cabin: windscreen, roof and rear window in one sweep ──

export const CABIN = { front: 1.0, rear: -1.62 } as const;
const ROOF: Curve = [[-1.62, 0.955], [-1.35, 1.03], [-0.95, 1.16], [-0.5, 1.255], [-0.1, 1.285], [0.2, 1.265], [0.45, 1.185], [0.75, 1.03], [1.0, 0.905]];
const BASE: Curve = [[-1.62, 0.6], [-1.2, 0.71], [-0.5, 0.735], [0.3, 0.735], [0.75, 0.72], [1.0, 0.66]];

/** Point on the cabin: t runs from the base of the side window (0) to the centre of the roof (1). */
function cabin(x: number, t: number): Point {
  const roof = through(ROOF, x);
  const base = Math.min(roof - 0.02, top(x, LID)[1] - 0.01);
  const a = Math.min(1, Math.max(0, t)) * (Math.PI / 2);
  const lean = 0.2 * (roof - base); // side windows lean inward
  const k = Math.sin(a) ** 0.72;
  return [x, base + (roof - base) * k, (through(BASE, x) - lean * k) * Math.cos(a) ** 0.62];
}

export function cabinPatch(x0: number, x1: number, t0: number, t1: number, offset = 0, columns = 28, rows = 14) {
  return sheet(columns, rows, (i, j) => solve(cabin, x0 + ((x1 - x0) * i) / columns, t0 + ((t1 - t0) * j) / rows), offset);
}

/** Painted pillar: a slanted strip of the cabin surface. */
export function pillar(low: [number, number], high: [number, number], tHigh: number, offset: number) {
  return sheet(
    3,
    10,
    (i, j) => {
      const r = j / 10;
      const a = low[0] + (high[0] - low[0]) * r;
      const b = low[1] + (high[1] - low[1]) * r;
      return solve(cabin, a + ((b - a) * i) / 3, tHigh * r);
    },
    offset,
  );
}
