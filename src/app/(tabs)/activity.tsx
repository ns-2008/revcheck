import { router } from 'expo-router';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FilterBar, H, Page, PageHeader, SectionLabel, Stats } from '@/components/editorial';
import { RevIcon } from '@/components/revcheck/Icon';
import { AppText, Button, SeverityChip } from '@/components/ui';
import { useRevCheck, type ActivityEntry } from '@/context/RevCheckContext';
import { palette, spacing } from '@/theme/tokens';

type Filter = 'all' | 'diagnostics' | 'requests' | 'bookings' | 'repairs';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'diagnostics', label: 'Diagnostics' },
  { value: 'requests', label: 'Mechanic requests' },
  { value: 'bookings', label: 'Bookings' },
  { value: 'repairs', label: 'Repairs' },
];

const kindIcon: Record<ActivityEntry['kind'], { ios: SFSymbol; android: AndroidSymbol }> = {
  scan: { ios: 'waveform', android: 'graphic_eq' },
  triage: { ios: 'bolt', android: 'bolt' },
  dispatch: { ios: 'wrench.and.screwdriver', android: 'build' },
  booking: { ios: 'calendar', android: 'calendar_month' },
};

function matches(a: ActivityEntry, f: Filter) {
  if (f === 'all') return true;
  if (f === 'diagnostics') return a.kind === 'scan' || a.kind === 'triage';
  if (f === 'requests') return a.kind === 'dispatch';
  if (f === 'bookings') return a.kind === 'booking';
  return false; // repairs: not tracked yet
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

function time(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/** Activity: everything recorded on this phone, newest first. */
export default function Activity() {
  const { activityLog } = useRevCheck();
  const [filter, setFilter] = useState<Filter>('all');
  const items = activityLog.filter((a) => matches(a, filter));
  const groups = items.reduce<{ day: string; items: ActivityEntry[] }[]>((acc, a) => {
    const day = dayLabel(a.createdAt);
    const last = acc[acc.length - 1];
    if (last && last.day === day) last.items.push(a);
    else acc.push({ day, items: [a] });
    return acc;
  }, []);

  const checks = activityLog.filter((a) => a.kind === 'scan' || a.kind === 'triage').length;
  const requests = activityLog.filter((a) => a.kind === 'dispatch' || a.kind === 'booking').length;
  const critical = activityLog.filter((a) => a.critical).length;

  return (
    <Page>
      <PageHeader overline="HISTORY" title="Activity">
        <AppText variant="caption" tone="muted">
          Saved on this phone only. Demo results are labelled.
        </AppText>
      </PageHeader>

      <Stats
        items={[
          { value: checks, label: 'Checks', color: checks ? undefined : palette.textMuted },
          { value: requests, label: 'Requests', color: requests ? undefined : palette.textMuted },
          { value: critical, label: 'Critical', color: critical ? palette.red : palette.textMuted },
        ]}
      />

      <FilterBar options={FILTERS} value={filter} onChange={setFilter} />

      {filter === 'repairs' ? (
        <Empty
          title="No repair records"
          body="Repairs are recorded when a mechanic completes a job through RevCheck. This starts with live bookings."
        />
      ) : groups.length === 0 ? (
        <Empty
          title="Nothing here yet"
          body="Checks you run, help you request and visits you book are saved here on this device."
          cta={{ label: 'Run a check', onPress: () => router.push('/diagnose') }}
        />
      ) : (
        groups.map((g) => (
          <View key={g.day} style={styles.group}>
            <SectionLabel>{g.day}</SectionLabel>
            <View style={styles.timeline}>
              {g.items.map((a, i) => (
                <View
                  key={a.id}
                  style={[styles.entry, i > 0 && styles.rowBorder]}
                  accessible
                  accessibilityLabel={`${a.title}. ${a.status}. ${time(a.createdAt)}. ${a.estimate}${a.critical ? '. Critical' : ''}`}>
                  <View style={[styles.mark, { backgroundColor: a.critical ? palette.red : palette.borderStrong }]} />
                  <AppText variant="caption" tone="muted" style={styles.time}>
                    {time(a.createdAt)}
                  </AppText>
                  <View style={styles.flex}>
                    <View style={styles.titleRow}>
                      <RevIcon ios={kindIcon[a.kind].ios} android={kindIcon[a.kind].android} color={palette.textSecondary} size={16} />
                      <AppText variant="bodyStrong" style={styles.flex} numberOfLines={2}>
                        {a.title}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="secondary">
                      {a.status}
                    </AppText>
                    <AppText variant="caption" tone="muted">
                      {a.estimate}
                    </AppText>
                    {a.critical ? (
                      <View style={styles.chip}>
                        <SeverityChip severity="critical" />
                      </View>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ))
      )}
    </Page>
  );
}

function Empty({ title, body, cta }: { title: string; body: string; cta?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.empty}>
      <AppText variant="h3">{title}</AppText>
      <AppText variant="body" tone="secondary">
        {body}
      </AppText>
      {cta ? <Button label={cta.label} variant="outline" onPress={cta.onPress} style={styles.emptyCta} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  group: { gap: spacing.sm },
  timeline: { marginHorizontal: H, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
  entry: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.lg },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
  mark: { width: 2, alignSelf: 'stretch' },
  time: { width: 48 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  chip: { flexDirection: 'row', marginTop: spacing.xs },
  empty: { paddingHorizontal: H, gap: spacing.md, marginTop: spacing.md },
  emptyCta: { alignSelf: 'flex-start', marginTop: spacing.xs },
});
