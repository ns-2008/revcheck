import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { RevIcon } from '@/components/revcheck/Icon';
import { AppText } from '@/components/ui';
import { VEHICLE_PHOTOS, type VehicleModel } from '@/data/vehicles';
import { gradients, palette, radius, spacing } from '@/theme/tokens';

/**
 * Vehicle image block for the Diagnose dashboard. Uses a licensed photo when
 * one exists for the selected model; otherwise a neutral placeholder that
 * never shows a different car.
 */
export function VehicleHero({ model, height = 200 }: { model: VehicleModel; height?: number }) {
  return (
    <View style={[styles.wrap, { height }]}>
      {model.photoKey ? (
        <>
          <Image
            source={VEHICLE_PHOTOS[model.photoKey]}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessibilityLabel={`${model.make} ${model.model}`}
          />
          <LinearGradient colors={gradients.photoBottomNavy} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
        </>
      ) : (
        <View style={styles.placeholder}>
          <RevIcon
            ios={model.kind === 'bike' ? 'bicycle' : 'car.side'}
            android={model.kind === 'bike' ? 'two_wheeler' : 'directions_car'}
            size={64}
            color={palette.steel}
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
  wrap: { width: '100%', borderRadius: radius.lg, overflow: 'hidden', backgroundColor: palette.navyHigh },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
});
