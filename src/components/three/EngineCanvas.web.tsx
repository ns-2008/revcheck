import { Canvas } from '@react-three/fiber';

import { ENGINE_CAMERA, EngineScene, type EngineSceneProps } from '@/components/three/EngineModel';

export type EngineFrameloop = 'always' | 'demand' | 'never';

/** Web renderer via WebGL. The parent mounts it in the browser only, never during server rendering. */
export function EngineCanvas({ frameloop, ...scene }: EngineSceneProps & { frameloop: EngineFrameloop }) {
  return (
    <Canvas
      shadows="percentage"
      frameloop={frameloop}
      camera={ENGINE_CAMERA}
      dpr={[1, 2]}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <EngineScene {...scene} />
    </Canvas>
  );
}
