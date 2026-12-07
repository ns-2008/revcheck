import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AudioWaveform } from '@/components/revcheck/AudioWaveform';
import { RevIcon } from '@/components/revcheck/Icon';
import { SilentTriageWizard } from '@/components/revcheck/SilentTriageWizard';
import {
  ACOUSTIC_SCENARIOS,
  RevCheckColors,
  classifyAcousticSamples,
  type DiagnosticResult,
  type DispatchStatus,
  type Mechanic,
  type SheetMode,
  type VehicleType,
} from '@/data/revcheck';

const RECORDING_DURATION_SECONDS = 6;
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface BottomSheetProps {
  standalone?: boolean;
  mode: SheetMode;
  onChangeMode: (mode: SheetMode) => void;
  mechanics: Mechanic[];
  selectedMechanic: Mechanic;
  onSelectMechanic: (mechanicId: string) => void;
  vehicleType: VehicleType;
  diagnostic: DiagnosticResult | null;
  onSetDiagnostic: (result: DiagnosticResult | null) => void;
  onOpenCameraModal: () => void;
  dispatchStatus: DispatchStatus;
  etaSecondsRemaining: number;
  onRequestDispatch: () => void;
  onCancelDispatch: () => void;
  onToggleCompleteDispatch: () => void;
}

export function BottomSheet({
  standalone = false,
  mode,
  onChangeMode,
  mechanics,
  selectedMechanic,
  onSelectMechanic,
  vehicleType,
  diagnostic,
  onSetDiagnostic,
  onOpenCameraModal,
  dispatchStatus,
  etaSecondsRemaining,
  onRequestDispatch,
  onCancelDispatch,
  onToggleCompleteDispatch,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const minSheetHeight = 205 + insets.bottom;
  const midSheetHeight = Math.min(SCREEN_HEIGHT * 0.64, 505 + insets.bottom);
  const maxSheetHeight = Math.min(SCREEN_HEIGHT * 0.86, 680 + insets.bottom);

  const sheetHeight = useSharedValue(midSheetHeight);
  const startHeight = useSharedValue(midSheetHeight);

  // Audio recording state via expo-audio
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(recorder, 100);

  const [isScanningAudio, setIsScanningAudio] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [waveformTick, setWaveformTick] = useState(0);
  const [demoIndex, setDemoIndex] = useState(0);
  const [micStatusMessage, setMicStatusMessage] = useState<string | null>(null);
  const [dispatchFeedback, setDispatchFeedback] = useState<string | null>(null);

  const scanStartRef = useRef<number | null>(null);
  const isStoppingRef = useRef(false);
  const meteringSamplesRef = useRef<number[]>([]);
  const latestMeteringRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    latestMeteringRef.current = recorderState.metering;
  }, [recorderState.metering]);

  // Pulsing ring animation for the 'Listen to Engine (6s)' mic button
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.5);

  useEffect(() => {
    pulseScale.set(
      withRepeat(
        withSequence(
          withTiming(1.1, { duration: 1050, easing: Easing.out(Easing.ease) }),
          withTiming(1, { duration: 1050, easing: Easing.in(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
    pulseOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.12, { duration: 1050 }),
          withTiming(0.55, { duration: 1050 }),
        ),
        -1,
        false,
      ),
    );
  }, [pulseOpacity, pulseScale]);

  const pulseRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.get() }],
    opacity: pulseOpacity.get(),
  }));

  // Snap sheet height cleanly when mode or diagnostic changes
  useEffect(() => {
    if (mode === 'dispatch') {
      sheetHeight.set(
        withSpring(Math.min(maxSheetHeight, 470 + insets.bottom), {
          damping: 20,
          stiffness: 180,
        }),
      );
      return;
    }
    if (mode === 'triage' || diagnostic) {
      sheetHeight.set(
        withSpring(maxSheetHeight, {
          damping: 20,
          stiffness: 180,
        }),
      );
    } else {
      sheetHeight.set(
        withSpring(midSheetHeight, {
          damping: 20,
          stiffness: 180,
        }),
      );
    }
  }, [diagnostic, insets.bottom, maxSheetHeight, midSheetHeight, mode, sheetHeight]);

  const applyDiagnosticResult = useCallback(
    (result: DiagnosticResult) => {
      onSetDiagnostic(result);
      onSelectMechanic(result.recommendedMechanicId);
    },
    [onSelectMechanic, onSetDiagnostic],
  );

  const finalizeAudioScan = useCallback(
    async (classifyAndShow: boolean) => {
      if (isStoppingRef.current) return;
      isStoppingRef.current = true;
      try {
        await recorder.stop();
      } catch {
        // Ignore if recorder had not started
      }
      try {
        await setAudioModeAsync({ allowsRecording: false });
      } catch {
        // Non-fatal
      }
      setIsScanningAudio(false);
      scanStartRef.current = null;
      if (classifyAndShow) {
        const result = classifyAcousticSamples(meteringSamplesRef.current);
        applyDiagnosticResult(result);
      }
      isStoppingRef.current = false;
    },
    [applyDiagnosticResult, recorder],
  );

  // 100ms ticker collecting real metering samples up to 6.0 seconds
  useEffect(() => {
    if (!isScanningAudio) return;

    const intervalId = setInterval(() => {
      setWaveformTick((t) => t + 1);
      if (typeof latestMeteringRef.current === 'number') {
        meteringSamplesRef.current.push(latestMeteringRef.current);
      }
      const startedAt = scanStartRef.current ?? Date.now();
      const elapsed = Math.min(RECORDING_DURATION_SECONDS, (Date.now() - startedAt) / 1000);
      setElapsedSeconds(elapsed);

      if (elapsed >= RECORDING_DURATION_SECONDS) {
        void finalizeAudioScan(true);
      }
    }, 100);

    return () => clearInterval(intervalId);
  }, [finalizeAudioScan, isScanningAudio]);

  const handleToggleAudioScan = async () => {
    if (isScanningAudio) {
      const shouldAnalyze = elapsedSeconds >= 1.5;
      await finalizeAudioScan(shouldAnalyze);
      return;
    }

    setMicStatusMessage(null);
    onSetDiagnostic(null);
    setElapsedSeconds(0);
    setWaveformTick(0);
    meteringSamplesRef.current = [];

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setMicStatusMessage(
          'Microphone permission denied. Enable mic access in Settings or tap "Simulate Fault Demo".',
        );
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();
      scanStartRef.current = Date.now();
      setIsScanningAudio(true);
    } catch {
      setMicStatusMessage(
        'Audio input unavailable on this device. Tap "Simulate Fault Demo" to cycle AI scenarios.',
      );
    }
  };

  const handleSimulateFaultDemo = () => {
    const scenario = ACOUSTIC_SCENARIOS[demoIndex % ACOUSTIC_SCENARIOS.length];
    setDemoIndex((prev) => (prev + 1) % ACOUSTIC_SCENARIOS.length);

    if (isScanningAudio) {
      void finalizeAudioScan(false);
    }
    setMicStatusMessage(null);
    setElapsedSeconds(RECORDING_DURATION_SECONDS);
    applyDiagnosticResult({ ...scenario, simulated: true });
  };

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .onStart(() => {
          startHeight.set(sheetHeight.get());
        })
        .onUpdate((event) => {
          const next = startHeight.get() - event.translationY;
          sheetHeight.set(Math.max(minSheetHeight, Math.min(maxSheetHeight, next)));
        })
        .onEnd((event) => {
          const current = sheetHeight.get();
          const velocity = -event.velocityY;
          const snapPoints = [minSheetHeight, midSheetHeight, maxSheetHeight];
          const projected = current + velocity * 0.12;
          let closest = snapPoints[0];
          let minDist = Math.abs(projected - snapPoints[0]);
          for (let i = 1; i < snapPoints.length; i++) {
            const dist = Math.abs(projected - snapPoints[i]);
            if (dist < minDist) {
              minDist = dist;
              closest = snapPoints[i];
            }
          }
          sheetHeight.set(withSpring(closest, { damping: 20, stiffness: 190 }));
        }),
    [maxSheetHeight, midSheetHeight, minSheetHeight, sheetHeight, startHeight],
  );

  const animatedSheetStyle = useAnimatedStyle(() => ({
    height: standalone ? undefined : sheetHeight.get(),
  }));

  const handleToggleSheetHeight = () => {
    const isExpanded = sheetHeight.get() > midSheetHeight + 35;
    sheetHeight.set(
      withSpring(isExpanded ? minSheetHeight : maxSheetHeight, {
        damping: 20,
        stiffness: 185,
      }),
    );
  };

  const etaFormatted = useMemo(() => {
    const mins = Math.floor(etaSecondsRemaining / 60);
    const secs = etaSecondsRemaining % 60;
    return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  }, [etaSecondsRemaining]);

  const dispatchLabel = useMemo(() => {
    switch (dispatchStatus) {
      case 'completed':
        return 'SERVICE COMPLETED';
      case 'arrived':
        return 'MECHANIC ARRIVED AT PIN';
      case 'arriving':
        return 'ARRIVING IN < 1 MIN';
      default:
        return 'LIVE DISPATCH EN ROUTE';
    }
  }, [dispatchStatus]);

  return (
    <Animated.View
      style={[
        styles.sheet,
        standalone && styles.standaloneSheet,
        animatedSheetStyle,
        { paddingBottom: Math.max(12, insets.bottom) },
      ]}>
      {/* Draggable Handle Header */}
      {!standalone && <GestureDetector gesture={panGesture}>
        <View style={styles.dragZone}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Resize bottom sheet"
            onPress={handleToggleSheetHeight}
            style={styles.handleHitbox}>
            <View style={styles.handleBar} />
          </Pressable>

          {/* Bright Cream / Royal Violet / Coral Mode Switcher */}
          {!standalone && <View style={styles.modeHeader}>
            <View style={styles.modeTabs}>
              <Pressable
                accessibilityRole="button"
                onPress={() => onChangeMode('scan')}
                style={[styles.modeTab, mode === 'scan' && styles.modeTabActive]}>
                <RevIcon
                  ios="waveform"
                  android="graphic_eq"
                  size={13}
                  color={mode === 'scan' ? RevCheckColors.white : RevCheckColors.textSecondary}
                  fallbackGlyph="~"
                />
                <Text style={[styles.modeTabText, mode === 'scan' && styles.modeTabTextActive]}>
                  AI Scanner
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => onChangeMode('triage')}
                style={[styles.modeTab, mode === 'triage' && styles.modeTabActive]}>
                <RevIcon
                  ios="bolt.fill"
                  android="bolt"
                  size={13}
                  color={mode === 'triage' ? RevCheckColors.white : RevCheckColors.textSecondary}
                  fallbackGlyph="3"
                />
                <Text style={[styles.modeTabText, mode === 'triage' && styles.modeTabTextActive]}>
                  Silent Triage
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (mode !== 'dispatch') {
                    onRequestDispatch();
                  }
                }}
                style={[styles.modeTab, mode === 'dispatch' && styles.modeTabActiveCoral]}>
                <RevIcon
                  ios="location.fill"
                  android="navigation"
                  size={13}
                  color={mode === 'dispatch' ? RevCheckColors.white : RevCheckColors.textSecondary}
                  fallbackGlyph=">"
                />
                <Text style={[styles.modeTabText, mode === 'dispatch' && styles.modeTabTextActive]}>
                  Dispatch
                </Text>
              </Pressable>
            </View>

            <View style={styles.zoneTag}>
              <Text style={styles.zoneTagText}>{vehicleType === 'car' ? 'Car' : 'Bike'}</Text>
            </View>
          </View>}
        </View>
      </GestureDetector>}

      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {mode === 'scan' && (
          <>
            {/* Nearby Bengaluru Mechanics Strip */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionTitleRow}>
                <Text style={styles.sectionLabel}>NEARBY BENGALURU MECHANICS</Text>
                <Text style={styles.sectionSubLabel}>{selectedMechanic.area}</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.mechanicStrip}>
                {mechanics.map((m) => {
                  const active = m.id === selectedMechanic.id;
                  return (
                    <Pressable
                      key={m.id}
                      accessibilityRole="button"
                      onPress={() => onSelectMechanic(m.id)}
                      style={[styles.mechChip, active && styles.mechChipActive]}>
                      <View style={[styles.mechDot, { backgroundColor: m.accentColor }]} />
                      <Text style={[styles.mechChipName, active && styles.mechChipNameActive]}>
                        {m.name}
                      </Text>
                      <Text style={[styles.mechChipEta, active && styles.mechChipEtaActive]}>
                        {m.etaMinutes}m
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* AI Scanner Card with Dark Framed Viewfinder */}
            <View style={styles.scannerCard}>
              <View style={styles.scannerCardTop}>
                <View style={styles.scannerTitleCol}>
                  <Text style={styles.scannerTitle}>AI Acoustic &amp; Vision Scanner</Text>
                  <Text style={styles.scannerSubtitle}>
                    Detects idle health, rhythmic knock &amp; belt squeal
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    diagnostic
                      ? diagnostic.isCritical
                        ? styles.statusBadgeCritical
                        : styles.statusBadgeNormal
                      : styles.statusBadgeReady,
                  ]}>
                  <Text
                    style={[
                      styles.statusBadgeText,
                      diagnostic ? styles.statusBadgeTextLight : styles.statusBadgeTextViolet,
                    ]}>
                    {diagnostic ? diagnostic.badgeText : 'READY'}
                  </Text>
                </View>
              </View>

              {/* Dark Framed Viewfinder */}
              <AudioWaveform
                isRecording={isScanningAudio}
                elapsedSeconds={elapsedSeconds}
                durationLimitSeconds={RECORDING_DURATION_SECONDS}
                meteringDb={recorderState.metering}
                tick={waveformTick}
              />

              {/* Coral Primary Mic Button */}
              <View style={styles.micWrapper}>
                <Animated.View pointerEvents="none" style={[styles.micPulseRing, pulseRingStyle]} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Listen to Engine for 6 seconds"
                  onPress={() => void handleToggleAudioScan()}
                  style={({ pressed }) => [
                    styles.micButton,
                    isScanningAudio && styles.micButtonActive,
                    pressed && styles.pressed,
                  ]}>
                  <RevIcon
                    ios="mic.fill"
                    android="mic"
                    size={21}
                    color={RevCheckColors.white}
                    fallbackGlyph="MIC"
                  />
                  <View style={styles.micTextCol}>
                    <Text style={styles.micButtonTitle}>
                      {isScanningAudio
                        ? `Listening... (${elapsedSeconds.toFixed(1)}s)`
                        : 'Listen to Engine (6s)'}
                    </Text>
                    <Text style={styles.micButtonSub}>
                      {isScanningAudio
                        ? 'Tap to analyze captured audio now'
                        : 'Live expo-audio acoustic classifier'}
                    </Text>
                  </View>
                </Pressable>
              </View>

              {/* Vision Scan + Cycling Simulate Fault Demo */}
              <View style={styles.secondaryScanRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={onOpenCameraModal}
                  style={({ pressed }) => [styles.visionButton, pressed && styles.pressed]}>
                  <RevIcon
                    ios="camera.viewfinder"
                    android="camera_alt"
                    size={16}
                    color={RevCheckColors.violet}
                    fallbackGlyph="CAM"
                  />
                  <Text style={styles.visionButtonText}>Scan Warning Light</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={handleSimulateFaultDemo}
                  style={({ pressed }) => [styles.demoButton, pressed && styles.pressed]}>
                  <RevIcon
                    ios="bolt.fill"
                    android="bolt"
                    size={15}
                    color={RevCheckColors.amberText}
                    fallbackGlyph="*"
                  />
                  <Text style={styles.demoButtonText}>
                    Simulate Fault Demo ({demoIndex + 1}/{ACOUSTIC_SCENARIOS.length})
                  </Text>
                </Pressable>
              </View>
            </View>

            {micStatusMessage && (
              <View style={styles.noticeBanner}>
                <Text style={styles.noticeText}>{micStatusMessage}</Text>
              </View>
            )}

            {/* AI Diagnostic Result Card: Peach Summary + Coral-to-Violet Gradient Explanation */}
            {diagnostic ? (
              <View style={styles.diagnosticCard}>
                <View style={styles.diagHeader}>
                  <View
                    style={[
                      styles.diagBadge,
                      diagnostic.isCritical ? styles.diagBadgeCritical : styles.diagBadgeNormal,
                    ]}>
                    <RevIcon
                      ios={
                        diagnostic.isCritical
                          ? 'exclamationmark.triangle.fill'
                          : 'checkmark.circle.fill'
                      }
                      android={diagnostic.isCritical ? 'warning' : 'check_circle'}
                      size={13}
                      color={RevCheckColors.white}
                      fallbackGlyph="!"
                    />
                    <Text style={styles.diagBadgeText}>{diagnostic.badgeText}</Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => onSetDiagnostic(null)}
                    style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}>
                    <Text style={styles.clearBtnText}>Clear</Text>
                  </Pressable>
                </View>

                {/* Soft Peach Summary Card */}
                <View style={styles.peachSummaryCard}>
                  <Text style={styles.diagFieldLabel}>Detected Fault</Text>
                  <Text style={styles.diagFaultValue}>{diagnostic.detectedFault}</Text>
                  <Text style={styles.diagSummary}>{diagnostic.summary}</Text>

                  <View style={styles.diagMetricsRow}>
                    <View style={styles.diagMetricBox}>
                      <Text style={styles.diagFieldLabel}>Signature</Text>
                      <Text style={styles.diagMetricValue}>{diagnostic.frequencySignature}</Text>
                    </View>
                    <View style={styles.diagMetricBox}>
                      <Text style={styles.diagFieldLabel}>Bengaluru Estimate</Text>
                      <Text style={styles.diagEstimateValue}>{diagnostic.repairEstimate}</Text>
                    </View>
                  </View>
                </View>

                {/* Coral-to-Violet Gradient Explanation Box */}
                <LinearGradient
                  colors={[RevCheckColors.coral, RevCheckColors.violet]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.gradientExplanationBox}>
                  <View style={styles.gradientHeaderRow}>
                    <RevIcon
                      ios="waveform"
                      android="graphic_eq"
                      size={14}
                      color={RevCheckColors.white}
                      fallbackGlyph="AI"
                    />
                    <Text style={styles.gradientTitle}>AI Diagnostic Explanation</Text>
                  </View>
                  <Text style={styles.gradientBody}>{diagnostic.explanation}</Text>
                </LinearGradient>

                <View style={styles.diagActionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void handleToggleAudioScan()}
                    style={({ pressed }) => [styles.rescanBtn, pressed && styles.pressed]}>
                    <RevIcon
                      ios="arrow.clockwise"
                      android="refresh"
                      size={14}
                      color={RevCheckColors.violet}
                      fallbackGlyph="R"
                    />
                    <Text style={styles.rescanBtnText}>Re-scan</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    onPress={onRequestDispatch}
                    style={({ pressed }) => [styles.requestBtn, pressed && styles.pressed]}>
                    <RevIcon
                      ios="wrench.and.screwdriver.fill"
                      android="build"
                      size={15}
                      color={RevCheckColors.white}
                      fallbackGlyph=">"
                    />
                    <Text style={styles.requestBtnText}>Request Mechanic to Pin</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              /* Car Won't Start? Silent Triage + Quick Dispatch CTA */
              <View style={styles.quickCardsStack}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onChangeMode('triage')}
                  style={({ pressed }) => [styles.triagePromoCard, pressed && styles.pressed]}>
                  <View style={styles.triagePromoIcon}>
                    <RevIcon
                      ios="bolt.fill"
                      android="bolt"
                      size={18}
                      color={RevCheckColors.white}
                      fallbackGlyph="!"
                    />
                  </View>
                  <View style={styles.triagePromoTextCol}>
                    <Text style={styles.triagePromoTitle}>
                      Car Won&apos;t Start? Open Silent Triage
                    </Text>
                    <Text style={styles.triagePromoSub}>
                      3-step Battery, Starter Relay &amp; Fuel/Spark check
                    </Text>
                  </View>
                  <View style={styles.triagePromoArrow}>
                    <Text style={styles.triagePromoArrowText}>3 Steps</Text>
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={onRequestDispatch}
                  style={({ pressed }) => [styles.directDispatchBar, pressed && styles.pressed]}>
                  <View style={styles.directDispatchLeft}>
                    <Text style={styles.directDispatchTitle}>
                      Dispatch {selectedMechanic.name} directly
                    </Text>
                    <Text style={styles.directDispatchSub}>
                      {selectedMechanic.specialty} • {selectedMechanic.etaMinutes} mins away
                    </Text>
                  </View>
                  <View style={styles.directDispatchCta}>
                    <Text style={styles.directDispatchCtaText}>Request Mechanic to Pin</Text>
                  </View>
                </Pressable>
              </View>
            )}
          </>
        )}

        {mode === 'triage' && (
          <SilentTriageWizard
            onBackToScan={() => onChangeMode('scan')}
            onDiagnosticReady={(result, autoDispatch) => {
              applyDiagnosticResult(result);
              if (autoDispatch) {
                onRequestDispatch();
              } else {
                onChangeMode('scan');
              }
            }}
          />
        )}

        {mode === 'dispatch' && (
          /* Mode B — Mechanic Dispatch Card */
          <View style={styles.dispatchContainer}>
            <View style={styles.dispatchStatusRow}>
              <View
                style={[
                  styles.dispatchPill,
                  dispatchStatus === 'completed' && styles.dispatchPillCompleted,
                ]}>
                <View
                  style={[
                    styles.dispatchPulseDot,
                    dispatchStatus === 'completed' && styles.dispatchPulseDotDone,
                  ]}
                />
                <Text style={styles.dispatchPillText}>{dispatchLabel}</Text>
              </View>
              <Text style={styles.etaHeadline}>
                {dispatchStatus === 'completed'
                  ? 'Done'
                  : dispatchStatus === 'arrived'
                    ? '0m 00s'
                    : `ETA ${etaFormatted}`}
              </Text>
            </View>

            {/* Assigned Mechanic Card (Royal Violet Avatar + Crisp White Surface) */}
            <View style={styles.mechanicCard}>
              <View style={styles.mechanicAvatar}>
                <RevIcon
                  ios="wrench.and.screwdriver.fill"
                  android="build"
                  size={20}
                  color={RevCheckColors.white}
                  fallbackGlyph="M"
                />
              </View>
              <View style={styles.mechanicInfo}>
                <View style={styles.mechanicNameRow}>
                  <Text style={styles.mechanicName}>{selectedMechanic.name}</Text>
                  <View style={styles.ratingBadge}>
                    <RevIcon
                      ios="star.fill"
                      android="star"
                      size={11}
                      color={RevCheckColors.coral}
                      fallbackGlyph="*"
                    />
                    <Text style={styles.ratingText}>{selectedMechanic.rating.toFixed(1)}</Text>
                  </View>
                </View>
                <Text style={styles.mechanicSpecialty}>
                  {selectedMechanic.specialty} • {selectedMechanic.vehicleRig}
                </Text>
                <Text style={styles.mechanicPlate}>
                  {selectedMechanic.plateNumber} • {selectedMechanic.distanceKm} km away
                </Text>
              </View>
            </View>

            {/* Attached Diagnostic Summary in Soft Peach */}
            <View style={styles.dispatchQuoteCard}>
              <View style={styles.dispatchQuoteRow}>
                <Text style={styles.dispatchQuoteLabel}>DIAGNOSTIC ATTACHED</Text>
                <Text style={styles.dispatchQuoteValue}>
                  {diagnostic?.repairEstimate ?? '₹850 – ₹1,400 parts + labor'}
                </Text>
              </View>
              <Text numberOfLines={2} style={styles.dispatchQuoteFault}>
                {diagnostic?.detectedFault ??
                  'On-site 12-point acoustic & OBD inspection at pickup pin'}
              </Text>
            </View>

            {/* Quick Contact Actions (Soft Lavender & Warm Amber) */}
            <View style={styles.contactRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  setDispatchFeedback(
                    `Masked call connected with ${selectedMechanic.name} (+91 80-XXXX-4821).`,
                  )
                }
                style={({ pressed }) => [styles.contactBtnLavender, pressed && styles.pressed]}>
                <RevIcon
                  ios="phone.fill"
                  android="phone"
                  size={15}
                  color={RevCheckColors.violet}
                  fallbackGlyph="P"
                />
                <Text style={styles.contactBtnLavenderText}>Call {selectedMechanic.name}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  setDispatchFeedback(
                    `Sent live Bengaluru pin & ${diagnostic ? 'AI diagnostic report' : 'vehicle details'} to ${selectedMechanic.name}.`,
                  )
                }
                style={({ pressed }) => [styles.contactBtnAmber, pressed && styles.pressed]}>
                <RevIcon
                  ios="message.fill"
                  android="chat"
                  size={15}
                  color={RevCheckColors.amberText}
                  fallbackGlyph="M"
                />
                <Text style={styles.contactBtnAmberText}>Share Fault Log</Text>
              </Pressable>
            </View>

            {dispatchFeedback && (
              <View style={styles.feedbackBanner}>
                <Text style={styles.feedbackText}>{dispatchFeedback}</Text>
              </View>
            )}

            {/* Cancel / Complete Toggle */}
            <View style={styles.toggleWrapper}>
              <Text style={styles.toggleCaption}>DISPATCH STATUS CONTROL</Text>
              <View style={styles.cancelCompleteToggle}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setDispatchFeedback(null);
                    onCancelDispatch();
                  }}
                  style={({ pressed }) => [
                    styles.toggleOption,
                    styles.cancelOption,
                    pressed && styles.pressed,
                  ]}>
                  <RevIcon
                    ios="xmark"
                    android="cancel"
                    size={15}
                    color={RevCheckColors.coralDark}
                    fallbackGlyph="X"
                  />
                  <Text style={styles.cancelOptionText}>Cancel</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setDispatchFeedback(
                      dispatchStatus === 'completed'
                        ? `Resumed live dispatch tracking for ${selectedMechanic.name}.`
                        : `Job marked complete with ${selectedMechanic.name}. Bengaluru fair receipt saved.`,
                    );
                    onToggleCompleteDispatch();
                  }}
                  style={({ pressed }) => [
                    styles.toggleOption,
                    dispatchStatus === 'completed'
                      ? styles.completeOptionActive
                      : styles.completeOption,
                    pressed && styles.pressed,
                  ]}>
                  <RevIcon
                    ios="checkmark.circle.fill"
                    android="check_circle"
                    size={15}
                    color={RevCheckColors.white}
                    fallbackGlyph="OK"
                  />
                  <Text style={styles.completeOptionText}>
                    {dispatchStatus === 'completed' ? 'Completed (Tap to Resume)' : 'Complete'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: RevCheckColors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: RevCheckColors.border,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -6 },
    elevation: 18,
  },
  standaloneSheet: {
    position: 'relative',
    left: undefined,
    right: undefined,
    bottom: undefined,
    flex: 1,
    height: undefined,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
  dragZone: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: RevCheckColors.border,
    gap: 8,
  },
  handleHitbox: {
    alignItems: 'center',
    paddingVertical: 5,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  modeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modeTabs: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: RevCheckColors.cardWhite,
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    gap: 3,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 11,
  },
  modeTabActive: {
    backgroundColor: RevCheckColors.violet,
  },
  modeTabActiveCoral: {
    backgroundColor: RevCheckColors.coral,
  },
  modeTabText: {
    color: RevCheckColors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  modeTabTextActive: {
    color: RevCheckColors.white,
  },
  zoneTag: {
    backgroundColor: RevCheckColors.lavender,
    borderWidth: 1,
    borderColor: RevCheckColors.lavenderBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  zoneTagText: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '800',
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 24,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    color: RevCheckColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  sectionSubLabel: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '800',
  },
  mechanicStrip: {
    gap: 8,
  },
  mechChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  mechChipActive: {
    borderColor: RevCheckColors.violet,
    backgroundColor: RevCheckColors.violet,
  },
  mechDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  mechChipName: {
    color: RevCheckColors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  mechChipNameActive: {
    color: RevCheckColors.white,
  },
  mechChipEta: {
    color: RevCheckColors.coral,
    fontSize: 11,
    fontWeight: '800',
  },
  mechChipEtaActive: {
    color: RevCheckColors.lavender,
  },
  scannerCard: {
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    borderRadius: 20,
    padding: 13,
    gap: 11,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  scannerCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  scannerTitleCol: {
    flex: 1,
    gap: 1,
  },
  scannerTitle: {
    color: RevCheckColors.textPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
  scannerSubtitle: {
    color: RevCheckColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusBadgeReady: {
    backgroundColor: RevCheckColors.lavender,
  },
  statusBadgeCritical: {
    backgroundColor: RevCheckColors.coral,
  },
  statusBadgeNormal: {
    backgroundColor: RevCheckColors.violet,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  statusBadgeTextViolet: {
    color: RevCheckColors.violet,
  },
  statusBadgeTextLight: {
    color: RevCheckColors.white,
  },
  micWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  micPulseRing: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: RevCheckColors.coral,
  },
  micButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: RevCheckColors.coral,
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  micButtonActive: {
    backgroundColor: RevCheckColors.violet,
  },
  micTextCol: {
    flex: 1,
    gap: 2,
  },
  micButtonTitle: {
    color: RevCheckColors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  micButtonSub: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontSize: 11,
    fontWeight: '600',
  },
  secondaryScanRow: {
    flexDirection: 'row',
    gap: 8,
  },
  visionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: RevCheckColors.lavender,
    borderWidth: 1,
    borderColor: RevCheckColors.lavenderBorder,
    borderRadius: 13,
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  visionButtonText: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '800',
  },
  demoButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: RevCheckColors.amber,
    borderWidth: 1,
    borderColor: RevCheckColors.amberBorder,
    borderRadius: 13,
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  demoButtonText: {
    color: RevCheckColors.amberText,
    fontSize: 11,
    fontWeight: '800',
  },
  noticeBanner: {
    backgroundColor: RevCheckColors.peach,
    borderWidth: 1,
    borderColor: RevCheckColors.peachBorder,
    borderRadius: 12,
    padding: 10,
  },
  noticeText: {
    color: RevCheckColors.coralDark,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
  },
  diagnosticCard: {
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    borderRadius: 20,
    padding: 14,
    gap: 11,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  diagHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  diagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  diagBadgeCritical: {
    backgroundColor: RevCheckColors.coral,
  },
  diagBadgeNormal: {
    backgroundColor: RevCheckColors.violet,
  },
  diagBadgeText: {
    color: RevCheckColors.white,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  clearBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  clearBtnText: {
    color: RevCheckColors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  peachSummaryCard: {
    backgroundColor: RevCheckColors.peach,
    borderWidth: 1,
    borderColor: RevCheckColors.peachBorder,
    borderRadius: 16,
    padding: 12,
    gap: 7,
  },
  diagFieldLabel: {
    color: RevCheckColors.coralDark,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  diagFaultValue: {
    color: RevCheckColors.textPrimary,
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 20,
  },
  diagSummary: {
    color: RevCheckColors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  diagMetricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  diagMetricBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 12,
    padding: 9,
    gap: 3,
  },
  diagMetricValue: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 15,
  },
  diagEstimateValue: {
    color: RevCheckColors.coralDark,
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 16,
  },
  gradientExplanationBox: {
    borderRadius: 16,
    padding: 13,
    gap: 6,
  },
  gradientHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gradientTitle: {
    color: RevCheckColors.white,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  gradientBody: {
    color: 'rgba(255, 255, 255, 0.94)',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  diagActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  rescanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: RevCheckColors.lavender,
    borderWidth: 1,
    borderColor: RevCheckColors.lavenderBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rescanBtnText: {
    color: RevCheckColors.violet,
    fontSize: 13,
    fontWeight: '800',
  },
  requestBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: RevCheckColors.coral,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 12,
  },
  requestBtnText: {
    color: RevCheckColors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  quickCardsStack: {
    gap: 9,
  },
  triagePromoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: RevCheckColors.amber,
    borderWidth: 1,
    borderColor: RevCheckColors.amberBorder,
    borderRadius: 16,
    padding: 12,
  },
  triagePromoIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: RevCheckColors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triagePromoTextCol: {
    flex: 1,
    gap: 2,
  },
  triagePromoTitle: {
    color: RevCheckColors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  triagePromoSub: {
    color: RevCheckColors.amberText,
    fontSize: 11,
    fontWeight: '600',
  },
  triagePromoArrow: {
    backgroundColor: RevCheckColors.cardWhite,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  triagePromoArrowText: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '800',
  },
  directDispatchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    borderRadius: 16,
    padding: 12,
  },
  directDispatchLeft: {
    flex: 1,
    gap: 2,
  },
  directDispatchTitle: {
    color: RevCheckColors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  directDispatchSub: {
    color: RevCheckColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  directDispatchCta: {
    backgroundColor: RevCheckColors.coral,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  directDispatchCtaText: {
    color: RevCheckColors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  dispatchContainer: {
    gap: 12,
  },
  dispatchStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dispatchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: RevCheckColors.violet,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  dispatchPillCompleted: {
    backgroundColor: RevCheckColors.emerald,
  },
  dispatchPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: RevCheckColors.coral,
  },
  dispatchPulseDotDone: {
    backgroundColor: RevCheckColors.white,
  },
  dispatchPillText: {
    color: RevCheckColors.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  etaHeadline: {
    color: RevCheckColors.coral,
    fontSize: 18,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  mechanicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    borderRadius: 18,
    padding: 13,
  },
  mechanicAvatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: RevCheckColors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mechanicInfo: {
    flex: 1,
    gap: 3,
  },
  mechanicNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mechanicName: {
    color: RevCheckColors.textPrimary,
    fontSize: 16,
    fontWeight: '900',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: RevCheckColors.peach,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ratingText: {
    color: RevCheckColors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  mechanicSpecialty: {
    color: RevCheckColors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  mechanicPlate: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '700',
  },
  dispatchQuoteCard: {
    backgroundColor: RevCheckColors.peach,
    borderWidth: 1,
    borderColor: RevCheckColors.peachBorder,
    borderRadius: 16,
    padding: 12,
    gap: 4,
  },
  dispatchQuoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dispatchQuoteLabel: {
    color: RevCheckColors.coralDark,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  dispatchQuoteValue: {
    color: RevCheckColors.violet,
    fontSize: 12,
    fontWeight: '900',
  },
  dispatchQuoteFault: {
    color: RevCheckColors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  contactRow: {
    flexDirection: 'row',
    gap: 10,
  },
  contactBtnLavender: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: RevCheckColors.lavender,
    borderWidth: 1,
    borderColor: RevCheckColors.lavenderBorder,
    borderRadius: 14,
    paddingVertical: 12,
  },
  contactBtnLavenderText: {
    color: RevCheckColors.violet,
    fontSize: 12,
    fontWeight: '800',
  },
  contactBtnAmber: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: RevCheckColors.amber,
    borderWidth: 1,
    borderColor: RevCheckColors.amberBorder,
    borderRadius: 14,
    paddingVertical: 12,
  },
  contactBtnAmberText: {
    color: RevCheckColors.amberText,
    fontSize: 12,
    fontWeight: '800',
  },
  feedbackBanner: {
    backgroundColor: RevCheckColors.lavender,
    borderWidth: 1,
    borderColor: RevCheckColors.lavenderBorder,
    borderRadius: 12,
    padding: 10,
  },
  feedbackText: {
    color: RevCheckColors.violet,
    fontSize: 12,
    fontWeight: '700',
  },
  toggleWrapper: {
    gap: 7,
  },
  toggleCaption: {
    color: RevCheckColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  cancelCompleteToggle: {
    flexDirection: 'row',
    gap: 10,
  },
  toggleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 14,
    paddingVertical: 13,
    borderWidth: 1,
  },
  cancelOption: {
    backgroundColor: RevCheckColors.peach,
    borderColor: RevCheckColors.peachBorder,
  },
  cancelOptionText: {
    color: RevCheckColors.coralDark,
    fontSize: 13,
    fontWeight: '800',
  },
  completeOption: {
    backgroundColor: RevCheckColors.coral,
    borderColor: RevCheckColors.coral,
  },
  completeOptionActive: {
    backgroundColor: RevCheckColors.violet,
    borderColor: RevCheckColors.violet,
  },
  completeOptionText: {
    color: RevCheckColors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.8,
  },
});
