import { describe, expect, it } from '@jest/globals';
import { InstancedMesh, Mesh, PerspectiveCamera, Vector3 } from 'three';

import { ENGINE_PARTS, stepPart } from '@/components/three/engineParts';
import { EXPLORE, shotAt, SHOTS } from '@/components/three/engineStory';
import { buildEngine, fitDistance, tooSlowForShadows } from '@/components/three/engineScene';

function meshes() {
  const engine = buildEngine();
  const list: Mesh[] = [];
  engine.root.traverse((o) => {
    if (o instanceof Mesh) list.push(o);
  });
  return { engine, list };
}

describe('3D engine budget', () => {
  it('stays far below 100 draw calls, even counting the shadow pass', () => {
    expect(meshes().list.length * 2).toBeLessThan(60);
  });
  it('stays below 60k triangles', () => {
    const triangles = meshes().list.reduce((n, m) => {
      const g = m.geometry;
      return n + (g.index ? g.index.count : g.attributes.position!.count) / 3;
    }, 0);
    expect(triangles).toBeLessThan(60_000);
  });
  it('uses no instancing, which old GL drivers can lack', () => {
    expect(meshes().list.some((m) => m instanceof InstancedMesh)).toBe(false);
  });
});

describe('tapping the 3D engine', () => {
  // Project a point on the part to the screen, then pick there.
  const camera = new PerspectiveCamera(30, 0.7, 0.1, 60);
  camera.position.set(0, 1.5, 14);
  camera.lookAt(0, 0, 0);
  const at = (engine: ReturnType<typeof buildEngine>, x: number, y: number, z: number) => {
    const p = new Vector3(x, y, z).project(camera);
    return engine.pick(p.x, p.y, camera);
  };

  it('finds every part once the engine is apart', () => {
    const { engine } = meshes();
    engine.setPose({ angle: 0, explode: 1 });
    camera.updateMatrixWorld();
    expect(at(engine, 0, 1.85 + 2, 0.4)).toBe('cover');
    expect(at(engine, 0, 1.5 + 1.15, 0.5)).toBe('head');
    expect(at(engine, 1.23, 1.03 + 0.8, 0.3)).toBe('pistons');
    expect(at(engine, 0.4, 0.62, 0.5)).toBe('block');
    expect(at(engine, 0, -0.9, 0)).toBe('crank');
    expect(at(engine, 0, -2.15, 0.4)).toBe('pan');
  });
  it('returns null for empty space', () => {
    const { engine } = meshes();
    expect(engine.pick(0.99, 0.99, camera)).toBeNull();
  });
  it('highlights only the selected part, then settles', () => {
    const { engine } = meshes();
    let guard = 0;
    while (engine.highlight('crank', 1 / 60) && guard++ < 1000);
    expect(guard).toBeLessThan(1000);
    const glow = new Map<string, number>();
    engine.root.children.forEach((g) =>
      g.traverse((o) => {
        if (o instanceof Mesh) glow.set(g.userData.part, o.material.emissiveIntensity);
      }),
    );
    expect([...glow].filter(([, v]) => v > 0).map(([id]) => id)).toEqual(['crank']);
  });
  it('steps through the parts in order and wraps, for screen readers', () => {
    expect(stepPart(null, 1)).toBe('cover');
    expect(stepPart('cover', -1)).toBe('pan');
    let id = stepPart(null, 1);
    for (let i = 1; i < ENGINE_PARTS.length; i++) id = stepPart(id, 1);
    expect(id).toBe('pan');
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
    SHOTS.forEach((shot, i) => expect(shotAt(i)).toMatchObject({ explode: shot.explode, yaw: shot.yaw }));
    expect(shotAt(-3)).toEqual(shotAt(0));
    expect(shotAt(99)).toEqual(shotAt(SHOTS.length - 1));
  });
  it('never jumps while scrolling', () => {
    for (let p = 0; p < SHOTS.length - 1; p += 0.01) {
      const a = shotAt(p);
      const b = shotAt(p + 0.01);
      expect(Math.abs(a.yaw - b.yaw)).toBeLessThan(0.08);
      expect(Math.abs(a.explode - b.explode)).toBeLessThan(0.04);
    }
  });
  it('is fully apart, with nothing pre-selected, where parts can be tapped', () => {
    expect(SHOTS[EXPLORE]).toMatchObject({ explode: 1, focus: null });
  });
});
