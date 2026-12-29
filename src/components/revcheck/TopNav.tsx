import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { CONTENT, TOP_NAV } from '@/hooks/useWide';
import { palette, spacing } from '@/theme/tokens';

/** The tab bar on wide screens: a website-style menu across the top. */
export function TopNav({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top, height: TOP_NAV + insets.top }]}>
      <View style={styles.inner}>
        <AppText style={styles.wordmark}>REVCHECK</AppText>
        <View style={styles.links} accessibilityRole="tablist">
          {state.routes.map((route, i) => {
            const on = state.index === i;
            const title = descriptors[route.key]?.options.title ?? route.name;
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={title}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!on && !event.defaultPrevented) navigateToTab(route.key);
                }}
                style={[styles.link, on && styles.linkOn]}>
                {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
                  <AppText style={[styles.linkText, (on || hovered) && styles.linkTextOn]}>{title.toUpperCase()}</AppText>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: palette.black, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordmark: { color: palette.white, fontSize: 14, lineHeight: 18, fontWeight: '700', letterSpacing: 7 },
  links: { flexDirection: 'row', gap: spacing.xl, alignSelf: 'stretch' },
  link: { justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  linkOn: { borderBottomColor: palette.white },
  linkText: { color: palette.textSecondary, fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1.6 },
  linkTextOn: { color: palette.white },
});
