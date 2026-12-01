import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { StyleSheet, Text } from 'react-native';

import { RevCheckColors } from '@/data/revcheck';

interface RevIconProps {
  ios: SFSymbol;
  android: AndroidSymbol;
  size?: number;
  color?: string;
  fallbackGlyph?: string;
}

export function RevIcon({
  ios,
  android,
  size = 18,
  color = RevCheckColors.textPrimary,
  fallbackGlyph = '•',
}: RevIconProps) {
  return (
    <SymbolView
      name={{ ios, android, web: android }}
      size={size}
      tintColor={color}
      weight="semibold"
      fallback={<Text style={[styles.fallback, { fontSize: size * 0.85, color }]}>{fallbackGlyph}</Text>}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    fontWeight: '700',
    textAlign: 'center',
  },
});
