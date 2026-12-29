import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { H, Row, Rows, SectionLabel, readable } from '@/components/editorial';
import { HelpPanel } from '@/components/revcheck/HelpPanel';
import { MechanicMap } from '@/components/revcheck/MechanicMap';
import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { AppText, Button, Chips, SeverityChip, SourceBadge } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { resultSeverity, resultSeverityLabel, resultSource } from '@/data/diagnostics';
import { useWide } from '@/hooks/useWide';
import { samplesAround } from '@/lib/mapHint';
import { palette, spacing } from '@/theme/tokens';

/**
 * The service and result screens that used to live in one FeatureScreen.
 * Mechanic listings, dispatch and prices are sample data in this version,
 * and every screen says so.
 */

function Shell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page}>
      <SubScreenHeader title={title} subtitle={subtitle} />
      <ScrollView contentContainerStyle={[readable, styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}>
        {children}
      </ScrollView>
    </View>
  );
}

function Lead({ title, body, demo }: { title: string; body: string; demo?: string }) {
  return (
    <View style={[styles.inset, styles.gap]}>
      <AppText style={styles.title}>{title.toUpperCase()}</AppText>
      <AppText variant="body" tone="secondary">
        {body}
      </AppText>
      {demo ? (
        <View style={styles.demoRow}>
          <SourceBadge source="demo" />
          <AppText variant="caption" tone="muted" style={styles.flex}>
            {demo}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

// ── Result ────────────────────────────────────────────────────────────

export function ResultScreen() {
  const { diagnostic, requestHelp } = useRevCheck();
  if (!diagnostic) {
    return (
      <Shell title="Your result">
        <Lead title="No result yet" body="Record the engine, scan a warning light or answer the no-start questions to see a result here." />
        <View style={styles.inset}>
          <Button label="Go to Diagnose" variant="outline" onPress={() => router.replace('/diagnose')} />
        </View>
      </Shell>
    );
  }
  const sev = resultSeverity(diagnostic);
  const source = resultSource(diagnostic);
  return (
    <Shell title="Your result">
      <View style={[styles.inset, styles.gap]}>
        <View style={styles.badges}>
          <SeverityChip severity={sev} label={resultSeverityLabel(diagnostic)} />
          <SourceBadge source={source} />
        </View>
        <AppText style={styles.title}>{diagnostic.detectedFault}</AppText>
        <AppText variant="caption" tone="muted">
          {diagnostic.frequencySignature}
        </AppText>
      </View>
      {source === 'demo' ? (
        <AppText variant="caption" tone="muted" style={styles.inset}>
          This is a pre-written demo result. It was not produced from your vehicle.
        </AppText>
      ) : null}
      <Rows>
        <Row first title="What it means" subtitle={diagnostic.summary} />
        <Row title="What to do" subtitle={diagnostic.explanation} />
        <Row title="Urgency" subtitle={diagnostic.severity} />
        <Row title="Cost" subtitle={diagnostic.repairEstimate} />
      </Rows>
      <View style={[styles.inset, styles.gap]}>
        <Button
          label="Find a nearby mechanic"
          onPress={() => {
            requestHelp({ trade: diagnostic.recommendedSpecialty, label: 'Roadside help' });
            router.push('/map');
          }}
          fullWidth
        />
        <Button label="View report" variant="outline" onPress={() => router.replace('/diagnose')} fullWidth />
      </View>
    </Shell>
  );
}

// ── Battery ───────────────────────────────────────────────────────────

export function BatteryScreen() {
  const { requestHelp } = useRevCheck();
  return (
    <Shell title="Battery">
      <Lead
        title="Need a battery boost?"
        body="Request a mobile mechanic with a jump pack and battery tester."
        demo="Sample service: no request is sent in this version."
      />
      <SectionLabel>Before you call</SectionLabel>
      <Rows>
        <Row first title="Dim or no dashboard lights" subtitle="Usually a flat battery. A jump-start often helps." />
        <Row title="Clicking but no crank" subtitle="Battery or starter; a battery test tells which." />
        <Row title="Battery light while driving" subtitle="Charging problem. Scan the warning light, then get it checked." />
      </Rows>
      <Rows>
        <Row first title="Jump-start visit" meta="₹450" subtitle="Indicative call-out. Replacement quoted after testing." />
      </Rows>
      <View style={styles.inset}>
        <Button
          label="Request battery help"
          fullWidth
          onPress={() => {
            requestHelp({ trade: 'Electrical', label: 'Battery jump-start' });
            router.push('/map');
          }}
        />
      </View>
    </Shell>
  );
}

// ── Booking ───────────────────────────────────────────────────────────

const TIMES = ['09:00', '11:00', '14:00', '16:00', '18:00'].map((t) => ({ value: t, label: t }));

/** The next five days, starting tomorrow. */
function nextDays() {
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    const label = i === 0 ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    return { value: String(i), label };
  });
}

export function BookingScreen() {
  const { mechanics, addBookingActivity } = useRevCheck();
  const [days] = useState(nextDays);
  const [who, setWho] = useState<string | null>(null);
  const [day, setDay] = useState('0');
  const [time, setTime] = useState(TIMES[1]!.value);
  const [saved, setSaved] = useState(false);
  const mechanic = mechanics.find((m) => m.id === who);
  const when = `${days[Number(day)]!.label}, ${time}`;

  if (saved && mechanic) {
    return (
      <Shell title="Book a visit">
        <Lead title="Saved" body={`${mechanic.name}, ${when}. You can see it in Activity.`} demo="Sample booking: the mechanic is not contacted in this version." />
        <View style={styles.inset}>
          <Button label="Done" fullWidth onPress={() => (router.canGoBack() ? router.back() : router.replace('/mechanics'))} />
        </View>
      </Shell>
    );
  }
  return (
    <Shell title="Book a visit">
      <Lead title="Who, and when?" body="Pick a specialist, then a day and time." demo="Sample listings: the mechanic is not contacted in this version." />
      <Rows>
        {mechanics.map((m, i) => (
          <Row
            key={m.id}
            first={i === 0}
            title={m.name}
            subtitle={`${m.specialty} · ★ ${m.rating}`}
            meta={m.id === who ? 'Chosen' : undefined}
            onPress={() => setWho(m.id)}
            accessibilityLabel={`${m.name}, ${m.specialty}${m.id === who ? ', chosen' : ''}`}
          />
        ))}
      </Rows>
      <SectionLabel>When</SectionLabel>
      <View style={[styles.inset, styles.gap]}>
        <Chips options={days} value={day} onChange={setDay} />
        <Chips options={TIMES} value={time} onChange={setTime} />
      </View>
      <View style={styles.inset}>
        <Button
          label={mechanic ? `Book ${mechanic.name}` : 'Choose a specialist'}
          disabled={!mechanic}
          fullWidth
          onPress={() => {
            if (!mechanic) return;
            addBookingActivity(`Visit with ${mechanic.name}`, `${mechanic.specialty} · ${mechanic.area}`, when);
            setSaved(true);
          }}
        />
      </View>
    </Shell>
  );
}

// ── Prices ────────────────────────────────────────────────────────────

const PRICES: [string, string][] = [
  ['Battery jump-start', '₹450'],
  ['Starter relay service', '₹650 – ₹1,850'],
  ['Alternator belt', '₹850 – ₹1,400'],
  ['Warning light diagnostics', '₹350 – ₹700'],
  ['Battery replacement', '₹3,800 – ₹5,400'],
];

export function PricesScreen() {
  return (
    <Shell title="Price guide">
      <Lead
        title="Typical repair costs"
        body="Indicative Bengaluru parts-and-labour ranges. A mechanic confirms the final quote after inspection."
      />
      <Rows>
        {PRICES.map(([name, price], i) => (
          <Row key={name} first={i === 0} title={name} trailing={<AppText variant="bodyStrong">{price}</AppText>} />
        ))}
      </Rows>
      <AppText variant="caption" tone="muted" style={styles.inset}>
        Guide figures for orientation only, not quotes. Prices vary by vehicle, parts and workshop.
      </AppText>
    </Shell>
  );
}

// ── Map and dispatch ──────────────────────────────────────────────────

/** Map on top, request panel below. Opening it books nothing. */
export function DispatchScreen({ towing = false }: { towing?: boolean }) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const c = useRevCheck();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const idle = c.help.phase === 'idle';
  const mechanics = useMemo(() => samplesAround(c.mechanics, c.userPin), [c.mechanics, c.userPin]);
  const picked = idle ? (c.mechanics.find((m) => m.id === pickedId) ?? null) : null;

  return (
    <View style={styles.page}>
      <SubScreenHeader title={towing ? 'Flat tyre or towing' : 'Mechanics near you'} />
      <View style={[styles.split, wide && styles.splitWide]}>
        <View style={styles.map}>
          <MechanicMap
            mechanics={mechanics}
            selectedMechanicId={idle ? (pickedId ?? '') : c.help.phase === 'searching' ? '' : c.selectedMechanicId}
            onSelectMechanic={(id) => {
              if (idle) setPickedId(id);
            }}
            userPin={c.userPin}
            onMoveUserPin={c.setUserPin}
            mode={c.help.phase === 'booked' ? 'dispatch' : 'browse'}
            dispatchProgress={c.dispatchProgress}
            etaSecondsRemaining={c.etaSecondsRemaining}
            vehicleType={c.vehicleType}
            onChangeVehicleType={c.setVehicleType}
          />
        </View>
        <View style={[styles.dispatch, wide && styles.dispatchWide, { paddingBottom: insets.bottom + spacing.lg }]}>
          <HelpPanel
            picked={picked}
            title={towing ? 'Tyre or tow?' : 'Need a mechanic?'}
            label={towing ? 'Flat tyre or towing' : 'Roadside help'}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  content: { paddingTop: spacing.lg, gap: spacing.lg },
  inset: { paddingHorizontal: H },
  gap: { gap: spacing.sm },
  flex: { flex: 1 },
  title: { color: palette.white, fontSize: 26, lineHeight: 31, fontWeight: '800', letterSpacing: 1 },
  badges: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  split: { flex: 1 },
  splitWide: { flexDirection: 'row' },
  map: { flex: 1, minHeight: 200 },
  dispatch: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border, backgroundColor: palette.black },
  dispatchWide: { width: 420, justifyContent: 'center', borderTopWidth: 0, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: palette.border },
});
