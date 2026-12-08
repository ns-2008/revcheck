import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { RevIcon } from '@/components/revcheck/Icon';
import { AppText } from '@/components/ui';
import { VEHICLE_PHOTOS, type VehicleModel } from '@/data/vehicles';
import { palette, spacing } from '@/theme/tokens';

/**
 * Full-bleed vehicle image for the Diagnose screen. The photograph fades into
 * the black page on every edge, so it never reads as a boxed listing. Uses a
 * licensed photo when one exists for the selected model; otherwise a neutral
 * placeholder that never shows a different car.
 */
export function VehicleHero({ model, height = 260 }: { model: VehicleModel; height?: number }) {
  return (
    <View style={[styles.wrap, { height }]}>
      {model.photoKey ? (
        <>
          <Image
            source={VEHICLE_PHOTOS[model.photoKey]}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="center"
            accessibilityLabel={`${model.make} ${model.model}`}
          />
          <View style={[StyleSheet.absoluteFill, styles.dim]} />
          <LinearGradient
            colors={['#000', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', '#000']}
            locations={[0, 0.3, 0.6, 1]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['#000', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', '#000']}
            locations={[0, 0.1, 0.9, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </>
      ) : (
        <View style={styles.placeholder}>
          <RevIcon
            ios={model.kind === 'bike' ? 'bicycle' : 'car.side'}
            android={model.kind === 'bike' ? 'two_wheeler' : 'directions_car'}
            size={64}
            color={palette.textMuted}
          />
          <AppText variant="caption" tone="muted">
            No photo for this model yet
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', overflow: 'hidden', backgroundColor: palette.black },
  dim: { backgroundColor: 'rgba(0,0,0,0.15)' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
});
