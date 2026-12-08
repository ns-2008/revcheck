import { LinearGradient } from 'expo-linear-gradient';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { EngineCanvas } from '@/components/three/EngineCanvas';
import type { EngineControls } from '@/components/three/EngineModel';
import { AppText } from '@/components/ui';
import { palette, spacing } from '@/theme/tokens';

interface Props {
  scrollY: SharedValue<number>;
  /** Content offset where the section starts. */
  top: number;
  height: number;
  screenH: number;
  /** 0 when the user prefers reduced motion. */
  k: number;
}

/**
 * Engineering section: a real-time 3D engine.
 * - Scroll position separates the assembly (exploded view).
 * - Horizontal drag rotates it.
 * - The crank turns slowly; it stops when reduced motion is on.
 */
export function EngineSection({ scrollY, top, height, screenH, k }: Props) {
  const controls = useRef<EngineControls>({ explode: 0, yaw: 0, rpm: k ? 2.2 : 0 });

  const setExplode = (v: number) => {
    controls.current.explode = v;
  };

  // Scroll → explode: assembled while the section enters, fully apart by mid-section.
  useAnimatedReaction(
    () =>
      interpolate(scrollY.value, [top - screenH * 0.35, top + height * 0.35], [0, 1], Extrapolation.CLAMP),
    (v, prev) => {
      if (prev === null || Math.abs(v - prev) > 0.002) scheduleOnRN(setExplode, v);
    },
  );

  // Horizontal drag → yaw. Activates only after 10px sideways and fails on
  // vertical movement, so the page keeps scrolling normally.
  const yaw = useSharedValue(0);
  const yawStart = useSharedValue(0);
  const setYaw = (v: number) => {
    controls.current.yaw = v;
  };
  useAnimatedReaction(
    () => yaw.value,
    (v) => scheduleOnRN(setYaw, v),
  );
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-12, 12])
    .onStart(() => {
      yawStart.set(yaw.get());
    })
    .onUpdate((e) => {
      yaw.set(yawStart.get() + e.translationX * 0.01);
    });

  const copyStyle = useAnimatedStyle(() => {
    const start = top - screenH * 0.9;
    const end = top - screenH * 0.4;
    return {
      opacity: interpolate(scrollY.value, [start, end], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(scrollY.value, [start, end], [40 * k, 0], Extrapolation.CLAMP) }],
    };
  });

  // The model rides slightly slower than the page for depth.
  const stageStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [top - screenH, top + height],
          [-60 * k, 90 * k],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  return (
    <View style={{ height, overflow: 'hidden' }}>
      <Animated.View style={[styles.copy, copyStyle]}>
        <AppText variant="overline" tone="secondary">
          01 · Engineering
        </AppText>
        <AppText style={styles.title} accessibilityRole="header">
          {'EVERY PART,\nIN MOTION.'}
        </AppText>
        <AppText variant="body" tone="secondary">
          A real-time 3D inline-four. Scroll to separate the assembly; drag sideways to turn it.
        </AppText>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View
          style={[styles.stage, stageStyle]}
          accessibilityLabel="Interactive 3D engine model. Drag sideways to rotate.">
          <EngineCanvas controls={controls} />
          <LinearGradient colors={['#000', 'rgba(0,0,0,0)']} style={styles.fadeTop} pointerEvents="none" />
          <LinearGradient colors={['rgba(0,0,0,0)', '#000']} style={styles.fadeBottom} pointerEvents="none" />
        </Animated.View>
      </GestureDetector>

      <AppText variant="caption" tone="muted" style={styles.note}>
        Illustrative model built for RevCheck, not a scan of your vehicle.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  copy: { paddingHorizontal: spacing.xl, paddingTop: spacing.xxxl, gap: spacing.md },
  title: { color: palette.white, fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: 2 },
  stage: { flex: 1, marginTop: spacing.md },
  fadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: '12%' },
  fadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '18%' },
  note: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, fontSize: 11 },
});
