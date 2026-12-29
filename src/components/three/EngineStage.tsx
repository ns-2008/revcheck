import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { Component, useEffect, useState, type ReactNode, type RefObject } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { EngineCanvas } from '@/components/three/EngineCanvas';
import type { EngineApi, EngineControls } from '@/components/three/EngineModel';

/** A still of this same model, rendered by the app itself. */
const POSTER = require('@/assets/images/engine-poster.png');

/** Give the page time to appear before starting the 3D. */
const START_DELAY_MS = 600;
/** No frame after this long means 3D is not working here. */
const GIVE_UP_MS = 12_000;

export type StageStatus = 'loading' | 'ready' | 'failed';

/** Catches a renderer that cannot start, so a 3D failure never takes down Home. */
class RenderGuard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function useAppActive() {
  const [active, setActive] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}

/**
 * Runs the 3D engine only when someone can see it.
 * - Poster first; the live scene fades in once it has drawn its first frames.
 * - Rendering stops when scrolled away, on another tab, or in the background.
 * - With reduced motion it draws a frame only when something changes.
 * - If 3D cannot start, the poster stays.
 */
export function EngineStage({
  controls,
  connect,
  inView,
  reduceMotion,
  status,
  onStatus,
}: {
  controls: RefObject<EngineControls>;
  connect: (api: EngineApi | null) => void;
  inView: boolean;
  reduceMotion: boolean;
  status: StageStatus;
  onStatus: (s: StageStatus) => void;
}) {
  const focused = useIsFocused();
  const active = useAppActive();
  const [started, setStarted] = useState(false);
  const poster = useSharedValue(1);
  const awake = focused && active;

  useEffect(() => {
    const t = setTimeout(() => setStarted(true), START_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!started || !awake || status !== 'loading') return undefined;
    const t = setTimeout(() => onStatus('failed'), GIVE_UP_MS);
    return () => clearTimeout(t);
  }, [started, awake, status, onStatus]);

  useEffect(() => {
    poster.set(withTiming(status === 'ready' ? 0 : 1, { duration: 700 }));
  }, [status, poster]);

  const posterStyle = useAnimatedStyle(() => ({ opacity: poster.value }));

  // Draw off-screen until the first frames exist, so scrolling to the engine never stutters.
  const drawing = awake && (inView || status === 'loading');
  const frameloop = !drawing ? 'never' : reduceMotion ? 'demand' : 'always';

  return (
    <View style={StyleSheet.absoluteFill}>
      {started ? (
        <RenderGuard onError={() => onStatus('failed')}>
          <EngineCanvas controls={controls} connect={connect} frameloop={frameloop} onReady={() => onStatus('ready')} />
        </RenderGuard>
      ) : null}
      <Animated.View style={[StyleSheet.absoluteFill, styles.poster, posterStyle]} pointerEvents="none">
        <Image source={POSTER} style={StyleSheet.absoluteFill} contentFit="contain" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  poster: { backgroundColor: '#000' },
});
