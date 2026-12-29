import { describe, expect, it } from '@jest/globals';
import { InstancedMesh, Mesh, PerspectiveCamera, Vector3 } from 'three';

import { flank, NOSE, TAIL } from '@/components/three/carBody';
import { CAR_PARTS, stepPart, type CarPartId } from '@/components/three/carParts';
import { buildCar, fitDistance, tooSlowForShadows, type CarPose } from '@/components/three/carScene';
import { EXPLORE, shotAt, SHOTS } from '@/components/three/carStory';

const APART: CarPose = { angle: 0, explode: 1, hood: 0, roof: 0, wheels: 0 };
const car = buildCar();

function meshes() {
  const list: Mesh[] = [];
  car.root.traverse((o) => {
    if (o instanceof Mesh) list.push(o);
  });
  return list;
}

describe('3D car budget', () => {
  it('stays below 100 draw calls with everything showing, counting the shadow pass', () => {
    const calls = meshes().reduce((n, m) => n + (m.castShadow ? 2 : 1), 0);
    expect(calls).toBeLessThan(100);
  });
  it('stays below 90k triangles', () => {
    const triangles = meshes().reduce((n, m) => {
      const g = m.geometry;
      return n + (g.index ? g.index.count : g.attributes.position!.count) / 3;
    }, 0);
    expect(triangles).toBeLessThan(90_000);
  });
  it('uses no instancing, which old GL drivers can lack', () => {
    expect(meshes().some((m) => m instanceof InstancedMesh)).toBe(false);
  });
  it('has no broken points in any shape', () => {
    for (const m of meshes()) {
      for (const name of ['position', 'normal']) {
        expect(Array.from(m.geometry.attributes[name]!.array).every(Number.isFinite)).toBe(true);
      }
    }
  });
});

describe('car body', () => {
  it('is car-sized, and its sides face outward', () => {
    const g = flank();
    g.computeBoundingBox();
    const box = g.boundingBox!;
    // The sides stop a little short of the tip, because the nose is bowed.
    expect(box.min.x).toBeCloseTo(TAIL, 2);
    expect(NOSE - box.max.x).toBeGreaterThan(0);
    expect(NOSE - box.max.x).toBeLessThan(0.12);
    expect(box.max.z).toBeGreaterThan(0.9);
    expect(box.max.z).toBeLessThan(1.05);
    const n = g.attributes.normal!;
    let outward = 0;
    for (let i = 0; i < n.count; i++) if (n.getZ(i) > -0.05) outward++;
    expect(outward / n.count).toBeGreaterThan(0.98);
  });
});

describe('tapping the car', () => {
  const camera = new PerspectiveCamera(30, 0.5, 0.1, 60);
  camera.position.set(3, 3, 16);
  camera.lookAt(0, 1, 0);

  it('can reach every part once the car is apart', () => {
    car.setPose(APART);
    const found = new Set<CarPartId>();
    for (let x = -1; x <= 1; x += 0.03) {
      for (let y = -1; y <= 1; y += 0.03) {
        const id = car.pick(x, y, camera);
        if (id) found.add(id);
      }
    }
    expect([...found].sort()).toEqual(CAR_PARTS.map((p) => p.id).sort());
  });
  it('returns null for empty space', () => {
    expect(car.pick(0.99, 0.99, camera)).toBeNull();
  });
  it('dims everything except the selected part, then settles', () => {
    const brightness = (id: CarPartId) => {
      const m = meshes().find((o) => {
        let g = o.parent;
        while (g && !g.userData.part) g = g.parent;
        return g?.userData.part === id;
      })!;
      const c = (m.material as unknown as { color: { r: number } }).color;
      return c.r;
    };
    const before = { battery: brightness('battery'), body: brightness('body') };
    let guard = 0;
    while (car.highlight('battery', 1 / 60) && guard++ < 1000);
    expect(guard).toBeLessThan(1000);
    expect(brightness('battery')).toBeGreaterThan(before.battery);
    expect(brightness('body')).toBeLessThan(before.body);
    while (car.highlight(null, 1 / 60));
    expect(brightness('body')).toBeCloseTo(before.body);
  });
  it('steps through the parts in order and wraps, for screen readers', () => {
    expect(stepPart(null, 1)).toBe('body');
    expect(stepPart('body', -1)).toBe('wheels');
    let id = stepPart(null, 1);
    for (let i = 1; i < CAR_PARTS.length; i++) id = stepPart(id, 1);
    expect(id).toBe('wheels');
  });
});

describe('opening the car', () => {
  it('hides the engine under a closed hood, and shows it when the hood opens', () => {
    const engineShown = (pose: Partial<CarPose>) => {
      car.setPose({ ...APART, explode: 0, ...pose });
      return car.root.children.find((g) => g.userData.part === 'engine')!.visible;
    };
    expect(engineShown({})).toBe(false);
    expect(engineShown({ hood: 1 })).toBe(true);
    expect(engineShown({ explode: 1 })).toBe(true);
  });
});

describe('fitting and quality', () => {
  it('moves the camera back on narrow screens', () => {
    expect(fitDistance(2, 1.7, 30, 0.5)).toBeGreaterThan(fitDistance(2, 1.7, 30, 1));
  });
  it('drops shadows only on slow phones', () => {
    expect(tooSlowForShadows(Array(90).fill(1 / 60))).toBe(false);
    expect(tooSlowForShadows(Array(90).fill(1 / 25))).toBe(true);
    expect(tooSlowForShadows([])).toBe(false);
  });
});

describe('Home camera story', () => {
  it('lands exactly on each shot and stays inside the story', () => {
    SHOTS.forEach((shot, i) => expect(shotAt(i)).toMatchObject({ explode: shot.explode, yaw: shot.yaw, at: [...shot.at] }));
    expect(shotAt(-3)).toEqual(shotAt(0));
    expect(shotAt(99)).toEqual(shotAt(SHOTS.length - 1));
  });
  it('never jumps while scrolling', () => {
    for (let p = 0; p < SHOTS.length - 1; p += 0.01) {
      const a = shotAt(p);
      const b = shotAt(p + 0.01);
      expect(Math.abs(a.yaw - b.yaw)).toBeLessThan(0.08);
      expect(Math.abs(a.explode - b.explode)).toBeLessThan(0.04);
      expect(new Vector3(...a.at).distanceTo(new Vector3(...b.at))).toBeLessThan(0.06);
    }
  });
  it('is fully apart, with nothing pre-selected, where parts can be tapped', () => {
    expect(SHOTS[EXPLORE]).toMatchObject({ explode: 1, focus: null });
  });
});
