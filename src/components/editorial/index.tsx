import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { Children, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import { AppText } from '@/components/ui';
import { CONTENT, useWide } from '@/hooks/useWide';
import { palette, spacing } from '@/theme/tokens';

import { BigTitle, Parallax, Press, ScrollPage } from './motion';

export { Band, BigTitle, Press, Rise } from './motion';

/**
 * Editorial building blocks shared by the tab screens: black page, large
 * uppercase titles, hairline rules instead of boxed cards, white type with
 * grey hierarchy. Red is reserved for genuine warnings.
 */

export const H = spacing.xl; // horizontal page margin

export function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollPage style={styles.page} contentStyle={styles.content}>
      {children}
    </ScrollPage>
  );
}

/** On wide screens, puts its children side by side. On phones they simply follow each other. */
export function Columns({ children }: { children: ReactNode }) {
  const wide = useWide();
  if (!wide) return children;
  return (
    <View style={styles.columns}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={styles.column}>
          {child}
        </View>
      ))}
    </View>
  );
}

/** For the content of simple pages: one comfortable column in the middle of a wide screen. */
export const readable: ViewStyle = { width: '100%', maxWidth: 680, alignSelf: 'center' };

/** Screen title. With a photo or other hero it becomes a full-bleed header that drifts and fades as you scroll. */
export function PageHeader({
  overline,
  title,
  photo,
  hero,
  photoHeight = 280,
  children,
}: {
  overline?: string;
  title: string;
  photo?: ImageSource;
  /** Any full-width picture, used instead of `photo`. It must fill `photoHeight`. */
  hero?: ReactNode;
  photoHeight?: number;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const text = (
    <View style={[styles.headerText, wide && styles.headerWide]}>
      {overline ? (
        <AppText variant="overline" tone="secondary">
          {overline}
        </AppText>
      ) : null}
      <BigTitle>{title}</BigTitle>
      <View style={[styles.headerRest, wide && styles.headerRestWide]}>{children}</View>
    </View>
  );
  // Wide screens have the name in the menu.
  const wordmark = wide ? null : (
    <AppText variant="overline" color={palette.white} style={[styles.wordmark, { top: insets.top + spacing.md }]}>
      REVCHECK
    </AppText>
  );
  if (!photo && !hero) {
    return (
      <View style={{ paddingTop: wide ? spacing.xxxl : insets.top + 60 }}>
        {wordmark}
        {text}
      </View>
    );
  }
  const height = photoHeight + insets.top;
  return (
    <View>
      <Parallax height={height}>
        {hero ?? (
          <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={400} accessibilityIgnoresInvertColors />
        )}
        <LinearGradient colors={['rgba(0,0,0,0.75)', 'rgba(0,0,0,0)']} style={styles.fadeTop} pointerEvents="none" />
        <LinearGradient colors={['rgba(0,0,0,0)', palette.black]} style={styles.fadeBottom} pointerEvents="none" />
        {wide ? (
          <LinearGradient
            colors={['rgba(0,0,0,0.85)', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.fadeSide}
            pointerEvents="none"
          />
        ) : null}
      </Parallax>
      {wordmark}
      <View style={wide ? { marginTop: -height * 0.62 } : styles.overlap}>{text}</View>
    </View>
  );
}

export function SectionLabel({ children, action }: { children: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.sectionRow}>
      <AppText variant="overline" tone="secondary">
        {children.toUpperCase()}
      </AppText>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={8}>
          <AppText variant="overline" tone="secondary">
            {action.label.toUpperCase()} ›
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

/** A block of rows separated by hairlines, with rules above and below. */
export function Rows({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.rows, style]}>{children}</View>;
}

export function Row({
  title,
  subtitle,
  meta,
  icon,
  leading,
  trailing,
  first,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  destructive,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  icon?: { ios: SFSymbol; android: AndroidSymbol };
  leading?: ReactNode;
  trailing?: ReactNode;
  first?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  destructive?: boolean;
}) {
  const body = (
    <>
      {leading ?? (icon ? <RevIcon ios={icon.ios} android={icon.android} size={20} color={palette.textSecondary} /> : null)}
      <View style={styles.flex}>
        <AppText variant="bodyStrong" color={destructive ? palette.red : undefined}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
      {meta ? (
        <AppText variant="caption" tone="secondary">
          {meta}
        </AppText>
      ) : null}
      {onPress ? <RevIcon ios="chevron.right" android="chevron_right" size={16} color={palette.textMuted} /> : null}
    </>
  );
  const style = [styles.row, !first && styles.rowBorder];
  if (!onPress) {
    return (
      <View style={style} accessible accessibilityLabel={accessibilityLabel}>
        {body}
      </View>
    );
  }
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={style}>
      {body}
    </Press>
  );
}

/** Underlined text tabs; scrolls horizontally when there are many. */
export function FilterBar<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} style={styles.filterBar}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.filter, on && styles.filterOn]}>
            <AppText variant="overline" color={on ? palette.white : palette.textMuted}>
              {o.label.toUpperCase()}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Row of large light numerals with hairline dividers. */
export function Stats({ items }: { items: { value: string | number; label: string; color?: string }[] }) {
  return (
    <View style={styles.stats}>
      {items.map((s, i) => (
        <View key={s.label} style={[styles.stat, i > 0 && styles.statDivider]}>
          <AppText style={[styles.statValue, { color: s.color ?? palette.white }]}>{s.value}</AppText>
          <AppText variant="overline" tone="muted">
            {s.label.toUpperCase()}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export const editorial = StyleSheet.create({
  inset: { paddingHorizontal: H },
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  content: { paddingBottom: spacing.xxxl, gap: spacing.lg },
  flex: { flex: 1, gap: 2 },
  inset: { paddingHorizontal: H },

  wordmark: { position: 'absolute', left: 0, right: 0, textAlign: 'center', letterSpacing: 8, fontSize: 12 },
  headerText: { paddingHorizontal: H, gap: spacing.md },
  headerWide: { width: '100%', maxWidth: CONTENT, alignSelf: 'center' },
  headerRest: { gap: spacing.md },
  headerRestWide: { maxWidth: 440 },
  columns: { flexDirection: 'row', gap: spacing.xl, width: '100%', maxWidth: CONTENT, alignSelf: 'center', alignItems: 'flex-start' },
  column: { flex: 1 },
  overlap: { marginTop: -spacing.xxxl * 1.6 },
  fadeSide: { position: 'absolute', top: 0, bottom: 0, left: 0, width: '62%' },
  fadeTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 120 },
  fadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '65%' },

  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: H,
    marginTop: spacing.md,
  },

  rows: {
    marginHorizontal: H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },

  filterBar: { flexGrow: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border, marginHorizontal: H },
  filters: { gap: spacing.xl },
  filter: { paddingVertical: spacing.md, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  filterOn: { borderBottomColor: palette.white },

  stats: {
    flexDirection: 'row',
    marginHorizontal: H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    paddingVertical: spacing.lg,
  },
  stat: { flex: 1, alignItems: 'center', gap: spacing.xs },
  statDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: palette.border },
  statValue: { fontSize: 30, lineHeight: 34, fontWeight: '300' },
});
