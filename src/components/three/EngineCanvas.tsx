import { Canvas } from '@react-three/fiber/native';
import type { RefObject } from 'react';
import { StyleSheet } from 'react-native';

import { EngineLights, EngineModel, type EngineControls } from '@/components/three/EngineModel';

/** Native renderer (iOS/Android) via expo-gl. */
export function EngineCanvas({ controls }: { controls: RefObject<EngineControls> }) {
  return (
    <Canvas
      shadows style={StyleSheet.absoluteFill} camera={{ position: [0, 1.2, 6.2], fov: 38 }}>
      <EngineLights />
      <EngineModel controls={controls} />
    </Canvas>
  );
}
