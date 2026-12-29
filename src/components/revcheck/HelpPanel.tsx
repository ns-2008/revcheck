import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { H } from '@/components/editorial';
import { RevIcon } from '@/components/revcheck/Icon';
import { AppText, Button, SourceBadge } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import type { Mechanic } from '@/data/revcheck';
import { SEARCH_STEPS } from '@/lib/helpRequest';
import { palette, spacing } from '@/theme/tokens';

/**
 * The panel under the map. It walks through a request one stage at a time:
 * ask, search, meet the mechanic, confirm, on the way.
 */
export function HelpPanel({ picked, title, label }: { picked: Mechanic | null; title: string; label: string }) {
  const c = useRevCheck();
  const { help } = c;
  const mechanic = c.selectedMechanic;

  if (help.phase === 'searching') {
    const who = help.only ? c.mechanics.find((m) => m.id === help.only)?.name : null;
    return (
      <Animated.View key="searching" entering={FadeIn.duration(300)} style={styles.panel}>
        <Radar />
        <View style={styles.steps} accessibilityLiveRegion="polite">
          {SEARCH_STEPS.map((s, i) => (
            <View key={s.text} style={[styles.step, i > help.step && styles.waiting]}>
              <View style={[styles.tick, i < help.step && styles.ticked]}>
                {i < help.step ? <RevIcon ios="checkmark" android="check" size={11} color={palette.black} fallbackGlyph="✓" /> : null}
              </View>
              <AppText variant={i === help.step ? 'bodyStrong' : 'body'} tone={i === help.step ? undefined : 'secondary'}>
                {who && i > 0 ? (i === 1 ? `Checking if ${who} is free` : `Waiting for ${who} to reply`) : s.text}
              </AppText>
            </View>
          ))}
        </View>
        <Demo text="Simulated search. No one is being contacted." />
        <Button label="Cancel" variant="outline" onPress={c.cancelHelp} fullWidth />
      </Animated.View>
    );
  }

  if (help.phase === 'found') {
    return (
      <Animated.View key="found" entering={FadeInDown.duration(400)} style={styles.panel}>
        <AppText variant="overline" tone="secondary" accessibilityLiveRegion="polite">
          FOUND SOMEONE
        </AppText>
        <Person mechanic={mechanic} value={String(mechanic.etaMinutes)} unit="min away" />
        <Demo text="Sample mechanic. Nothing is booked until you confirm." />
        <Button label={`Confirm ${mechanic.name}`} onPress={c.confirmHelp} fullWidth />
        <Button label="Find someone else" variant="outline" onPress={c.lookAgain} fullWidth />
        <Button label="Cancel" variant="ghost" onPress={c.cancelHelp} fullWidth />
      </Animated.View>
    );
  }

  if (help.phase === 'none') {
    return (
      <Animated.View key="none" entering={FadeInDown.duration(400)} style={styles.panel}>
        <AppText style={styles.title}>No one else is free</AppText>
        <AppText variant="body" tone="secondary">
          You have seen every sample mechanic.
        </AppText>
        <Button label="Search again" onPress={c.lookAgain} fullWidth />
        <Button label="Cancel" variant="outline" onPress={c.cancelHelp} fullWidth />
      </Animated.View>
    );
  }

  if (help.phase === 'booked') {
    const s = c.etaSecondsRemaining;
    const here = s === 0;
    return (
      <Animated.View key="booked" entering={FadeInDown.duration(400)} style={styles.panel}>
        <AppText variant="overline" tone="secondary">
          {here ? 'ARRIVED' : 'ON THE WAY'}
        </AppText>
        <Person
          mechanic={mechanic}
          value={here ? 'Here' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`}
          unit={here ? '' : 'sample time'}
        />
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(c.dispatchProgress * 100)}%` }]} />
        </View>
        <Demo text="Simulated. No mechanic is really coming." />
        <Button label={here ? 'Finish' : 'Cancel request'} variant="outline" onPress={here ? c.finishHelp : c.cancelHelp} fullWidth />
      </Animated.View>
    );
  }

  return (
    <Animated.View key="idle" entering={FadeIn.duration(300)} style={styles.panel}>
      <AppText style={styles.title}>{picked ? picked.name : title}</AppText>
      <AppText variant="body" tone="secondary">
        {picked ? `${picked.specialty} · ★ ${picked.rating} · ${picked.etaMinutes} min` : 'We look for whoever is nearest. Or tap someone on the map.'}
      </AppText>
      <Demo text="Sample mechanics. No real request is sent." />
      <Button
        label={picked ? `Request ${picked.name}` : 'Request a mechanic'}
        size="lg"
        onPress={() => c.requestHelp({ mechanicId: picked?.id, label })}
        fullWidth
      />
    </Animated.View>
  );
}

function Person({ mechanic, value, unit }: { mechanic: Mechanic; value: string; unit: string }) {
  return (
    <View style={styles.person}>
      <View style={styles.flex}>
        <AppText style={styles.title}>{mechanic.name}</AppText>
        <AppText variant="body" tone="secondary">
          {mechanic.specialty} · ★ {mechanic.rating}
        </AppText>
      </View>
      <View style={styles.eta}>
        <AppText style={styles.etaValue}>{value}</AppText>
        {unit ? (
          <AppText variant="caption" tone="muted">
            {unit}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

function Demo({ text }: { text: string }) {
  return (
    <View style={styles.demo}>
      <SourceBadge source="demo" />
      <AppText variant="caption" tone="muted" style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

/** Rings that spread out while searching. */
function Radar() {
  return (
    <View style={styles.radar} aria-hidden importantForAccessibility="no-hide-descendants">
      {[0, 1, 2].map((i) => (
        <Ring key={i} delay={i * 800} />
      ))}
      <View style={styles.core}>
        <RevIcon ios="wrench.and.screwdriver.fill" android="build" size={20} color={palette.black} />
      </View>
    </View>
  );
}

function Ring({ delay }: { delay: number }) {
  const still = useReducedMotion();
  const t = useSharedValue(still ? 0.3 + delay / 4000 : 0);
  useEffect(() => {
    if (still) return;
    t.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }), -1)));
  }, [delay, still, t]);
  const style = useAnimatedStyle(() => ({ opacity: t.value === 0 ? 0 : (1 - t.value) * 0.8, transform: [{ scale: 0.3 + t.value * 0.7 }] }));
  return <Animated.View style={[styles.ring, style]} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  panel: { paddingHorizontal: H, paddingTop: spacing.xl, gap: spacing.md },
  title: { color: palette.white, fontSize: 28, lineHeight: 33, fontWeight: '900', letterSpacing: -0.3 },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  eta: { alignItems: 'flex-end' },
  etaValue: { color: palette.white, fontSize: 38, lineHeight: 42, fontWeight: '900', letterSpacing: -1 },
  demo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  track: { height: 3, backgroundColor: palette.surfaceHigh },
  fill: { height: 3, backgroundColor: palette.white },
  radar: { height: 150, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ring: { position: 'absolute', width: 190, height: 190, borderRadius: 95, borderWidth: 1.5, borderColor: palette.white },
  core: { width: 48, height: 48, borderRadius: 24, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  steps: { gap: spacing.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  waiting: { opacity: 0.35 },
  tick: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticked: { backgroundColor: palette.white },
});
