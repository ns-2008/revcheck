import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { H, Row, Rows, SectionLabel } from '@/components/editorial';
import { MechanicMap } from '@/components/revcheck/MechanicMap';
import { SilentTriageWizard } from '@/components/revcheck/SilentTriageWizard';
import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { AppText, Button, SeverityChip, SourceBadge } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { resultSeverity, resultSeverityLabel, resultSource } from '@/data/diagnostics';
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
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}>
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
  const { diagnostic, requestDispatch } = useRevCheck();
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
            requestDispatch(diagnostic.recommendedMechanicId);
            router.push('/map');
          }}
          fullWidth
        />
        <Button label="View report" variant="outline" onPress={() => router.replace('/diagnose')} fullWidth />
      </View>
    </Shell>
  );
}

// ── Triage ────────────────────────────────────────────────────────────

export function TriageScreen() {
  const { recordDiagnostic, requestDispatch } = useRevCheck();
  return (
    <Shell title="Won't start">
      <Lead
        title="Let's narrow it down"
        body="A few quick checks based on what you see and hear. The result is a likely cause from your answers, not a measurement."
      />
      <View style={styles.inset}>
        <SilentTriageWizard
          onBackToScan={() => router.back()}
          onDiagnosticReady={(d, auto) => {
            recordDiagnostic(d);
            if (auto) requestDispatch(d.recommendedMechanicId);
            else router.push('/result');
          }}
        />
      </View>
    </Shell>
  );
}

// ── Battery ───────────────────────────────────────────────────────────

export function BatteryScreen() {
  const { mechanics, selectedMechanic, requestDispatch } = useRevCheck();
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
            const m = mechanics.find((x) => x.specialty.includes('Electrical')) ?? selectedMechanic;
            requestDispatch(m.id, 'Battery jump-start requested');
            router.push('/map');
          }}
        />
      </View>
    </Shell>
  );
}

// ── Booking ───────────────────────────────────────────────────────────

export function BookingScreen() {
  const { mechanics, addBookingActivity } = useRevCheck();
  return (
    <Shell title="Book a visit">
      <Lead
        title="Plan a visit"
        body="Choose a specialist. The booking is saved to your activity on this phone."
        demo="Sample listings: the mechanic is not contacted in this version."
      />
      <Rows>
        {mechanics.map((m, i) => (
          <Row
            key={m.id}
            first={i === 0}
            title={m.name}
            subtitle={`${m.specialty} · ${m.area} · ★ ${m.rating}`}
            meta={`${m.etaMinutes} min`}
            onPress={() => {
              addBookingActivity(`Visit with ${m.name}`, `${m.specialty} · ${m.area}`, 'Inspection from ₹350');
              router.back();
            }}
            accessibilityHint="Saves a sample booking to your activity"
          />
        ))}
      </Rows>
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

export function DispatchScreen({ towing = false }: { towing?: boolean }) {
  const insets = useSafeAreaInsets();
  const c = useRevCheck();
  const { isDispatched, requestDispatch } = c;
  useEffect(() => {
    if (!isDispatched) requestDispatch();
  }, [isDispatched, requestDispatch]);

  const eta =
    c.etaSecondsRemaining === 0
      ? 'Arrived'
      : `${Math.floor(c.etaSecondsRemaining / 60)}:${String(c.etaSecondsRemaining % 60).padStart(2, '0')}`;

  return (
    <View style={styles.page}>
      <SubScreenHeader title={towing ? 'Flat tyre / towing' : 'Nearby mechanics'} subtitle="Indiranagar, Bengaluru" />
      <View style={styles.map}>
        <MechanicMap
          mechanics={c.mechanics}
          selectedMechanicId={c.selectedMechanicId}
          onSelectMechanic={c.selectMechanic}
          userPin={c.userPin}
          onMoveUserPin={c.setUserPin}
          mode="dispatch"
          dispatchProgress={c.dispatchProgress}
          etaSecondsRemaining={c.etaSecondsRemaining}
          vehicleType={c.vehicleType}
          onChangeVehicleType={c.setVehicleType}
        />
      </View>
      <View style={[styles.dispatch, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.demoRow}>
          <SourceBadge source="demo" />
          <AppText variant="caption" tone="muted" style={styles.flex}>
            Simulated dispatch: no mechanic is contacted and the arrival time is illustrative.
          </AppText>
        </View>
        <View style={styles.dispatchRow}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{c.selectedMechanic.name}</AppText>
            <AppText variant="caption" tone="muted">
              {c.selectedMechanic.specialty} · ★ {c.selectedMechanic.rating}
            </AppText>
          </View>
          <View style={styles.eta}>
            <AppText style={styles.etaValue}>{eta}</AppText>
            <AppText variant="overline" tone="muted">
              {c.etaSecondsRemaining === 0 ? 'STATUS' : 'SAMPLE ETA'}
            </AppText>
          </View>
        </View>
        <Button label="Cancel request" variant="outline" onPress={c.cancelDispatch} fullWidth />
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
  map: { flex: 1, minHeight: 280 },
  dispatch: {
    paddingHorizontal: H,
    paddingTop: spacing.lg,
    gap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
    backgroundColor: palette.black,
  },
  dispatchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  eta: { alignItems: 'flex-end' },
  etaValue: { color: palette.white, fontSize: 28, lineHeight: 32, fontWeight: '300' },
});
