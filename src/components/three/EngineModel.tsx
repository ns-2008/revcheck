/* eslint-disable react/no-unknown-property -- three.js JSX props (position, intensity…) are valid for react-three-fiber */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  DirectionalLight,
  HalfFloatType,
  MathUtils,
  PMREMGenerator,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import type { EnginePartId } from './engineParts';
import { buildEngine, buildFloor, fitDistance, floorHeight, tooSlowForShadows } from './engineScene';

/**
 * What the screen tells the scene. A ref, so gestures and scroll can update it
 * every frame without re-rendering React.
 */
export interface EngineControls {
  /** 0 = assembled, 1 = fully separated. */
  explode: number;
  /** Drag rotation in radians. */
  yaw: number;
  pitch: number;
  /** Crank speed in radians per second; 0 freezes the engine (reduced motion). */
  speed: number;
  selected: EnginePartId | null;
}

/** What the running scene offers the screen. */
export interface EngineApi {
  /** Part under a point in normalised device coordinates (-1..1). */
  pick: (x: number, y: number) => EnginePartId | null;
  /** Draw a frame when it is not animating continuously. */
  invalidate: () => void;
}

export interface EngineSceneProps {
  controls: RefObject<EngineControls>;
  /** Receives the scene's API while it is mounted, and null afterwards. */
  connect: (api: EngineApi | null) => void;
  /** Called once, when the first frames are on screen. */
  onReady: () => void;
}

/** Narrow lens, like a product photograph. */
export const ENGINE_CAMERA = { position: [0, 1.6, 9] as [number, number, number], fov: 30, near: 0.1, far: 60 };
const SCALE = 0.95;
const BASE_YAW = -0.6;

export function EngineScene({ controls, connect, onReady }: EngineSceneProps) {
  const get = useThree((s) => s.get);
  const engine = useMemo(() => buildEngine(), []);
  const floor = useMemo(() => buildFloor(), []);
  const key = useRef<DirectionalLight>(null);
  const live = useRef({ angle: 0.5, explode: 0, yaw: 0, pitch: 0, frames: 0, ready: false });
  const frameTimes = useRef<number[] | null>([]);

  useEffect(() => {
    connect({
      pick: (x, y) => engine.pick(x, y, get().camera),
      invalidate: () => get().invalidate(),
    });
    return () => {
      connect(null);
      // Free GPU memory when the screen goes away.
      engine.dispose();
      floor.dispose();
    };
  }, [connect, engine, floor, get]);

  useFrame((state, delta) => {
    const c = controls.current;
    const s = live.current;
    const dt = Math.min(delta, 0.1); // no jump after a pause
    const { damp } = MathUtils;

    // damp() eases at the same rate on 60 Hz and 120 Hz screens.
    s.angle = (s.angle + c.speed * dt) % (Math.PI * 2);
    s.yaw = damp(s.yaw, c.yaw, 12, dt);
    s.pitch = damp(s.pitch, c.pitch, 12, dt);
    s.explode = damp(s.explode, c.explode, 6, dt);
    const highlighting = engine.highlight(c.selected, dt);

    engine.setPose(s);
    engine.turn(BASE_YAW + s.yaw, s.pitch);
    floor.setHeight(-0.55 + floorHeight(s.explode) * SCALE);

    // Scroll moves the camera too: it pulls back as the engine comes apart.
    const camera = state.camera as PerspectiveCamera;
    const near = fitDistance(2.15, 1.7, camera.fov, state.viewport.aspect);
    const far = fitDistance(2.15, 3.9, camera.fov, state.viewport.aspect);
    const distance = MathUtils.lerp(near, Math.max(near, far), s.explode);
    camera.position.set(0, distance * MathUtils.lerp(0.24, 0.12, s.explode), distance * 0.98);
    camera.lookAt(0, 0.12 * s.explode, 0);

    // With reduced motion nothing loops: keep drawing only until things settle.
    const settling =
      highlighting ||
      Math.abs(s.yaw - c.yaw) > 0.001 ||
      Math.abs(s.pitch - c.pitch) > 0.001 ||
      Math.abs(s.explode - c.explode) > 0.001;
    if (settling || !s.ready) state.invalidate();

    s.frames += 1;
    if (!s.ready && s.frames > 2) {
      s.ready = true;
      if (__DEV__) {
        const { calls, triangles } = state.gl.info.render;
        console.log(`[engine] ${calls} draw calls, ${triangles} triangles per frame`);
      }
      onReady();
    }

    // Judge speed once, after start-up. Slow phones lose shadows, not smoothness.
    const times = frameTimes.current;
    if (times && s.ready && c.speed > 0 && s.frames > 30) {
      times.push(delta);
      if (times.length >= 90) {
        if (key.current && tooSlowForShadows(times)) key.current.castShadow = false;
        frameTimes.current = null;
      }
    }
  });

  return (
    <>
      <EngineLights keyLight={key} />
      <primitive object={engine.root} position={[0, -0.55, 0]} scale={SCALE} />
      <primitive object={floor.mesh} />
    </>
  );
}

/** Reflections need half-float render targets, which some phone GPUs lack. */
function canRenderHalfFloat(gl: WebGLRenderer) {
  const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType });
  try {
    gl.setRenderTarget(target);
    const ctx = gl.getContext();
    return ctx.checkFramebufferStatus(ctx.FRAMEBUFFER) === ctx.FRAMEBUFFER_COMPLETE;
  } catch {
    return true; // cannot tell; the PMREM step below has its own catch
  } finally {
    gl.setRenderTarget(null);
    target.dispose();
  }
}

/**
 * Studio lighting: one key light from above for shape, two white rims
 * behind the engine that trace its edges, and a procedural studio room
 * (generated in code, no downloaded HDR) for metallic reflections.
 * Neutral only: red is reserved for genuine warnings.
 */
function EngineLights({ keyLight }: { keyLight: RefObject<DirectionalLight | null> }) {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);

  useEffect(() => {
    const { scene } = get();
    let pmrem: PMREMGenerator | undefined;
    if (canRenderHalfFloat(gl)) {
      const room = new RoomEnvironment();
      try {
        pmrem = new PMREMGenerator(gl);
        const target = pmrem.fromScene(room, 0.04);
        scene.environment = target.texture;
        scene.environmentIntensity = 0.65;
        return () => {
          scene.environment = null;
          target.dispose();
          pmrem?.dispose();
        };
      } catch {
        pmrem?.dispose();
      } finally {
        room.dispose();
      }
    }
    // No reflections on this GPU: metal would look black, so add soft fill lights.
    const fills = [
      new DirectionalLight('#f2f2f2', 1.6),
      new DirectionalLight('#f2f2f2', 1.2),
      new DirectionalLight('#f2f2f2', 0.9),
    ];
    fills[0]!.position.set(-4, 2, 5);
    fills[1]!.position.set(0, 6, 1);
    fills[2]!.position.set(5, -1, 3);
    scene.add(...fills);
    return () => {
      scene.remove(...fills);
    };
  }, [gl, get]);

  return (
    <>
      <ambientLight intensity={0.06} />
      <directionalLight
        ref={keyLight}
        position={[-2.2, 5, 5]}
        intensity={2.1}
        color="#f4f4f4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[-3, 3, -5]} intensity={3} color="#eeeeee" />
      <directionalLight position={[4, 0.5, -4]} intensity={1.8} color="#eeeeee" />
    </>
  );
}
