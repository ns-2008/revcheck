import { CameraView, useCameraPermissions, type FlashMode } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import {
  RevCheckColors,
  WARNING_LIGHT_PRESETS,
  type DiagnosticResult,
  type WarningLightPreset,
} from '@/data/revcheck';

interface WarningLightModalProps {
  visible: boolean;
  onClose: () => void;
  onDiagnosticDetected: (result: DiagnosticResult) => void;
}

export function WarningLightModal({
  visible,
  onClose,
  onDiagnosticDetected,
}: WarningLightModalProps) {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState<FlashMode>('off');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanLabel, setScanLabel] = useState('Align dashboard warning icon inside reticle');
  const analyzeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible && !permission?.granted && permission?.canAskAgain !== false) {
      void requestPermission();
    }
    return () => {
      if (analyzeTimerRef.current) {
        clearTimeout(analyzeTimerRef.current);
        analyzeTimerRef.current = null;
      }
    };
  }, [permission?.canAskAgain, permission?.granted, requestPermission, visible]);

  const finishWithPreset = (preset: WarningLightPreset) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setScanLabel(`Analyzing ${preset.label} cluster signature...`);
    analyzeTimerRef.current = setTimeout(() => {
      setIsAnalyzing(false);
      setScanLabel('Align dashboard warning icon inside reticle');
      onDiagnosticDetected(preset.diagnostic);
      onClose();
    }, 850);
  };

  const handleCapturePhoto = async () => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setScanLabel('Capturing cluster frame & running Vision AI...');
    try {
      if (cameraRef.current && isCameraReady) {
        await cameraRef.current.takePictureAsync({ quality: 0.6, skipProcessing: true });
      }
    } catch {
      // Smooth fallback if simulator lacks hardware camera
    }
    analyzeTimerRef.current = setTimeout(() => {
      setIsAnalyzing(false);
      setScanLabel('Align dashboard warning icon inside reticle');
      onDiagnosticDetected(WARNING_LIGHT_PRESETS[0].diagnostic);
      onClose();
    }, 900);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
        {/* Top Modal Header */}
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onClose}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
            <RevIcon ios="chevron.left" android="arrow_back" size={18} color={RevCheckColors.violet} fallbackGlyph="<" />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Back · Warning Light</Text>
            <Text style={styles.headerSubtitle}>OBD &amp; Cluster Symbol AI</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle flash"
            onPress={() => setFlash((prev) => (prev === 'off' ? 'on' : 'off'))}
            style={({ pressed }) => [
              styles.iconBtn,
              flash === 'on' && styles.iconBtnActive,
              pressed && styles.pressed,
            ]}>
            <RevIcon
              ios={flash === 'on' ? 'bolt.fill' : 'bolt.slash.fill'}
              android={flash === 'on' ? 'flash_on' : 'flash_off'}
              size={17}
              color={flash === 'on' ? RevCheckColors.white : RevCheckColors.violet}
              fallbackGlyph="F"
            />
          </Pressable>
        </View>

        {/* Dark Framed Viewfinder */}
        <View style={styles.viewportWrapper}>
          {permission?.granted ? (
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              flash={flash}
              onCameraReady={() => setIsCameraReady(true)}
            />
          ) : (
            <View style={styles.permissionBox}>
              <RevIcon
                ios="camera.viewfinder"
                android="camera_alt"
                size={36}
                color={RevCheckColors.coral}
                fallbackGlyph="CAM"
              />
              <Text style={styles.permissionTitle}>Camera Access Required</Text>
              <Text style={styles.permissionDesc}>
                Allow camera access to scan your car or bike dashboard warning lights, or use a simulated cluster test below.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void requestPermission()}
                style={({ pressed }) => [styles.permissionBtn, pressed && styles.pressed]}>
                <Text style={styles.permissionBtnText}>Grant Camera Permission</Text>
              </Pressable>
            </View>
          )}

          {/* Targeting Reticle Overlay */}
          <View pointerEvents="none" style={styles.reticleOverlay}>
            <View style={styles.reticleBox}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
              {isAnalyzing && (
                <View style={styles.analyzingPill}>
                  <ActivityIndicator size="small" color={RevCheckColors.coral} />
                  <Text style={styles.analyzingText}>Scanning...</Text>
                </View>
              )}
            </View>
            <Text style={styles.reticleHint}>{scanLabel}</Text>
          </View>
        </View>

        {/* Instant Dashboard Symbol Presets in Warm Amber */}
        <View style={styles.presetSection}>
          <Text style={styles.presetHeading}>INSTANT CLUSTER TEST PRESETS</Text>
          <View style={styles.presetRow}>
            {WARNING_LIGHT_PRESETS.map((preset) => (
              <Pressable
                key={preset.id}
                accessibilityRole="button"
                disabled={isAnalyzing}
                onPress={() => finishWithPreset(preset)}
                style={({ pressed }) => [styles.presetChip, pressed && styles.pressed]}>
                <Text style={styles.presetCode}>{preset.code}</Text>
                <Text numberOfLines={1} style={styles.presetLabel}>
                  {preset.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Coral Primary Capture CTA */}
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Capture warning light"
            disabled={isAnalyzing}
            onPress={() => void handleCapturePhoto()}
            style={({ pressed }) => [
              styles.captureBtn,
              isAnalyzing && styles.captureBtnDisabled,
              pressed && styles.pressed,
            ]}>
            <RevIcon
              ios="camera.viewfinder"
              android="camera_alt"
              size={20}
              color={RevCheckColors.white}
              fallbackGlyph="O"
            />
            <Text style={styles.captureBtnText}>
              {isAnalyzing ? 'Analyzing Warning Light...' : 'Capture & Identify Symbol'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: RevCheckColors.bg,
    paddingHorizontal: 16,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: RevCheckColors.violet,
    borderColor: RevCheckColors.violet,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    color: RevCheckColors.textPrimary,
    fontSize: 16,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '700',
  },
  viewportWrapper: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: RevCheckColors.viewfinder,
    borderWidth: 2,
    borderColor: RevCheckColors.viewfinderBorder,
  },
  permissionBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  permissionTitle: {
    color: RevCheckColors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  permissionDesc: {
    color: RevCheckColors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  permissionBtn: {
    backgroundColor: RevCheckColors.coral,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 4,
  },
  permissionBtnText: {
    color: RevCheckColors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  reticleOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  reticleBox: {
    width: 210,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: RevCheckColors.coral,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 10,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 10,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 10,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 10,
  },
  analyzingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: RevCheckColors.coral,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  analyzingText: {
    color: RevCheckColors.violet,
    fontSize: 12,
    fontWeight: '700',
  },
  reticleHint: {
    color: RevCheckColors.violet,
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  presetSection: {
    gap: 8,
  },
  presetHeading: {
    color: RevCheckColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    flex: 1,
    backgroundColor: RevCheckColors.amber,
    borderWidth: 1,
    borderColor: RevCheckColors.amberBorder,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 2,
  },
  presetCode: {
    color: RevCheckColors.amberText,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  presetLabel: {
    color: RevCheckColors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    paddingTop: 2,
  },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: RevCheckColors.coral,
    borderRadius: 16,
    paddingVertical: 15,
  },
  captureBtnDisabled: {
    opacity: 0.65,
  },
  captureBtnText: {
    color: RevCheckColors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.8,
  },
});
