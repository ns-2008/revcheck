import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { EngineApi, EngineControls } from '@/components/three/EngineModel';
import { ENGINE_PARTS, enginePart, stepPart, type EnginePartId } from '@/components/three/engineParts';
import { EngineStage, type StageStatus } from '@/components/three/EngineStage';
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

const RAD_PER_PX = 0.01;
/** The heading and tab bar cover about this much before any of the engine shows. */
const ENGINE_INSET = 200;
// The engine can be tilted a little, never flipped over.
const PITCH_MIN = -0.2;
const PITCH_MAX = 0.35;

/**
 * Engineering section: a real-time 3D engine.
 * - Scroll separates the assembly and pulls the camera back.
 * - Sideways drag turns it, with momentum; up/down during a drag tilts it.
 * - Tap a part to highlight it and read what it does.
 */
export function EngineSection({ scrollY, top, height, screenH, k }: Props) {
  const controls = useRef<EngineControls>({ explode: 0, yaw: 0, pitch: 0, speed: k ? 2.2 : 0, selected: null });
  const scene = useRef<EngineApi | null>(null);
  const connect = useCallback((api: EngineApi | null) => {
    scene.current = api;
  }, []);
  const [selected, setSelected] = useState<EnginePartId | null>(null);
  const [status, setStatus] = useState<StageStatus>('loading');
  const [inView, setInView] = useState(false);
  const size = useRef({ width: 1, height: 1 });

  const setExplode = (v: number) => {
    controls.current.explode = v;
    scene.current?.invalidate();
  };
  const setTurn = (yaw: number, pitch: number) => {
    controls.current.yaw = yaw;
    controls.current.pitch = pitch;
    scene.current?.invalidate();
  };
  const select = useCallback((id: EnginePartId | null) => {
    controls.current.selected = id;
    scene.current?.invalidate();
    setSelected(id);
  }, []);
  const tapAt = (x: number, y: number) => {
    const { width, height: h } = size.current;
    const hit = scene.current?.pick((x / width) * 2 - 1, 1 - (y / h) * 2) ?? null;
    select(hit === controls.current.selected ? null : hit); // tapping again, or empty space, clears it
  };

  // Scroll → explode: assembled while the section enters, fully apart once centred.
  useAnimatedReaction(
    () => interpolate(scrollY.value, [top - screenH * 0.3, top + height * 0.12], [0, 1], Extrapolation.CLAMP),
    (v, prev) => {
      if (prev === null || (v !== prev && (Math.abs(v - prev) > 0.002 || v === 0 || v === 1))) scheduleOnRN(setExplode, v);
    },
  );

  // Stop drawing while the section is off-screen.
  useAnimatedReaction(
    () => scrollY.value > top - screenH + ENGINE_INSET && scrollY.value < top + height - ENGINE_INSET / 2,
    (now, before) => {
      if (now !== before) scheduleOnRN(setInView, now);
    },
  );

  const yaw = useSharedValue(0);
  const pitch = useSharedValue(0);
  const start = useSharedValue({ yaw: 0, pitch: 0 });
  useAnimatedReaction(
    () => ({ yaw: yaw.value, pitch: pitch.value }),
    (v, prev) => {
      if (!prev || v.yaw !== prev.yaw || v.pitch !== prev.pitch) scheduleOnRN(setTurn, v.yaw, v.pitch);
    },
  );

  const tapped = useSharedValue<{ x: number; y: number } | null>(null);
  useAnimatedReaction(
    () => tapped.value,
    (p, prev) => {
      if (p && p !== prev) scheduleOnRN(tapAt, p.x, p.y);
    },
  );

  // Activates only after 10px sideways and fails on vertical movement, so the
  // page always keeps scrolling normally.
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-12, 12])
    .onBegin(() => {
      cancelAnimation(yaw); // a touch catches a spinning engine
    })
    .onStart(() => {
      start.set({ yaw: yaw.get(), pitch: pitch.get() });
    })
    .onUpdate((e) => {
      yaw.set(start.get().yaw + e.translationX * RAD_PER_PX);
      pitch.set(Math.min(PITCH_MAX, Math.max(PITCH_MIN, start.get().pitch + e.translationY * 0.004)));
    })
    .onEnd((e) => {
      if (k) yaw.set(withDecay({ velocity: e.velocityX * RAD_PER_PX, deceleration: 0.996 }));
    });
  const tap = Gesture.Tap()
    .maxDistance(10)
    .onEnd((e, success) => {
      if (success) tapped.set({ x: e.x, y: e.y });
    });

  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'increment') select(stepPart(selected, 1));
    if (e.nativeEvent.actionName === 'decrement') select(stepPart(selected, -1));
  };

  const copyStyle = useAnimatedStyle(() => {
    const from = top - screenH * 0.9;
    const to = top - screenH * 0.4;
    return {
      opacity: interpolate(scrollY.value, [from, to], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(scrollY.value, [from, to], [40 * k, 0], Extrapolation.CLAMP) }],
    };
  });

  // The model rides slightly slower than the page for depth.
  const stageStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(scrollY.value, [top - screenH, top + height], [-40 * k, 40 * k], Extrapolation.CLAMP),
      },
    ],
  }));

  const part = selected ? enginePart(selected) : null;

  return (
    <View style={{ height, overflow: 'hidden' }}>
      <Animated.View style={[styles.copy, copyStyle]} pointerEvents="none">
        <AppText variant="overline" tone="secondary">
          01 · Engineering
        </AppText>
        <AppText style={styles.title} accessibilityRole="header">
          {'EVERY PART,\nIN MOTION.'}
        </AppText>
        <AppText variant="body" tone="secondary">
          A real-time 3D inline-four. Scroll to take it apart.
        </AppText>
      </Animated.View>

      <GestureDetector gesture={Gesture.Exclusive(pan, tap)} touchAction="pan-y">
        <Animated.View
          testID="engine-stage"
          style={[styles.stage, stageStyle]}
          onLayout={(e) => {
            size.current = e.nativeEvent.layout;
          }}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="3D model of a four-cylinder engine"
          accessibilityHint="Swipe up or down to go through its parts."
          accessibilityValue={{ text: part ? `${part.name}. ${part.blurb}` : `${ENGINE_PARTS.length} parts` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={onAccessibilityAction}>
          <EngineStage
            controls={controls}
            connect={connect}
            inView={inView}
            reduceMotion={k === 0}
            status={status}
            onStatus={setStatus}
          />
          <LinearGradient colors={['#000', 'rgba(0,0,0,0)']} style={styles.fadeTop} pointerEvents="none" />
        </Animated.View>
      </GestureDetector>

      {/* Fixed height, so choosing a part never moves the page. */}
      <View style={styles.caption}>
        <LinearGradient colors={['rgba(0,0,0,0)', '#000']} style={styles.fadeBottom} pointerEvents="none" />
        {part ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${part.name}. ${part.blurb} Tap to clear.`}
            onPress={() => select(null)}
            style={styles.part}>
            <AppText variant="bodyStrong">{part.name}</AppText>
            <AppText variant="caption" tone="secondary">
              {part.blurb}
            </AppText>
          </Pressable>
        ) : (
          <AppText variant="overline" tone="secondary" align="center">
            {status === 'ready'
              ? 'Drag to turn · Tap a part'
              : status === 'loading'
                ? 'Loading 3D engine'
                : 'Still image · 3D is not available on this device'}
          </AppText>
        )}
      </View>
      <AppText variant="caption" tone="muted" style={styles.note}>
        Illustrative model built for RevCheck, not a scan of your vehicle.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  copy: { zIndex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xxxl, gap: spacing.md },
  title: { color: palette.white, fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: 2 },
  stage: { flex: 1 },
  fadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: '10%' },
  fadeBottom: { position: 'absolute', top: -64, left: 0, right: 0, height: 64 },
  caption: { height: 100, paddingHorizontal: spacing.xl, justifyContent: 'center', backgroundColor: palette.black },
  part: { gap: spacing.xs, borderLeftWidth: 1, borderLeftColor: palette.white, paddingLeft: spacing.md },
  note: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, fontSize: 11, backgroundColor: palette.black },
});
