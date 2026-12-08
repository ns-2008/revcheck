import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { H, Page, PageHeader, Row, Rows, SectionLabel } from '@/components/editorial';
import { VehicleHero } from '@/components/revcheck/VehicleHero';
import { AppText, Button } from '@/components/ui';
import { useProfile } from '@/context/ProfileContext';
import { useRevCheck } from '@/context/RevCheckContext';
import { MEDIA_CREDITS } from '@/data/credits';
import { palette, spacing } from '@/theme/tokens';

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts.slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') : '—';
}

export default function Profile() {
  const { profile, vehicle, vehicleModel } = useProfile();
  const { clearHistory, activityLog } = useRevCheck();
  const [confirmClear, setConfirmClear] = useState(false);
  const version = Constants.expoConfig?.version ?? '—';
  const hasProfile = Boolean(profile.name || profile.email || profile.phone);

  return (
    <Page>
      <PageHeader overline="ACCOUNT" title={profile.name || 'Your profile'}>
        <View style={styles.identity}>
          <View style={styles.monogram}>
            <AppText style={styles.monogramText}>{initials(profile.name)}</AppText>
          </View>
          <AppText variant="caption" tone="secondary" style={styles.flex}>
            {hasProfile ? [profile.email, profile.phone].filter(Boolean).join(' · ') : 'Add your details for bookings and receipts'}
          </AppText>
        </View>
        <Button
          label={hasProfile ? 'Edit profile' : 'Add details'}
          variant="outline"
          onPress={() => router.push('/profile-edit')}
          fullWidth
          style={styles.edit}
        />
      </PageHeader>

      {/* Vehicle: photo-led, like Diagnose */}
      <SectionLabel>Your vehicle</SectionLabel>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${vehicleModel.make} ${vehicleModel.model}. Change vehicle`}
        onPress={() => router.push('/vehicle')}
        style={({ pressed }) => pressed && styles.pressed}>
        <View>
          <VehicleHero model={vehicleModel} height={200} />
          <LinearGradient colors={[palette.black, 'rgba(0,0,0,0)']} style={styles.fadeTop} pointerEvents="none" />
          <LinearGradient colors={['rgba(0,0,0,0)', palette.black]} style={styles.fadeBottom} pointerEvents="none" />
        </View>
        <View style={styles.vehicleText}>
          <View style={styles.flex}>
            <AppText variant="overline" tone="secondary">
              {vehicleModel.make}
            </AppText>
            <AppText style={styles.model} numberOfLines={1} adjustsFontSizeToFit>
              {vehicleModel.model.toUpperCase()}
            </AppText>
            <AppText variant="caption" tone="muted">
              {[vehicle.year, vehicle.registration].filter(Boolean).join(' · ') || 'Add year and registration'}
            </AppText>
          </View>
          <AppText variant="overline" color={palette.white}>
            CHANGE ›
          </AppText>
        </View>
      </Pressable>

      <SectionLabel>Personal</SectionLabel>
      <Rows>
        <Row first title="Name" subtitle={profile.name || 'Not set'} onPress={() => router.push('/profile-edit')} />
        <Row title="Phone" subtitle={profile.phone || 'Not set'} onPress={() => router.push('/profile-edit')} />
        <Row title="Email" subtitle={profile.email || 'Not set'} onPress={() => router.push('/profile-edit')} />
        <Row title="City" subtitle={profile.city || 'Not set'} onPress={() => router.push('/profile-edit')} />
      </Rows>
      <AppText variant="caption" tone="muted" style={styles.inset}>
        Stored on this device only. Accounts and sign-in arrive with the RevCheck service.
      </AppText>

      <SectionLabel>Data</SectionLabel>
      <Rows>
        <Row
          first
          title={confirmClear ? 'Tap again to delete all history' : 'Clear activity history'}
          subtitle={`${activityLog.length} saved item${activityLog.length === 1 ? '' : 's'} · cannot be undone`}
          onPress={() => {
            if (!confirmClear) return setConfirmClear(true);
            clearHistory();
            setConfirmClear(false);
          }}
        />
      </Rows>

      <SectionLabel>About</SectionLabel>
      <Rows>
        <Row first title="RevCheck" subtitle={`Version ${version}`} />
        {MEDIA_CREDITS.map((c) => (
          <Row
            key={c.id}
            title={`Photo: ${c.title}`}
            subtitle={`${c.author} · ${c.licence} · ${c.changes}`}
            onPress={() => void openBrowserAsync(c.sourceUrl)}
            accessibilityHint="Opens the photo's source page"
          />
        ))}
        {MEDIA_CREDITS.map((c) => (
          <Row
            key={`${c.id}-licence`}
            title={`${c.licence} licence`}
            subtitle={c.licenceUrl}
            onPress={() => void openBrowserAsync(c.licenceUrl)}
          />
        ))}
      </Rows>
      <AppText variant="caption" tone="muted" style={styles.inset}>
        Ferrari and GTC4Lusso are trademarks of Ferrari S.p.A. RevCheck is not affiliated with or endorsed by Ferrari.
      </AppText>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inset: { paddingHorizontal: H },
  pressed: { opacity: 0.75 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  monogram: {
    width: 44,
    height: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: { color: palette.white, fontSize: 16, fontWeight: '300', letterSpacing: 1 },
  edit: { marginTop: spacing.md },
  fadeTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 70 },
  fadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 110 },
  vehicleText: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.lg, paddingHorizontal: H, marginTop: -spacing.xl },
  model: { color: palette.white, fontSize: 26, lineHeight: 30, fontWeight: '800', letterSpacing: 1.5 },
});
