import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Button, Card, RingGauge, Screen, SeverityChip, SourceBadge, Sparkline } from '@/components/ui';
import { palette, spacing } from '@/theme/tokens';

/**
 * Development-only component catalogue. Values are sample props for
 * previewing components — not vehicle data. Release builds redirect home.
 */
const SAMPLE_WAVE = Array.from({ length: 40 }, (_, i) => Math.sin(i / 2.2) * 10 + Math.sin(i / 0.7) * 4);

const swatches: [string, string][] = [
  ['bg', palette.bg],
  ['surface', palette.surface],
  ['navy', palette.navy],
  ['navySurface', palette.navySurface],
  ['accent', palette.accent],
  ['steel', palette.steel],
  ['amber', palette.amber],
  ['red', palette.red],
];

export default function DesignSystem() {
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <Screen>
      <AppText variant="overline" tone="secondary">
        DESIGN SYSTEM · SAMPLE PROPS
      </AppText>
      <AppText variant="display">REVCHECK</AppText>
      <View style={styles.swatches}>
        {swatches.map(([name, c]) => (
          <View key={name} style={styles.swatch}>
            <View style={[styles.chip, { backgroundColor: c }]} />
            <AppText variant="caption" tone="muted">
              {name}
            </AppText>
          </View>
        ))}
      </View>
      <Card variant="navy">
        <View style={styles.row}>
          <RingGauge label="Sample" progress={0.62} value="62" unit="%" />
          <RingGauge label="No data" progress={null} value="" unit="awaiting scan" />
        </View>
        <Sparkline data={SAMPLE_WAVE} width={280} />
      </Card>
      <View style={styles.wrap}>
        <SeverityChip severity="ok" />
        <SeverityChip severity="caution" />
        <SeverityChip severity="critical" />
        <SeverityChip severity="unknown" />
        <SourceBadge source="measured" />
        <SourceBadge source="estimate" />
        <SourceBadge source="demo" />
        <Badge label="Unverified" />
      </View>
      <Button label="Primary" onPress={() => {}} />
      <Button label="Outline" variant="outline" onPress={() => {}} />
      <Button label="Ghost" variant="ghost" onPress={() => {}} />
      <Button label="Cancel request" variant="danger" onPress={() => {}} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  swatch: { alignItems: 'center', gap: spacing.xs },
  chip: { width: 64, height: 40, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.borderStrong },
  row: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
