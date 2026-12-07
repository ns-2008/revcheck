import Constants from 'expo-constants';
import { router } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, ListGroup, ListRow, Screen } from '@/components/ui';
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
    <Screen>
      <View style={styles.identity}>
        <View style={styles.avatar}>
          <AppText variant="h2">{initials(profile.name)}</AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="h2">{profile.name || 'Your profile'}</AppText>
          <AppText variant="caption" tone="secondary">
            {hasProfile ? [profile.email, profile.phone].filter(Boolean).join(' · ') : 'Add your details for bookings and receipts'}
          </AppText>
        </View>
      </View>
      <Button label={hasProfile ? 'Edit profile' : 'Add details'} variant="outline" onPress={() => router.push('/profile-edit')} fullWidth />

      <View style={styles.section}>
        <AppText variant="overline" tone="secondary">
          PERSONAL
        </AppText>
        <ListGroup>
          <ListRow title="Name" subtitle={profile.name || 'Not set'} onPress={() => router.push('/profile-edit')} />
          <ListRow title="Phone" subtitle={profile.phone || 'Not set'} onPress={() => router.push('/profile-edit')} />
          <ListRow title="Email" subtitle={profile.email || 'Not set'} onPress={() => router.push('/profile-edit')} />
          <ListRow title="City" subtitle={profile.city || 'Not set'} onPress={() => router.push('/profile-edit')} />
        </ListGroup>
        <AppText variant="caption" tone="muted">
          Stored on this device only. Accounts and sign-in arrive with the RevCheck service.
        </AppText>
      </View>

      <View style={styles.section}>
        <AppText variant="overline" tone="secondary">
          VEHICLE
        </AppText>
        <ListGroup>
          <ListRow
            title={`${vehicleModel.make} ${vehicleModel.model}`}
            subtitle={[vehicle.year, vehicle.registration].filter(Boolean).join(' · ') || 'Add year and registration'}
            onPress={() => router.push('/vehicle')}
          />
        </ListGroup>
      </View>

      <View style={styles.section}>
        <AppText variant="overline" tone="secondary">
          DATA
        </AppText>
        <ListGroup>
          <ListRow
            title={confirmClear ? 'Tap again to delete all history' : 'Clear activity history'}
            subtitle={`${activityLog.length} saved item${activityLog.length === 1 ? '' : 's'} · cannot be undone`}
            onPress={() => {
              if (!confirmClear) return setConfirmClear(true);
              clearHistory();
              setConfirmClear(false);
            }}
          />
        </ListGroup>
      </View>

      <View style={styles.section}>
        <AppText variant="overline" tone="secondary">
          ABOUT
        </AppText>
        <ListGroup>
          <ListRow title="RevCheck" subtitle={`Version ${version}`} />
          {MEDIA_CREDITS.map((c) => (
            <ListRow
              key={c.id}
              title={`Photo: ${c.title}`}
              subtitle={`${c.author} · ${c.licence} · ${c.changes}`}
              onPress={() => void openBrowserAsync(c.sourceUrl)}
              accessibilityHint="Opens the photo's source page"
            />
          ))}
          {MEDIA_CREDITS.map((c) => (
            <ListRow
              key={`${c.id}-licence`}
              title={`${c.licence} licence`}
              subtitle={c.licenceUrl}
              onPress={() => void openBrowserAsync(c.licenceUrl)}
            />
          ))}
        </ListGroup>
        <AppText variant="caption" tone="muted">
          Ferrari and GTC4Lusso are trademarks of Ferrari S.p.A. RevCheck is not affiliated with or endorsed by Ferrari.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.surfaceHigh,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  section: { gap: spacing.sm },
});
