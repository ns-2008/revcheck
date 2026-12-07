import { router } from 'expo-router';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { RevIcon } from '@/components/revcheck/Icon';
import { AppText, Chips, ListGroup, ListRow, Screen, SeverityChip } from '@/components/ui';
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

  return (
    <Screen>
      <View style={styles.header}>
        <AppText variant="overline" tone="secondary">
          HISTORY
        </AppText>
        <AppText variant="h1">Activity</AppText>
      </View>

      <Chips options={FILTERS} value={filter} onChange={setFilter} />

      {filter === 'repairs' ? (
        <ListGroup>
          <ListRow
            title="No repair records"
            subtitle="Repairs are recorded when a mechanic completes a job through RevCheck. This starts with live bookings."
          />
        </ListGroup>
      ) : groups.length === 0 ? (
        <ListGroup>
          <ListRow
            title="Nothing here yet"
            subtitle="Checks you run, help you request and visits you book are saved here on this device."
            onPress={() => router.push('/diagnose')}
          />
        </ListGroup>
      ) : (
        groups.map((g) => (
          <View key={g.day} style={styles.group}>
            <AppText variant="overline" tone="muted">
              {g.day.toUpperCase()}
            </AppText>
            <ListGroup>
              {g.items.map((a) => (
                <ListRow
                  key={a.id}
                  title={a.title}
                  subtitle={`${a.status} · ${new Date(a.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} · ${a.estimate}`}
                  leading={<RevIcon ios={kindIcon[a.kind].ios} android={kindIcon[a.kind].android} color={palette.textSecondary} size={18} />}
                  trailing={a.critical ? <SeverityChip severity="critical" /> : undefined}
                />
              ))}
            </ListGroup>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  group: { gap: spacing.sm },
});
