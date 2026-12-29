import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type AccessibilityActionEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import type { CarApi, CarControls } from '@/components/three/CarModel';
import { CAR_PARTS, carPart, stepPart, type CarPartId } from '@/components/three/carParts';
import { CarStage, type StageStatus } from '@/components/three/CarStage';
import { EXPLORE, SHOTS } from '@/components/three/carStory';
import { AppText, Button } from '@/components/ui';
import { CONTENT, TOP_NAV, useWide } from '@/hooks/useWide';
import { palette, spacing } from '@/theme/tokens';

/** Approximate height of the tab bar, used until the page is measured. */
const TAB_BAR = 64;
const RAD_PER_PX = 0.01;
// The car can be tilted a little, never flipped over.
const PITCH_MIN = -0.2;
const PITCH_MAX = 0.35;

/**
 * Home: a real-time 3D car fills the screen and stays there while the page
 * scrolls over it. Each screen of scroll is one short chapter, with one camera
 * shot (carStory.ts), one sentence and at most one button.
 */
export default function Home() {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const k = useReducedMotion() ? 0 : 1;
  const wide = useWide();
  const [page, setPage] = useState({ width: window.width, height: window.height - (wide ? TOP_NAV : TAB_BAR) });
  const H = page.height;
  // Titles shrink on small phones, so words never break and the car stays visible.
  const fit = wide
    ? Math.min(1.5, page.width / 800, H / 560)
    : Math.min(page.width >= 600 ? 1.5 : 1, page.width / 375, H / 700);

  const controls = useRef<CarControls>({ progress: 0, yaw: 0, pitch: 0, speed: k ? 2.2 : 0, selected: null });
  const scene = useRef<CarApi | null>(null);
  const connect = useCallback((api: CarApi | null) => {
    scene.current = api;
  }, []);
  const [status, setStatus] = useState<StageStatus>('loading');
  const [selected, setSelected] = useState<CarPartId | null>(null);
  const [chapter, setChapter] = useState(0);

  const scrollY = useSharedValue(0);
  const yaw = useSharedValue(0);
  const pitch = useSharedValue(0);
  const start = useSharedValue({ yaw: 0, pitch: 0 });
  const tapped = useSharedValue<{ x: number; y: number } | null>(null);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const select = useCallback((id: CarPartId | null) => {
    controls.current.selected = id;
    scene.current?.invalidate();
    setSelected(id);
  }, []);
  const setProgress = (p: number) => {
    // Reduced motion: change shot between chapters instead of flying the camera.
    controls.current.progress = k ? p : Math.round(p);
    scene.current?.invalidate();
  };
  const setTurn = (y: number, p: number) => {
    controls.current.yaw = y;
    controls.current.pitch = p;
    scene.current?.invalidate();
  };
  const enterChapter = (n: number) => {
    setChapter(n);
    if (n !== EXPLORE) select(null);
  };
  const tapAt = (x: number, y: number) => {
    if (chapter !== EXPLORE) return;
    const below = wide ? y - TOP_NAV - insets.top : y;
    const hit = scene.current?.pick((x / page.width) * 2 - 1, 1 - (below / H) * 2) ?? null;
    select(hit === selected ? null : hit);
  };

  useAnimatedReaction(
    () => scrollY.value / H,
    (p, prev) => {
      if (p !== prev) scheduleOnRN(setProgress, p);
    },
  );
  useAnimatedReaction(
    () => Math.min(SHOTS.length - 1, Math.max(0, Math.round(scrollY.value / H))),
    (n, prev) => {
      if (n === prev) return;
      scheduleOnRN(enterChapter, n);
      if (prev === null) return;
      // Each chapter starts from its own shot: ease back to the nearest full turn.
      const home = Math.round(yaw.value / (Math.PI * 2)) * Math.PI * 2;
      yaw.value = k ? withSpring(home, { damping: 20, stiffness: 60 }) : home;
      pitch.value = k ? withSpring(0, { damping: 20, stiffness: 60 }) : 0;
    },
  );
  useAnimatedReaction(
    () => ({ yaw: yaw.value, pitch: pitch.value }),
    (v, prev) => {
      if (!prev || v.yaw !== prev.yaw || v.pitch !== prev.pitch) scheduleOnRN(setTurn, v.yaw, v.pitch);
    },
  );
  useAnimatedReaction(
    () => tapped.value,
    (p, prev) => {
      if (p && p !== prev) scheduleOnRN(tapAt, p.x, p.y);
    },
  );

  // Sideways only, so the page always scrolls normally.
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-12, 12])
    .onStart(() => {
      cancelAnimation(yaw);
      cancelAnimation(pitch);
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
      if (success) tapped.set({ x: e.absoluteX, y: e.absoluteY });
    });

  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'increment') select(stepPart(selected, 1));
    if (e.nativeEvent.actionName === 'decrement') select(stepPart(selected, -1));
  };

  // Dark behind the big titles, lighter where the car itself is the point.
  const shadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value / H, [0, 1, 2, 3, 4, 5, 6], [0.2, 1, 1, 1, 1, 0.4, 1], Extrapolation.CLAMP),
  }));

  const part = selected ? carPart(selected) : null;
  const shared = { scrollY, H, k, wide };

  return (
    <View style={styles.page} onLayout={(e) => setPage(e.nativeEvent.layout)}>
      {/* Fixed behind everything: the car, then soft shade where text sits. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <CarStage controls={controls} connect={connect} reduceMotion={k === 0} status={status} onStatus={setStatus} />
        {wide ? null : <LinearGradient colors={['rgba(0,0,0,0.9)', 'rgba(0,0,0,0)']} style={styles.shadeTop} />}
        <Animated.View style={[wide ? styles.shadeSide : styles.shadeBottom, shadeStyle]}>
          <LinearGradient
            colors={wide ? ['#000', 'rgba(0,0,0,0.75)', 'rgba(0,0,0,0)'] : ['rgba(0,0,0,0)', 'rgba(0,0,0,0.82)', '#000']}
            locations={[0, wide ? 0.5 : 0.42, 1]}
            start={{ x: wide ? 0 : 0.5, y: 0 }}
            end={{ x: wide ? 1 : 0.5, y: wide ? 0 : 1 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>

      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
        <GestureDetector gesture={Gesture.Exclusive(pan, tap)} touchAction="pan-y">
          <View testID="story">
            <Chapter {...shared} index={0} place="split" inset={insets.top}>
              <AppText style={[styles.hero, wide && styles.heroWide, { fontSize: 62 * fit, lineHeight: 60 * fit }]} accessibilityRole="header">
                {'KNOW\nYOUR\nMACHINE'}
              </AppText>
              <View style={styles.action}>
                <Button label="Check my car" size="lg" onPress={() => router.push('/diagnose')} fullWidth />
                <AppText variant="caption" tone="secondary" align="center">
                  Scroll to look inside
                </AppText>
              </View>
            </Chapter>

            <Chapter {...shared} index={1}>
              <Copy fit={fit} title={'HEAR\nIT.'} body="Record your engine for 10 seconds. RevCheck measures its rhythm." />
              <Button label="Record engine" size="lg" onPress={() => router.push('/engine')} fullWidth />
            </Chapter>

            <Chapter {...shared} index={2}>
              <Copy fit={fit} title={'SEE\nIT.'} body="A light came on? Take a photo and find out what it means." />
              <Button label="Check a warning light" size="lg" onPress={() => router.push('/warning')} fullWidth />
            </Chapter>

            <Chapter {...shared} index={3}>
              <Copy fit={fit} title={'START\nIT.'} body="Car won't start? Answer a few questions and find the likely cause." />
              <Button label="It won't start" size="lg" onPress={() => router.push('/triage')} fullWidth />
            </Chapter>

            <Chapter {...shared} index={4}>
              <Copy fit={fit} title={'FLAT\nTYRE?'} body="See who could come out to you for a tyre or a tow." />
              <Button label="Roadside help" size="lg" onPress={() => router.push('/towing')} fullWidth />
            </Chapter>

            <Chapter {...shared} index={EXPLORE}>
              <View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel="3D model of a car"
                accessibilityHint="Swipe up or down to go through its parts."
                accessibilityValue={{ text: part ? `${part.name}. ${part.blurb}` : `${CAR_PARTS.length} parts` }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={onAccessibilityAction}
                style={styles.explore}>
                <AppText style={styles.partName}>{part ? part.name.toUpperCase() : 'TAP A PART'}</AppText>
                <AppText variant="body" tone="secondary">
                  {part
                    ? part.blurb
                    : status === 'failed'
                      ? '3D is not available on this device, so this is a still image.'
                      : 'Drag sideways to turn the car.'}
                </AppText>
              </View>
            </Chapter>

            <Chapter {...shared} index={SHOTS.length - 1} last>
              <Copy fit={fit} title={'GET\nHELP.'} body="Find a mechanic for the job. Listings are sample data for now." />
              <Button label="Find a mechanic" size="lg" onPress={() => router.push('/mechanics')} fullWidth />
              <AppText variant="caption" tone="muted" style={styles.note}>
                The 3D car is an illustration, not a scan of yours.
              </AppText>
            </Chapter>
          </View>
        </GestureDetector>
      </Animated.ScrollView>

      <View style={[styles.wordmark, wide && styles.hidden, { top: insets.top + spacing.md }]} pointerEvents="none">
        <AppText variant="overline" color={palette.white} style={styles.wordmarkText}>
          REVCHECK
        </AppText>
      </View>
      <View style={styles.ticks} pointerEvents="none">
        {SHOTS.map((_, i) => (
          <Tick key={i} index={i} {...shared} />
        ))}
      </View>
    </View>
  );
}

interface Scroll {
  scrollY: SharedValue<number>;
  /** Height of one chapter: the visible page. */
  H: number;
  /** 0 when the user prefers reduced motion. */
  k: number;
  /** Text on the left and the car on the right, instead of one above the other. */
  wide: boolean;
}

/** One screen of the story. Its text rises in, rests, then lifts away. */
function Chapter({
  scrollY,
  H,
  k,
  wide,
  index,
  last = false,
  place = 'low',
  inset = 0,
  children,
}: Scroll & { index: number; last?: boolean; place?: 'low' | 'split'; inset?: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const p = scrollY.value / H - index;
    const leave = last ? 1 : 0;
    return {
      opacity: interpolate(p, [-0.6, -0.2, 0.15, 0.5], [index === 0 ? 1 : 0, 1, 1, leave], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(p, [-0.6, 0, 0.5], [70 * k, 0, last ? 0 : -40 * k], Extrapolation.CLAMP) }],
    };
  });
  return (
    <View style={{ height: H }}>
      <Animated.View
        style={[
          styles.chapter,
          wide ? styles.chapterWide : place === 'split' ? { justifyContent: 'space-between', paddingTop: inset + 76 } : styles.low,
          style,
        ]}>
        {wide ? <View style={styles.beside}>{children}</View> : children}
      </Animated.View>
    </View>
  );
}

function Copy({ title, body, fit }: { title: string; body: string; fit: number }) {
  return (
    <View style={styles.copy}>
      <AppText style={[styles.title, { fontSize: 68 * fit, lineHeight: 64 * fit }]} accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="body" tone="secondary" style={styles.body}>
        {body}
      </AppText>
    </View>
  );
}

/** Shows how far through the story you are. */
function Tick({ scrollY, H, index }: Scroll & { index: number }) {
  const style = useAnimatedStyle(() => {
    const near = interpolate(Math.abs(scrollY.value / H - index), [0, 0.7], [1, 0], Extrapolation.CLAMP);
    return { opacity: 0.3 + near * 0.7, height: 8 + near * 16 };
  });
  return <Animated.View style={[styles.tick, style]} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  shadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: '26%' },
  shadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '56%' },
  shadeSide: { position: 'absolute', top: 0, bottom: 0, left: 0, width: '62%' },
  hidden: { display: 'none' },
  // Wider than its column, so the longest word never breaks.
  heroWide: { width: 640 },
  chapterWide: { justifyContent: 'center', width: '100%', maxWidth: CONTENT, alignSelf: 'center', paddingBottom: 0 },
  beside: { width: '44%', maxWidth: 440, gap: spacing.xl },
  wordmark: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  wordmarkText: { letterSpacing: 8, fontSize: 12 },
  ticks: { position: 'absolute', right: 10, top: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', gap: 8 },
  tick: { width: 2, borderRadius: 1, backgroundColor: palette.white },
  chapter: { flex: 1, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.xl },
  low: { justifyContent: 'flex-end' },
  hero: { color: palette.white, fontWeight: '900', letterSpacing: -1 },
  action: { gap: spacing.md },
  copy: { gap: spacing.md },
  title: { color: palette.white, fontWeight: '900', letterSpacing: -1 },
  body: { fontSize: 17, lineHeight: 25, maxWidth: 420 },
  explore: { gap: spacing.sm, minHeight: 124 },
  partName: { color: palette.white, fontSize: 32, lineHeight: 36, fontWeight: '900', letterSpacing: -0.3 },
  note: { fontSize: 11, marginTop: -spacing.sm },
});
