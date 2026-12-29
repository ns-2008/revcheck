import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Small helpers for building shapes in code. */

export const QUARTER = Math.PI / 2;

interface Placement {
  at?: readonly [number, number, number];
  rx?: number;
  ry?: number;
  rz?: number;
}

/** Position a geometry, then drop its index so any two can be merged. */
export function place(geometry: BufferGeometry, { at = [0, 0, 0], rx = 0, ry = 0, rz = 0 }: Placement = {}) {
  if (rz) geometry.rotateZ(rz);
  if (rx) geometry.rotateX(rx);
  if (ry) geometry.rotateY(ry);
  geometry.translate(at[0], at[1], at[2]);
  if (!geometry.index) return geometry;
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  return flat;
}

export function merge(parts: BufferGeometry[]) {
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Bevelled box: the rounded edges are what catch the rim light. */
export const casting = (w: number, h: number, d: number, bevel = 0.035) => new RoundedBoxGeometry(w, h, d, 2, bevel);
/** Plain box for details too small to show a bevel. */
export const bar = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
export const rod = (r: number, h: number, segments = 24) => new CylinderGeometry(r, r, h, segments);

export type Point = [number, number, number];

/**
 * A smooth sheet through `at(i, j)`. `along` and `up` are neighbouring points
 * on the same surface, used to work out which way it faces.
 */
export function sheet(
  columns: number,
  rows: number,
  at: (i: number, j: number) => { point: Point; along: Point; up: Point },
  offset = 0,
) {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const p = new Vector3();
  const a = new Vector3();
  const b = new Vector3();
  for (let i = 0; i <= columns; i++) {
    for (let j = 0; j <= rows; j++) {
      const s = at(i, j);
      p.set(...s.point);
      a.set(...s.along).sub(p);
      b.set(...s.up).sub(p);
      a.cross(b).normalize();
      p.addScaledVector(a, offset);
      position.push(p.x, p.y, p.z);
      normal.push(a.x, a.y, a.z);
      uv.push(0, 0);
      if (i < columns && j < rows) {
        const k = i * (rows + 1) + j;
        index.push(k, k + rows + 1, k + rows + 2, k, k + rows + 2, k + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** The same shape on the other side of the car. */
export function mirrored(geometry: BufferGeometry) {
  const g = geometry.clone();
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  for (let i = 0; i < p.count; i++) {
    p.setZ(i, -p.getZ(i));
    n.setZ(i, -n.getZ(i));
  }
  const ix = g.index!;
  for (let i = 0; i < ix.count; i += 3) {
    const t = ix.getX(i + 1);
    ix.setX(i + 1, ix.getX(i + 2));
    ix.setX(i + 2, t);
  }
  return g;
}

/** Both sides, ready to merge. */
export const pair = (g: BufferGeometry) => {
  const other = mirrored(g);
  return [place(g), place(other)];
};
