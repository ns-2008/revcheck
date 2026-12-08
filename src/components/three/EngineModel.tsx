/* eslint-disable react/no-unknown-property -- three.js JSX props (args, position, metalness…) are valid for react-three-fiber */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { PMREMGenerator, type Group, type Mesh } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * An original, code-built inline-four engine (no third-party model).
 *
 * Kinematics are real: each piston's height is computed from crank angle
 * with the slider-crank equation, so pistons, rods and crank stay linked.
 *
 * `explode` (0..1) separates the assembly vertically, like a technical
 * exploded view. `yaw` is the user's horizontal drag rotation in radians.
 * Both are refs so the parent can update them every frame without re-rendering.
 */
export interface EngineControls {
  explode: number;
  yaw: number;
  /** Crank speed in radians per second; 0 freezes the engine (reduced motion). */
  rpm: number;
}

const CRANK_R = 0.28; // crank throw radius
const ROD_L = 0.95; // connecting rod length
const BORE = 0.3; // piston radius
const PITCH = 0.82; // cylinder spacing along X
const CYL_X = [-1.5, -0.5, 0.5, 1.5].map((i) => i * PITCH);
/** Inline-four firing layout: throws at 0°, 180°, 180°, 0°. */
const PHASE = [0, Math.PI, Math.PI, 0];
const DECK_Y = 1.25; // top of the block

// Cinematic finishes: dark graphite and gunmetal for the castings, brushed
// silver only on the moving parts, so the eye goes to the mechanism. They
// rely on the studio environment below for reflections.
const graphite = { color: '#2c2e32', metalness: 0.7, roughness: 0.45 } as const; // block, pan
const gunmetal = { color: '#3b3e43', metalness: 0.85, roughness: 0.38 } as const; // head, liners, webs
const steel = { color: '#8d9197', metalness: 0.95, roughness: 0.3 } as const; // rods
const silver = { color: '#c3c6cb', metalness: 1, roughness: 0.24 } as const; // crank, pistons, valves
const blackGloss = { color: '#16171a', metalness: 0.6, roughness: 0.2 } as const; // cam cover
function pistonHeight(theta: number) {
  const s = CRANK_R * Math.sin(theta);
  return CRANK_R * Math.cos(theta) + Math.sqrt(ROD_L * ROD_L - s * s);
}

export function EngineModel({ controls }: { controls: RefObject<EngineControls> }) {
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const cover = useRef<Group>(null);
  const crank = useRef<Group>(null);
  const pan = useRef<Mesh>(null);
  const pistons = useRef<(Group | null)[]>([]);
  const rods = useRef<(Mesh | null)[]>([]);
  const angle = useRef(0);
  const yawSmoothed = useRef(0);
  const explodeSmoothed = useRef(0);

  // Every part casts and receives shadows for depth between components.
  useEffect(() => {
    root.current?.traverse((o) => {
      o.castShadow = true;
      o.receiveShadow = true;
    });
  }, []);

  const webs = useMemo(() => CYL_X.map((x, i) => ({ x, phase: PHASE[i] })), []);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const step = Math.min(dt, 1 / 20);
    angle.current += c.rpm * step;
    // Ease toward targets so drag and scroll feel physical, not jumpy.
    yawSmoothed.current += (c.yaw - yawSmoothed.current) * Math.min(1, step * 8);
    explodeSmoothed.current += (c.explode - explodeSmoothed.current) * Math.min(1, step * 6);
    const e = explodeSmoothed.current;

    if (root.current) root.current.rotation.y = -0.6 + yawSmoothed.current;
    if (head.current) head.current.position.y = DECK_Y + 0.25 + e * 1.1;
    if (cover.current) cover.current.position.y = DECK_Y + 0.62 + e * 2.0;
    if (crank.current) {
      crank.current.position.y = -e * 0.9;
      crank.current.rotation.x = angle.current;
    }
    if (pan.current) pan.current.position.y = -0.62 - e * 1.7;

    CYL_X.forEach((_x, i) => {
      const theta = angle.current + PHASE[i];
      const crankY = -e * 0.9;
      const pinY = crankY + pistonHeight(theta) + e * 0.55; // pistons lift out of the bores
      const p = pistons.current[i];
      if (p) p.position.y = pinY;
      const rod = rods.current[i];
      if (rod) {
        // Rod runs from the crank pin to the piston pin.
        const cy = crankY + CRANK_R * Math.cos(theta);
        const cz = CRANK_R * Math.sin(theta);
        const dy = pinY - cy;
        const dz = -cz;
        rod.position.set(CYL_X[i], (pinY + cy) / 2, cz / 2);
        rod.scale.y = Math.sqrt(dy * dy + dz * dz);
        rod.rotation.x = Math.atan2(dz, dy);
      }
    });
  });

  return (
    <group ref={root} position={[0, -0.55, 0]} scale={0.95}>
      {/* Cylinder block: two side walls and end walls, open at the top to show the bores. */}
      <mesh position={[0, 0.62, 0.42]}>
        <boxGeometry args={[3.7, 1.25, 0.16]} />
        <meshStandardMaterial {...graphite} />
      </mesh>
      <mesh position={[0, 0.62, -0.42]}>
        <boxGeometry args={[3.7, 1.25, 0.16]} />
        <meshStandardMaterial {...graphite} />
      </mesh>
      {[-1.85, 1.85].map((x) => (
        <mesh key={x} position={[x, 0.62, 0]}>
          <boxGeometry args={[0.16, 1.25, 1.0]} />
          <meshStandardMaterial {...graphite} />
        </mesh>
      ))}
      {/* Cylinder liners */}
      {CYL_X.map((x) => (
        <mesh key={x} position={[x, 0.85, 0]}>
          <cylinderGeometry args={[BORE + 0.04, BORE + 0.04, 0.8, 32, 1, true]} />
          <meshStandardMaterial {...gunmetal} side={2} />
        </mesh>
      ))}

      {/* Crankshaft: main journal, a web pair and a pin per throw. */}
      <group ref={crank}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 3.9, 24]} />
          <meshStandardMaterial {...silver} />
        </mesh>
        {webs.map(({ x, phase }) => (
          <group key={x} rotation={[phase, 0, 0]}>
            {[-0.17, 0.17].map((dx) => (
              <mesh key={dx} position={[x + dx, CRANK_R / 2, 0]}>
                <boxGeometry args={[0.07, CRANK_R + 0.32, 0.36]} />
                <meshStandardMaterial {...gunmetal} />
              </mesh>
            ))}
            <mesh position={[x, CRANK_R, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.075, 0.075, 0.34, 20]} />
              <meshStandardMaterial {...silver} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Connecting rods (unit height, scaled to length every frame). */}
      {CYL_X.map((x, i) => (
        <mesh
          key={x}
          ref={(m) => {
            rods.current[i] = m;
          }}>
          <boxGeometry args={[0.09, 1, 0.07]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}

      {/* Pistons */}
      {CYL_X.map((x, i) => (
        <group
          key={x}
          position={[x, 1, 0]}
          ref={(g) => {
            pistons.current[i] = g;
          }}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[BORE, BORE, 0.34, 32]} />
            <meshStandardMaterial {...silver} />
          </mesh>
          {[0.2, 0.24].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <torusGeometry args={[BORE, 0.008, 6, 32]} />
              <meshStandardMaterial color="#1a1b1d" metalness={0.8} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Cylinder head with valve springs and spark plugs */}
      <group ref={head} position={[0, DECK_Y + 0.25, 0]}>
        <mesh>
          <boxGeometry args={[3.8, 0.42, 1.05]} />
          <meshStandardMaterial {...gunmetal} />
        </mesh>
        {CYL_X.map((x) => (
          <group key={x}>
            {[-0.2, 0.2].map((z) => (
              <mesh key={z} position={[x, 0.3, z]}>
                <cylinderGeometry args={[0.06, 0.06, 0.2, 12]} />
                <meshStandardMaterial {...silver} />
              </mesh>
            ))}
            <mesh position={[x, 0.36, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 0.32, 10]} />
              <meshStandardMaterial color="#d9d9d9" metalness={0.3} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Cam cover */}
      <group ref={cover} position={[0, DECK_Y + 0.62, 0]}>
        <mesh>
          <boxGeometry args={[3.7, 0.22, 0.95]} />
          <meshStandardMaterial {...blackGloss} />
        </mesh>
        {CYL_X.map((x) => (
          <mesh key={x} position={[x, 0.12, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.04, 20]} />
            <meshStandardMaterial {...silver} />
          </mesh>
        ))}
      </group>

      {/* Oil pan */}
      <mesh ref={pan} position={[0, -0.62, 0]}>
        <boxGeometry args={[3.5, 0.32, 0.95]} />
        <meshStandardMaterial {...graphite} />
      </mesh>
    </group>
  );
}

/**
 * Studio lighting shared by both renderers: a low key, two cool-white rim
 * lights behind the engine that trace its edges, and the red accent rim.
 * A procedural studio room (generated in code, no downloaded HDR) provides
 * subtle metallic reflections. Shadows add depth between the parts.
 */
export function EngineLights() {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);
  const aspect = useThree((s) => s.viewport.aspect);

  // Fit the camera to the screen shape: on tall phone screens the engine's
  // width limits the framing, so the camera moves back until it all fits.
  useEffect(() => {
    const { camera } = get();
    const tanHalf = Math.tan((38 * Math.PI) / 360);
    const fitWidth = 2.05 / (tanHalf * aspect); // half the rotated engine width, with margin
    camera.position.z = Math.max(6.2, fitWidth);
    camera.position.y = 1.2 * (camera.position.z / 6.2);
    camera.lookAt(0, 0, 0);
  }, [aspect, get]);
  useEffect(() => {
    const { scene } = get();
    let pmrem: PMREMGenerator | undefined;
    try {
      pmrem = new PMREMGenerator(gl);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = env;
      scene.environmentIntensity = 0.55;
      return () => {
        scene.environment = null;
        env.dispose();
        pmrem?.dispose();
      };
    } catch {
      // Some GL contexts lack the float targets PMREM needs; lights alone still work.
      pmrem?.dispose();
      return undefined;
    }
  }, [gl, get]);

  return (
    <>
      <ambientLight intensity={0.06} />
      <directionalLight
        position={[3, 5, 4]}
        intensity={1.5}
        color="#f2f2f2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[-3, 3, -5]} intensity={3} color="#e8ecf0" />
      <directionalLight position={[4, 0.5, -4]} intensity={1.6} color="#e8ecf0" />
      <pointLight position={[-3.5, 0.5, -2.5]} intensity={6} distance={9} color="#e0483e" />
    </>
  );
}