import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { Component, useEffect, useState, type ReactNode, type RefObject } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { CarCanvas } from '@/components/three/CarCanvas';
import type { CarApi, CarControls } from '@/components/three/CarModel';
import { useWide } from '@/hooks/useWide';
import { mayStart3D, started3D } from '@/lib/gpuGuard';

/** A still of this same model, rendered by the app itself. */
const POSTER = require('@/assets/images/car-poster.png');
const POSTER_WIDE = require('@/assets/images/car-poster-wide.jpg');

/** Give the page time to appear before starting the 3D. */
const START_DELAY_MS = 250;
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
 * Runs the 3D car only when someone can see it.
 * - Poster first; the live scene fades in once it has drawn its first frames.
 * - Rendering stops on another tab or in the background.
 * - With reduced motion it draws a frame only when something changes.
 * - If 3D cannot start, the poster stays.
 */
export function CarStage({
  controls,
  connect,
  reduceMotion,
  status,
  onStatus,
}: {
  controls: RefObject<CarControls>;
  connect: (api: CarApi | null) => void;
  reduceMotion: boolean;
  status: StageStatus;
  onStatus: (s: StageStatus) => void;
}) {
  const focused = useIsFocused();
  const active = useAppActive();
  const [started, setStarted] = useState(false);
  const poster = useSharedValue(1);
  const awake = focused && active;
  const wide = useWide();

  useEffect(() => {
    let gone = false;
    const t = setTimeout(async () => {
      const ok = await mayStart3D();
      if (gone) return;
      if (ok) setStarted(true);
      else onStatus('failed');
    }, START_DELAY_MS);
    return () => {
      gone = true;
      clearTimeout(t);
    };
  }, [onStatus]);

  // Either way, the 3D got through starting without closing the app.
  useEffect(() => {
    if (started && status !== 'loading') started3D();
  }, [started, status]);

  useEffect(() => {
    if (!started || !awake || status !== 'loading') return undefined;
    const t = setTimeout(() => onStatus('failed'), GIVE_UP_MS);
    return () => clearTimeout(t);
  }, [started, awake, status, onStatus]);

  useEffect(() => {
    poster.set(withTiming(status === 'ready' ? 0 : 1, { duration: 700 }));
  }, [status, poster]);

  const posterStyle = useAnimatedStyle(() => ({ opacity: poster.value }));

  const frameloop = !awake ? 'never' : reduceMotion ? 'demand' : 'always';

  return (
    <View style={StyleSheet.absoluteFill}>
      {started ? (
        <RenderGuard onError={() => onStatus('failed')}>
          <CarCanvas controls={controls} connect={connect} frameloop={frameloop} onReady={() => onStatus('ready')} onFail={() => onStatus('failed')} />
        </RenderGuard>
      ) : null}
      <Animated.View style={[StyleSheet.absoluteFill, styles.poster, posterStyle]} pointerEvents="none">
        <Image source={wide ? POSTER_WIDE : POSTER} style={StyleSheet.absoluteFill} contentFit="cover" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  poster: { backgroundColor: '#000' },
});
