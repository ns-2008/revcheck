import type { Href } from 'expo-router';
import { router } from 'expo-router';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import { VehicleHero } from '@/components/revcheck/VehicleHero';
import { AppText, SeverityChip, SourceBadge } from '@/components/ui';
import { useProfile } from '@/context/ProfileContext';
import { useRevCheck } from '@/context/RevCheckContext';
import {
  categoryOf,
  resultSeverity,
  resultSeverityLabel,
  resultSource,
  type DiagnosticCategoryId,
} from '@/data/diagnostics';
import { palette, radius, spacing } from '@/theme/tokens';

const CATEGORIES: { id: DiagnosticCategoryId; label: string; route: Href; ios: SFSymbol; android: AndroidSymbol }[] = [
  { id: 'engine', label: 'Engine sound', route: '/engine', ios: 'waveform', android: 'graphic_eq' },
  { id: 'warning', label: 'Warning light', route: '/warning', ios: 'exclamationmark.triangle', android: 'warning' },
  { id: 'triage', label: "Won't start", route: '/triage', ios: 'bolt', android: 'bolt' },
  { id: 'battery', label: 'Battery', route: '/battery', ios: 'minus.plus.batteryblock', android: 'battery_charging_full' },
  { id: 'obd', label: 'Fault codes', route: '/obd', ios: 'cpu', android: 'memory' },
];

function formatWhen(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/** Diagnose — vehicle dashboard. Every number here comes from checks the user ran. */
export default function Diagnose() {
  const insets = useSafeAreaInsets();
  const { vehicleModel, vehicle } = useProfile();
  const { diagnosticHistory } = useRevCheck();

  const counts = diagnosticHistory.reduce<Record<DiagnosticCategoryId, number>>(
    (acc, r) => ({ ...acc, [categoryOf(r.result)]: acc[categoryOf(r.result)] + 1 }),
    { engine: 0, warning: 0, triage: 0, battery: 0, obd: 0 },
  );
  const critical = diagnosticHistory.filter((r) => resultSeverity(r.result) === 'critical').length;
  const warnings = diagnosticHistory.filter((r) => resultSeverity(r.result) === 'caution').length;
  const recent = diagnosticHistory.slice(0, 5);

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
      showsVerticalScrollIndicator={false}>
      {/* Header: brand + connection status */}
      <View style={styles.header}>
        <AppText variant="overline" color={palette.white} style={styles.wordmark}>
          REVCHECK
        </AppText>
        <Pressable accessibilityRole="button" onPress={() => router.push('/obd')} style={styles.status}>
          <View style={[styles.dot, { backgroundColor: palette.textMuted }]} />
          <AppText variant="caption" tone="secondary">
            Not connected
          </AppText>
        </Pressable>
      </View>

      {/* Vehicle */}
      <View style={styles.vehicleCard}>
        <VehicleHero model={vehicleModel} />
        <View style={styles.readouts}>
          <Readout icon={{ ios: 'cpu', android: 'memory' }} label="ECUs" value="—" />
          <Readout icon={{ ios: 'minus.plus.batteryblock', android: 'battery_full' }} label="Battery" value="— V" />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Change your vehicle"
          onPress={() => router.push('/vehicle')}
          style={styles.vehicleRow}>
          <View style={styles.flex}>
            <AppText variant="caption" tone="secondary">
              {vehicleModel.make}
            </AppText>
            <AppText variant="h2">{vehicleModel.model}</AppText>
            {vehicle.year || vehicle.registration ? (
              <AppText variant="caption" tone="muted">
                {[vehicle.year, vehicle.registration].filter(Boolean).join(' · ')}
              </AppText>
            ) : null}
          </View>
          <AppText variant="button" color={palette.steel}>
            CHANGE
          </AppText>
        </Pressable>
        <AppText variant="caption" tone="muted" style={styles.note}>
          Live readings need an OBD-II adapter. The checks below use your phone.
        </AppText>
      </View>

      {/* Categories */}
      <AppText variant="overline" tone="secondary">
        DIAGNOSTICS
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
        {CATEGORIES.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            accessibilityLabel={`${c.label}${counts[c.id] ? `, ${counts[c.id]} results` : ''}`}
            onPress={() => router.push(c.route)}
            style={({ pressed }) => [styles.cat, pressed && styles.pressed]}>
            <RevIcon ios={c.ios} android={c.android} size={22} color={palette.accent} />
            <AppText variant="caption" align="center">
              {c.label}
            </AppText>
            {counts[c.id] > 0 && (
              <View style={styles.count}>
                <AppText variant="caption" color={palette.textOnLight} style={styles.countText}>
                  {counts[c.id]}
                </AppText>
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>

      {/* Fault summary */}
      <View style={styles.summary}>
        <Stat value={diagnosticHistory.length} label="Checks run" color={palette.text} />
        <View style={styles.divider} />
        <Stat value={warnings} label="Warnings" color={warnings ? palette.amber : palette.textMuted} />
        <View style={styles.divider} />
        <Stat value={critical} label="Critical" color={critical ? palette.red : palette.textMuted} />
      </View>

      {/* Issues overview */}
      <View style={styles.sectionHead}>
        <AppText variant="overline" tone="secondary">
          RECENT RESULTS
        </AppText>
        {diagnosticHistory.length > 0 && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/activity')} hitSlop={8}>
            <AppText variant="caption" color={palette.steel}>
              All history ›
            </AppText>
          </Pressable>
        )}
      </View>
      <View style={styles.list}>
        {recent.length === 0 ? (
          <View style={styles.empty}>
            <AppText variant="bodyStrong">No checks run yet</AppText>
            <AppText variant="caption" tone="secondary">
              Results appear here after you run a check. Nothing is assumed about your vehicle until then.
            </AppText>
          </View>
        ) : (
          recent.map((r) => (
            <View key={r.id} style={styles.issue}>
              <View style={styles.issueText}>
                <AppText variant="bodyStrong">{r.result.detectedFault}</AppText>
                <AppText variant="caption" tone="muted">
                  {formatWhen(r.createdAt)}
                </AppText>
              </View>
              <View style={styles.issueBadges}>
                <SeverityChip severity={resultSeverity(r.result)} label={resultSeverityLabel(r.result)} />
                <SourceBadge source={resultSource(r.result)} />
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function Readout({ icon, label, value }: { icon: { ios: SFSymbol; android: AndroidSymbol }; label: string; value: string }) {
  return (
    <View style={styles.readout} accessibilityLabel={`${label}: not available`}>
      <RevIcon ios={icon.ios} android={icon.android} size={14} color={palette.textSecondary} />
      <AppText variant="caption" tone="secondary">
        {label} {value}
      </AppText>
    </View>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="metric" color={color}>
        {value}
      </AppText>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.navy },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { letterSpacing: 5, fontSize: 12 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  vehicleCard: {
    backgroundColor: palette.navySurface,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  readouts: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  readout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(14,22,34,0.82)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingTop: spacing.xs },
  flex: { flex: 1 },
  note: { paddingHorizontal: spacing.sm, paddingBottom: spacing.xs },
  catRow: { gap: spacing.sm, paddingRight: spacing.lg },
  cat: {
    width: 96,
    height: 96,
    borderRadius: radius.lg,
    backgroundColor: palette.navySurface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
  },
  count: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: palette.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontSize: 10, lineHeight: 12, fontWeight: '700' },
  pressed: { opacity: 0.7 },
  summary: {
    flexDirection: 'row',
    backgroundColor: palette.navySurface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    paddingVertical: spacing.lg,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: palette.border },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  list: {
    backgroundColor: palette.navySurface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    overflow: 'hidden',
  },
  empty: { padding: spacing.lg, gap: spacing.xs },
  issue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  issueText: { flex: 1, gap: 2 },
  issueBadges: { alignItems: 'flex-end', gap: spacing.xs },
});
