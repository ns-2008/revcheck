import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { motion, palette, radius, spacing } from '@/theme/tokens';

/** Full-screen flat dark background with a safe-area aware scroll view. */
export function Screen({
  children,
  scroll = true,
  contentStyle,
}: {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.xxl };
  return (
    <View style={styles.screen}>
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.content, padding, contentStyle]} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, padding, contentStyle]}>{children}</View>
      )}
    </View>
  );
}

/**
 * Fades + lifts children in when mounted. Inside a ScrollView, items are
 * mounted as the list renders, giving a staggered reveal via `index`.
 */
export function Reveal({ children, index = 0, style }: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View
      style={style}
      entering={FadeInDown.duration(motion.base).delay(Math.min(index, 5) * motion.stagger)}>
      {children}
    </Animated.View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.section}>
      <AppText variant="h2">{title}</AppText>
      {actionLabel && onAction && (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <AppText variant="caption" tone="accent">
            {actionLabel}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

/** Dashboard tile: icon, label and value (reference: Engine / Battery / Error log grid). */
export function StatTile({
  icon,
  label,
  value,
  valueColor,
  onPress,
}: {
  icon?: ReactNode;
  label: string;
  value: string;
  valueColor?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      {icon}
      <View style={styles.tileText}>
        <AppText variant="caption" tone="secondary">
          {label}
        </AppText>
        <AppText variant="h2" color={valueColor}>
          {value}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  flex: { flex: 1, paddingHorizontal: spacing.xl },
  content: { paddingHorizontal: spacing.xl, gap: spacing.xl },
  section: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  tile: {
    flex: 1,
    minHeight: 112,
    padding: spacing.md + 2,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    justifyContent: 'space-between',
  },
  tileText: { gap: spacing.xs },
  pressed: { opacity: 0.8 },
});
