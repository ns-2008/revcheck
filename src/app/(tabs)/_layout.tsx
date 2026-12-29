import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { Platform, StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import { TopNav } from '@/components/revcheck/TopNav';
import { useWide } from '@/hooks/useWide';
import { palette } from '@/theme/tokens';

const tabs: { name: string; title: string; ios: SFSymbol; android: AndroidSymbol }[] = [
  { name: 'index', title: 'Home', ios: 'house', android: 'home' },
  { name: 'diagnose', title: 'Diagnose', ios: 'stethoscope', android: 'troubleshoot' },
  { name: 'mechanics', title: 'Mechanics', ios: 'wrench.and.screwdriver', android: 'build' },
  { name: 'activity', title: 'Activity', ios: 'clock.arrow.circlepath', android: 'history' },
  { name: 'profile', title: 'Profile', ios: 'person.crop.circle', android: 'account_circle' },
];

export default function TabsLayout() {
  const still = useReducedMotion();
  const wide = useWide();
  const insets = useSafeAreaInsets();
  return (
    <>
      <StatusBar style="light" />
      <Tabs
        tabBar={wide ? (props) => <TopNav {...props} /> : undefined}
        screenOptions={{
          headerShown: false,
          tabBarPosition: wide ? 'top' : 'bottom',
          animation: still ? 'none' : 'shift',
          tabBarActiveTintColor: palette.white,
          tabBarInactiveTintColor: palette.textMuted,
          tabBarStyle: {
            backgroundColor: palette.black,
            borderTopColor: palette.border,
            borderTopWidth: StyleSheet.hairlineWidth,
            // The default height fits iOS text; Android and browsers cut the labels off.
            ...(Platform.OS === 'ios' ? null : { height: 60 + insets.bottom, paddingTop: 4 }),
          },
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600', letterSpacing: 0.6, lineHeight: 14 },
          sceneStyle: { backgroundColor: palette.bg },
        }}>
        {tabs.map((t) => (
          <Tabs.Screen
            key={t.name}
            name={t.name}
            options={{
              title: t.title,
              tabBarIcon: ({ color }) => <RevIcon ios={t.ios} android={t.android} color={String(color)} size={22} />,
            }}
          />
        ))}
      </Tabs>
    </>
  );
}
