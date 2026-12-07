import { Text, type TextProps } from 'react-native';

import { palette, type as typeScale } from '@/theme/tokens';

type Variant = keyof typeof typeScale;
type Tone = 'primary' | 'secondary' | 'muted' | 'accent' | 'onLight';

const toneColor: Record<Tone, string> = {
  primary: palette.text,
  secondary: palette.textSecondary,
  muted: palette.textMuted,
  accent: palette.steel,
  onLight: palette.textOnLight,
};

export interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

export function AppText({ variant = 'body', tone = 'primary', color, align, style, ...rest }: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[typeScale[variant], { color: color ?? toneColor[tone] }, align && { textAlign: align }, style]}
    />
  );
}
