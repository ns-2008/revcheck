import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { RevIcon } from '@/components/revcheck/Icon';
import { AppText } from '@/components/ui/AppText';
import { useWide } from '@/hooks/useWide';
import { palette, spacing } from '@/theme/tokens';

/**
 * Motion shared by the tab screens. Everything here runs on the UI thread, and
 * with Reduce Motion on, things fade but never move.
 */

const Scroll = createContext<SharedValue<number> | null>(null);
const EASE = Easing.bezier(0.16, 1, 0.3, 1);

/** Scroll view that tells its children how far the page has scrolled. */
export function ScrollPage({ children, style, contentStyle }: { children: ReactNode; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle> }) {
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  return (
    <Scroll.Provider value={y}>
      <Animated.ScrollView
        style={style}
        contentContainerStyle={contentStyle}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}>
        {children}
      </Animated.ScrollView>
    </Scroll.Provider>
  );
}

/** Eases its children in when they first scroll into view. Use as a direct child of a page. */
export function Rise({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const scroll = useContext(Scroll);
  const { height } = useWindowDimensions();
  const move = useReducedMotion() ? 0 : 1;
  const top = useSharedValue(-1);
  const shown = useSharedValue(0);
  useAnimatedReaction(
    () => top.value >= 0 && (scroll?.value ?? 0) + height * 0.95 > top.value,
    (visible, before) => {
      if (visible && !before && shown.value === 0) {
        shown.value = withDelay(
          delay,
          withTiming(1, { duration: 700, easing: EASE, reduceMotion: ReduceMotion.Never }),
          ReduceMotion.Never,
        );
      }
    },
  );
  const animated = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: (1 - shown.value) * 36 * move }],
  }));
  return (
    <Animated.View style={[style, animated]} onLayout={(e) => top.set(Math.max(0, e.nativeEvent.layout.y))}>
      {children}
    </Animated.View>
  );
}

/** Large uppercase title. Each line slides up into place, one after another. */
export function BigTitle({ children, max }: { children: string; max?: number }) {
  const { width, height } = useWindowDimensions();
  const wide = useWide();
  const limit = max ?? (wide ? Math.min(104, height * 0.16) : 62);
  const longest = Math.max(...children.split(/\s+/).map((word) => word.length), 1);
  // Uppercase letters are about 0.72 of the font size wide: shrink so no word breaks.
  const size = Math.max(24, Math.min(limit, (Math.min(width, wide ? 760 : 600) - spacing.xl * 2) / (longest * 0.72)));
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={children.replace(/\n/g, ' ')}>
      {children.split('\n').map((line, i) => (
        <TitleLine key={i} index={i} size={size}>
          {line.toUpperCase()}
        </TitleLine>
      ))}
    </View>
  );
}

function TitleLine({ children, index, size }: { children: string; index: number; size: number }) {
  const move = useReducedMotion() ? 0 : 1;
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(
      withDelay(index * 90, withTiming(1, { duration: 800, easing: EASE, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never),
    );
  }, [index, shown]);
  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: (1 - shown.value) * size * 0.9 * move }],
  }));
  return (
    <View style={styles.clip}>
      <Animated.View style={style}>
        <AppText style={[styles.title, { fontSize: size, lineHeight: size * 1.02 }]}>{children}</AppText>
      </Animated.View>
    </View>
  );
}

/** Moves slower than the page, fades as it leaves, and stretches when pulled down. */
export function Parallax({ children, height }: { children: ReactNode; height: number }) {
  const scroll = useContext(Scroll);
  const move = useReducedMotion() ? 0 : 1;
  const style = useAnimatedStyle(() => {
    const y = scroll?.value ?? 0;
    return {
      opacity: interpolate(y, [0, height], [1, 0.15], Extrapolation.CLAMP),
      transform: [
        { translateY: (y > 0 ? y * 0.45 : y / 2) * move },
        { scale: 1 + (Math.max(0, -y) / height) * move },
      ],
    };
  });
  return <Animated.View style={[{ height }, style]}>{children}</Animated.View>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A pressable that sinks slightly under the finger and springs back. */
export function Press({ style, onPressIn, onPressOut, ...props }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const move = useReducedMotion() ? 0 : 1;
  const down = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    opacity: 1 - down.value * 0.2,
    transform: [{ scale: 1 - down.value * 0.03 * move }],
  }));
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(e) => {
        down.set(withTiming(1, { duration: 90 }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        down.set(withSpring(0, { damping: 14, stiffness: 260 }));
        onPressOut?.(e);
      }}
      style={[style, animated]}
    />
  );
}

/** Full-width choice: big words on the left, a picture fading into black on the right. No box. */
export function Band({
  title,
  detail,
  image,
  imagePosition = 'center',
  height,
  onPress,
}: {
  title: string;
  detail: string;
  image: ImageSource;
  imagePosition?: 'center' | 'bottom' | { top: `${number}%`; left: `${number}%` };
  height: number;
  onPress: () => void;
}) {
  const wide = useWide();
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={`${title.replace(/\n/g, ' ')}. ${detail}`}
      onPress={onPress}
      style={[styles.band, wide && styles.bandWide, { height }]}>
      <View style={[styles.bandImage, wide && styles.bandImageWide]}>
        <Image
          source={image}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={imagePosition}
          transition={400}
          accessible={false}
          accessibilityIgnoresInvertColors
        />
        <LinearGradient
          colors={wide ? ['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.5)'] : ['#000', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0)']}
          locations={[0, 0.45, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient colors={['#000', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', '#000']} locations={wide ? [0, 0.2, 0.45, 0.95] : [0, 0.25, 0.75, 1]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={styles.bandText}>
        <AppText style={styles.bandTitle}>{title.toUpperCase()}</AppText>
        <View style={styles.bandFoot}>
          <AppText variant="body" tone="secondary">
            {detail}
          </AppText>
          <RevIcon ios="arrow.right" android="arrow_forward" size={16} color={palette.white} />
        </View>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  title: { color: palette.white, fontWeight: '900', letterSpacing: -1 },
  band: { justifyContent: 'center', overflow: 'hidden' },
  bandImage: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '68%' },
  bandWide: { justifyContent: 'flex-end', paddingBottom: spacing.xl },
  bandImageWide: { left: 0, width: '100%' },
  bandText: { paddingHorizontal: spacing.xl, gap: spacing.sm },
  bandTitle: { color: palette.white, fontSize: 30, lineHeight: 31, fontWeight: '900', letterSpacing: -0.3 },
  bandFoot: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
