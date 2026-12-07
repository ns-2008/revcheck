import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import type { Mechanic } from '@/data/revcheck';
import { palette, radius, spacing } from '@/theme/tokens';

/**
 * Web fallback. react-native-maps is native-only and crashes the web
 * bundle, so on web we list mechanics instead of drawing a map.
 * Props mirror MechanicMap.tsx (only the ones used here are typed).
 */
interface MechanicMapWebProps {
  mechanics: Mechanic[];
  selectedMechanicId: string;
  onSelectMechanic: (mechanicId: string) => void;
  [key: string]: unknown;
}

export function MechanicMap({ mechanics, selectedMechanicId, onSelectMechanic }: MechanicMapWebProps) {
  return (
    <View style={styles.wrap}>
      <AppText variant="caption" tone="muted">
        The live map is available in the mobile app.
      </AppText>
      {mechanics.map((m) => (
        <Pressable
          key={m.id}
          accessibilityRole="button"
          onPress={() => onSelectMechanic(m.id)}
          style={[styles.row, m.id === selectedMechanicId && styles.selected]}>
          <AppText variant="bodyStrong">{m.name}</AppText>
          <AppText variant="caption" tone="secondary">
            {m.specialty} · {m.distanceKm} km
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: spacing.lg, gap: spacing.sm, backgroundColor: palette.bgRaised },
  row: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  selected: { borderColor: palette.accent },
});
