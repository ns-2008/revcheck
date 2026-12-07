import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { VEHICLE_PHOTOS } from '@/data/vehicles';
import { gradients, palette, spacing } from '@/theme/tokens';

/**
 * Home — modelled on a luxury-marque landing page: black canvas, centred
 * white type, two framed actions, the car photograph as the centrepiece.
 */
export default function Home() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { diagnostic } = useRevCheck();
  // Photo is 4:3. Scale it slightly past the screen edges (trims a sliver of
  // road on each side, never the car) so the car reads larger.
  const photoWidth = Math.round(width * 1.12);
  const photoHeight = Math.round(photoWidth * 0.75);

  return (
    <View style={styles.page}>
      <View style={[styles.top, { paddingTop: insets.top + spacing.md }]}>
        <AppText variant="overline" color={palette.white} style={styles.wordmark}>
          REVCHECK
        </AppText>
      </View>

      <Animated.View entering={FadeIn.duration(500)} style={styles.headline}>
        <AppText variant="overline" tone="secondary" align="center">
          DIAGNOSTICS · ROADSIDE CARE
        </AppText>
        <AppText variant="display" align="center" style={styles.display}>
          KNOW YOUR{'\n'}VEHICLE
        </AppText>
        <View style={styles.ctas}>
          <Button label="Diagnose" variant="outline" onPress={() => router.push('/diagnose')} style={styles.cta} />
          <Button label="Find a mechanic" variant="outline" onPress={() => router.push('/mechanics')} style={styles.cta} />
        </View>
      </Animated.View>

      <View style={styles.spacer} />
      <View style={[styles.photoWrap, { height: photoHeight }]}>
        <Image
          source={VEHICLE_PHOTOS.gtc4lusso}
          style={{ position: 'absolute', top: 0, height: photoHeight, width: photoWidth, left: (width - photoWidth) / 2 }}
          contentFit="cover"
          transition={400}
          accessibilityLabel="Ferrari GTC4Lusso on a coastal road"
        />
        <LinearGradient colors={gradients.photoTop} locations={[0, 0.3]} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={gradients.photoBottom} locations={[0.8, 1]} style={StyleSheet.absoluteFill} />
      </View>

      <View style={styles.spacer} />
      <View style={styles.footer}>
        {diagnostic ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/result')} hitSlop={8}>
            <AppText variant="caption" tone="secondary" align="center">
              Latest: {diagnostic.detectedFault} <AppText variant="caption">View ›</AppText>
            </AppText>
          </Pressable>
        ) : null}
        <AppText variant="caption" tone="muted" align="center" style={styles.credit}>
          Ferrari GTC4Lusso · Photo: Ferrari, CC BY 4.0
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  top: { alignItems: 'center', paddingBottom: spacing.sm },
  wordmark: { letterSpacing: 6, fontSize: 13 },
  headline: { alignItems: 'center', paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, gap: spacing.md, zIndex: 1 },
  display: { color: palette.white },
  ctas: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  cta: { flex: 1 },
  photoWrap: { width: '100%', overflow: 'hidden' },
  spacer: { flex: 1 },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md, gap: spacing.sm },
  credit: { fontSize: 10, letterSpacing: 0.4 },
});
