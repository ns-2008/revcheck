import { Canvas } from '@react-three/fiber';

import { CAR_CAMERA, CarScene, type CarSceneProps } from '@/components/three/CarModel';

export type CarFrameloop = 'always' | 'demand' | 'never';

/** Web renderer via WebGL. The parent mounts it in the browser only, never during server rendering. */
export function CarCanvas({ frameloop, onFail: _onFail, ...scene }: CarSceneProps & { frameloop: CarFrameloop; onFail: () => void }) {
  return (
    <Canvas
      shadows="percentage"
      frameloop={frameloop}
      camera={CAR_CAMERA}
      dpr={[1, 2]}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <CarScene {...scene} />
    </Canvas>
  );
}
