import type { Href } from 'expo-router';
import { router } from 'expo-router';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterBar, H, Page, PageHeader, Row, Rows, SectionLabel } from '@/components/editorial';
import { AppText, SourceBadge } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { palette, spacing } from '@/theme/tokens';

// Sten Rademaker / Unsplash (credited in Profile → About).
const WORKSHOP = require('@/assets/images/mechanic-workshop.jpg');

const SERVICES: { title: string; subtitle: string; route: Href; ios: SFSymbol; android: AndroidSymbol }[] = [
  { title: 'Live map', subtitle: 'Mechanics around your pin', route: '/map', ios: 'map', android: 'map' },
  { title: 'Battery jump', subtitle: 'Jump-start and battery test', route: '/battery', ios: 'minus.plus.batteryblock', android: 'battery_charging_full' },
  { title: 'Flat tyre or towing', subtitle: 'Roadside assistance', route: '/towing', ios: 'car', android: 'directions_car' },
  { title: 'Book a visit', subtitle: 'Schedule a specialist', route: '/booking', ios: 'calendar', android: 'calendar_month' },
  { title: 'Price guide', subtitle: 'Typical repair costs', route: '/prices', ios: 'indianrupeesign', android: 'currency_rupee' },
];

export default function Mechanics() {
  const { mechanics } = useRevCheck();
  const specialties = [...new Set(mechanics.map((m) => m.specialty))];
  const [filter, setFilter] = useState<string>('all');
  const shown = filter === 'all' ? mechanics : mechanics.filter((m) => m.specialty === filter);

  return (
    <Page>
      <PageHeader overline="SERVICE NETWORK" title="Mechanics" photo={WORKSHOP}>
        <View style={styles.badgeRow}>
          <SourceBadge source="demo" />
          <AppText variant="caption" tone="muted">
            Sample listings · no real requests are sent
          </AppText>
        </View>
      </PageHeader>

      {/* Primary action: the map */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open the live map of mechanics around your pin"
        onPress={() => router.push('/map')}
        style={({ pressed }) => [styles.mapCta, pressed && styles.pressed]}>
        <View style={styles.flex}>
          <AppText style={styles.mapLabel}>FIND HELP NEARBY</AppText>
          <AppText variant="caption" tone="secondary">
            See sample mechanics on the map, and your own location
          </AppText>
        </View>
        <AppText variant="overline" color={palette.white}>
          MAP →
        </AppText>
      </Pressable>

      <SectionLabel>{`Nearby · ${shown.length}`}</SectionLabel>
      <FilterBar
        options={[{ value: 'all', label: 'All' }, ...specialties.map((s) => ({ value: s, label: s }))]}
        value={filter}
        onChange={setFilter}
      />

      <View style={styles.list}>
        {shown.map((m, i) => (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityLabel={`${m.name}, ${m.specialty}, ${m.distanceKm} kilometres away, about ${m.etaMinutes} minutes. Sample listing, unverified.`}
            onPress={() => router.push({ pathname: '/mechanic/[id]', params: { id: m.id } })}
            style={({ pressed }) => [styles.mechanic, i > 0 && styles.rowBorder, pressed && styles.pressed]}>
            <View style={styles.monogram}>
              <AppText style={styles.monogramText}>{m.name.slice(0, 1).toUpperCase()}</AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {m.name}
              </AppText>
              <AppText variant="caption" tone="secondary" numberOfLines={1}>
                {m.specialty} · {m.area}
              </AppText>
              <AppText variant="caption" tone="muted">
                ★ {m.rating} · {m.jobsCompleted} jobs · {m.distanceKm} km · Unverified
              </AppText>
            </View>
            <View style={styles.eta}>
              <AppText style={styles.etaValue}>{m.etaMinutes}</AppText>
              <AppText variant="overline" tone="muted">
                MIN
              </AppText>
            </View>
          </Pressable>
        ))}
      </View>

      <SectionLabel>Services</SectionLabel>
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
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  pressed: { opacity: 0.7 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap', marginTop: spacing.xs },

  mapCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginHorizontal: H,
    marginTop: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
  },
  mapLabel: { color: palette.white, fontSize: 16, fontWeight: '800', letterSpacing: 1.4 },

  list: {
    marginHorizontal: H,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  mechanic: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
  monogram: {
    width: 44,
    height: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: { color: palette.white, fontSize: 18, fontWeight: '300' },
  eta: { alignItems: 'flex-end' },
  etaValue: { color: palette.white, fontSize: 26, lineHeight: 30, fontWeight: '300' },
});
