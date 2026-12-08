import { CameraView, useCameraPermissions, type FlashMode } from "expo-camera";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RevIcon } from "@/components/revcheck/Icon";
import { AppText, Button, SourceBadge } from "@/components/ui";
import { WARNING_LIGHT_PRESETS, type DiagnosticResult } from "@/data/revcheck";
import type { WarningLightClass } from "@/lib/warningLights/classes";
import {
  classifyPhoto,
  isModelInstalled,
  type Classification,
} from "@/lib/warningLights/classifier";
import { palette, spacing } from "@/theme/tokens";

interface WarningLightModalProps {
  /** Kept for API compatibility; the scanner is now a regular screen, not a Modal. */
  visible?: boolean;
  onClose: () => void;
  onDiagnosticDetected: (result: DiagnosticResult) => void;
}

const RETICLE = 220;

/** Build a report entry from a model prediction. Identifies the symbol only, never the underlying fault. */
function toDiagnostic(
  cls: WarningLightClass,
  probability: number,
): DiagnosticResult {
  const pct = Math.round(probability * 100);
  return {
    id: `diag-model-${cls.id}`,
    source: "vision",
    simulated: false,
    badgeText:
      cls.level === "stop"
        ? "STOP SAFELY"
        : cls.level === "caution"
          ? "CHECK SOON"
          : "INFORMATION",
    isCritical: cls.level === "stop",
    detectedFault: `${cls.name} — ${pct}% match`,
    frequencySignature: "Recognised on this phone from your photo",
    repairEstimate: "Depends on the cause; needs inspection",
    severity:
      cls.level === "stop"
        ? "Stop when safe"
        : cls.level === "caution"
          ? "Have it checked soon"
          : "For information",
    recommendedSpecialty: cls.specialty,
    recommendedMechanicId: cls.mechanicId,
    summary: cls.meaning,
    explanation: `${cls.advice} RevCheck recognises the symbol, not the fault that switched it on.`,
  };
}

/**
 * Warning-light scanner: photograph a dashboard symbol and identify it with
 * an on-device TFLite model. If the model is missing or unsure, it says so.
 */
export function WarningLightModal({
  onClose,
  onDiagnosticDetected,
}: WarningLightModalProps) {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState<FlashMode>("off");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<
    Classification | { status: "error"; message: string } | null
  >(null);
  const modelInstalled = isModelInstalled();
  const isWeb = Platform.OS === "web";

  const capture = async () => {
    if (busy || !ready || !cameraRef.current) return;
    setBusy(true);
    setOutcome(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        shutterSound: false,
      });
      if (!photo) throw new Error("No photo was captured.");
      const result = await classifyPhoto(photo);
      if (result.status === "recognised") {
        onDiagnosticDetected(
          toDiagnostic(result.top.cls, result.top.probability),
        );
        onClose();
        return;
      }
      setOutcome(result);
    } catch (e) {
      setOutcome({
        status: "error",
        message: e instanceof Error ? e.message : "Something went wrong.",
      });
    } finally {
      setBusy(false);
    }
  };

  const runDemo = (preset: (typeof WARNING_LIGHT_PRESETS)[number]) => {
    onDiagnosticDetected({ ...preset.diagnostic, simulated: true });
    onClose();
  };

  return (
    <View
      style={[
        styles.page,
        {
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + spacing.md,
        },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onClose}
          hitSlop={10}
          style={styles.iconBtn}
        >
          <RevIcon
            ios="chevron.left"
            android="arrow_back"
            size={18}
            color={palette.white}
            fallbackGlyph="<"
          />
        </Pressable>
        <AppText variant="overline" color={palette.white}>
          WARNING LIGHT
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            flash === "on" ? "Turn flash off" : "Turn flash on"
          }
          onPress={() => setFlash((f) => (f === "off" ? "on" : "off"))}
          hitSlop={10}
          style={styles.iconBtn}
        >
          <RevIcon
            ios={flash === "on" ? "bolt.fill" : "bolt.slash.fill"}
            android={flash === "on" ? "flash_on" : "flash_off"}
            size={17}
            color={flash === "on" ? palette.white : palette.textMuted}
            fallbackGlyph="F"
          />
        </Pressable>
      </View>

      <View style={styles.viewport}>
        {permission?.granted ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            flash={flash}
            onCameraReady={() => setReady(true)}
            onMountError={(e) =>
              setOutcome({ status: "error", message: e.message })
            }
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
              RevCheck uses the camera to photograph a dashboard symbol. Photos
              stay on this phone.
            </AppText>
            {permission && !permission.canAskAgain ? (
              <Button
                label="Open settings"
                variant="outline"
                onPress={() => void Linking.openSettings()}
              />
            ) : (
              <Button
                label="Allow camera"
                variant="outline"
                onPress={() => void requestPermission()}
              />
            )}
          </View>
        )}

        {permission?.granted ? (
          <View pointerEvents="none" style={styles.reticleLayer}>
            <View style={styles.reticle}>
              <View style={[styles.corner, styles.tl]} />
              <View style={[styles.corner, styles.tr]} />
              <View style={[styles.corner, styles.bl]} />
              <View style={[styles.corner, styles.br]} />
              {busy ? <ActivityIndicator color={palette.white} /> : null}
            </View>
            <AppText
              variant="caption"
              color={palette.white}
              style={styles.hint}
            >
              {busy
                ? "Identifying symbol…"
                : "Fill the frame with one lit symbol"}
            </AppText>
          </View>
        ) : null}
      </View>

      <ScrollView
        style={styles.bottom}
        contentContainerStyle={styles.bottomContent}
      >
        <Status
          modelInstalled={modelInstalled}
          isWeb={isWeb}
          outcome={outcome}
        />

        <Button
          label={busy ? "Identifying…" : "Capture & identify"}
          onPress={() => void capture()}
          disabled={busy || !ready || !modelInstalled || isWeb}
          fullWidth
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
              style={({ pressed }) => [styles.demo, pressed && styles.pressed]}
            >
              <AppText variant="caption" tone="secondary" numberOfLines={1}>
                {p.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function Status({
  modelInstalled,
  isWeb,
  outcome,
}: {
  modelInstalled: boolean;
  isWeb: boolean;
  outcome: Classification | { status: "error"; message: string } | null;
}) {
  let title: string;
  let body: string;
  if (isWeb) {
    title = "Phone app only";
    body =
      "Recognition runs on the device in the Android app. Demo samples work here.";
  } else if (!modelInstalled) {
    title = "Recognition model not installed";
    body =
      "This build has no trained model yet, so RevCheck will not guess. Demo samples are available below.";
  } else if (!outcome) {
    title = "On-device recognition";
    body =
      "Identifies common warning symbols. It names the symbol, not the fault behind it.";
  } else if (outcome.status === "error") {
    title = "Could not identify";
    body = outcome.message;
  } else if (outcome.status === "not-a-light") {
    title = "No known warning light";
    body =
      "That does not look like a symbol RevCheck knows. Move closer so one lit symbol fills the frame.";
  } else if (outcome.status === "recognised") {
    title = outcome.top.cls.name;
    body = outcome.top.cls.meaning;
  } else {
    const names = outcome.alternatives
      .map((a) => `${a.cls.name} ${Math.round(a.probability * 100)}%`)
      .join(" · ");
    title = "Not sure";
    body = `Too uncertain to name a symbol. Closest: ${names}. Try again closer, without glare.`;
  }
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      <AppText variant="bodyStrong">{title}</AppText>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  viewport: {
    flex: 1,
    minHeight: 280,
    overflow: "hidden",
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
  },
  permission: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.xl,
  },
  center: { textAlign: "center" },
  reticleLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
  },
  reticle: {
    width: RETICLE,
    height: RETICLE,
    alignItems: "center",
    justifyContent: "center",
  },
  corner: {
    position: "absolute",
    width: C,
    height: C,
    borderColor: palette.white,
  },
  tl: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 },
  tr: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 },
  br: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 },
  hint: {
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  bottom: { flexGrow: 0, maxHeight: 300 },
  bottomContent: { gap: spacing.md },
  status: {
    gap: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
    paddingTop: spacing.md,
  },
  demoHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
  demoRow: { flexDirection: "row", gap: spacing.sm },
  demo: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    alignItems: "center",
  },
  pressed: { opacity: 0.7 },
});
