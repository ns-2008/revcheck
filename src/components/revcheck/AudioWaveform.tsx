import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { RevCheckColors } from '@/data/revcheck';

const BAR_COUNT = 24;
const BAR_INDICES = Array.from({ length: BAR_COUNT }, (_, i) => i);

interface WaveformBarProps {
  index: number;
  isRecording: boolean;
  normalizedLevel: number;
  tick: number;
}

function WaveformBar({ index, isRecording, normalizedLevel, tick }: WaveformBarProps) {
  const height = useSharedValue(8);

  useEffect(() => {
    if (!isRecording) {
      const idleWave = 8 + Math.round(Math.sin(index * 0.65) * 4 + 4);
      height.set(withTiming(idleWave, { duration: 240 }));
      return;
    }

    const centerBias = 1 - Math.abs(index - (BAR_COUNT - 1) / 2) / (BAR_COUNT / 2);
    const harmonic = 0.45 + 0.55 * Math.abs(Math.sin(tick * 0.85 + index * 0.72));
    const energy = Math.max(0.18, normalizedLevel);
    const target = Math.min(
      48,
      Math.max(8, Math.round((10 + 38 * energy * harmonic) * (0.55 + 0.45 * centerBias))),
    );

    height.set(
      withTiming(target, {
        duration: 95,
        easing: Easing.out(Easing.quad),
      }),
    );
  }, [height, index, isRecording, normalizedLevel, tick]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: height.get(),
  }));

  const isPeakBand = isRecording && index >= 10 && index <= 15;

  return (
    <Animated.View
      style={[
        styles.bar,
        animatedStyle,
        {
          backgroundColor: isRecording
            ? isPeakBand
              ? RevCheckColors.coral
              : '#8DA2BF'
            : RevCheckColors.viewfinderBorder,
        },
      ]}
    />
  );
}

interface AudioWaveformProps {
  isRecording: boolean;
  elapsedSeconds: number;
  durationLimitSeconds: number;
  meteringDb?: number;
  tick: number;
}

export function AudioWaveform({
  isRecording,
  elapsedSeconds,
  durationLimitSeconds,
  meteringDb,
  tick,
}: AudioWaveformProps) {
  const clampedDb = typeof meteringDb === 'number' ? Math.max(-65, Math.min(0, meteringDb)) : -42;
  const normalizedLevel = isRecording ? (clampedDb + 65) / 65 : 0;
  const progressPct = Math.min(100, Math.round((elapsedSeconds / durationLimitSeconds) * 100));

  return (
    <View style={styles.viewfinderFrame}>
      {/* Subtle viewfinder corner markers */}
      <View style={[styles.corner, styles.tl]} />
      <View style={[styles.corner, styles.tr]} />
      <View style={[styles.corner, styles.bl]} />
      <View style={[styles.corner, styles.br]} />

      <View style={styles.header}>
        <View style={styles.statusRow}>
          <View style={[styles.dot, isRecording && styles.dotActive]} />
          <Text style={styles.label}>
            {isRecording ? 'LIVE ACOUSTIC SCAN' : 'ENGINE SOUND WAVEFORM'}
          </Text>
        </View>
        <Text style={styles.timer}>
          {elapsedSeconds.toFixed(1)}s / {durationLimitSeconds.toFixed(0)}s
        </Text>
      </View>

      <View style={styles.barsContainer}>
        {BAR_INDICES.map((index) => (
          <WaveformBar
            key={index}
            index={index}
            isRecording={isRecording}
            normalizedLevel={normalizedLevel}
            tick={tick}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
        <Text style={styles.dbText}>
          {isRecording
            ? `${Math.round(clampedDb)} dBFS • Classifying idle, knock & belt bands`
            : 'Hold phone 15cm near engine bay or tap Simulate Fault Demo'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewfinderFrame: {
    position: 'relative',
    backgroundColor: RevCheckColors.viewfinder,
    borderWidth: 1.5,
    borderColor: RevCheckColors.viewfinderBorder,
    borderRadius: 18,
    padding: 13,
    gap: 10,
  },
  corner: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderColor: RevCheckColors.coral,
  },
  tl: {
    top: 6,
    left: 6,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 5,
  },
  tr: {
    top: 6,
    right: 6,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 5,
  },
  bl: {
    bottom: 6,
    left: 6,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 5,
  },
  br: {
    bottom: 6,
    right: 6,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#3A4250',
  },
  dotActive: {
    backgroundColor: RevCheckColors.coral,
  },
  label: {
    color: RevCheckColors.violet,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  timer: {
    color: RevCheckColors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  barsContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  bar: {
    width: 5,
    borderRadius: 999,
  },
  footer: {
    gap: 6,
  },
  progressTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: RevCheckColors.viewfinderElevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: RevCheckColors.coral,
  },
  dbText: {
    color: RevCheckColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
});
