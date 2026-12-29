import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, G, Line } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import type { QuestionId } from '@/lib/triage';
import { palette } from '@/theme/tokens';

const SIZE = 200;
const C = SIZE / 2;
const AnimatedLine = Animated.createAnimatedComponent(Line);

/** Illustration for each question: a start button, a sound, a rev counter. Decorative, not a reading. */
export function TriageArt({ id }: { id: QuestionId }) {
  return (
    <View style={styles.box} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
      {id === 'press' ? <StartButton /> : id === 'hear' ? <Sound /> : <Revs />}
    </View>
  );
}

function useLoop(ms: number, delay = 0) {
  const still = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    t.set(withDelay(delay, withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1)));
  }, [delay, ms, still, t]);
  return t;
}

/** Ticks round a circle, like a machined bezel. */
function Bezel({ r, count, length, opacity }: { r: number; count: number; length: number; opacity: number }) {
  return (
    <G opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        return (
          <Line
            key={i}
            x1={C + Math.cos(a) * r}
            y1={C + Math.sin(a) * r}
            x2={C + Math.cos(a) * (r - length)}
            y2={C + Math.sin(a) * (r - length)}
            stroke={palette.white}
            strokeWidth={1}
          />
        );
      })}
    </G>
  );
}

function StartButton() {
  const press = useLoop(2600);
  const button = useAnimatedStyle(() => {
    const t = press.value;
    const down = t < 0.12 ? t / 0.12 : t < 0.3 ? 1 - (t - 0.12) / 0.18 : 0;
    return { transform: [{ scale: 1 - down * 0.06 }] };
  });
  return (
    <>
      <Ripple t={press} />
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Bezel r={78} count={72} length={6} opacity={0.35} />
      </Svg>
      <Animated.View style={[styles.button, button]}>
        <View style={styles.buttonFace}>
          <View style={styles.led} />
          <AppText style={styles.engine}>ENGINE</AppText>
          <AppText style={styles.start}>START</AppText>
        </View>
      </Animated.View>
    </>
  );
}

/** One ring that spreads out from the button and fades. */
function Ripple({ t }: { t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = Math.max(0, (t.value - 0.12) / 0.88);
    return { opacity: t.value < 0.12 ? 0 : (1 - p) * 0.5, transform: [{ scale: 0.7 + p * 0.55 }] };
  });
  return <Animated.View style={[styles.ring, style]} />;
}

const BARS = [0.25, 0.4, 0.3, 0.6, 0.45, 0.85, 1, 0.7, 0.9, 0.5, 0.65, 0.35, 0.45, 0.25, 0.3];

function Sound() {
  const t = useLoop(1900);
  return (
    <View style={styles.bars}>
      {BARS.map((h, i) => (
        <SoundBar key={i} t={t} index={i} height={h} />
      ))}
    </View>
  );
}

function SoundBar({ t, index, height }: { t: SharedValue<number>; index: number; height: number }) {
  const style = useAnimatedStyle(() => {
    // A single beat that runs outward from the middle, then goes quiet: like a clunk.
    const away = Math.abs(index - 7) / 7;
    const p = t.value - away * 0.18;
    const beat = p > 0 && p < 0.55 ? Math.exp(-p * 6) * Math.sin(p * 40) ** 2 : 0;
    const rest = t.value === 0 ? height * 0.6 : 0.06;
    return { transform: [{ scaleY: rest + beat * height }], opacity: 0.45 + Math.min(1, beat * 2) * 0.55 };
  });
  return <Animated.View style={[styles.bar, style]} />;
}

function Revs() {
  const still = useReducedMotion();
  const angle = useSharedValue(-130);
  useEffect(() => {
    if (still) return;
    // Climbs a little, trembles, falls back: an engine that turns but does not catch.
    const to = (deg: number, duration: number) => withTiming(deg, { duration, easing: Easing.inOut(Easing.quad) });
    angle.set(withRepeat(withSequence(to(-98, 420), to(-106, 160), to(-96, 160), to(-105, 160), to(-97, 160), to(-130, 700), to(-130, 700)), -1));
  }, [angle, still]);
  const needle = useAnimatedProps(() => {
    const a = ((angle.value - 90) * Math.PI) / 180;
    return { x2: C + Math.cos(a) * 68, y2: C + Math.sin(a) * 68 };
  });
  return (
    <Svg width={SIZE} height={SIZE}>
      <Circle cx={C} cy={C} r={92} stroke={palette.white} strokeOpacity={0.18} strokeWidth={1} fill="none" />
      {Array.from({ length: 33 }, (_, i) => {
        const a = ((-130 + i * 8.125 - 90) * Math.PI) / 180;
        const major = i % 4 === 0;
        return (
          <Line
            key={i}
            x1={C + Math.cos(a) * 84}
            y1={C + Math.sin(a) * 84}
            x2={C + Math.cos(a) * (major ? 70 : 77)}
            y2={C + Math.sin(a) * (major ? 70 : 77)}
            stroke={palette.white}
            strokeOpacity={major ? 0.9 : 0.35}
            strokeWidth={major ? 2 : 1}
          />
        );
      })}
      <AnimatedLine x1={C} y1={C} stroke={palette.white} strokeWidth={3} strokeLinecap="round" animatedProps={needle} />
      <Circle cx={C} cy={C} r={9} fill={palette.surfaceHigh} stroke={palette.white} strokeWidth={2} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 160, height: 160, borderRadius: 80, borderWidth: 1.5, borderColor: palette.white },
  button: {
    width: 128,
    height: 128,
    borderRadius: 64,
    padding: 5,
    backgroundColor: '#3A3A3A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  buttonFace: { flex: 1, borderRadius: 60, backgroundColor: '#101010', alignItems: 'center', justifyContent: 'center', gap: 1 },
  led: { width: 22, height: 3, borderRadius: 2, backgroundColor: palette.white, marginBottom: 9 },
  engine: { color: palette.textSecondary, fontSize: 10, lineHeight: 13, fontWeight: '700', letterSpacing: 2.4 },
  start: { color: palette.white, fontSize: 20, lineHeight: 24, fontWeight: '900', letterSpacing: 1.6 },
  bars: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 150 },
  bar: { width: 5, height: 140, borderRadius: 3, backgroundColor: palette.white },
});
