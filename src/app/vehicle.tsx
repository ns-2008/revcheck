import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { readable } from '@/components/editorial';
import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { AppText, Button, Field } from '@/components/ui';
import { useProfile } from '@/context/ProfileContext';
import type { VehicleType } from '@/data/revcheck';
import { VEHICLE_CATALOGUE } from '@/data/vehicles';
import { goBack } from '@/lib/goBack';
import { palette, radius, spacing } from '@/theme/tokens';

/** Make & model selector, plus optional year and registration. */
export default function VehicleScreen() {
  const insets = useSafeAreaInsets();
  const { vehicle, vehicleModel, saveVehicle } = useProfile();
  const [kind, setKind] = useState<VehicleType>(vehicleModel.kind);
  const [modelId, setModelId] = useState(vehicle.modelId);
  const [year, setYear] = useState(vehicle.year);
  const [registration, setRegistration] = useState(vehicle.registration);
  const [saving, setSaving] = useState(false);

  const yearValid = year === '' || (/^\d{4}$/.test(year) && +year >= 1950 && +year <= new Date().getFullYear() + 1);
  const models = VEHICLE_CATALOGUE.filter((v) => v.kind === kind);
  const makes = [...new Set(models.map((m) => m.make))];

  const save = async () => {
    setSaving(true);
    try {
      await saveVehicle({ modelId, year, registration: registration.trim().toUpperCase() });
      goBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.page}>
      <SubScreenHeader title="Your vehicle" />
      <ScrollView contentContainerStyle={[readable, styles.content, { paddingBottom: insets.bottom + 120 }]}>
        <View style={styles.segment} accessibilityRole="radiogroup">
          {(['car', 'bike'] as const).map((k) => (
            <Pressable
              key={k}
              accessibilityRole="radio"
              accessibilityState={{ selected: kind === k }}
              onPress={() => setKind(k)}
              style={[styles.segItem, kind === k && styles.segActive]}>
              <AppText variant="button" color={kind === k ? palette.textOnLight : palette.textSecondary}>
                {k === 'car' ? 'CARS' : 'BIKES'}
              </AppText>
            </Pressable>
          ))}
        </View>

        {makes.map((make) => (
          <View key={make} style={styles.group}>
            <AppText variant="overline" tone="muted">
              {make.toUpperCase()}
            </AppText>
            {models
              .filter((m) => m.make === make)
              .map((m) => {
                const selected = m.id === modelId;
                return (
                  <Pressable
                    key={m.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setModelId(m.id)}
                    style={[styles.option, selected && styles.optionSelected]}>
                    <AppText variant="bodyStrong">{m.model}</AppText>
                    {selected && <AppText variant="caption">Selected</AppText>}
                  </Pressable>
                );
              })}
          </View>
        ))}

        <View style={styles.group}>
          <AppText variant="overline" tone="muted">
            DETAILS (OPTIONAL)
          </AppText>
          <Field label="Year" value={year} onChangeText={setYear} placeholder="e.g. 2021" keyboardType="number-pad" maxLength={4} error={yearValid ? undefined : 'Enter a valid 4-digit year'} />
          <Field label="Registration" value={registration} onChangeText={setRegistration} placeholder="e.g. KA 03 MX 4821" autoCapitalize="characters" maxLength={16} />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={readable}>
          <Button label="Save vehicle" onPress={() => void save()} loading={saving} disabled={!yearValid} fullWidth size="lg" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.bg },
  content: { padding: spacing.lg, gap: spacing.xl },
  segment: { flexDirection: 'row', borderWidth: StyleSheet.hairlineWidth, borderColor: palette.borderStrong, borderRadius: radius.sm },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.md },
  segActive: { backgroundColor: palette.white },
  group: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  optionSelected: { borderColor: palette.accent },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: palette.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },
});
