import type { Href } from 'expo-router';
import { router } from 'expo-router';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import { VehicleHero } from '@/components/revcheck/VehicleHero';
import { AppText, Button, SeverityChip, SourceBadge } from '@/components/ui';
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

type Icon = { ios: SFSymbol; android: AndroidSymbol };

interface Check {
  id: DiagnosticCategoryId;
  label: string;
  detail: string;
  route: Href;
  icon: Icon;
}

/** The two phone-based checks, shown as the primary actions. */
const PRIMARY: Check[] = [
  {
    id: 'engine',
    label: 'Engine sound',
    detail: 'Record the engine at idle',
    route: '/engine',
    icon: { ios: 'waveform', android: 'graphic_eq' },
  },
  {
    id: 'warning',
    label: 'Warning light',
    detail: 'Identify a dashboard symbol',
    route: '/warning',
    icon: { ios: 'exclamationmark.triangle', android: 'warning' },
  },
];

const SECONDARY: Check[] = [
  {
    id: 'triage',
    label: "Won't start",
    detail: 'Step-by-step no-start checks',
    route: '/triage',
    icon: { ios: 'bolt', android: 'bolt' },
  },
  {
    id: 'battery',
    label: 'Battery',
    detail: 'Jump-start and battery help',
    route: '/battery',
    icon: { ios: 'minus.plus.batteryblock', android: 'battery_charging_full' },
  },
  {
    id: 'obd',
    label: 'Fault codes',
    detail: 'Needs an OBD-II adapter',
    route: '/obd',
    icon: { ios: 'cpu', android: 'memory' },
  },
];

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: 'short' }).toUpperCase();
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/** Diagnose: vehicle diagnostics. Every number here comes from checks the user ran. */
export default function Diagnose() {
  const insets = useSafeAreaInsets();
  const { vehicleModel, vehicle } = useProfile();
  const { diagnosticHistory } = useRevCheck();

  const counts = diagnosticHistory.reduce<Record<DiagnosticCategoryId, number>>(
    (acc, r) => ({ ...acc, [categoryOf(r.result)]: acc[categoryOf(r.result)] + 1 }),
    { engine: 0, warning: 0, triage: 0, battery: 0, obd: 0 },
  );
  const total = diagnosticHistory.length;
  const critical = diagnosticHistory.filter((r) => resultSeverity(r.result) === 'critical').length;
  const warnings = diagnosticHistory.filter((r) => resultSeverity(r.result) === 'caution').length;
  const recent = diagnosticHistory.slice(0, 5);

  const realChecks = diagnosticHistory.filter((r) => resultSource(r.result) !== 'demo').length;
  const healthLine =
    total === 0
      ? 'No data yet'
      : realChecks === 0
        ? 'Demo results only'
        : critical > 0
        ? `${critical} critical ${critical === 1 ? 'result' : 'results'}`
        : warnings > 0
          ? `${warnings} ${warnings === 1 ? 'warning' : 'warnings'} recorded`
          : 'Nothing critical recorded';
  const healthNote =
    total === 0
      ? 'Run a check to start your vehicle record.'
      : realChecks === 0
        ? 'Nothing here comes from your vehicle yet, so no health status is shown.'
        : `Across ${total} ${total === 1 ? 'check' : 'checks'} on this phone. Demo results are counted and labelled.`;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* ── Vehicle ─────────────────────────────────────────────── */}
      <View>
        <VehicleHero model={vehicleModel} height={300} />
        <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
          <AppText variant="overline" color={palette.white} style={styles.wordmark}>
            REVCHECK
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Connection: not connected. Opens fault codes."
            onPress={() => router.push('/obd')}
            style={styles.status}>
            <View style={styles.dot} />
            <AppText variant="overline" tone="secondary" style={styles.statusText}>
              NOT CONNECTED
            </AppText>
          </Pressable>
        </View>
      </View>

      <View style={styles.identity}>
        <View style={styles.flex}>
          <AppText variant="overline" tone="secondary">
            {vehicleModel.make}
          </AppText>
          <AppText style={styles.model} numberOfLines={1} adjustsFontSizeToFit>
            {vehicleModel.model.toUpperCase()}
          </AppText>
          <AppText variant="caption" tone="muted">
            {vehicle.year || vehicle.registration
              ? [vehicle.year, vehicle.registration].filter(Boolean).join(' · ')
              : 'Add year and registration'}
          </AppText>
        </View>
        <Button label="Change" variant="outline" onPress={() => router.push('/vehicle')} accessibilityHint="Change your vehicle" />
      </View>

      {/* Live data: honest placeholders until an adapter exists */}
      <View style={styles.live}>
        <LiveValue label="Battery" value="— V" />
        <View style={styles.vDivider} />
        <LiveValue label="ECUs" value="—" />
        <View style={styles.vDivider} />
        <LiveValue label="Live data" value="Off" />
      </View>
      <AppText variant="caption" tone="muted" style={styles.inset}>
        Live readings need an OBD-II adapter. The checks below use your phone.
      </AppText>

      {/* ── Primary checks ──────────────────────────────────────── */}
      <SectionLabel>Run a check</SectionLabel>
      <View style={styles.primaryRow}>
        {PRIMARY.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            accessibilityLabel={`${c.label}. ${c.detail}${counts[c.id] ? `. ${counts[c.id]} results` : ''}`}
            onPress={() => router.push(c.route)}
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
            <View style={styles.primaryTop}>
              <RevIcon ios={c.icon.ios} android={c.icon.android} size={26} color={palette.white} />
              {counts[c.id] > 0 ? (
                <AppText variant="caption" tone="muted">
                  {counts[c.id]} {counts[c.id] === 1 ? 'result' : 'results'}
                </AppText>
              ) : null}
            </View>
            <View style={styles.primaryCopy}>
              <AppText style={styles.primaryLabel}>{c.label.toUpperCase()}</AppText>
              <AppText variant="caption" tone="secondary">
                {c.detail}
              </AppText>
            </View>
            <View style={styles.primaryFoot}>
              <AppText variant="overline" color={palette.white}>
                START
              </AppText>
              <RevIcon ios="arrow.right" android="arrow_forward" size={14} color={palette.white} />
            </View>
          </Pressable>
        ))}
      </View>

      {/* ── Secondary checks ────────────────────────────────────── */}
      <View style={styles.rows}>
        {SECONDARY.map((c, i) => (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            accessibilityLabel={`${c.label}. ${c.detail}`}
            onPress={() => router.push(c.route)}
            style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && styles.pressed]}>
            <RevIcon ios={c.icon.ios} android={c.icon.android} size={20} color={palette.textSecondary} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{c.label}</AppText>
              <AppText variant="caption" tone="muted">
                {c.detail}
              </AppText>
            </View>
            {counts[c.id] > 0 ? (
              <AppText variant="caption" tone="secondary">
                {counts[c.id]}
              </AppText>
            ) : null}
            <RevIcon ios="chevron.right" android="chevron_right" size={16} color={palette.textMuted} />
          </Pressable>
        ))}
      </View>

      {/* ── Vehicle health ──────────────────────────────────────── */}
      <SectionLabel>Vehicle health</SectionLabel>
      <View style={styles.inset}>
        <AppText style={[styles.healthLine, critical > 0 && { color: palette.red }]}>{healthLine}</AppText>
        <AppText variant="caption" tone="muted">
          {healthNote}
        </AppText>
      </View>
      <View style={styles.stats}>
        <Stat value={total} label="Checks run" />
        <View style={styles.vDivider} />
        <Stat value={warnings} label="Warnings" />
        <View style={styles.vDivider} />
        <Stat value={critical} label="Critical" color={critical ? palette.red : undefined} />
      </View>

      {/* ── Report ──────────────────────────────────────────────── */}
      <View style={styles.reportHead}>
        <SectionLabel>Diagnostic report</SectionLabel>
        {total > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/activity')} hitSlop={8}>
            <AppText variant="overline" tone="secondary">
              ALL HISTORY ›
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {recent.length === 0 ? (
        <View style={[styles.inset, styles.empty]}>
          <View style={styles.emptyRule} />
          <AppText variant="h3">No entries yet</AppText>
          <AppText variant="body" tone="secondary">
            Each check you run is recorded here with its date, result and whether it came from a real recording or demo
            data. Nothing is assumed about your vehicle until then.
          </AppText>
          <Button label="Record engine sound" variant="outline" onPress={() => router.push('/engine')} style={styles.emptyCta} />
        </View>
      ) : (
        <View style={styles.report}>
          {recent.map((r, i) => {
            const sev = resultSeverity(r.result);
            return (
              <View key={r.id} style={[styles.entry, i > 0 && styles.rowBorder]}>
                <View
                  style={[
                    styles.entryMark,
                    { backgroundColor: sev === 'critical' ? palette.red : sev === 'caution' ? palette.white : palette.borderStrong },
                  ]}
                />
                <View style={styles.entryDate}>
                  <AppText variant="overline" color={palette.white}>
                    {formatDay(r.createdAt)}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {formatTime(r.createdAt)}
                  </AppText>
                </View>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={2}>
                    {r.result.detectedFault}
                  </AppText>
                  <View style={styles.entryBadges}>
                    <SeverityChip severity={sev} label={resultSeverityLabel(r.result)} />
                    <SourceBadge source={resultSource(r.result)} />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <AppText variant="overline" tone="secondary" style={styles.sectionLabel}>
      {children.toUpperCase()}
    </AppText>
  );
}

function LiveValue({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.liveItem} accessibilityLabel={`${label}: not available`}>
      <AppText style={styles.liveValue}>{value}</AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color?: string }) {
  return (
    <View style={styles.stat}>
      <AppText style={[styles.statValue, { color: color ?? (value ? palette.white : palette.textMuted) }]}>{value}</AppText>
      <AppText variant="overline" tone="muted">
        {label.toUpperCase()}
      </AppText>
    </View>
  );
}

const H = spacing.xl; // horizontal page margin

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  content: { paddingBottom: spacing.xxxl, gap: spacing.lg },
  flex: { flex: 1 },
  inset: { paddingHorizontal: H },
  pressed: { opacity: 0.7 },

  header: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: H,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordmark: { letterSpacing: 8, fontSize: 12 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  statusText: { fontSize: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.textMuted },

  identity: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.lg, paddingHorizontal: H, marginTop: -spacing.xxl },
  model: { color: palette.white, fontSize: 32, lineHeight: 36, fontWeight: '800', letterSpacing: 2 },

  live: {
    flexDirection: 'row',
    marginHorizontal: H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    paddingVertical: spacing.md,
  },
  liveItem: { flex: 1, alignItems: 'center', gap: 2 },
  liveValue: { color: palette.textSecondary, fontSize: 17, fontWeight: '600', letterSpacing: 0.5 },
  vDivider: { width: StyleSheet.hairlineWidth, backgroundColor: palette.border },

  sectionLabel: { paddingHorizontal: H, marginTop: spacing.md },

  primaryRow: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: H },
  primary: {
    flex: 1,
    minHeight: 190,
    padding: spacing.lg,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    borderRadius: radius.sm,
    justifyContent: 'space-between',
  },
  primaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  primaryCopy: { gap: spacing.xs },
  primaryLabel: { color: palette.white, fontSize: 17, lineHeight: 21, fontWeight: '800', letterSpacing: 1.2 },
  primaryFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },

  rows: {
    marginHorizontal: H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },

  healthLine: { color: palette.white, fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: 0.3 },
  stats: {
    flexDirection: 'row',
    marginHorizontal: H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    paddingVertical: spacing.lg,
  },
  stat: { flex: 1, alignItems: 'center', gap: spacing.xs },
  statValue: { fontSize: 34, lineHeight: 38, fontWeight: '300' },

  reportHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: H },
  report: { marginHorizontal: H, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
  entry: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.lg },
  entryMark: { width: 2, alignSelf: 'stretch' },
  entryDate: { width: 56, gap: 2 },
  entryBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },

  empty: { gap: spacing.md },
  emptyRule: { height: StyleSheet.hairlineWidth, backgroundColor: palette.border },
  emptyCta: { alignSelf: 'flex-start', marginTop: spacing.xs },
});
