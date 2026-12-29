import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { readable } from '@/components/editorial';
import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { AppText, Badge, Button, Card } from '@/components/ui';
import { palette, spacing } from '@/theme/tokens';

/**
 * Fault codes (OBD-II). Adapter support isn't built yet, so this screen
 * explains what it will do and sends users to the checks that work today.
 */
export default function ObdScreen() {
  return (
    <View style={styles.page}>
      <SubScreenHeader title="Fault codes" />
      <ScrollView contentContainerStyle={[readable, styles.content]}>
        <View style={styles.status}>
          <View style={styles.dot} />
          <AppText variant="bodyStrong">No adapter connected</AppText>
        </View>
        <AppText tone="secondary">
          Reading stored fault codes (like P0140) and live data such as battery voltage needs a Bluetooth OBD-II adapter
          plugged into your vehicle&apos;s diagnostic port.
        </AppText>

        <Card variant="navy" style={styles.card}>
          <Badge label="Coming soon" />
          <AppText variant="h3">Adapter support is in development</AppText>
          <AppText variant="caption" tone="secondary">
            RevCheck can&apos;t connect to an adapter yet. Until it can, no fault codes or live readings are shown, and
            none are invented.
          </AppText>
        </Card>

        <AppText variant="overline" tone="secondary">
          WORKS WITHOUT AN ADAPTER
        </AppText>
        <Button label="Engine sound check" variant="outline" onPress={() => router.replace('/engine')} fullWidth />
        <Button label="Warning light" variant="outline" onPress={() => router.replace('/warning')} fullWidth />
        <Button label="Won't start checks" variant="outline" onPress={() => router.replace('/triage')} fullWidth />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.navy },
  content: { padding: spacing.lg, gap: spacing.lg },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.textMuted },
  card: { gap: spacing.sm },
});
