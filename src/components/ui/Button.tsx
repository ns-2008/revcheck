import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { palette, radius, spacing } from '@/theme/tokens';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** primary = solid white, outline = hairline white frame (luxury-site CTA), ghost = text, danger = red outline. */
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

const textColor = {
  primary: palette.textOnLight,
  outline: palette.text,
  ghost: palette.steel,
  danger: palette.red,
} as const;

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading,
  disabled,
  fullWidth,
  accessibilityHint,
  style,
}: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        styles[variant],
        fullWidth && styles.full,
        inactive && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={textColor[variant]} />
      ) : (
        <View style={styles.row}>
          {icon}
          <AppText variant="button" color={textColor[variant]}>
            {label.toUpperCase()}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  md: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 46 },
  lg: { paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, minHeight: 54 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  primary: { backgroundColor: palette.white },
  outline: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  ghost: {},
  danger: { borderWidth: 1, borderColor: palette.red },
  full: { alignSelf: 'stretch' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
