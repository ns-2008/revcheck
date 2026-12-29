import type { Href } from 'expo-router';
import { router } from 'expo-router';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Columns, H, Page, PageHeader, Press, Rise, Row, Rows, SectionLabel } from '@/components/editorial';
import { AppText, Button, SourceBadge } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { useWide } from '@/hooks/useWide';
import { palette, spacing } from '@/theme/tokens';

// Sten Rademaker / Unsplash (credited in Profile → Image credits).
const WORKSHOP = require('@/assets/images/mechanic-workshop.jpg');

const SERVICES: { title: string; subtitle: string; route: Href; ios: SFSymbol; android: AndroidSymbol }[] = [
  { title: 'Flat tyre or towing', subtitle: 'Roadside assistance', route: '/towing', ios: 'car', android: 'directions_car' },
  { title: 'Battery jump', subtitle: 'Jump-start and battery test', route: '/battery', ios: 'minus.plus.batteryblock', android: 'battery_charging_full' },
  { title: 'Book a visit', subtitle: 'Choose a day and a specialist', route: '/booking', ios: 'calendar', android: 'calendar_month' },
  { title: 'Price guide', subtitle: 'Typical repair costs', route: '/prices', ios: 'indianrupeesign', android: 'currency_rupee' },
];

/** Mechanics: the map first, then who is on it. All listings are sample data. */
export default function Mechanics() {
  const { height } = useWindowDimensions();
  const wide = useWide();
  const { mechanics } = useRevCheck();
  const nearest = [...mechanics].sort((a, b) => a.etaMinutes - b.etaMinutes);

  return (
    <Page>
      <PageHeader title={'Find a\nmechanic'} photo={WORKSHOP} photoHeight={Math.round(height * (wide ? 0.72 : 0.5))}>
        <Rise delay={250} style={styles.action}>
          <Button label="Open the map" size="lg" onPress={() => router.push('/map')} fullWidth />
          <View style={styles.badgeRow}>
            <SourceBadge source="demo" />
            <AppText variant="caption" tone="secondary" style={styles.flex}>
              Sample mechanics. No real requests are sent.
            </AppText>
          </View>
        </Rise>
      </PageHeader>

      <Columns>
        <Rise style={styles.section}>
          <SectionLabel>Nearest first</SectionLabel>
          <View style={styles.list}>
            {nearest.map((m, i) => (
              <Press
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={`${m.name}, ${m.specialty}, about ${m.etaMinutes} minutes away. Sample listing, unverified.`}
                onPress={() => router.push({ pathname: '/mechanic/[id]', params: { id: m.id } })}
                style={[styles.mechanic, i > 0 && styles.rowBorder]}>
                <View style={styles.eta}>
                  <AppText style={styles.etaValue}>{m.etaMinutes}</AppText>
                  <AppText variant="caption" tone="muted">
                    min
                  </AppText>
                </View>
                <View style={styles.flex}>
                  <AppText style={styles.name} numberOfLines={1}>
                    {m.name}
                  </AppText>
                  <AppText variant="caption" tone="secondary" numberOfLines={1}>
                    {m.specialty}
                  </AppText>
                </View>
                <AppText variant="caption" tone="secondary">
                  ★ {m.rating}
                </AppText>
              </Press>
            ))}
          </View>
        </Rise>

        <Rise style={styles.section}>
          <SectionLabel>Something specific</SectionLabel>
          <Rows>
            {SERVICES.map((s, i) => (
              <Row
                key={s.title}
                first={i === 0}
                title={s.title}
                subtitle={s.subtitle}
                icon={{ ios: s.ios, android: s.android }}
                onPress={() => router.push(s.route)}
              />
            ))}
          </Rows>
        </Rise>
      </Columns>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  action: { gap: spacing.md, marginTop: spacing.sm },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  section: { gap: spacing.sm, marginTop: spacing.md },
  list: { marginHorizontal: H },
  mechanic: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
  eta: { width: 68, flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  etaValue: { color: palette.white, fontSize: 38, lineHeight: 44, fontWeight: '900', letterSpacing: -1 },
  name: { color: palette.white, fontSize: 18, lineHeight: 24, fontWeight: '700' },
});
