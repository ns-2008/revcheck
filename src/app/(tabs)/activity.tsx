import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Columns, FilterBar, H, Page, PageHeader, Rise } from '@/components/editorial';
import { AppText, Button, SeverityChip } from '@/components/ui';
import { useRevCheck, type ActivityEntry } from '@/context/RevCheckContext';
import { palette, spacing } from '@/theme/tokens';

type Filter = 'all' | 'checks' | 'help';

const isCheck = (a: ActivityEntry) => a.kind === 'scan' || a.kind === 'triage';

function dayLabel(iso: string) {
  const d = new Date(iso);
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === new Date().toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

function time(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/** Activity: everything recorded on this phone, newest first, on one timeline. */
export default function Activity() {
  const { activityLog } = useRevCheck();
  const [filter, setFilter] = useState<Filter>('all');
  const checks = activityLog.filter(isCheck);
  const critical = activityLog.filter((a) => a.critical).length;
  // Filters only appear once there is something to separate.
  const mixed = checks.length > 0 && checks.length < activityLog.length;
  const items = !mixed || filter === 'all' ? activityLog : activityLog.filter((a) => isCheck(a) === (filter === 'checks'));

  if (activityLog.length === 0) {
    return (
      <Page>
        <PageHeader title={'Nothing\nhere yet'}>
          <Rise delay={250} style={styles.empty}>
            <AppText variant="body" tone="secondary" style={styles.body}>
              Every check you run and visit you book is saved here, on this device only.
            </AppText>
            <Button label="Run your first check" size="lg" onPress={() => router.push('/diagnose')} fullWidth />
          </Rise>
        </PageHeader>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader title={'Your\nhistory'}>
        <AppText variant="body" tone="secondary" style={styles.body}>
          {activityLog.length} saved on this device
          {critical > 0 ? <AppText style={[styles.body, styles.critical]}>{`  ·  ${critical} critical`}</AppText> : null}
        </AppText>
      </PageHeader>

      <Columns>
        <View style={styles.list}>
          {mixed ? (
            <FilterBar
              options={[
                { value: 'all', label: 'All' },
                { value: 'checks', label: 'Checks' },
                { value: 'help', label: 'Help and visits' },
              ]}
              value={filter}
              onChange={setFilter}
            />
          ) : null}

          <View>
            {items.map((a, i) => {
              const day = dayLabel(a.createdAt);
              const newDay = i === 0 || dayLabel(items[i - 1]!.createdAt) !== day;
              return (
                <Rise key={a.id} delay={Math.min(i, 5) * 70}>
                  {newDay ? <AppText style={styles.day}>{day}</AppText> : null}
                  <View
                    style={styles.entry}
                    accessible
                    accessibilityLabel={`${a.title}. ${a.status}. ${time(a.createdAt)}. ${a.estimate}${a.critical ? '. Critical' : ''}`}>
                    <View style={styles.rail}>
                      <View style={[styles.dot, a.critical && styles.dotCritical]} />
                      <View style={styles.line} />
                    </View>
                    <View style={styles.text}>
                      <AppText variant="caption" tone="muted">
                        {time(a.createdAt)}
                      </AppText>
                      <AppText style={styles.title}>{a.title}</AppText>
                      <AppText variant="caption" tone="secondary">
                        {a.status}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        {a.estimate}
                      </AppText>
                      {a.critical ? <SeverityChip severity="critical" /> : null}
                    </View>
                  </View>
                </Rise>
              );
            })}
          </View>
        </View>
      </Columns>
    </Page>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.lg },
  empty: { gap: spacing.xl, marginTop: spacing.xs },
  body: { fontSize: 17, lineHeight: 25 },
  critical: { color: palette.red, fontWeight: '700' },
  day: { color: palette.white, fontSize: 22, lineHeight: 28, fontWeight: '800', paddingHorizontal: H, marginTop: spacing.md, marginBottom: spacing.lg },
  entry: { flexDirection: 'row', gap: spacing.lg, paddingHorizontal: H },
  rail: { width: 9, alignItems: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: palette.white, marginTop: 4 },
  dotCritical: { backgroundColor: palette.red },
  line: { flex: 1, width: 1, backgroundColor: palette.borderStrong, marginTop: 6 },
  text: { flex: 1, gap: 3, paddingBottom: spacing.xl },
  title: { color: palette.white, fontSize: 17, lineHeight: 23, fontWeight: '700' },
});
