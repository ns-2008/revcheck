import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { AppText, Badge, Button, Card, SourceBadge } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { palette, spacing } from '@/theme/tokens';

/**
 * Verification checks a mechanic will pass before being marked Verified.
 * Kept as data so new checks can be added as the platform grows; until the
 * verification service exists, every check reads "Not yet checked".
 */
const VERIFICATION_CHECKS = [
  { id: 'identity', label: 'Government ID' },
  { id: 'licence', label: 'Trade licence / certification' },
  { id: 'workshop', label: 'Workshop or service address' },
  { id: 'reviews', label: 'Completed-job reviews' },
];

export default function MechanicProfile() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { mechanics, requestDispatch } = useRevCheck();
  const m = mechanics.find((x) => x.id === id);

  if (!m) {
    return (
      <View style={styles.page}>
        <SubScreenHeader title="Mechanic" onBack={() => router.back()} />
        <View style={styles.content}>
          <AppText>This mechanic is no longer listed.</AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <SubScreenHeader title={m.name} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <View style={styles.head}>
          <View style={styles.avatar}>
            <AppText variant="h1">{m.name.slice(0, 1)}</AppText>
          </View>
          <AppText variant="h1">{m.name}</AppText>
          <AppText tone="secondary">
            {m.specialty} · {m.area}
          </AppText>
          <View style={styles.badges}>
            <Badge label="Unverified" />
            <SourceBadge source="demo" />
          </View>
        </View>

        <View style={styles.stats}>
          <Stat value={`★ ${m.rating}`} label="Rating" />
          <Stat value={`${m.jobsCompleted}`} label="Jobs" />
          <Stat value={`${m.distanceKm} km`} label="Distance" />
          <Stat value={`${m.etaMinutes} min`} label="ETA" />
        </View>

        <Card>
          <AppText variant="overline" tone="secondary">
            VEHICLE
          </AppText>
          <AppText variant="bodyStrong" style={styles.mt}>
            {m.vehicleRig}
          </AppText>
          <AppText variant="caption" tone="muted">
            {m.plateNumber}
          </AppText>
        </Card>

        <Card>
          <AppText variant="overline" tone="secondary">
            VERIFICATION
          </AppText>
          {VERIFICATION_CHECKS.map((c) => (
            <View key={c.id} style={styles.check}>
              <AppText>{c.label}</AppText>
              <AppText variant="caption" tone="muted">
                Not yet checked
              </AppText>
            </View>
          ))}
          <AppText variant="caption" tone="muted" style={styles.mt}>
            Mechanic verification launches with the RevCheck service. Until then, no mechanic is shown as verified.
          </AppText>
        </Card>

        <Card>
          <AppText variant="overline" tone="secondary">
            RELIABILITY DEPOSIT
          </AppText>
          <AppText variant="caption" tone="secondary" style={styles.mt}>
            Mechanics will hold a refundable deposit. Accepting a job and then cancelling without a valid reason
            forfeits part of it, so you&apos;re not left waiting. This starts when live bookings go live.
          </AppText>
        </Card>

        <Button
          label="Request roadside help"
          size="lg"
          fullWidth
          onPress={() => {
            requestDispatch(m.id);
            router.push('/map');
          }}
        />
        <Button label="Book a visit" variant="outline" fullWidth onPress={() => router.push('/booking')} />
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="h3">{value}</AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  head: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: palette.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  badges: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  stats: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    paddingVertical: spacing.lg,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  check: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  mt: { marginTop: spacing.sm },
});
