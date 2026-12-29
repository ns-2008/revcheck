import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { readable } from '@/components/editorial';
import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { AppText, Button, Field } from '@/components/ui';
import { useProfile, type UserProfile } from '@/context/ProfileContext';
import { goBack } from '@/lib/goBack';
import { palette, spacing } from '@/theme/tokens';

function validate(p: UserProfile): Partial<Record<keyof UserProfile, string>> {
  const e: Partial<Record<keyof UserProfile, string>> = {};
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) e.email = 'Enter a valid email address';
  if (p.phone && !/^\+?[\d\s-]{7,15}$/.test(p.phone)) e.phone = 'Enter a valid phone number';
  if (p.name.length > 60) e.name = 'Keep the name under 60 characters';
  return e;
}

export default function ProfileEdit() {
  const insets = useSafeAreaInsets();
  const { profile, saveProfile } = useProfile();
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errors = validate(draft);
  const valid = Object.keys(errors).length === 0;
  const set = (k: keyof UserProfile) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveProfile({
        name: draft.name.trim(),
        phone: draft.phone.trim(),
        email: draft.email.trim().toLowerCase(),
        city: draft.city.trim(),
      });
      goBack();
    } catch {
      setError("Couldn't save your details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.page}>
      <SubScreenHeader title="Edit profile" />
      <ScrollView contentContainerStyle={[readable, styles.content, { paddingBottom: insets.bottom + spacing.xxl }]} keyboardShouldPersistTaps="handled">
        <Field label="Full name" value={draft.name} onChangeText={set('name')} autoComplete="name" textContentType="name" error={errors.name} />
        <Field label="Phone" value={draft.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" error={errors.phone} />
        <Field label="Email" value={draft.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" error={errors.email} />
        <Field label="City" value={draft.city} onChangeText={set('city')} autoComplete="postal-address-locality" />
        <AppText variant="caption" tone="muted">
          Saved on this device only. Nothing is sent anywhere.
        </AppText>
        {error && (
          <AppText variant="caption" color={palette.red}>
            {error}
          </AppText>
        )}
        <Button label="Save" size="lg" fullWidth onPress={() => void save()} loading={saving} disabled={!valid} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
});
