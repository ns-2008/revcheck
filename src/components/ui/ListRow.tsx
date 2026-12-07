import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { palette, radius, spacing } from '@/theme/tokens';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  accessibilityHint?: string;
}

/** A single row: icon, title/subtitle, optional trailing element and chevron. */
export function ListRow({ title, subtitle, leading, trailing, onPress, accessibilityHint }: ListRowProps) {
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {leading && <View style={styles.leading}>{leading}</View>}
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
      {onPress && (
        <AppText variant="h3" tone="muted" style={styles.chevron}>
          ›
        </AppText>
      )}
    </Pressable>
  );
}

/** Groups rows into one block with hairline separators. */
export function ListGroup({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

const styles = StyleSheet.create({
  group: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.lg,
    minHeight: 60,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  leading: { width: 28, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  chevron: { marginLeft: spacing.xs },
  pressed: { backgroundColor: palette.surfaceHigh },
});
