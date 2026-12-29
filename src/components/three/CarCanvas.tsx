import { Canvas } from '@react-three/fiber/native';
import { PixelRatio, StyleSheet, View } from 'react-native';

import { CAR_CAMERA, CarScene, type CarSceneProps } from '@/components/three/CarModel';

export type CarFrameloop = 'always' | 'demand' | 'never';

/** An error while drawing would otherwise close the app: report it once and stop drawing. */
export function guardRendering(gl: { render: (...args: never[]) => void }, onFail: () => void) {
  const draw = gl.render.bind(gl);
  let broken = false;
  gl.render = (...args) => {
    if (broken) return;
    try {
      draw(...args);
    } catch {
      broken = true;
      onFail();
    }
  };
}

/**
 * expo-gl always draws at the screen's full density, so a 3x phone would fill
 * 9 pixels per point. Laying the view out smaller and scaling it back up caps
 * that at 2x, which looks the same and costs less than half as much.
 */
const MAX_DENSITY = 2;
const density = Math.min(1, MAX_DENSITY / PixelRatio.get());

/** Native renderer (iOS/Android) via expo-gl. */
export function CarCanvas({ frameloop, onFail, ...scene }: CarSceneProps & { frameloop: CarFrameloop; onFail: () => void }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.capped}>
        <Canvas shadows="percentage" frameloop={frameloop} camera={CAR_CAMERA} pointerEvents="none" onCreated={({ gl }) => guardRendering(gl, onFail)}>
          <CarScene {...scene} />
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
