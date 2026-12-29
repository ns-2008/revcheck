import { Canvas } from '@react-three/fiber/native';
import { PixelRatio, StyleSheet, View } from 'react-native';

import { ENGINE_CAMERA, EngineScene, type EngineSceneProps } from '@/components/three/EngineModel';

export type EngineFrameloop = 'always' | 'demand' | 'never';

/**
 * expo-gl always draws at the screen's full density, so a 3x phone would fill
 * 9 pixels per point. Laying the view out smaller and scaling it back up caps
 * that at 2x, which looks the same and costs less than half as much.
 */
const MAX_DENSITY = 2;
const density = Math.min(1, MAX_DENSITY / PixelRatio.get());

/** Native renderer (iOS/Android) via expo-gl. */
export function EngineCanvas({ frameloop, ...scene }: EngineSceneProps & { frameloop: EngineFrameloop }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.capped}>
        <Canvas shadows="percentage" frameloop={frameloop} camera={ENGINE_CAMERA} pointerEvents="none">
          <EngineScene {...scene} />
        </Canvas>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  capped: {
    width: `${density * 100}%`,
    height: `${density * 100}%`,
    transformOrigin: 'top left',
    transform: [{ scale: 1 / density }],
  },
});
