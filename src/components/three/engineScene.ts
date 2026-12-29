import {
  Color,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Raycaster,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type Camera,
  type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import type { EnginePartId } from './engineParts';
import { CRANK_R, PHASE, pistonHeight, ROD_L } from './kinematics';

/**
 * An original, code-built inline-four engine (no third-party model), as plain
 * three.js objects so it can be unit-tested without a GPU.
 *
 * Kinematics are real: each piston's height is computed from crank angle with
 * the slider-crank equation, so pistons, rods and crank stay linked.
 *
 * Everything that moves together and shares a finish is merged into one mesh,
 * because each separate mesh costs a draw call (twice, with shadows).
 */

const BORE = 0.3; // piston radius
const PITCH = 0.82; // cylinder spacing along X
const CYL_X = [-1.5, -0.5, 0.5, 1.5].map((i) => i * PITCH);
const DECK_Y = 1.25; // top of the block

// Cinematic finishes: dark graphite and gunmetal for the castings, brushed
// silver only on the machined parts, so the eye goes to the mechanism.
const FINISHES = {
  graphite: { color: '#363637', metalness: 0.6, roughness: 0.42 },
  gunmetal: { color: '#48494a', metalness: 0.7, roughness: 0.36 },
  steel: { color: '#929394', metalness: 1, roughness: 0.32 },
  silver: { color: '#c6c7c8', metalness: 1, roughness: 0.24 },
  gloss: { color: '#16171a', metalness: 0.6, roughness: 0.2 },
  seal: { color: '#1a1b1d', metalness: 0.8, roughness: 0.4 },
} as const;
type Finish = keyof typeof FINISHES;

interface Placement {
  at?: readonly [number, number, number];
  rx?: number;
  rz?: number;
}

/** Position a geometry, then drop its index so any two can be merged. */
function place(geometry: BufferGeometry, { at = [0, 0, 0], rx = 0, rz = 0 }: Placement = {}) {
  if (rz) geometry.rotateZ(rz);
  if (rx) geometry.rotateX(rx);
  geometry.translate(at[0], at[1], at[2]);
  if (!geometry.index) return geometry;
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  return flat;
}

function merge(parts: BufferGeometry[]) {
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Bevelled box: the rounded edges are what catch the rim light. */
const casting = (w: number, h: number, d: number, bevel = 0.035) => new RoundedBoxGeometry(w, h, d, 2, bevel);
const rod = (r: number, h: number, segments = 24) => new CylinderGeometry(r, r, h, segments);
const QUARTER = Math.PI / 2;

interface PartMaterial {
  material: MeshStandardMaterial;
  base: Color;
}

export interface EnginePose {
  /** Crank angle in radians. */
  angle: number;
  /** 0 = assembled, 1 = fully separated. */
  explode: number;
}

export interface Engine {
  root: Group;
  setPose: (pose: EnginePose) => void;
  turn: (yaw: number, pitch: number) => void;
  /** Ease the highlight toward the selected part. Returns true while still changing. */
  highlight: (selected: EnginePartId | null, dt: number) => boolean;
  /** Part under a point in normalised device coordinates (-1..1), or null. */
  pick: (x: number, y: number, camera: Camera) => EnginePartId | null;
  dispose: () => void;
}

export function buildEngine(): Engine {
  const root = new Group();
  const geometries: BufferGeometry[] = [];
  const parts = new Map<EnginePartId, { group: Group; materials: Map<Finish, PartMaterial>; focus: number }>();

  const part = (id: EnginePartId) => {
    const group = new Group();
    group.userData.part = id;
    root.add(group);
    const entry = { group, materials: new Map<Finish, PartMaterial>(), focus: 0 };
    parts.set(id, entry);

    // Materials are shared inside a part but not between parts, so highlighting
    // one part cannot light up another.
    const add = (geometry: BufferGeometry, finish: Finish, parent: Object3D = group) => {
      let m = entry.materials.get(finish);
      if (!m) {
        const material = new MeshStandardMaterial({ ...FINISHES[finish], emissive: '#ffffff', emissiveIntensity: 0 });
        m = { material, base: material.color.clone() };
        entry.materials.set(finish, m);
      }
      if (!geometries.includes(geometry)) geometries.push(geometry);
      const mesh = new Mesh(geometry, m.material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    return { group, add };
  };

  // ── Cylinder block: walls open at the top to show the bores ──
  const block = part('block');
  block.add(
    merge([
      place(casting(3.7, 1.25, 0.16), { at: [0, 0.62, 0.42] }),
      place(casting(3.7, 1.25, 0.16), { at: [0, 0.62, -0.42] }),
      place(casting(0.16, 1.25, 1.0), { at: [-1.85, 0.62, 0] }),
      place(casting(0.16, 1.25, 1.0), { at: [1.85, 0.62, 0] }),
      // Stiffening ribs and flange, as on a real casting.
      ...[-0.51, 0.51].flatMap((z) => [
        ...[-1.64, -0.82, 0, 0.82, 1.64].map((x) => place(casting(0.07, 0.95, 0.06, 0.02), { at: [x, 0.62, z] })),
        place(casting(3.76, 0.09, 0.08, 0.02), { at: [0, 0.06, z] }),
      ]),
    ]),
    'graphite',
  );
  block.add(
    merge(
      CYL_X.flatMap((x) => [
        place(new CylinderGeometry(BORE + 0.02, BORE + 0.02, 0.86, 32, 1, true), { at: [x, 0.83, 0] }),
        place(new TorusGeometry(BORE + 0.035, 0.02, 8, 36), { at: [x, 1.255, 0], rx: QUARTER }),
      ]),
    ),
    'steel',
  ).material.side = DoubleSide; // liners are open tubes, seen from inside

  // ── Crankshaft: main journal, webs, pins, front pulley ──
  const crank = part('crank');
  const onThrow = (g: BufferGeometry, x: number, y: number, phase: number, rz = 0) =>
    place(place(g, { at: [x, y, 0], rz }), { rx: phase });
  crank.add(
    merge([
      place(rod(0.1, 4.05), { rz: QUARTER }),
      ...CYL_X.map((x, i) => onThrow(rod(0.075, 0.34, 20), x, CRANK_R, PHASE[i]!, QUARTER)),
      place(new TorusGeometry(0.27, 0.03, 8, 40).rotateY(QUARTER), { at: [2.06, 0, 0] }),
    ]),
    'silver',
  );
  crank.add(
    merge([
      ...CYL_X.flatMap((x, i) =>
        [-0.17, 0.17].map((dx) => onThrow(casting(0.07, CRANK_R + 0.32, 0.36, 0.03), x + dx, CRANK_R / 2 - 0.05, PHASE[i]!)),
      ),
      place(rod(0.27, 0.12, 40), { at: [2.06, 0, 0], rz: QUARTER }),
    ]),
    'gunmetal',
  );

  // ── Pistons with their rods: one geometry each, reused four times ──
  const pistonBody = place(rod(BORE, 0.34, 40), { at: [0, -0.05, 0] });
  const pistonRings = merge(
    [0.03, 0.075].map((y) => place(new TorusGeometry(BORE, 0.008, 6, 40), { at: [0, y, 0], rx: QUARTER })),
  );
  // Origin at the piston pin, reaching down to the crank pin. Rigid, like the real part.
  const connectingRod = merge([
    place(casting(0.08, ROD_L - 0.16, 0.1, 0.025), { at: [0, -ROD_L / 2, 0] }),
    place(rod(0.11, 0.1), { rz: QUARTER }),
    place(rod(0.135, 0.12), { at: [0, -ROD_L, 0], rz: QUARTER }),
  ]);
  const pistons = part('pistons');
  const cylinders = CYL_X.map((x) => {
    const piston = new Group();
    piston.position.x = x;
    pistons.group.add(piston);
    pistons.add(pistonBody, 'silver', piston);
    pistons.add(pistonRings, 'seal', piston);
    return { piston, rod: pistons.add(connectingRod, 'steel', piston) };
  });

  // ── Cylinder head with valve springs, spark plugs and exhaust ports ──
  const head = part('head');
  head.add(
    merge([
      place(casting(3.8, 0.42, 1.05)),
      ...CYL_X.map((x) => place(rod(0.15, 0.1, 28), { at: [x, 0, 0.55], rx: QUARTER })),
    ]),
    'gunmetal',
  );
  head.add(
    merge(
      CYL_X.flatMap((x) => [
        ...[-0.2, 0.2].map((z) => place(rod(0.06, 0.2, 16), { at: [x, 0.3, z] })),
        place(rod(0.035, 0.32, 12), { at: [x, 0.36, 0] }),
        place(new TorusGeometry(0.12, 0.018, 8, 28), { at: [x, 0, 0.605] }),
      ]),
    ),
    'silver',
  );

  // ── Cam cover with ribs, plug caps and bolts ──
  const cover = part('cover');
  cover.add(
    merge([
      place(casting(3.7, 0.22, 0.95, 0.07)),
      ...[-0.27, 0.27].map((z) => place(casting(3.3, 0.07, 0.12, 0.03), { at: [0, 0.12, z] })),
    ]),
    'gloss',
  );
  cover.add(
    merge([
      ...CYL_X.map((x) => place(rod(0.07, 0.05, 24), { at: [x, 0.125, 0] })),
      ...[-1.72, -0.82, 0, 0.82, 1.72].flatMap((x) =>
        [-0.4, 0.4].map((z) => place(rod(0.032, 0.05, 6), { at: [x, 0.11, z] })),
      ),
    ]),
    'silver',
  );

  // ── Oil pan ──
  const pan = part('pan');
  pan.add(
    merge([
      place(casting(3.6, 0.08, 1.0, 0.03), { at: [0, 0.14, 0] }),
      place(casting(3.3, 0.42, 0.82, 0.07), { at: [0, -0.1, 0] }), // deep enough to clear the crank
      place(casting(1.3, 0.14, 0.74, 0.05), { at: [-0.9, -0.36, 0] }),
    ]),
    'graphite',
  );

  const setPose = ({ angle, explode: e }: EnginePose) => {
    head.group.position.y = DECK_Y + 0.25 + e * 1.15;
    cover.group.position.y = DECK_Y + 0.6 + e * 2.0;
    crank.group.position.y = -e * 0.9;
    crank.group.rotation.x = angle;
    pan.group.position.y = -0.18 - e * 1.95; // bolted to the block when assembled
    cylinders.forEach((c, i) => {
      const theta = angle + PHASE[i]!;
      const height = pistonHeight(theta);
      c.piston.position.y = height + e * 0.8; // pistons lift out of the bores
      // The rod leans so that its lower end stays on the crank pin.
      c.rod.rotation.x = Math.atan2(-CRANK_R * Math.sin(theta), height - CRANK_R * Math.cos(theta));
    });
  };

  const turn = (yaw: number, pitch: number) => {
    root.rotation.set(pitch, yaw, 0);
  };

  const highlight = (selected: EnginePartId | null, dt: number) => {
    let moving = false;
    parts.forEach((p, id) => {
      // 1 = selected, 0 = neutral, -1 = another part is selected.
      const target = selected === null ? 0 : selected === id ? 1 : -1;
      if (p.focus === target) return;
      p.focus = MathUtils.damp(p.focus, target, 9, dt);
      if (Math.abs(p.focus - target) < 0.005) p.focus = target;
      else moving = true;
      const lift = Math.max(0, p.focus);
      const dim = Math.max(0, -p.focus);
      p.materials.forEach(({ material, base }) => {
        material.color.copy(base).multiplyScalar(1 + lift * 0.55 - dim * 0.6);
        material.emissiveIntensity = lift * 0.012;
      });
    });
    return moving;
  };

  const raycaster = new Raycaster();
  const point = new Vector2();
  const pick = (x: number, y: number, camera: Camera): EnginePartId | null => {
    root.updateMatrixWorld();
    camera.updateMatrixWorld();
    raycaster.setFromCamera(point.set(x, y), camera);
    // The hit is a child mesh, so walk up to the group that names the part.
    let o: Object3D | null = raycaster.intersectObject(root, true)[0]?.object ?? null;
    while (o && !o.userData.part) o = o.parent;
    return (o?.userData.part as EnginePartId | undefined) ?? null;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    parts.forEach((p) => p.materials.forEach(({ material }) => material.dispose()));
  };

  setPose({ angle: 0, explode: 0 });
  return { root, setPose, turn, highlight, pick, dispose };
}

/** Lowest point of the engine for a given pose, where the floor belongs. */
export const floorHeight = (explode: number) => -0.85 - explode * 1.95;

/**
 * Soft pool of light with a contact shadow in the middle. A painted shadow
 * costs one draw call, where a real-time floor shadow would be lost on black.
 */
export function buildFloor() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.min(1, Math.hypot((x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5) * 2);
      const pool = (1 - r) ** 2;
      const contact = 1 - MathUtils.smoothstep(r, 0.1, 0.55);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * pool * (1 - contact * 0.92));
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  const material = new MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.55, depthWrite: false });
  const geometry = new PlaneGeometry(9, 5).rotateX(-QUARTER);
  const mesh = new Mesh(geometry, material);
  return {
    mesh,
    setHeight: (y: number) => {
      mesh.position.y = y;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}

/** Camera distance that fits a box of the given half-size, whatever the screen shape. */
export function fitDistance(halfWidth: number, halfHeight: number, fovDegrees: number, aspect: number) {
  const tan = Math.tan(MathUtils.degToRad(fovDegrees) / 2);
  return Math.max(halfHeight / tan, halfWidth / (tan * Math.max(aspect, 0.01)));
}

/** Drop shadows when the average frame is slower than about 40 fps. */
export function tooSlowForShadows(frameSeconds: number[]) {
  if (frameSeconds.length === 0) return false;
  return frameSeconds.reduce((a, b) => a + b, 0) / frameSeconds.length > 1 / 40;
}
