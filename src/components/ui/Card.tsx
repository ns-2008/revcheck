import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { palette, radius, spacing } from '@/theme/tokens';

export interface CardProps {
  children: ReactNode;
  /** 'surface' = charcoal, 'navy' = diagnostic panel, 'light' = white data sheet. All flat. */
  variant?: 'surface' | 'navy' | 'light';
  onPress?: () => void;
  accessibilityLabel?: string;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, variant = 'surface', onPress, accessibilityLabel, padded = true, style }: CardProps) {
  const content = <View style={[styles.base, styles[variant], padded && styles.padded, style]}>{children}</View>;
  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  padded: { padding: spacing.lg },
  surface: { backgroundColor: palette.surface, borderColor: palette.border },
  navy: { backgroundColor: palette.navySurface, borderColor: palette.border },
  light: { backgroundColor: palette.white, borderColor: palette.white },
  pressed: { opacity: 0.8 },
});
