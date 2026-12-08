import { Canvas } from '@react-three/fiber';
import { useSyncExternalStore, type RefObject } from 'react';

import { EngineLights, EngineModel, type EngineControls } from '@/components/three/EngineModel';

const noopSubscribe = () => () => {};

/** Web renderer via WebGL. Mounted on the client only (no WebGL during server rendering). */
export function EngineCanvas({ controls }: { controls: RefObject<EngineControls> }) {
  // true in the browser, false during server rendering.
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  if (!isClient) return null;
  return (
    <Canvas
      shadows
      style={{ position: 'absolute', inset: 0 }}
      camera={{ position: [0, 1.2, 6.2], fov: 38 }}
      dpr={[1, 2]}>
      <EngineLights />
      <EngineModel controls={controls} />
    </Canvas>
  );
}
