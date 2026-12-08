import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EngineSection } from '@/components/three/EngineSection';
import { AppText, Button } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { palette, spacing } from '@/theme/tokens';

const HERO = require('@/assets/images/hero-dark-studio.jpg');
const HERO_ASPECT = 1800 / 1028;
const TAIL = require('@/assets/images/taillight-night.jpg');
const TAIL_ASPECT = 1200 / 2133;
const MECHANIC = require('@/assets/images/mechanic-workshop.jpg');
const MECHANIC_ASPECT = 1200 / 1800;
const GAUGES = require('@/assets/images/gauges-night.jpg');
const GAUGES_ASPECT = 1400 / 936;

/** Each photo section is this many screen-heights tall. */
const SECTION_SCALE = 1.1;

/** Approximate height of the bottom tab bar, so the hero fills the visible area. */
const TAB_BAR = 64;

/**
 * Home: a scrolling, scroll-linked parallax page.
 *
 * Every animated value below is derived from `scrollY`, the live vertical
 * offset of the ScrollView. Nothing runs on a timer.
 * Layers in the hero move at different rates:
 *   studio glow (background)  0.2x scroll  → slowest, furthest away
 *   car photograph            0.45x scroll + slight zoom
 *   headline                  -0.25x scroll + fade out → fastest, nearest
 */
export default function Home() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { diagnostic } = useRevCheck();
  const reduceMotion = useReducedMotion();

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const heroH = Math.max(height - TAB_BAR, 560);
  const photoW = Math.max(width * 2.1, 700);
  const photoH = photoW / HERO_ASPECT;
  const photoLeft = width / 2 - photoW * 0.58;
  const k = reduceMotion ? 0 : 1; // motion factor

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scrollY.value * 0.2 * k }],
  }));

  const carStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: scrollY.value * 0.45 * k },
      { scale: interpolate(scrollY.value, [0, heroH], [1, 1 + 0.18 * k], Extrapolation.CLAMP) },
    ],
    opacity: interpolate(scrollY.value, [heroH * 0.45, heroH * 0.95], [1, 0], Extrapolation.CLAMP),
  }));

  // The car brightens slightly as it is "revealed", by lifting a dark veil.
  const veilStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, heroH * 0.35], [0.35, 0], Extrapolation.CLAMP),
  }));

  const headlineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -scrollY.value * 0.25 * k }],
    opacity: interpolate(scrollY.value, [0, heroH * 0.3], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.page}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxxl }}
      >
        {/* ── Section 1: cinematic hero ─────────────────────────────── */}
        <View style={{ height: heroH, overflow: 'hidden' }}>
          <Animated.View style={[StyleSheet.absoluteFill, glowStyle]} pointerEvents="none">
            <LinearGradient
              colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0)']}
              locations={[0.35, 0.62, 0.9]}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          <Animated.View
            style={[styles.photoLayer, { top: heroH * 0.32 }, carStyle]}
            pointerEvents="none"
          >
            <Image
              source={HERO}
              style={{ width: photoW, height: photoH, marginLeft: photoLeft }}
              contentFit="cover"
              accessibilityLabel="Black sports car emerging from a dark studio"
            />
            <Animated.View style={[StyleSheet.absoluteFill, styles.veil, veilStyle]} />
            <LinearGradient colors={['#000', 'rgba(0,0,0,0)']} locations={[0, 0.3]} style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['rgba(0,0,0,0)', '#000']} locations={[0.6, 0.95]} style={StyleSheet.absoluteFill} />
            <LinearGradient
              colors={['#000', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', '#000']}
              locations={[0, 0.08, 0.92, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          {/* Fixed fade at the hero's lower edge: the moving car never shows a cut line. */}
          <LinearGradient
            colors={['rgba(0,0,0,0)', '#000']}
            style={styles.edgeFadeBottom}
            pointerEvents="none"
          />

          <View style={[styles.nav, { paddingTop: insets.top + spacing.md }]}>
            <AppText variant="overline" color={palette.white} style={styles.wordmark}>
              REVCHECK
            </AppText>
            <View style={styles.navRule} />
          </View>

          <Animated.View style={[styles.headline, headlineStyle]}>
            <AppText variant="overline" tone="secondary" align="center">
              Vehicle diagnostics · Roadside care
            </AppText>
            <AppText align="center" style={styles.display} accessibilityRole="header">
              KNOW YOUR{'\n'}MACHINE
            </AppText>
            <View style={styles.ctas}>
              <Button label="Diagnose" variant="outline" onPress={() => router.push('/diagnose')} style={styles.cta} />
              <Button label="Mechanics" variant="outline" onPress={() => router.push('/mechanics')} style={styles.cta} />
            </View>
          </Animated.View>

          <Animated.View style={[styles.scrollCue, headlineStyle]} pointerEvents="none">
            <AppText variant="overline" tone="muted" align="center">
              Scroll
            </AppText>
            <View style={styles.cueLine} />
          </Animated.View>
        </View>

        {/* ── Section 2: diagnostics, over the tail-light photograph ── */}
        {/* ── Section 2: engineering, real-time 3D ───────────────── */}
        <EngineSection scrollY={scrollY} top={heroH} height={height * SECTION_SCALE} screenH={height} k={k} />

        <PhotoSection
          scrollY={scrollY}
          k={k}
          top={heroH + height * SECTION_SCALE}
          screenH={height}
          width={width}
          photo={TAIL}
          aspect={TAIL_ASPECT}
          layout="right"
          photoLabel="Red tail lights in the dark"
          overline="02 · Diagnostics"
          title={'LISTEN.\nLOOK.\nUNDERSTAND.'}
          body="Record the engine, photograph a warning light, or walk through a no-start check. Results are labelled as demo or estimate until real analysis is available."
          cta="Open diagnostics"
          onPress={() => router.push('/diagnose')}
        />

        {/* ── Section 3: mechanics ─────────────────────────────────── */}
        <PhotoSection
          scrollY={scrollY}
          k={k}
          top={heroH + height * SECTION_SCALE * 2}
          screenH={height}
          width={width}
          photo={MECHANIC}
          aspect={MECHANIC_ASPECT}
          layout="full"
          dim={0.45}
          photoLabel="Mechanic leaning into an engine bay in a workshop"
          overline="03 · Mechanics"
          title={'HELP, WHERE\nYOU STOPPED.'}
          body="Browse nearby mechanics by specialty. Listings are sample data, and verification launches with the RevCheck service."
          cta="Find a mechanic"
          onPress={() => router.push('/mechanics')}
        />

        {/* ── Section 4: vehicle health ────────────────────────────── */}
        <PhotoSection
          scrollY={scrollY}
          k={k}
          top={heroH + height * SECTION_SCALE * 3}
          screenH={height}
          width={width}
          photo={GAUGES}
          aspect={GAUGES_ASPECT}
          layout="wide"
          dim={0.15}
          photoLabel="Instrument cluster glowing red in a dark cabin"
          overline="04 · Vehicle health"
          title={'EVERY CHECK,\nON RECORD.'}
          body={
            diagnostic
              ? `Latest: ${diagnostic.detectedFault}`
              : 'No checks run yet. Your diagnostic history will appear here.'
          }
          cta="View activity"
          onPress={() => router.push('/activity')}
        />

        <AppText variant="caption" tone="muted" align="center" style={styles.credit}>
          Photos: Tuna Ekici, Joey Banks, Sten Rademaker, Luca Freddi / Unsplash
        </AppText>
      </Animated.ScrollView>
    </View>
  );
}

interface SectionProps {
  scrollY: SharedValue<number>;
  k: number;
  /** Approximate content offset where this section starts. */
  top: number;
  screenH: number;
  overline: string;
  title: string;
  body: string;
  cta: string;
  onPress: () => void;
}

/** Heading enters when the section reaches the lower part of the screen. */
function useEnterStyle(scrollY: SharedValue<number>, top: number, screenH: number, k: number) {
  return useAnimatedStyle(() => {
    const start = top - screenH * 0.95;
    const end = top - screenH * 0.45;
    return {
      opacity: interpolate(scrollY.value, [start, end], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(scrollY.value, [start, end], [48 * k, 0], Extrapolation.CLAMP) }],
    };
  });
}

interface PhotoSectionProps extends SectionProps {
  width: number;
  photo: number;
  aspect: number;
  /** right = tall photo on the right; full = full-width portrait; wide = landscape, centred. */
  layout: 'right' | 'full' | 'wide';
  photoLabel: string;
  /** Extra darkening over the photograph, 0–1, for text legibility. */
  dim?: number;
}

function photoFrame(layout: PhotoSectionProps['layout'], width: number, screenH: number, aspect: number) {
  if (layout === 'right') {
    const w = width * 0.62;
    return { width: w, height: w / aspect, right: 0, top: 0 };
  }
  if (layout === 'full') {
    const w = width;
    return { width: w, height: Math.min(w / aspect, screenH * 0.85), left: 0, top: 0 };
  }
  // wide: fill ~65% of the screen height, centre the subject horizontally.
  const h = screenH * 0.65;
  const w = Math.max(h * aspect, width);
  return { width: w, height: w / aspect, left: (width - w) / 2, top: screenH * 0.04 };
}

function PhotoSection({
  scrollY,
  k,
  top,
  screenH,
  width,
  photo,
  aspect,
  layout,
  photoLabel,
  dim = 0,
  ...copy
}: PhotoSectionProps) {
  const sectionH = screenH * SECTION_SCALE;
  const frame = photoFrame(layout, width, screenH, aspect);
  const enter = useEnterStyle(scrollY, top, screenH, k);

  // Photograph drifts up more slowly than the page (moves "behind" the text).
  const photoStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [top - screenH, top + sectionH],
          [-120 * k, 160 * k],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  return (
    <View style={{ height: sectionH, overflow: 'hidden' }}>
      <Animated.View style={[styles.photoAbs, frame, photoStyle]} pointerEvents="none">
        <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={photoLabel} />
        {dim > 0 ? <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0,0,0,${dim})` }]} /> : null}
        <LinearGradient
          colors={['#000', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', '#000']}
          locations={[0, 0.2, layout === 'right' ? 0.75 : 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
        {layout === 'right' ? (
          <LinearGradient
            colors={['#000', 'rgba(0,0,0,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0.5, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <LinearGradient
            colors={['#000', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', '#000']}
            locations={[0, 0.12, 0.88, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        )}
      </Animated.View>
      <LinearGradient colors={['#000', 'rgba(0,0,0,0)']} style={styles.edgeFadeTop} pointerEvents="none" />
      <LinearGradient colors={['rgba(0,0,0,0)', '#000']} style={styles.edgeFadeBottom} pointerEvents="none" />
      <Animated.View style={[styles.sectionCopy, styles.sectionCopyLow, enter]}>
        <SectionCopy {...copy} />
      </Animated.View>
    </View>
  );
}

function SectionCopy({ overline, title, body, cta, onPress }: Pick<SectionProps, 'overline' | 'title' | 'body' | 'cta' | 'onPress'>) {
  return (
    <>
      <AppText variant="overline" tone="secondary">
        {overline}
      </AppText>
      <AppText style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="body" tone="secondary" style={styles.sectionBody}>
        {body}
      </AppText>
      <Button label={cta} variant="outline" onPress={onPress} style={styles.sectionCta} />
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  photoLayer: { position: 'absolute', left: 0, right: 0 },
  veil: { backgroundColor: '#000' },
  nav: { alignItems: 'center', gap: spacing.md },
  wordmark: { letterSpacing: 8, fontSize: 12 },
  navRule: { height: StyleSheet.hairlineWidth, width: '100%', backgroundColor: palette.border },
  headline: { alignItems: 'center', paddingHorizontal: spacing.xl, paddingTop: spacing.xxxl, gap: spacing.md },
  display: { color: palette.white, fontSize: 46, lineHeight: 48, fontWeight: '800', letterSpacing: 3 },
  ctas: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg, alignSelf: 'stretch' },
  cta: { flex: 1 },
  scrollCue: { position: 'absolute', bottom: spacing.xl, left: 0, right: 0, alignItems: 'center', gap: spacing.sm },
  cueLine: { width: StyleSheet.hairlineWidth, height: 28, backgroundColor: palette.borderStrong },
  photoAbs: { position: 'absolute' },
  edgeFadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: '22%' },
  edgeFadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '30%' },
  sectionCopy: { paddingHorizontal: spacing.xl, gap: spacing.md },
  sectionCopyLow: { position: 'absolute', left: 0, right: 0, bottom: '12%' },
  sectionTitle: { color: palette.white, fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: 2 },
  sectionBody: { maxWidth: 420 },
  sectionCta: { alignSelf: 'flex-start', minWidth: 200, marginTop: spacing.sm },
  credit: { fontSize: 10, marginTop: spacing.xxl },
});
