import type { ComponentProps } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { palette, radius, spacing } from '@/theme/tokens';

export function Field({ label, error, ...input }: ComponentProps<typeof TextInput> & { label: string; error?: string }) {
  return (
    <View style={styles.field}>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
      <TextInput
        {...input}
        accessibilityLabel={label}
        placeholderTextColor={palette.textMuted}
        style={[styles.input, error && styles.inputError]}
      />
      {error && (
        <AppText variant="caption" color={palette.red}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: {
    color: palette.text,
    fontSize: 15,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
  },
  inputError: { borderColor: palette.red },
});
