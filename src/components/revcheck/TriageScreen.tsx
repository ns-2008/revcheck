import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInRight, ReduceMotion, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BigTitle, H, Press } from '@/components/editorial';
import { RevIcon } from '@/components/revcheck/Icon';
import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { TriageArt } from '@/components/revcheck/TriageArt';
import { AppText } from '@/components/ui';
import { CONTENT, useWide } from '@/hooks/useWide';
import { useRevCheck } from '@/context/RevCheckContext';
import { nextQuestion, QUESTIONS, triageResult, type Answers } from '@/lib/triage';
import { palette, spacing } from '@/theme/tokens';

/** Won't start: one question per screen. Tapping an answer moves on by itself. */
export function TriageScreen() {
  const insets = useSafeAreaInsets();
  // The answers matter more than the picture, so short screens leave it out.
  const wide = useWide();
  const { height } = useWindowDimensions();
  const roomForArt = height >= (wide ? 420 : 700);
  const { recordDiagnostic } = useRevCheck();
  const [answers, setAnswers] = useState<Answers>({});
  // Stays on the last question while the result opens.
  const [index, setIndex] = useState(0);
  const question = QUESTIONS[index]!;

  const answer = (optionId: string) => {
    const next = { ...answers, [question.id]: optionId };
    setAnswers(next);
    const following = nextQuestion(next);
    if (following) return setIndex(QUESTIONS.indexOf(following));
    recordDiagnostic(triageResult(next));
    router.replace('/result');
  };

  const back = () => {
    if (index === 0) return router.canGoBack() ? router.back() : router.replace('/diagnose');
    // Forget this answer and the one being returned to.
    const kept = { ...answers };
    QUESTIONS.slice(index - 1).forEach((q) => delete kept[q.id]);
    setAnswers(kept);
    setIndex(index - 1);
  };

  return (
    <View style={styles.page}>
      <SubScreenHeader title="Won't start" onBack={back} />
      <View style={styles.progress} accessibilityLabel={`Question ${index + 1} of up to ${QUESTIONS.length}`} accessible>
        {QUESTIONS.map((q, i) => (
          <Segment key={q.id} on={i <= index} />
        ))}
      </View>

      <ScrollView contentContainerStyle={[styles.content, wide && styles.contentWide, { paddingBottom: insets.bottom + spacing.xl }]} showsVerticalScrollIndicator={false}>
        {roomForArt ? (
          <Animated.View key={`art-${question.id}`} entering={FadeIn.duration(500)} style={styles.art}>
            <View style={wide && styles.artWide}>
              <TriageArt id={question.id} />
            </View>
          </Animated.View>
        ) : null}

        <View style={[styles.side, wide && styles.sideWide]}>
        <View key={`title-${question.id}`} style={styles.question}>
          <BigTitle max={wide ? 64 : 46}>{question.title}</BigTitle>
          <AppText variant="body" tone="secondary" style={styles.hint}>
            {question.hint}
          </AppText>
        </View>

        <View key={`options-${question.id}`} style={styles.options}>
          {question.options.map((o, i) => (
            <Animated.View key={o.id} entering={FadeInRight.duration(420).delay(120 + i * 80).reduceMotion(ReduceMotion.System)}>
              <Press
                accessibilityRole="button"
                accessibilityLabel={`${o.label}. ${o.detail}`}
                onPress={() => answer(o.id)}
                style={[styles.option, i > 0 && styles.rule]}>
                <View style={styles.flex}>
                  <AppText style={styles.label}>{o.label}</AppText>
                  <AppText variant="body" tone="secondary">
                    {o.detail}
                  </AppText>
                </View>
                <RevIcon ios="arrow.right" android="arrow_forward" size={20} color={palette.white} />
              </Press>
            </Animated.View>
          ))}
        </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Segment({ on }: { on: boolean }) {
  const style = useAnimatedStyle(() => ({ width: withTiming(on ? '100%' : '0%', { duration: 450 }) }));
  return (
    <View style={styles.segment}>
      <Animated.View style={[styles.fill, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  flex: { flex: 1, gap: 2 },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: H, paddingTop: spacing.md },
  segment: { flex: 1, height: 3, backgroundColor: palette.surfaceHigh },
  fill: { height: 3, backgroundColor: palette.white },
  content: { flexGrow: 1, justifyContent: 'space-between', paddingTop: spacing.lg, gap: spacing.lg },
  contentWide: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: CONTENT, alignSelf: 'center' },
  side: { gap: spacing.lg },
  sideWide: { flex: 1.2 },
  artWide: { transform: [{ scale: 1.5 }] },
  art: { flex: 1, justifyContent: 'center' },
  question: { paddingHorizontal: H, gap: spacing.sm },
  hint: { fontSize: 16, lineHeight: 23 },
  options: { paddingHorizontal: H },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: 17 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.borderStrong },
  label: { color: palette.white, fontSize: 21, lineHeight: 27, fontWeight: '800' },
});
