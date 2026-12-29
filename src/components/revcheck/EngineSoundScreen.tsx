import type { AudioStreamBuffer } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { H, Row, Rows, SectionLabel, readable } from '@/components/editorial';
import { SubScreenHeader } from '@/components/revcheck/SubScreenHeader';
import { AppText, Button, SourceBadge } from '@/components/ui';
import { useRevCheck } from '@/context/RevCheckContext';
import { ACOUSTIC_SCENARIOS, type DiagnosticResult } from '@/data/revcheck';
import {
  analyseEngineRecording,
  RECORD_SECONDS,
  spectrumBands,
  STEADINESS_TEXT,
  type EngineAnalysis,
} from '@/lib/audio/engineAnalysis';
import { requestMicrophone, setAudioModeAsync, useAudioStream } from '@/lib/audio/microphone';
import { goBack } from '@/lib/goBack';
import { palette, spacing } from '@/theme/tokens';

const CYLINDERS = [2, 3, 4, 5, 6, 8];
const BAND_COUNT = 32;
const FLOOR_DB = -110;
const CEIL_DB = -30;

const web = Platform.OS === 'web';

type Phase = 'idle' | 'recording' | 'analysing' | 'done' | 'denied' | 'error';

/** Convert an analysis into a report entry. Describes measurements, never a fault. */
function toDiagnostic(a: EngineAnalysis, cylinders: number): DiagnosticResult {
  const steady = a.steadiness ? STEADINESS_TEXT[a.steadiness] : null;
  const rpm = a.rpm ? `~${Math.round(a.rpm / 10) * 10} RPM` : 'RPM not found';
  const variation = a.firingVariation !== null ? `${(a.firingVariation * 100).toFixed(1)}% variation` : '';
  return {
    id: `diag-measured-engine-${Date.now()}`,
    source: 'acoustic',
    simulated: false,
    badgeText: 'MEASURED',
    isCritical: false,
    detectedFault: `Engine sound: ${rpm}${steady ? ` · ${steady.title.toLowerCase()}` : ''}`,
    frequencySignature: [
      a.firingHz ? `Firing ${a.firingHz.toFixed(1)} Hz` : null,
      variation || null,
      `Level ${a.levelDbfs.toFixed(0)} dBFS`,
    ]
      .filter(Boolean)
      .join(' · '),
    repairEstimate: 'No repair estimate from sound alone',
    severity: steady ? steady.title : 'Measurement only',
    recommendedSpecialty: 'Engine & Exhaust',
    recommendedMechanicId: 'mech-ramesh',
    summary: steady
      ? steady.note
      : 'The recording was analysed, but no clear firing rhythm was found, so no RPM or steadiness is reported.',
    explanation:
      'These are measurements of the sound your phone recorded. Sound alone cannot identify a mechanical fault; if something feels wrong, have the vehicle inspected.',
    measurements: {
      levelDbfs: a.levelDbfs,
      dominantHz: a.dominantHz,
      firingHz: a.firingHz,
      rpm: a.rpm,
      cylinders,
      firingVariation: a.firingVariation,
      mfcc: a.mfcc,
    },
  };
}

/**
 * Engine sound: records the microphone as raw PCM (expo-audio AudioStream),
 * shows a live spectrum, then measures firing frequency, RPM and steadiness.
 */
export function EngineSoundScreen() {
  const insets = useSafeAreaInsets();
  const { recordDiagnostic } = useRevCheck();
  const [cylinders, setCylinders] = useState(4);
  const [phase, setPhase] = useState<Phase>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [bands, setBands] = useState<number[]>(() => Array(BAND_COUNT).fill(FLOOR_DB));
  const [level, setLevel] = useState(FLOOR_DB);
  const [analysis, setAnalysis] = useState<EngineAnalysis | null>(null);
  const [error, setError] = useState('');

  const chunks = useRef<Float32Array[]>([]);
  const total = useRef(0);
  const rate = useRef(48000);
  const lastUi = useRef(0);
  const recording = useRef(false);

  const onBuffer = (b: AudioStreamBuffer) => {
    if (!recording.current) return;
    const data = new Float32Array(b.data);
    // Mix down to mono if needed.
    const mono =
      b.channels > 1
        ? Float32Array.from({ length: Math.floor(data.length / b.channels) }, (_, i) => {
            let s = 0;
            for (let c = 0; c < b.channels; c++) s += data[i * b.channels + c]!;
            return s / b.channels;
          })
        : data;
    rate.current = b.sampleRate;
    chunks.current.push(mono);
    total.current += mono.length;

    const now = b.timestamp;
    if (now - lastUi.current >= 0.1 && mono.length >= 256) {
      lastUi.current = now;
      setElapsed(total.current / b.sampleRate);
      setBands(spectrumBands(mono.subarray(Math.max(0, mono.length - 2048)), b.sampleRate, BAND_COUNT));
      let s = 0;
      for (let i = 0; i < mono.length; i++) s += mono[i]! * mono[i]!;
      setLevel(20 * Math.log10(Math.sqrt(s / mono.length) + 1e-9));
    }
    if (total.current >= RECORD_SECONDS * b.sampleRate) finish();
  };

  const { stream } = useAudioStream({ sampleRate: 48000, channels: 1, encoding: 'float32', onBuffer });

  const finish = () => {
    if (!recording.current) return;
    recording.current = false;
    stream.stop();
    void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    setPhase('analysing');
    // Let the UI paint "Analysing…" before the heavy maths.
    setTimeout(() => {
      try {
        const all = new Float32Array(total.current);
        let o = 0;
        for (const c of chunks.current) {
          all.set(c, o);
          o += c.length;
        }
        chunks.current = [];
        setAnalysis(analyseEngineRecording(all, rate.current, cylinders));
        setPhase('done');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Analysis failed.');
        setPhase('error');
      }
    }, 50);
  };

  const start = async () => {
    setError('');
    setAnalysis(null);
    try {
      if (!(await requestMicrophone())) {
        setPhase('denied');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      chunks.current = [];
      total.current = 0;
      lastUi.current = 0;
      setElapsed(0);
      recording.current = true;
      setPhase('recording');
      await stream.start();
    } catch (e) {
      recording.current = false;
      setError(e instanceof Error ? e.message : 'Could not start the microphone.');
      setPhase('error');
    }
  };

  // Stop the microphone if the user leaves mid-recording.
  useEffect(
    () => () => {
      if (recording.current) {
        recording.current = false;
        stream.stop();
      }
    },
    [stream],
  );

  const save = () => {
    if (!analysis) return;
    recordDiagnostic(toDiagnostic(analysis, cylinders));
    goBack();
  };

  const runDemo = (d: DiagnosticResult) => {
    recordDiagnostic({ ...d, simulated: true });
    router.push('/result');
  };

  const isRecording = phase === 'recording';

  return (
    <View style={styles.page}>
      <SubScreenHeader title="Engine sound" />
      <ScrollView contentContainerStyle={[readable, styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <View style={styles.inset}>
          <AppText variant="body" tone="secondary">
            Start the engine and let it idle. Hold the phone 20–30 cm from the open engine bay, away from the fan.
            RevCheck records {RECORD_SECONDS} seconds and measures the sound on this device.
          </AppText>
        </View>

        {/* Cylinder count → RPM estimate */}
        <SectionLabel>Cylinders</SectionLabel>
        <View style={styles.cylRow}>
          {CYLINDERS.map((n) => (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityState={{ selected: n === cylinders, disabled: isRecording }}
              accessibilityLabel={`${n} cylinders`}
              disabled={isRecording}
              onPress={() => setCylinders(n)}
              style={[styles.cyl, n === cylinders && styles.cylOn]}>
              <AppText variant="bodyStrong" color={n === cylinders ? palette.black : palette.textSecondary}>
                {n}
              </AppText>
            </Pressable>
          ))}
        </View>
        <AppText variant="caption" tone="muted" style={styles.inset}>
          Used only to turn the firing frequency into an RPM estimate (four-stroke engines). Check your owner’s manual.
        </AppText>

        {/* Live spectrum */}
        <View style={styles.analyser} accessible accessibilityLabel={isRecording ? `Recording, ${elapsed.toFixed(0)} seconds` : 'Spectrum'}>
          <View style={styles.bars}>
            {bands.map((db, i) => {
              const h = Math.max(0.02, Math.min(1, (db - FLOOR_DB) / (CEIL_DB - FLOOR_DB)));
              return <View key={i} style={[styles.bar, { height: `${h * 100}%`, opacity: isRecording ? 1 : 0.35 }]} />;
            })}
          </View>
          <View style={styles.axis}>
            <AppText variant="caption" tone="muted">
              20 Hz
            </AppText>
            <AppText variant="caption" tone="muted">
              {isRecording ? `${elapsed.toFixed(1)} / ${RECORD_SECONDS} s · ${level.toFixed(0)} dBFS` : 'Spectrum'}
            </AppText>
            <AppText variant="caption" tone="muted">
              8 kHz
            </AppText>
          </View>
        </View>

        <View style={styles.inset}>
          {phase === 'denied' ? (
            <View style={styles.gap}>
              <AppText variant="bodyStrong">Microphone access needed</AppText>
              <AppText variant="caption" tone="muted">
                {web ? 'Allow the microphone for this website in your browser, then try again.' : 'Allow microphone access in Settings to record the engine.'}
              </AppText>
              <Button
                label={web ? 'Try again' : 'Open settings'}
                variant="outline"
                onPress={() => void (web ? start() : Linking.openSettings())}
              />
            </View>
          ) : isRecording ? (
            <Button label="Stop early" variant="outline" onPress={finish} fullWidth />
          ) : (
            <Button
              label={phase === 'analysing' ? 'Analysing…' : analysis ? 'Record again' : 'Record engine'}
              onPress={() => void start()}
              disabled={phase === 'analysing'}
              fullWidth
            />
          )}
          {phase === 'error' ? (
            <AppText variant="caption" tone="muted" style={styles.error}>
              {error}
            </AppText>
          ) : null}
        </View>

        {analysis ? <Results a={analysis} cylinders={cylinders} onSave={save} /> : null}

        {/* Demo samples, clearly separated */}
        <View style={styles.demoHead}>
          <SectionLabel>Demo samples</SectionLabel>
        </View>
        <AppText variant="caption" tone="muted" style={styles.inset}>
          Pre-written examples to explore the app. Not recorded, not measured, not about your vehicle.
        </AppText>
        <Rows>
          {ACOUSTIC_SCENARIOS.map((d, i) => (
            <Row
              key={d.id}
              first={i === 0}
              title={d.detectedFault.split(' — ')[0]!}
              subtitle="Demo result"
              trailing={<SourceBadge source="demo" />}
              onPress={() => runDemo(d)}
              accessibilityLabel={`Demo sample: ${d.detectedFault.split(' — ')[0]}. Not from your vehicle.`}
            />
          ))}
        </Rows>
      </ScrollView>
    </View>
  );
}

function Results({ a, cylinders, onSave }: { a: EngineAnalysis; cylinders: number; onSave: () => void }) {
  const blocking = a.issues.filter((i) => i.code !== 'no-periodicity');
  const steady = a.steadiness ? STEADINESS_TEXT[a.steadiness] : null;
  return (
    <View style={styles.gap}>
      <SectionLabel>Results</SectionLabel>
      {a.issues.length ? (
        <View style={[styles.inset, styles.gap]}>
          {a.issues.map((i) => (
            <AppText key={i.code} variant="bodyStrong">
              {i.message}
            </AppText>
          ))}
        </View>
      ) : null}

      {blocking.length === 0 ? (
        <>
          {steady ? (
            <View style={[styles.inset, styles.gap]}>
              <AppText style={styles.headline}>{steady.title.toUpperCase()}</AppText>
              <AppText variant="caption" tone="secondary">
                {steady.note}
              </AppText>
            </View>
          ) : null}
          <Rows>
            <Measure first label="Estimated idle speed" value={a.rpm ? `${Math.round(a.rpm / 10) * 10} RPM` : '—'} source="estimate" note={`From firing frequency, ${cylinders} cylinders, four-stroke`} />
            <Measure label="Firing frequency" value={a.firingHz ? `${a.firingHz.toFixed(1)} Hz` : 'Not found'} source="measured" />
            <Measure label="Rhythm variation" value={a.firingVariation !== null ? `${(a.firingVariation * 100).toFixed(1)}%` : '—'} source="measured" note="Drift of the firing frequency between 1 s windows" />
            <Measure label="Loudness variation" value={`${(a.levelVariation * 100).toFixed(0)}%`} source="measured" note="Between 100 ms windows" />
            <Measure label="Dominant frequency" value={`${Math.round(a.dominantHz)} Hz`} source="measured" />
            <Measure label="Recording level" value={`${a.levelDbfs.toFixed(0)} dBFS`} source="measured" note={`${a.durationSec.toFixed(1)} s at ${(a.sampleRate / 1000).toFixed(1)} kHz`} />
          </Rows>
          <AppText variant="caption" tone="muted" style={styles.inset}>
            Sound alone cannot identify a mechanical fault. These numbers describe what the phone heard; a sound
            fingerprint (MFCC) is saved with the result so later recordings of this car can be compared.
          </AppText>
          <View style={styles.inset}>
            <Button label="Save to report" variant="outline" onPress={onSave} fullWidth />
          </View>
        </>
      ) : null}
    </View>
  );
}

function Measure({
  label,
  value,
  source,
  note,
  first,
}: {
  label: string;
  value: string;
  source: 'measured' | 'estimate';
  note?: string;
  first?: boolean;
}) {
  return (
    <Row
      first={first}
      title={label}
      subtitle={note}
      accessibilityLabel={`${label}: ${value}. ${source === 'measured' ? 'Measured' : 'Estimate'}.`}
      trailing={
        <View style={styles.measure}>
          <AppText variant="bodyStrong">{value}</AppText>
          <SourceBadge source={source} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.black },
  content: { paddingTop: spacing.md, gap: spacing.lg },
  inset: { paddingHorizontal: H },
  gap: { gap: spacing.sm },
  error: { marginTop: spacing.sm },
  cylRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: H },
  cyl: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
  },
  cylOn: { backgroundColor: palette.white, borderColor: palette.white },
  analyser: {
    marginHorizontal: H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  bars: { height: 120, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { flex: 1, backgroundColor: palette.white },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  headline: { color: palette.white, fontSize: 26, lineHeight: 30, fontWeight: '800', letterSpacing: 1.2 },
  measure: { alignItems: 'flex-end', gap: 4 },
  demoHead: { marginTop: spacing.lg },
});
