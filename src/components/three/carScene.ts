import {
  Color,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Group,
  LatheGeometry,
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
  type MeshStandardMaterialParameters,
  type Object3D,
} from 'three';

import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import {
  BOOT,
  CABIN,
  cabinPatch,
  COWL,
  deck,
  endCap,
  flank,
  LID,
  NOSE,
  noseHeight,
  nosePatch,
  pillar,
  sidePatch,
  TAIL,
  WHEEL,
} from './carBody';
import type { CarPartId } from './carParts';
import { buildEngine } from './engineScene';
import { bar, casting, merge, pair, place, QUARTER, rod } from './meshKit';

/**
 * An original, code-built coupe (no third-party model and no brand), as plain
 * three.js objects so it can be unit-tested without a GPU. The engine under its
 * hood is the working one from engineScene.ts.
 */

const FINISHES = {
  paint: { color: '#5d6064', metalness: 0.82, roughness: 0.27, side: DoubleSide },
  // Same paint, kept apart because its gloss changes as the hood opens.
  hood: { color: '#5d6064', metalness: 0.82, roughness: 0.27, side: DoubleSide },
  glass: { color: '#08090a', metalness: 0.5, roughness: 0.07 },
  black: { color: '#0d0e0f', metalness: 0.3, roughness: 0.5, side: DoubleSide },
  trim: { color: '#1b1c1e', metalness: 0.5, roughness: 0.38 },
  rubber: { color: '#0c0c0d', metalness: 0, roughness: 0.82 },
  rim: { color: '#a9abad', metalness: 1, roughness: 0.27 },
  steel: { color: '#8b8d8f', metalness: 1, roughness: 0.34 },
  leather: { color: '#2b2c2e', metalness: 0.05, roughness: 0.62 },
  stitch: { color: '#4a4b4e', metalness: 0.1, roughness: 0.55 },
  lamp: { color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 2.2, roughness: 0.4 },
  glow: { color: '#d8d9da', emissive: '#ffffff', emissiveIntensity: 0.75, roughness: 0.5 },
  // The one red thing on the car: a lit warning lamp on the dashboard.
  warning: { color: '#000000', emissive: '#e0301f', emissiveIntensity: 1, roughness: 1, toneMapped: false },
} as const satisfies Record<string, MeshStandardMaterialParameters>;
type Finish = keyof typeof FINISHES;

export interface CarPose {
  /** Crank angle in radians. */
  angle: number;
  /** 0 = assembled, 1 = fully apart. */
  explode: number;
  /** 0 = hood closed, 1 = open. */
  hood: number;
  /** 0 = roof on, 1 = lifted clear of the cabin. */
  roof: number;
  /** 0 = wheels on, 1 = pulled out sideways. */
  wheels: number;
}

export interface Car {
  root: Group;
  setPose: (pose: CarPose) => void;
  /** Ease the highlight toward the selected part. Returns true while still changing. */
  highlight: (selected: CarPartId | null, dt: number) => boolean;
  /** Part under a point in normalised device coordinates (-1..1), or null. */
  pick: (x: number, y: number, camera: Camera) => CarPartId | null;
  dispose: () => void;
}

/** How far each layer travels when the car comes apart. */
const APART = { roof: 2.75, body: 1.6, cabin: 0.75, engine: 0.35, chassis: -0.95, wheels: -0.95 } as const;

export function buildCar(): Car {
  const root = new Group();
  const geometries = new Set<BufferGeometry>();
  const parts = new Map<CarPartId, { group: Group; materials: Map<Finish, MeshStandardMaterial>; focus: number }>();
  const lit = new Map<MeshStandardMaterial, { part: CarPartId; colour: Color; glow: number }>();

  const part = (id: CarPartId) => {
    const group = new Group();
    group.userData.part = id;
    root.add(group);
    const materials = new Map<Finish, MeshStandardMaterial>();
    parts.set(id, { group, materials, focus: 0 });
    // Materials are shared inside a part but not between parts, so highlighting
    // one part cannot light up another.
    const add = (geometry: BufferGeometry, finish: Finish, parent: Object3D = group, shadow = true) => {
      let material = materials.get(finish);
      if (!material) {
        material = new MeshStandardMaterial(FINISHES[finish]);
        materials.set(finish, material);
        lit.set(material, { part: id, colour: material.color.clone(), glow: material.emissiveIntensity });
      }
      geometries.add(geometry);
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    return { group, add };
  };
  const both = (...g: BufferGeometry[]) => g.flatMap(pair);

  // ── Body shell ──
  const body = part('body');
  body.add(
    merge([
      ...both(
        flank(),
        deck(TAIL, NOSE, 0, LID, 70, 6),
        deck(TAIL, BOOT, LID, 1, 18, 8),
        deck(2.06, NOSE, LID, 1, 8, 8),
      ),
      endCap(true),
      endCap(false),
    ]),
    'paint',
  );
  body.add(
    merge([
      // Grille, lower intake and rear diffuser.
      place(nosePatch(-0.36, 0.36, 0.255, 0.345, 0.012, 24)), // grille
      place(nosePatch(-0.46, 0.46, 0.178, 0.212, 0.012, 24)), // lower intake
      ...both(nosePatch(0, null, noseHeight(0.7), noseHeight(0.93), 0.006)), // band joining the headlamps,
      place(casting(0.1, 0.16, 1.1, 0.03), { at: [TAIL, 0.26, 0] }),
      place(casting(0.04, 0.13, 1.3, 0.018), { at: [TAIL - 0.012, 0.72, 0] }), // band joining the tail lamps
      place(casting(0.03, 0.12, 0.52, 0.015), { at: [TAIL - 0.02, 0.5, 0] }),
      ...both(
        // Lamp housings, sill, and the shut lines of the door.
        sidePatch(1.95, NOSE, 0.7, 0.93, 0.004, 20),
        sidePatch(-2.19, -1.98, 0.74, 0.94, 0.004),
        sidePatch(-0.9, 0.93, 0.0, 0.13, 0.006, 20),
        sidePatch(0.77, 0.78, 0.13, 1, 0.0025, 1),
        sidePatch(-0.62, -0.61, 0.13, 1, 0.0025, 1, -0.1),
        deck(-2.0, -1.99, LID, 1, 1, 8, 0.0025),
      ),
      // Wheel wells, so you cannot see through the arches.
      ...[WHEEL.front, WHEEL.rear].flatMap((x) =>
        [1, -1].map((s) => place(new CylinderGeometry(0.41, 0.41, 0.42, 24, 1, true, Math.PI * 0.45, Math.PI * 1.1), { rx: QUARTER, at: [x, WHEEL.y, s * 0.69] })),
      ),
      ...[-1, 1].map((s) => place(casting(0.05, 0.025, 0.22, 0.01), { at: [0.65, 0.915, s * 0.78] })),
    ]),
    'black',
  );
  body.add(
    merge([
      ...both(sidePatch(1.98, NOSE, 0.8, 0.87, 0.009, 20)),
      ...both(nosePatch(0.2, null, noseHeight(0.8), noseHeight(0.87), 0.011)),
    ]),
    'lamp',
    undefined,
    false,
  );
  body.add(
    merge([place(casting(0.02, 0.018, 1.22, 0.007), { at: [TAIL - 0.028, 0.735, 0] }), ...both(sidePatch(-2.195, -2.0, 0.84, 0.885, 0.009, 10))]),
    'glow',
    undefined,
    false,
  );
  body.add(
    merge([
      ...[-1, 1].map((s) => place(casting(0.2, 0.11, 0.13, 0.05), { at: [0.64, 0.945, s * 0.915] })),
      ...[-1, 1].map((s) => place(casting(0.17, 0.02, 0.02, 0.008), { at: [-0.42, 0.7, s * 0.9] })),
    ]),
    'paint',
  );
  body.add(
    merge([
      ...[0.277, 0.3, 0.323].map((y) => place(nosePatch(-0.35, 0.35, y - 0.003, y + 0.003, 0.018, 24))),
      ...[-0.42, 0.42].map((z) => place(new CylinderGeometry(0.05, 0.05, 0.14, 24, 1, true), { rz: QUARTER, at: [TAIL - 0.03, 0.25, z] })),
    ]),
    'steel',
  );

  // Hood, hinged at the windscreen.
  const hood = new Group();
  hood.position.set(COWL, 0.9, 0);
  body.group.add(hood);
  const hoodPaint = body.add(merge(both(deck(COWL, 2.055, LID, 1, 24, 10, 0.001))).translate(-COWL, -0.9, 0), 'hood', hood).material as MeshStandardMaterial;

  // Roof and glass, which lift off together.
  const roof = new Group();
  body.group.add(roof);
  body.add(merge(both(cabinPatch(CABIN.rear, CABIN.front, 0, 1, 0, 44, 16))), 'glass', roof);
  body.add(
    merge(
      both(
        cabinPatch(-0.72, 0.2, 0.47, 1, 0.006, 16, 10),
        pillar([0.86, 0.97], [0.2, 0.3], 0.5, 0.006),
        pillar([-1.56, -0.98], [-0.95, -0.66], 0.5, 0.006),
        cabinPatch(-1.3, 0.9, 0, 0.035, 0.007, 30, 1),
      ),
    ),
    'paint',
    roof,
  );

  // ── Cabin: floor tub, seats, dashboard. Right-hand drive, as in India. ──
  const cabin = part('cabin');
  const seat = (x: number, z: number, scale = 1) => [
    place(casting(0.5 * scale, 0.16, 0.48, 0.06), { at: [x, 0.42, z] }),
    place(casting(0.13, 0.56 * scale, 0.46, 0.06), { rz: 0.24, at: [x - 0.3 * scale, 0.68, z] }),
    place(casting(0.09, 0.15, 0.24, 0.04), { rz: 0.2, at: [x - 0.4 * scale, 1.0 * (0.5 + scale / 2), z] }),
  ];
  cabin.add(
    merge([
      place(casting(1.95, 0.06, 1.34, 0.03), { at: [-0.18, 0.28, 0] }),
      place(casting(0.34, 0.2, 1.36, 0.07), { at: [0.67, 0.78, 0] }), // dashboard
      place(casting(0.95, 0.24, 0.2, 0.05), { at: [0.12, 0.42, 0] }), // centre console
      place(casting(0.06, 0.6, 1.3, 0.03), { at: [-1.08, 0.58, 0] }),
      ...[-0.68, 0.68].map((z) => place(casting(1.75, 0.5, 0.05, 0.025), { at: [-0.18, 0.55, z] })),
    ]),
    'trim',
  );
  cabin.add(merge([...seat(0.02, 0.36), ...seat(0.02, -0.36), ...seat(-0.72, 0.33, 0.8), ...seat(-0.72, -0.33, 0.8)]), 'leather');
  cabin.add(
    merge(
      [0.36, -0.36].flatMap((z) => [
        ...[-0.09, 0, 0.09].map((dz) => place(bar(0.36, 0.012, 0.012), { at: [0.05, 0.503, z + dz] })),
        ...[-0.09, 0, 0.09].map((dz) => place(bar(0.012, 0.4, 0.012), { rz: 0.24, at: [-0.212, 0.7, z + dz] })),
      ]),
    ),
    'stitch',
  );
  // Everything on the instrument panel faces the driver, leaning back a little.
  const FACE = 0.488;
  const lean = (g: BufferGeometry) => g.translate(-FACE, -0.93, 0).rotateZ(-0.42).translate(FACE, 0.93, 0);
  const dial = (z: number, r: number) => place(new TorusGeometry(r, 0.0035, 6, 40), { ry: -QUARTER, at: [FACE, 0.93, z] });
  const ticks = (z: number, r: number) =>
    Array.from({ length: 11 }, (_, i) => {
      const a = MathUtils.degToRad(-125 + i * 25);
      return place(bar(0.003, i % 2 ? 0.01 : 0.017, 0.003), {
        rx: a,
        at: [FACE, 0.93 + Math.cos(a) * (r - 0.016), z + Math.sin(a) * (r - 0.016)],
      });
    });
  const needle = (z: number, degrees: number, length: number) => {
    const a = MathUtils.degToRad(degrees);
    return place(bar(0.004, length, 0.005), { rx: a, at: [FACE - 0.004, 0.93 + (Math.cos(a) * length) / 2, z + (Math.sin(a) * length) / 2] });
  };
  cabin.add(
    merge([
      lean(place(casting(0.1, 0.19, 0.42, 0.035), { at: [0.542, 0.93, 0.36] })), // instrument panel
      place(casting(0.02, 0.15, 0.3, 0.012), { at: [0.5, 0.92, -0.02] }), // centre screen
    ]),
    'black',
  );
  cabin.add(
    lean(
      merge([
        dial(0.26, 0.068),
        dial(0.46, 0.068),
        ...ticks(0.26, 0.068),
        ...ticks(0.46, 0.068),
        needle(0.26, -125, 0.052),
        needle(0.46, -125, 0.052),
      ]),
    ),
    'glow',
    undefined,
    false,
  );
  // General warning triangle: outline, bar and dot.
  cabin.add(
    lean(
      merge([
        place(new TorusGeometry(0.03, 0.0042, 6, 3).rotateZ(QUARTER), { ry: -QUARTER, at: [FACE - 0.004, 0.925, 0.36] }),
        place(bar(0.004, 0.017, 0.005), { at: [FACE - 0.004, 0.931, 0.36] }),
        place(bar(0.004, 0.005, 0.005), { at: [FACE - 0.004, 0.916, 0.36] }),
      ]),
    ),
    'warning',
    undefined,
    false,
  );
  cabin.add(
    merge([
      place(new TorusGeometry(0.165, 0.015, 10, 44), { ry: QUARTER, rz: 0, at: [0.33, 0.8, 0.36] }),
      place(casting(0.03, 0.03, 0.3, 0.012), { at: [0.335, 0.79, 0.36] }),
      place(casting(0.03, 0.15, 0.03, 0.012), { at: [0.335, 0.72, 0.36] }),
      place(casting(0.045, 0.085, 0.1, 0.025), { at: [0.33, 0.79, 0.36] }),
      place(rod(0.022, 0.2, 14), { rz: QUARTER, at: [0.44, 0.79, 0.36] }),
    ]),
    'black',
  );

  // ── Engine: the working four-cylinder, lengthways under the hood ──
  const engineBay = part('engine');
  const engine = buildEngine();
  engine.root.scale.setScalar(0.25);
  engine.root.position.set(1.32, 0.27, 0);
  engineBay.group.add(engine.root);
  engine.root.traverse((o) => {
    if (o instanceof Mesh && !lit.has(o.material)) {
      lit.set(o.material, { part: 'engine', colour: o.material.color.clone(), glow: 0 });
      o.material.emissive.set('#ffffff');
      o.material.emissiveIntensity = 0;
    }
  });
  engineBay.add(
    merge([
      place(casting(0.5, 0.16, 0.24, 0.05), { at: [1.3, 0.66, 0.46] }), // air filter
      place(casting(0.06, 0.36, 1.0, 0.02), { at: [1.98, 0.42, 0] }), // radiator
      ...[-0.2, 0.2].map((z) => place(rod(0.13, 0.05, 28), { rz: QUARTER, at: [1.92, 0.44, z] })),
      place(casting(0.62, 0.34, 0.34, 0.08), { at: [0.62, 0.36, 0] }), // gearbox
    ]),
    'trim',
  );
  engineBay.add(
    merge([
      ...[0.1, 0.2, 0.3, 0.4].map((d) => place(rod(0.02, 0.32, 14), { rx: QUARTER, at: [1.02 + d * 1.6, 0.68, 0.27] })), // intake runners
      ...Array.from({ length: 9 }, (_, i) => place(bar(0.012, 0.3, 0.012), { at: [2.015, 0.42, -0.4 + i * 0.1] })),
    ]),
    'steel',
  );

  // ── Battery ──
  const battery = part('battery');
  battery.add(
    merge([place(casting(0.34, 0.24, 0.22, 0.02), { at: [1.1, 0.66, -0.5] }), place(casting(0.35, 0.03, 0.23, 0.01), { at: [1.1, 0.79, -0.5] })]),
    'trim',
  );
  battery.add(
    merge([
      ...[-0.11, 0.11].map((x) => place(rod(0.024, 0.05, 18), { at: [1.1 + x, 0.825, -0.5] })),
      ...[-0.11, 0.11].map((x) => place(casting(0.075, 0.022, 0.05, 0.008), { at: [1.1 + x, 0.825, -0.48] })),
      place(casting(0.02, 0.014, 0.27, 0.005), { at: [1.1, 0.812, -0.5] }), // hold-down
      place(bar(0.07, 0.009, 0.012), { at: [0.99, 0.735, -0.613] }), // minus
      place(bar(0.07, 0.009, 0.012), { at: [1.21, 0.735, -0.613] }), // plus
      place(bar(0.009, 0.07, 0.012), { at: [1.21, 0.735, -0.613] }),
    ]),
    'steel',
  );
  battery.add(
    merge(
      [-0.11, 0.11].map((x) => place(new TorusGeometry(0.13, 0.013, 8, 20, Math.PI * 0.7), { rx: 0, ry: QUARTER, at: [1.1 + x, 0.75, -0.36] })),
    ),
    'rubber',
  );

  // ── Exhaust: manifold to tailpipes, one side ──
  const exhaust = part('exhaust');
  exhaust.add(
    merge([
      ...[-0.33, -0.11, 0.11, 0.33].map((d) => place(rod(0.024, 0.32, 14), { rx: 0.6, at: [1.34 + d, 0.48, -0.26] })),
      place(rod(0.034, 0.78, 16), { rz: QUARTER, at: [1.34, 0.36, -0.35] }),
      place(rod(0.036, 2.9, 16), { rz: QUARTER, at: [-0.45, 0.2, -0.3] }),
      place(rod(0.075, 0.42, 24), { rz: QUARTER, at: [0.5, 0.2, -0.3] }), // catalytic converter
      place(casting(0.34, 0.15, 0.8, 0.07), { at: [-1.86, 0.27, 0] }), // silencer
      ...[-0.42, 0.42].map((z) => place(rod(0.032, 0.3, 16), { rz: QUARTER, at: [-2.08, 0.25, z] })),
    ]),
    'steel',
  );

  // ── Wheels and brakes, one group per side so they can pull outward ──
  const wheels = part('wheels');
  const R = WHEEL.radius;
  const tyre = () =>
    new LatheGeometry(
      [[0.235, -0.1], [0.3, -0.118], [0.33, -0.108], [R, -0.085], [R, -0.03], [R - 0.008, -0.026], [R - 0.008, -0.018], [R, -0.014], [R, 0.014], [R - 0.008, 0.018], [R - 0.008, 0.026], [R, 0.03], [R, 0.085], [0.33, 0.108], [0.3, 0.118], [0.235, 0.1]].map(
        ([r, y]) => new Vector2(r, y),
      ),
      36,
    );
  const rim = () =>
    new LatheGeometry([[0.2, -0.09], [0.215, 0.05], [0.226, 0.09], [0.244, 0.104], [0.24, 0.088]].map(([r, y]) => new Vector2(r, y)), 36);
  const spokes = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.floor(i / 2) * Math.PI * 2) / 5 + (i % 2 ? 0.17 : -0.17);
    return place(new RoundedBoxGeometry(0.2, 0.022, 0.026, 1, 0.007).translate(0.13, 0, 0), { rz: -0.06, ry: a, at: [0, 0.075, 0] });
  });
  const wheelSide = (s: 1 | -1) => {
    const group = new Group();
    wheels.group.add(group);
    const axle = (g: BufferGeometry, x: number, inset = 0) =>
      place(g, { rx: s * QUARTER, at: [x, WHEEL.y, s * (WHEEL.track - inset)] });
    const each = (make: () => BufferGeometry[]) => merge([WHEEL.front, WHEEL.rear].flatMap((x) => make().map((g) => axle(place(g), x))));
    wheels.add(each(() => [tyre()]), 'rubber', group);
    wheels.add(
      each(() => [rim(), ...spokes.map((g) => g.clone()), rod(0.045, 0.03, 20).translate(0, 0.08, 0)]),
      'rim',
      group,
    ).material.side = DoubleSide;
    wheels.add(
      each(() => [rod(0.175, 0.022, 40), rod(0.075, 0.08, 24), ...Array.from({ length: 5 }, (_, i) => rod(0.007, 0.02, 8).translate(Math.cos((i * Math.PI * 2) / 5) * 0.028, 0.1, Math.sin((i * Math.PI * 2) / 5) * 0.028))]),
      'steel',
      group,
    );
    wheels.add(each(() => [casting(0.1, 0.07, 0.17, 0.02).translate(-0.135, 0, 0), casting(0.44, 0.04, 0.07, 0.02).translate(0, -0.12, 0)]), 'black', group);
    return group;
  };
  const right = wheelSide(1);
  const left = wheelSide(-1);
  spokes.forEach((g) => g.dispose());

  // ── Floor and frame. Not tappable on its own: it belongs to the exhaust layer. ──
  exhaust.add(
    merge([
      place(casting(3.2, 0.05, 1.3, 0.02), { at: [-0.15, 0.22, 0] }),
      ...[-0.5, 0.5].map((z) => place(casting(4.0, 0.08, 0.09, 0.02), { at: [0, 0.24, z] })),
      ...[-1.95, WHEEL.rear, WHEEL.front, 2.0].map((x) => place(casting(0.1, 0.09, 1.35, 0.02), { at: [x, 0.27, 0] })),
    ]),
    'trim',
  );

  const setPose = ({ angle, explode: e, hood: h, roof: r, wheels: w }: CarPose) => {
    engine.setPose({ angle, explode: 0 });
    hood.rotation.z = h * 1.25;
    // Tilting glossy paint past the key light would flash white, so it goes satin.
    hoodPaint.roughness = FINISHES.hood.roughness + 0.36 * Math.min(1, h * 4);
    roof.position.y = Math.max(r * 2.2, e * (APART.roof - APART.body));
    body.group.position.y = e * APART.body;
    cabin.group.position.y = e * APART.cabin;
    engineBay.group.position.y = e * APART.engine;
    battery.group.position.y = e * (APART.engine + 0.25);
    exhaust.group.position.y = e * APART.chassis;
    wheels.group.position.y = e * APART.wheels;
    const out = Math.max(w * 0.42, e * 0.3);
    right.position.z = out;
    left.position.z = -out;
    // Nothing under the skin needs drawing while the car is closed.
    const apart = e > 0.005;
    engineBay.group.visible = battery.group.visible = apart || h > 0.005;
    cabin.group.visible = apart || r > 0.005;
  };

  const highlight = (selected: CarPartId | null, dt: number) => {
    let moving = false;
    parts.forEach((p, id) => {
      // 1 = selected, 0 = neutral, -1 = another part is selected.
      const target = selected === null ? 0 : selected === id ? 1 : -1;
      if (p.focus === target) return;
      p.focus = MathUtils.damp(p.focus, target, 9, dt);
      if (Math.abs(p.focus - target) < 0.005) p.focus = target;
      else moving = true;
    });
    lit.forEach(({ part: id, colour, glow }, material) => {
      const focus = parts.get(id)!.focus;
      const lift = Math.max(0, focus);
      const dim = Math.max(0, -focus);
      material.color.copy(colour).multiplyScalar(1 + lift * 0.45 - dim * 0.62);
      material.emissiveIntensity = glow > 0 ? glow * (1 - dim * 0.7) : lift * 0.012;
    });
    return moving;
  };

  const raycaster = new Raycaster();
  const point = new Vector2();
  const pick = (x: number, y: number, camera: Camera): CarPartId | null => {
    root.updateWorldMatrix(true, true);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(point.set(x, y), camera);
    // The hit is a child mesh, so walk up to the group that names the part.
    let o: Object3D | null = raycaster.intersectObject(root, true)[0]?.object ?? null;
    while (o && !o.userData.part) o = o.parent;
    return (o?.userData.part as CarPartId | undefined) ?? null;
  };

  const dispose = () => {
    engine.dispose();
    geometries.forEach((g) => g.dispose());
    parts.forEach((p) => p.materials.forEach((m) => m.dispose()));
  };

  setPose({ angle: 0, explode: 0, hood: 0, roof: 0, wheels: 0 });
  return { root, setPose, highlight, pick, dispose };
}

/** Where the ground is for a given pose. */
export const floorHeight = (explode: number) => explode * APART.wheels;

/**
 * Soft pool of light with the car's contact shadow in the middle. A painted
 * shadow costs one draw call, where a real-time one would be lost on black.
 */
export function buildFloor() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size - 0.5;
      const v = (y + 0.5) / size - 0.5;
      const pool = (1 - Math.min(1, Math.hypot(u, v) * 2)) ** 2;
      // Distance outside a car-sized rectangle, in metres (the plane is 9 by 9).
      const outside = Math.hypot(Math.max(0, Math.abs(u) * 9 - 1.95), Math.max(0, Math.abs(v) * 9 - 0.7));
      const contact = 1 - MathUtils.smoothstep(outside, 0, 0.55);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * pool * (1 - contact * 0.96));
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  const material = new MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.4, depthWrite: false });
  const geometry = new PlaneGeometry(9, 9).rotateX(-QUARTER);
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
