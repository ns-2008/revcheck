/* eslint-disable react/no-unknown-property -- three.js JSX props (args, position, metalness…) are valid for react-three-fiber */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import type { Group, Mesh } from 'three';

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

// Moderate metalness: there is no environment map, so fully metallic surfaces would render black.
const metal = { color: '#a4a7ab', metalness: 0.45, roughness: 0.38 } as const;
const darkMetal = { color: '#4a4c50', metalness: 0.35, roughness: 0.5 } as const;
const brightMetal = { color: '#dfe1e4', metalness: 0.55, roughness: 0.25 } as const;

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
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      <mesh position={[0, 0.62, -0.42]}>
        <boxGeometry args={[3.7, 1.25, 0.16]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      {[-1.85, 1.85].map((x) => (
        <mesh key={x} position={[x, 0.62, 0]}>
          <boxGeometry args={[0.16, 1.25, 1.0]} />
          <meshStandardMaterial {...darkMetal} />
        </mesh>
      ))}
      {/* Cylinder liners */}
      {CYL_X.map((x) => (
        <mesh key={x} position={[x, 0.85, 0]}>
          <cylinderGeometry args={[BORE + 0.04, BORE + 0.04, 0.8, 32, 1, true]} />
          <meshStandardMaterial {...metal} side={2} />
        </mesh>
      ))}

      {/* Crankshaft: main journal, a web pair and a pin per throw. */}
      <group ref={crank}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 3.9, 24]} />
          <meshStandardMaterial {...brightMetal} />
        </mesh>
        {webs.map(({ x, phase }) => (
          <group key={x} rotation={[phase, 0, 0]}>
            {[-0.17, 0.17].map((dx) => (
              <mesh key={dx} position={[x + dx, CRANK_R / 2, 0]}>
                <boxGeometry args={[0.07, CRANK_R + 0.32, 0.36]} />
                <meshStandardMaterial {...metal} />
              </mesh>
            ))}
            <mesh position={[x, CRANK_R, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.075, 0.075, 0.34, 20]} />
              <meshStandardMaterial {...brightMetal} />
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
          <meshStandardMaterial {...metal} />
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
            <meshStandardMaterial {...brightMetal} />
          </mesh>
          {[0.2, 0.24].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <torusGeometry args={[BORE, 0.008, 6, 32]} />
              <meshStandardMaterial color="#3a3a3a" metalness={0.35} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Cylinder head with valve springs and spark plugs */}
      <group ref={head} position={[0, DECK_Y + 0.25, 0]}>
        <mesh>
          <boxGeometry args={[3.8, 0.42, 1.05]} />
          <meshStandardMaterial {...metal} />
        </mesh>
        {CYL_X.map((x) => (
          <group key={x}>
            {[-0.2, 0.2].map((z) => (
              <mesh key={z} position={[x, 0.3, z]}>
                <cylinderGeometry args={[0.06, 0.06, 0.2, 12]} />
                <meshStandardMaterial {...brightMetal} />
              </mesh>
            ))}
            <mesh position={[x, 0.36, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 0.32, 10]} />
              <meshStandardMaterial color="#e8e8e8" metalness={0.2} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Cam cover */}
      <group ref={cover} position={[0, DECK_Y + 0.62, 0]}>
        <mesh>
          <boxGeometry args={[3.7, 0.22, 0.95]} />
          <meshStandardMaterial color="#333333" metalness={0.35} roughness={0.35} />
        </mesh>
        {CYL_X.map((x) => (
          <mesh key={x} position={[x, 0.12, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.04, 20]} />
            <meshStandardMaterial {...brightMetal} />
          </mesh>
        ))}
      </group>

      {/* Oil pan */}
      <mesh ref={pan} position={[0, -0.62, 0]}>
        <boxGeometry args={[3.5, 0.32, 0.95]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
    </group>
  );
}

/** Lights shared by both renderers: a white key, a cool-neutral fill and a red rim. */
export function EngineLights() {
  return (
    <>
      <ambientLight intensity={0.6} />
      <hemisphereLight args={['#ffffff', '#202020', 0.9]} />
      <directionalLight position={[3, 5, 4]} intensity={3.2} color="#ffffff" />
      <directionalLight position={[-4, 2, -3]} intensity={1.4} color="#d8d8d8" />
      <directionalLight position={[0, -1, 5]} intensity={0.9} color="#ffffff" />
      <pointLight position={[-3.5, 0.5, -2.5]} intensity={6} distance={9} color="#e0483e" />
    </>
  );
}
