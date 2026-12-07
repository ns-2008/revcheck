import type { Href } from 'expo-router';
import { router } from 'expo-router';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { RevIcon } from '@/components/revcheck/Icon';
import { AppText, Chips, ListGroup, ListRow, Screen, SourceBadge } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { palette, radius, spacing } from '@/theme/tokens';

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
    <Screen>
      <View style={styles.header}>
        <AppText variant="overline" tone="secondary">
          SERVICE NETWORK
        </AppText>
        <AppText variant="h1">Mechanics</AppText>
        <View style={styles.row}>
          <SourceBadge source="demo" />
          <AppText variant="caption" tone="muted">
            Sample listings · no real requests are sent
          </AppText>
        </View>
      </View>

      <Chips
        options={[{ value: 'all', label: 'All' }, ...specialties.map((s) => ({ value: s, label: s }))]}
        value={filter}
        onChange={setFilter}
      />

      <View style={styles.list}>
        {shown.map((m) => (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityLabel={`${m.name}, ${m.specialty}, ${m.distanceKm} kilometres away`}
            onPress={() => router.push({ pathname: '/mechanic/[id]', params: { id: m.id } })}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
            <View style={styles.avatar}>
              <AppText variant="h3">{m.name.slice(0, 1)}</AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="h3">{m.name}</AppText>
              <AppText variant="caption" tone="secondary">
                {m.specialty} · {m.area}
              </AppText>
              <AppText variant="caption" tone="muted">
                ★ {m.rating} · {m.jobsCompleted} jobs · {m.distanceKm} km
              </AppText>
            </View>
            <View style={styles.right}>
              <AppText variant="bodyStrong">{m.etaMinutes} min</AppText>
              <AppText variant="caption" tone="muted">
                Unverified
              </AppText>
            </View>
          </Pressable>
        ))}
      </View>

      <AppText variant="overline" tone="secondary">
        SERVICES
      </AppText>
      <ListGroup>
        {SERVICES.map((s) => (
          <ListRow
            key={s.title}
            title={s.title}
            subtitle={s.subtitle}
            leading={<RevIcon ios={s.ios} android={s.android} color={palette.textSecondary} size={18} />}
            onPress={() => router.push(s.route)}
          />
        ))}
      </ListGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  list: { gap: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  right: { alignItems: 'flex-end', gap: 2 },
  pressed: { opacity: 0.75 },
});
