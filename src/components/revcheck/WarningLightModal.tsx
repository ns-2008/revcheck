import { CameraView, useCameraPermissions, type FlashMode } from 'expo-camera';
import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import { SymbolIcon } from '@/components/revcheck/SymbolIcon';
import { AppText, Button, SourceBadge } from '@/components/ui';
import { WARNING_LIGHT_PRESETS, type DiagnosticResult } from '@/data/revcheck';
import type { LampColour, WarningLightClass } from '@/lib/warningLights/classes';
import {
  classifyPhoto,
  preparePhoto,
  recognitionAvailability,
  reticleCropFraction,
  type Availability,
  type Classification,
} from '@/lib/warningLights/classifier';
import { modestPictureSize } from '@/lib/warningLights/photo';
import { COLOUR_MEANING, readLampColour, type LampReading } from '@/lib/warningLights/lampColour';
import { lightResult, matchedResult, symbolChoices } from '@/lib/warningLights/symbolMatch';
import { CONTENT, useWide } from '@/hooks/useWide';
import { palette, spacing } from '@/theme/tokens';

interface WarningLightModalProps {
  onClose: () => void;
  onDiagnosticDetected: (result: DiagnosticResult) => void;
}

const RETICLE = 220;

type Outcome =
  | Classification
  | { status: 'error'; message: string }
  | { status: 'photo'; reading: LampReading | null };

/** Build a report entry from a model prediction. Identifies the symbol only, never the underlying fault. */
function toDiagnostic(cls: WarningLightClass, probability: number): DiagnosticResult {
  const pct = Math.round(probability * 100);
  return lightResult(cls, {
    id: `diag-model-${cls.id}`,
    detectedFault: `${cls.name} — ${pct}% match`,
    frequencySignature: 'Recognised on this phone from your photo',
    explanation: `${cls.advice} RevCheck recognises the symbol, not the fault that switched it on.`,
  });
}

/**
 * Warning-light scanner. From a photo of a lit symbol it:
 *  1. reads the lamp's colour from the pixels (works everywhere, no model);
 *  2. names the symbol with an on-device model, when one is installed;
 *  3. otherwise asks the driver to match it to a list, and says who matched it.
 */
const web = Platform.OS === 'web';
/** Browsers inside other apps often offer websites no camera at all. */
const noCamera = web && typeof navigator !== 'undefined' && !navigator.mediaDevices?.getUserMedia;

export function WarningLightModal({ onClose, onDiagnosticDetected }: WarningLightModalProps) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState<FlashMode>('off');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [pictureSize, setPictureSize] = useState<string>();
  const availability = recognitionAvailability();

  // Phones with 50 MP or 200 MP cameras can run out of memory on a full-size
  // photo, which closes the app. A 220 px symbol needs far less.
  const onReady = async () => {
    setReady(true);
    if (Platform.OS !== 'android' || pictureSize) return;
    try {
      const size = modestPictureSize((await cameraRef.current?.getAvailablePictureSizesAsync()) ?? []);
      if (size) setPictureSize(size);
    } catch {
      // The camera's own default still works.
    }
  };

  const capture = async () => {
    if (busy || !ready || !cameraRef.current) return;
    setBusy(true);
    setOutcome(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        shutterSound: false,
      });
      if (!photo) throw new Error('No photo was captured.');
      setPhotoUri(photo.uri);
      const crop = reticleCropFraction(photo, viewport, RETICLE);
      if (availability !== 'ready') {
        // No model in this build: read the lamp colour and let the driver match the symbol.
        const { rgb } = await preparePhoto(photo, crop);
        setOutcome({ status: 'photo', reading: readLampColour(rgb) });
        return;
      }
      const { classification } = await classifyPhoto(photo, crop);
      if (classification.status === 'recognised') {
        onDiagnosticDetected(toDiagnostic(classification.top.cls, classification.top.probability));
        return;
      }
      setOutcome(classification);
    } catch (e) {
      setOutcome({
        status: 'error',
        message: e instanceof Error ? e.message : 'Something went wrong.',
      });
    } finally {
      setBusy(false);
    }
  };

  const retake = () => {
    setPhotoUri(null);
    setOutcome(null);
  };

  const runDemo = (preset: (typeof WARNING_LIGHT_PRESETS)[number]) => {
    onDiagnosticDetected({ ...preset.diagnostic, simulated: true });
  };

  const colour = outcome?.status === 'photo' ? (outcome.reading?.colour ?? null) : null;

  return (
    <View
      style={[
        styles.page,
        {
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + spacing.md,
        },
      ]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onClose}
          hitSlop={10}
          style={styles.iconBtn}>
          <RevIcon ios="chevron.left" android="arrow_back" size={18} color={palette.white} fallbackGlyph="<" />
        </Pressable>
        <AppText variant="overline" color={palette.white}>
          WARNING LIGHT
        </AppText>
        {web ? (
          // Browsers cannot fire the flash.
          <View style={styles.iconBtn} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={flash === 'on' ? 'Turn flash off' : 'Turn flash on'}
            onPress={() => setFlash((f) => (f === 'off' ? 'on' : 'off'))}
            hitSlop={10}
            style={styles.iconBtn}>
            <RevIcon
              ios={flash === 'on' ? 'bolt.fill' : 'bolt.slash.fill'}
              android={flash === 'on' ? 'flash_on' : 'flash_off'}
              size={17}
              color={flash === 'on' ? palette.white : palette.textMuted}
              fallbackGlyph="F"
            />
          </Pressable>
        )}
      </View>

      <View style={[styles.split, wide && styles.splitWide]}>
      <View
        style={styles.viewport}
        onLayout={(e) => setViewport({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        {permission?.granted ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            flash={flash}
            pictureSize={pictureSize}
            onCameraReady={() => void onReady()}
            onMountError={(e) => setOutcome({ status: 'error', message: web ? 'No camera is available here. Find your symbol in the list below.' : e.message })}
          />
        ) : (
          <View style={styles.permission}>
            <RevIcon
              ios="camera.viewfinder"
              android="camera_alt"
              size={32}
              color={palette.textSecondary}
              fallbackGlyph="CAM"
            />
            <AppText variant="h3">Camera access needed</AppText>
            <AppText variant="caption" tone="secondary" style={styles.center}>
              RevCheck uses the camera to photograph a dashboard symbol. Photos stay on this device.
            </AppText>
            {noCamera ? (
              <AppText variant="caption" tone="muted" style={styles.center}>
                This browser does not offer a camera. Open the page in Safari or Chrome, or find your symbol in the list.
              </AppText>
            ) : permission && !permission.canAskAgain && web ? (
              <AppText variant="caption" tone="muted" style={styles.center}>
                Your browser is blocking the camera. Allow it in the site settings, or find your symbol in the list.
              </AppText>
            ) : permission && !permission.canAskAgain ? (
              <Button label="Open settings" variant="outline" onPress={() => void Linking.openSettings()} />
            ) : (
              <Button label="Allow camera" variant="outline" onPress={() => void requestPermission()} />
            )}
          </View>
        )}

        {photoUri ? (
          <Image
            source={{ uri: photoUri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessibilityLabel="The photo you just took"
          />
        ) : null}

        {permission?.granted && !photoUri ? (
          <View pointerEvents="none" style={styles.reticleLayer}>
            <View style={styles.reticle}>
              <View style={[styles.corner, styles.tl]} />
              <View style={[styles.corner, styles.tr]} />
              <View style={[styles.corner, styles.bl]} />
              <View style={[styles.corner, styles.br]} />
              {busy ? <ActivityIndicator color={palette.white} /> : null}
            </View>
            <AppText variant="caption" color={palette.white} style={styles.hint}>
              {busy ? 'Reading the photo…' : 'Fill the frame with one lit symbol'}
            </AppText>
          </View>
        ) : null}
      </View>

      <ScrollView style={[styles.bottom, photoUri && styles.bottomTall, wide && styles.bottomWide]} contentContainerStyle={styles.bottomContent}>
        <Status availability={availability} outcome={outcome} />

        <Button
          label={
            busy
              ? 'Working…'
              : photoUri
                ? 'Retake photo'
                : availability === 'ready'
                  ? 'Capture & identify'
                  : 'Take photo'
          }
          onPress={() => (photoUri ? retake() : void capture())}
          disabled={busy || !ready}
          fullWidth
        />

        <SymbolPicker
          colour={colour}
          afterPhoto={photoUri !== null}
          disabled={busy}
          onPick={(cls) => onDiagnosticDetected(matchedResult(cls, colour))}
        />

        <View style={styles.demoHead}>
          <AppText variant="overline" tone="muted">
            DEMO SAMPLES
          </AppText>
          <SourceBadge source="demo" />
        </View>
        <View style={styles.demoRow}>
          {WARNING_LIGHT_PRESETS.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`Demo sample: ${p.label}. Not from your vehicle.`}
              disabled={busy}
              onPress={() => runDemo(p)}
              style={({ pressed }) => [styles.demo, pressed && styles.pressed]}>
              <AppText variant="caption" tone="secondary" numberOfLines={1}>
                {p.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      </View>
    </View>
  );
}

/** Symbols to compare with the dashboard. The driver makes the match, and the result says so. */
function SymbolPicker({
  colour,
  afterPhoto,
  disabled,
  onPick,
}: {
  colour: LampColour | null;
  afterPhoto: boolean;
  disabled: boolean;
  onPick: (cls: WarningLightClass) => void;
}) {
  return (
    <View>
      <AppText variant="overline" tone="secondary" style={styles.pickerHead}>
        {afterPhoto ? 'WHICH SYMBOL MATCHES?' : 'OR FIND YOUR SYMBOL'}
      </AppText>
      {symbolChoices(colour).map((cls) => (
        <Pressable
          key={cls.id}
          accessibilityRole="button"
          accessibilityLabel={`${cls.name}. ${cls.meaning}`}
          disabled={disabled}
          onPress={() => onPick(cls)}
          style={({ pressed }) => [styles.symbolRow, pressed && styles.pressed]}>
          <SymbolIcon id={cls.id} />
          <View style={styles.symbolText}>
            <AppText variant="bodyStrong">{cls.name}</AppText>
            <AppText variant="caption" tone="muted">
              {cls.meaning}
            </AppText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function Status({
  availability,
  outcome,
}: {
  availability: Availability;
  outcome: Outcome | null;
}) {
  let title: string;
  let body: string;
  const reading = outcome?.status === 'photo' ? outcome.reading : null;
  if (reading) {
    title = `${reading.colour[0]!.toUpperCase()}${reading.colour.slice(1)} light in your photo`;
    body = `${COLOUR_MEANING[reading.colour]} RevCheck cannot name the symbol by itself yet, so match it below.`;
  } else if (outcome?.status === 'photo') {
    title = 'No clear lamp colour';
    body = 'Get closer so one lit symbol fills the frame, or match the symbol below.';
  } else if (outcome?.status !== 'error' && availability !== 'ready') {
    title = 'Photograph the light';
    body = 'RevCheck reads its colour from the photo, then you match the symbol. Naming symbols automatically needs a trained model, which this version does not have.';
  } else if (!outcome) {
    title = 'On-device recognition';
    body = 'Identifies common warning symbols. It names the symbol, not the fault behind it.';
  } else if (outcome.status === 'error') {
    title = 'Could not read the photo';
    body = outcome.message;
  } else if (outcome.status === 'not-a-light') {
    title = 'No known warning light';
    body = 'That does not look like a symbol RevCheck knows. Move closer so one lit symbol fills the frame.';
  } else if (outcome.status === 'recognised') {
    title = outcome.top.cls.name;
    body = outcome.top.cls.meaning;
  } else {
    const names = outcome.alternatives.map((a) => `${a.cls.name} ${Math.round(a.probability * 100)}%`).join(' · ');
    title = 'Not sure';
    body = `Too uncertain to name a symbol. Closest: ${names}. Try again closer, without glare.`;
  }
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      <View style={styles.statusHead}>
        <AppText variant="bodyStrong">{title}</AppText>
        {reading ? <SourceBadge source="measured" /> : null}
      </View>
      <AppText variant="caption" tone="muted">
        {body}
      </AppText>
    </View>
  );
}

const C = 26;
const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: palette.black,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewport: {
    flex: 1,
    minHeight: 280,
    overflow: 'hidden',
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
  },
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  center: { textAlign: 'center' },
  reticleLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  reticle: {
    width: RETICLE,
    height: RETICLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: C,
    height: C,
    borderColor: palette.white,
  },
  tl: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 },
  tr: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 },
  br: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 },
  hint: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  bottom: { flexGrow: 0, maxHeight: 300 },
  bottomTall: { maxHeight: 430 },
  bottomWide: { width: 420, maxHeight: '100%' },
  split: { flex: 1, gap: spacing.md },
  splitWide: { flexDirection: 'row', gap: spacing.xl, width: '100%', maxWidth: CONTENT, alignSelf: 'center' },
  bottomContent: { gap: spacing.md },
  statusHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  pickerHead: { marginTop: spacing.xs, marginBottom: spacing.xs },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    minHeight: 60,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },
  symbolText: { flex: 1 },
  status: {
    gap: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
    paddingTop: spacing.md,
  },
  demoHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  demoRow: { flexDirection: 'row', gap: spacing.sm },
  demo: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    alignItems: 'center',
  },
  pressed: { opacity: 0.7 },
});
