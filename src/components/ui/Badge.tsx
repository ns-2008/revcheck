import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { palette, radius, severityColors, spacing, type Severity } from '@/theme/tokens';

export interface BadgeProps {
  label: string;
  color?: string;
  background?: string;
  dot?: boolean;
}

export function Badge({ label, color = palette.textSecondary, background = palette.accentSoft, dot }: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      {dot && <View style={[styles.dot, { backgroundColor: color }]} />}
      <AppText variant="overline" color={color} style={styles.text}>
        {label.toUpperCase()}
      </AppText>
    </View>
  );
}

export function SeverityChip({ severity, label }: { severity: Severity; label?: string }) {
  const s = severityColors[severity];
  return <Badge label={label ?? s.label} color={s.fg} background={s.bg} dot />;
}

/**
 * Where a result came from. Every diagnostic surface must show one, so
 * simulated output can never be mistaken for a measured result.
 *  - measured: derived from real device input (mic, camera, user answers)
 *  - estimate: real input, but interpreted by simple heuristics
 *  - demo: preset/sample data, not from the user's vehicle
 */
export type DataSource = 'measured' | 'estimate' | 'demo';

const sourceStyle: Record<DataSource, { label: string; fg: string; bg: string }> = {
  measured: { label: 'Measured', fg: palette.green, bg: palette.greenSoft },
  estimate: { label: 'Estimate', fg: palette.amber, bg: palette.amberSoft },
  demo: { label: 'Demo data', fg: palette.steel, bg: palette.steelSoft },
};

export function SourceBadge({ source }: { source: DataSource }) {
  const s = sourceStyle[source];
  return <Badge label={s.label} color={s.fg} background={s.bg} />;
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 10, letterSpacing: 1.2 },
});
