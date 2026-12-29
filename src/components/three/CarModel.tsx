/* eslint-disable react/no-unknown-property -- three.js JSX props (position, intensity…) are valid for react-three-fiber */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  DirectionalLight,
  Group,
  HalfFloatType,
  MathUtils,
  PMREMGenerator,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import type { CarPartId } from './carParts';
import { buildCar, buildFloor, fitDistance, floorHeight, tooSlowForShadows } from './carScene';
import { shotAt } from './carStory';

/**
 * What the screen tells the scene. A ref, so gestures and scroll can update it
 * every frame without re-rendering React.
 */
export interface CarControls {
  /** Scroll position in screens; see carStory.ts. */
  progress: number;
  /** Drag rotation in radians. */
  yaw: number;
  pitch: number;
  /** Crank speed in radians per second; 0 freezes the engine (reduced motion). */
  speed: number;
  selected: CarPartId | null;
}

/** What the running scene offers the screen. */
export interface CarApi {
  /** Part under a point in normalised device coordinates (-1..1). */
  pick: (x: number, y: number) => CarPartId | null;
  /** Draw a frame when it is not animating continuously. */
  invalidate: () => void;
}

export interface CarSceneProps {
  controls: RefObject<CarControls>;
  /** Receives the scene's API while it is mounted, and null afterwards. */
  connect: (api: CarApi | null) => void;
  /** Called once, when the first frames are on screen. */
  onReady: () => void;
}

/** Narrow lens, like a product photograph. */
export const CAR_CAMERA = { position: [0, 1.6, 9] as [number, number, number], fov: 30, near: 0.1, far: 60 };
/** On short or wide screens, frame the car as if the screen were this shape, so it clears the text. */
const WIDEST = 0.5;
/** On laptops the text is on the left, so the car is drawn larger and moved to the right by this share of the width. */
const WIDE_SHIFT = 0.19;

export function CarScene({ controls, connect, onReady }: CarSceneProps) {
  const get = useThree((s) => s.get);
  const car = useMemo(() => buildCar(), []);
  const floor = useMemo(() => buildFloor(), []);
  const turntable = useRef<Group>(null);
  const stand = useRef<Group>(null);
  const key = useRef<DirectionalLight>(null);
  const live = useRef({ angle: 0.5, progress: 0, yaw: 0, pitch: 0, time: 0, frames: 0, ready: false });
  const frameTimes = useRef<number[] | null>([]);

  useEffect(() => {
    connect({
      pick: (x, y) => car.pick(x, y, get().camera),
      invalidate: () => get().invalidate(),
    });
    return () => {
      connect(null);
      // Free GPU memory when the screen goes away.
      car.dispose();
      floor.dispose();
    };
  }, [connect, car, floor, get]);

  useFrame((state, delta) => {
    const c = controls.current;
    const s = live.current;
    const dt = Math.min(delta, 0.1); // no jump after a pause
    const { damp } = MathUtils;

    // damp() eases at the same rate on 60 Hz and 120 Hz screens. With reduced
    // motion the scene goes straight to its place instead of gliding.
    const ease = (from: number, to: number, rate: number) => (c.speed > 0 ? damp(from, to, rate, dt) : to);
    s.angle = (s.angle + c.speed * dt) % (Math.PI * 2);
    s.progress = ease(s.progress, c.progress, 7);
    s.yaw = ease(s.yaw, c.yaw, 12);
    s.pitch = ease(s.pitch, c.pitch, 12);
    if (s.ready && c.speed > 0) s.time += dt;

    const shot = shotAt(s.progress);
    const highlighting = car.highlight(c.selected ?? shot.focus, dt);
    // Never quite still, like a turntable; calmer in close-ups.
    const sway = Math.sin(s.time * 0.45) * 0.1 * Math.min(1, shot.halfWidth / 1.8);

    car.setPose({ ...shot, angle: s.angle });
    floor.setHeight(floorHeight(shot.explode));
    // The turntable spins about the point being looked at, so it stays centred.
    turntable.current?.rotation.set(s.pitch, shot.yaw + s.yaw + sway, 0);
    stand.current?.position.set(-shot.at[0], -shot.at[1], -shot.at[2]);

    const camera = state.camera as PerspectiveCamera;
    const { width, height } = state.size;
    const wide = width > height * 1.1;
    // Taken apart, the car is taller than it is wide, so it needs more room above and below.
    const frame = wide ? Math.min((width / height) * 0.56, MathUtils.lerp(0.98, 0.66, shot.explode)) : Math.min(width / height, WIDEST);
    const distance = fitDistance(shot.halfWidth, 0, camera.fov, frame);
    const look = shot.halfWidth * (wide ? 0.1 * shot.explode - 0.12 * shot.rise : -shot.rise);
    if (wide && (camera.view?.fullWidth !== width || camera.view?.fullHeight !== height)) {
      camera.setViewOffset(width, height, -width * WIDE_SHIFT, 0, width, height);
    } else if (!wide && camera.view?.enabled) camera.clearViewOffset();
    camera.position.set(0, look + distance * shot.tilt, distance * Math.sqrt(1 - shot.tilt * shot.tilt));
    camera.lookAt(0, look, 0);

    // With reduced motion nothing loops: keep drawing only until things settle.
    const settling = highlighting || Math.abs(s.progress - c.progress) > 0.001 || Math.abs(s.yaw - c.yaw) > 0.001;
    if (settling || !s.ready) state.invalidate();

    s.frames += 1;
    if (!s.ready && s.frames > 2) {
      s.ready = true;
      if (__DEV__) {
        const { calls, triangles } = state.gl.info.render;
        console.log(`[car] ${calls} draw calls, ${triangles} triangles per frame`);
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
      <CarLights keyLight={key} />
      <group ref={turntable}>
        <group ref={stand}>
          <primitive object={car.root} />
          <primitive object={floor.mesh} />
        </group>
      </group>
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
 * behind the car that trace its edges, and a procedural studio room
 * (generated in code, no downloaded HDR) for metallic reflections.
 * Neutral only: red is reserved for genuine warnings.
 */
function CarLights({ keyLight }: { keyLight: RefObject<DirectionalLight | null> }) {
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
        scene.environmentIntensity = 0.95;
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
        intensity={2.7}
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
