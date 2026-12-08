import { router } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { ScrollView, StyleSheet, View } from 'react-native';

import { H, Row, Rows, SectionLabel } from '@/components/editorial';
import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { AppText } from '@/components/ui';
import { MEDIA_CREDITS } from '@/data/credits';
import { palette, spacing } from '@/theme/tokens';

/** Full attribution for every photograph in the app: title, author, licence, changes and links. */
export default function Credits() {
  const licences = [...new Map(MEDIA_CREDITS.map((c) => [c.licenceUrl, c.licence])).entries()];

  return (
    <View style={styles.page}>
      <SubScreenHeader title="Image credits & licences" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <SectionLabel>{`Photographs · ${MEDIA_CREDITS.length}`}</SectionLabel>
        <Rows>
          {MEDIA_CREDITS.map((c, i) => (
            <Row
              key={c.id}
              first={i === 0}
              title={c.title}
              subtitle={`By ${c.author} · ${c.licence}\n${c.changes}`}
              onPress={() => void openBrowserAsync(c.sourceUrl)}
              accessibilityHint="Opens the photo's source page"
            />
          ))}
        </Rows>

        <SectionLabel>Licences</SectionLabel>
        <Rows>
          {licences.map(([url, name], i) => (
            <Row
              key={url}
              first={i === 0}
              title={`${name} licence`}
              subtitle={url}
              onPress={() => void openBrowserAsync(url)}
              accessibilityHint="Opens the licence text"
            />
          ))}
        </Rows>
        <AppText variant="caption" tone="muted" style={styles.inset}>
          Tap a photo to open its source page. Changes made for RevCheck are listed under each photo.
        </AppText>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  content: { paddingBottom: spacing.xxxl, gap: spacing.lg },
  inset: { paddingHorizontal: H },
});
