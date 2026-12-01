import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import { RevCheckColors } from '@/data/revcheck';

interface SubScreenHeaderProps {
  title: string;
  subtitle?: string;
  rightBadge?: string;
  onBack?: () => void;
}

export function SubScreenHeader({
  title,
  subtitle,
  rightBadge,
  onBack,
}: SubScreenHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={handleBack}
        style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
        <RevIcon
          ios="chevron.left"
          android="arrow_back"
          size={16}
          color={RevCheckColors.violet}
          fallbackGlyph="<"
        />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <View style={styles.center}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightBadge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{rightBadge}</Text>
        </View>
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: RevCheckColors.bg,
    borderBottomWidth: 1,
    borderBottomColor: RevCheckColors.border,
    gap: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
  },
  backText: {
    color: RevCheckColors.violet,
    fontSize: 13,
    fontWeight: '800',
  },
  center: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    color: RevCheckColors.textPrimary,
    fontSize: 16,
    fontWeight: '900',
  },
  subtitle: {
    color: RevCheckColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  badge: {
    backgroundColor: RevCheckColors.lavender,
    borderWidth: 1,
    borderColor: RevCheckColors.lavenderBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '800',
  },
  spacer: {
    width: 68,
  },
  pressed: {
    opacity: 0.78,
  },
});
