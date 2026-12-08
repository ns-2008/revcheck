import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import { AppText } from '@/components/ui';
import { palette, spacing } from '@/theme/tokens';

interface SubScreenHeaderProps {
  title: string;
  subtitle?: string;
  rightBadge?: string;
  onBack?: () => void;
}

/** Header for pushed screens: back chevron, centred uppercase title, hairline rule. */
export function SubScreenHeader({ title, subtitle, rightBadge, onBack }: SubScreenHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={handleBack}
        hitSlop={10}
        style={({ pressed }) => [styles.side, pressed && styles.pressed]}>
        <RevIcon ios="chevron.left" android="arrow_back" size={18} color={palette.white} fallbackGlyph="<" />
      </Pressable>

      <View style={styles.center}>
        <AppText variant="overline" color={palette.white} numberOfLines={1} accessibilityRole="header">
          {title.toUpperCase()}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      <View style={[styles.side, styles.right]}>
        {rightBadge ? (
          <AppText variant="overline" tone="secondary">
            {rightBadge.toUpperCase()}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: palette.black,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  side: { width: 64, height: 36, justifyContent: 'center' },
  right: { alignItems: 'flex-end' },
  center: { flex: 1, alignItems: 'center', gap: 2 },
  pressed: { opacity: 0.6 },
});
