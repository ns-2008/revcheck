import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';

import { Columns, H, Page, PageHeader, Rise, Row, Rows } from '@/components/editorial';
import { VehicleHero } from '@/components/revcheck/VehicleHero';
import { AppText, Button } from '@/components/ui';
import { useProfile } from '@/context/ProfileContext';
import { useRevCheck } from '@/context/RevCheckContext';
import { useWide } from '@/hooks/useWide';
import { spacing } from '@/theme/tokens';

/** Profile: the car first, then the few things you can change. */
export default function Profile() {
  const { height, width } = useWindowDimensions();
  const { profile, vehicle, vehicleModel } = useProfile();
  const { clearHistory, activityLog } = useRevCheck();
  const [confirmClear, setConfirmClear] = useState(false);
  const saved = activityLog.length;
  // The photo is 4:3, so a little over that shape shows the whole car.
  const wide = useWide();
  const photoHeight = Math.round(wide ? height * 0.72 : Math.min(height * 0.42, width * 0.86));

  return (
    <Page>
      <PageHeader
        overline={vehicleModel.make}
        title={vehicleModel.model}
        hero={<VehicleHero model={vehicleModel} height={photoHeight} />}
        photoHeight={photoHeight}>
        <AppText variant="body" tone="secondary">
          {[vehicle.year, vehicle.registration].filter(Boolean).join(' · ') || 'Year and registration not added'}
        </AppText>
        <Rise delay={250} style={styles.action}>
          <Button label="Change car" size="lg" onPress={() => router.push('/vehicle')} fullWidth />
        </Rise>
      </PageHeader>

      <Columns>
      <Rise style={styles.section}>
        <Rows>
          <Row
            first
            title={profile.name || 'Your details'}
            subtitle={
              [profile.phone, profile.email, profile.city].filter(Boolean).join(' · ') || 'Add your name, phone, email and city'
            }
            icon={{ ios: 'person.crop.circle', android: 'account_circle' }}
            accessibilityHint="Edit your details"
            onPress={() => router.push('/profile-edit')}
          />
          <Row
            title={confirmClear ? 'Tap again to delete everything' : 'Clear history'}
            subtitle={`${saved} saved ${saved === 1 ? 'item' : 'items'} · cannot be undone`}
            icon={{ ios: 'trash', android: 'delete' }}
            onPress={() => {
              if (!confirmClear) return setConfirmClear(true);
              clearHistory();
              setConfirmClear(false);
            }}
          />
          <Row
            title="Image credits"
            subtitle="Photographers and licences"
            icon={{ ios: 'photo', android: 'image' }}
            onPress={() => router.push('/credits')}
          />
        </Rows>
        <AppText variant="caption" tone="muted" style={styles.note}>
          Your details stay on this device. RevCheck {Constants.expoConfig?.version ?? ''}
        </AppText>
        <AppText variant="caption" tone="muted" style={styles.note}>
          Ferrari and GTC4Lusso are trademarks of Ferrari S.p.A. RevCheck is not affiliated with or endorsed by Ferrari.
        </AppText>
      </Rise>
      </Columns>
    </Page>
  );
}

const styles = StyleSheet.create({
  action: { marginTop: spacing.sm },
  section: { gap: spacing.md, marginTop: spacing.lg },
  note: { paddingHorizontal: H },
});
