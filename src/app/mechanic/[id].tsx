import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { H, Row, Rows, SectionLabel, Stats } from '@/components/editorial';
import { AppText, Badge, Button, SourceBadge } from '@/components/ui';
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
  const { mechanics, requestHelp } = useRevCheck();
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
          <View style={styles.monogram}>
            <AppText style={styles.monogramText}>{m.name.slice(0, 1).toUpperCase()}</AppText>
          </View>
          <View style={styles.flex}>
            <AppText style={styles.name}>{m.name.toUpperCase()}</AppText>
            <AppText variant="caption" tone="secondary">
              {m.specialty} · {m.area}
            </AppText>
          </View>
        </View>
        <View style={[styles.badges, styles.inset]}>
          <Badge label="Unverified" />
          <SourceBadge source="demo" />
          <AppText variant="caption" tone="muted">
            Sample listing
          </AppText>
        </View>

        <Stats
          items={[
            { value: `★ ${m.rating}`, label: 'Rating' },
            { value: m.jobsCompleted, label: 'Jobs' },
            { value: `${m.distanceKm}`, label: 'km' },
            { value: m.etaMinutes, label: 'Min' },
          ]}
        />

        <SectionLabel>Vehicle</SectionLabel>
        <Rows>
          <Row first title={m.vehicleRig} subtitle={m.plateNumber} />
        </Rows>

        <SectionLabel>Verification</SectionLabel>
        <Rows>
          {VERIFICATION_CHECKS.map((c, i) => (
            <Row key={c.id} first={i === 0} title={c.label} meta="Not yet checked" />
          ))}
        </Rows>
        <AppText variant="caption" tone="muted" style={styles.inset}>
          Mechanic verification launches with the RevCheck service. Until then, no mechanic is shown as verified.
        </AppText>

        <SectionLabel>Reliability deposit</SectionLabel>
        <AppText variant="caption" tone="secondary" style={styles.inset}>
          Mechanics will hold a refundable deposit. Accepting a job and then cancelling without a valid reason forfeits
          part of it, so you&apos;re not left waiting. This starts when live bookings go live.
        </AppText>

        <View style={[styles.inset, styles.actions]}>
          <Button
            label="Request roadside help"
            fullWidth
            onPress={() => {
              requestHelp({ mechanicId: m.id });
              router.push('/map');
            }}
          />
          <Button label="Book a visit" variant="outline" fullWidth onPress={() => router.push('/booking')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  content: { paddingTop: spacing.xl, gap: spacing.lg },
  inset: { paddingHorizontal: H },
  flex: { flex: 1, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingHorizontal: H },
  monogram: {
    width: 56,
    height: 56,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: { color: palette.white, fontSize: 22, fontWeight: '300' },
  name: { color: palette.white, fontSize: 28, lineHeight: 32, fontWeight: '800', letterSpacing: 1.2 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  actions: { gap: spacing.md, marginTop: spacing.md },
});