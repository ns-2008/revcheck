import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RevIcon } from '@/components/revcheck/Icon';
import {
  RevCheckColors,
  SILENT_TRIAGE_STEPS,
  buildTriageDiagnostic,
  type DiagnosticResult,
} from '@/data/revcheck';

interface SilentTriageWizardProps {
  onDiagnosticReady: (diagnostic: DiagnosticResult, autoDispatch: boolean) => void;
  onBackToScan: () => void;
}

export function SilentTriageWizard({
  onDiagnosticReady,
  onBackToScan,
}: SilentTriageWizardProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [selections, setSelections] = useState<Record<string, string>>({
    battery: SILENT_TRIAGE_STEPS[0].options[1].id,
    relay: SILENT_TRIAGE_STEPS[1].options[0].id,
    fuel_spark: SILENT_TRIAGE_STEPS[2].options[1].id,
  });

  const activeStep = SILENT_TRIAGE_STEPS[currentStepIndex];
  const selectedOptionId = selections[activeStep.id];

  const handleSelectOption = (optionId: string) => {
    setSelections((prev) => ({
      ...prev,
      [activeStep.id]: optionId,
    }));
  };

  const handleNextOrFinish = (autoDispatch: boolean) => {
    if (currentStepIndex < SILENT_TRIAGE_STEPS.length - 1 && !autoDispatch) {
      setCurrentStepIndex((prev) => prev + 1);
      return;
    }
    const result = buildTriageDiagnostic(selections);
    onDiagnosticReady(result, autoDispatch);
  };

  const isBatteryStep = activeStep.cardTheme === 'violet';
  const isAmberStep = activeStep.cardTheme === 'amber';

  return (
    <View style={styles.container}>
      {/* Wizard Title & Step Indicator */}
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.eyebrow}>CAR WON&apos;T START? • SILENT TRIAGE</Text>
          <Text style={styles.heading}>3-Step No-Start Diagnostic</Text>
        </View>
        <View style={styles.stepPill}>
          <Text style={styles.stepPillText}>
            Step {activeStep.stepNumber} / {SILENT_TRIAGE_STEPS.length}
          </Text>
        </View>
      </View>

      {/* Interactive Step Selector Strip */}
      <View style={styles.stepperRow}>
        {SILENT_TRIAGE_STEPS.map((step, index) => {
          const isCurrent = index === currentStepIndex;
          const isCompleted = index < currentStepIndex;
          return (
            <Pressable
              key={step.id}
              accessibilityRole="button"
              onPress={() => setCurrentStepIndex(index)}
              style={[
                styles.stepperItem,
                isCurrent && styles.stepperItemCurrent,
                isCompleted && styles.stepperItemDone,
              ]}>
              <Text
                numberOfLines={1}
                style={[
                  styles.stepperNumber,
                  (isCurrent || isCompleted) && styles.stepperNumberActive,
                ]}>
                {step.stepNumber}. {step.title.split(' ')[0]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Active Triage Card (Royal Violet for Battery, Warm Amber for Relay, Soft Peach for Fuel/Spark) */}
      <View
        style={[
          styles.stepCard,
          isBatteryStep && styles.stepCardViolet,
          isAmberStep && styles.stepCardAmber,
          !isBatteryStep && !isAmberStep && styles.stepCardPeach,
        ]}>
        <View style={styles.cardTopRow}>
          <View
            style={[
              styles.cardBadge,
              isBatteryStep
                ? styles.cardBadgeOnViolet
                : isAmberStep
                  ? styles.cardBadgeAmber
                  : styles.cardBadgePeach,
            ]}>
            <Text
              style={[
                styles.cardBadgeText,
                isBatteryStep
                  ? styles.cardBadgeTextLight
                  : isAmberStep
                    ? styles.cardBadgeTextAmber
                    : styles.cardBadgeTextCoral,
              ]}>
              {activeStep.badge}
            </Text>
          </View>
          <Text style={[styles.cardSubtitle, isBatteryStep && styles.textOnVioletMuted]}>
            {activeStep.subtitle}
          </Text>
        </View>

        <Text style={[styles.cardTitle, isBatteryStep && styles.textOnViolet]}>
          {activeStep.title}
        </Text>
        <Text style={[styles.cardPrompt, isBatteryStep && styles.textOnVioletMuted]}>
          {activeStep.prompt}
        </Text>

        {/* Symptom Options */}
        <View style={styles.optionsList}>
          {activeStep.options.map((option) => {
            const isSelected = selectedOptionId === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                onPress={() => handleSelectOption(option.id)}
                style={({ pressed }) => [
                  styles.optionRow,
                  isBatteryStep
                    ? isSelected
                      ? styles.optionOnVioletSelected
                      : styles.optionOnViolet
                    : isSelected
                      ? styles.optionLightSelected
                      : styles.optionLight,
                  pressed && styles.pressed,
                ]}>
                <View
                  style={[
                    styles.radioOuter,
                    isBatteryStep && styles.radioOuterViolet,
                    isSelected && styles.radioOuterSelected,
                  ]}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
                <View style={styles.optionTextCol}>
                  <Text
                    style={[
                      styles.optionLabel,
                      isBatteryStep && styles.textOnViolet,
                    ]}>
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      styles.optionDetail,
                      isBatteryStep && styles.textOnVioletMuted,
                    ]}>
                    {option.detail}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Wizard Navigation Actions */}
      <View style={styles.actionsRow}>
        {currentStepIndex > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setCurrentStepIndex((prev) => Math.max(0, prev - 1))}
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
            <Text style={styles.secondaryBtnText}>Previous</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={onBackToScan}
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
            <Text style={styles.secondaryBtnText}>AI Scanner</Text>
          </Pressable>
        )}

        {currentStepIndex < SILENT_TRIAGE_STEPS.length - 1 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => handleNextOrFinish(false)}
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
            <Text style={styles.primaryBtnText}>Next Step</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => handleNextOrFinish(false)}
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
            <RevIcon
              ios="bolt.fill"
              android="bolt"
              size={15}
              color={RevCheckColors.white}
              fallbackGlyph="!"
            />
            <Text style={styles.primaryBtnText}>Generate Diagnosis</Text>
          </Pressable>
        )}
      </View>

      {/* Instant Dispatch Shortcut from Triage */}
      <Pressable
        accessibilityRole="button"
        onPress={() => handleNextOrFinish(true)}
        style={({ pressed }) => [styles.dispatchShortcut, pressed && styles.pressed]}>
        <Text style={styles.dispatchShortcutText}>
          Diagnose &amp; Dispatch Nearest Specialist Now
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    color: RevCheckColors.coral,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  heading: {
    color: RevCheckColors.textPrimary,
    fontSize: 17,
    fontWeight: '900',
  },
  stepPill: {
    backgroundColor: RevCheckColors.violet,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  stepPillText: {
    color: RevCheckColors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stepperItem: {
    flex: 1,
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  stepperItemCurrent: {
    backgroundColor: RevCheckColors.lavender,
    borderColor: RevCheckColors.violet,
  },
  stepperItemDone: {
    backgroundColor: RevCheckColors.peach,
    borderColor: RevCheckColors.coral,
  },
  stepperNumber: {
    color: RevCheckColors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  stepperNumberActive: {
    color: RevCheckColors.textPrimary,
  },
  stepCard: {
    borderRadius: 20,
    padding: 14,
    gap: 10,
    borderWidth: 1,
  },
  stepCardViolet: {
    backgroundColor: RevCheckColors.violet,
    borderColor: RevCheckColors.violetDeep,
  },
  stepCardAmber: {
    backgroundColor: RevCheckColors.amber,
    borderColor: RevCheckColors.amberBorder,
  },
  stepCardPeach: {
    backgroundColor: RevCheckColors.peach,
    borderColor: RevCheckColors.peachBorder,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  cardBadgeOnViolet: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  cardBadgeAmber: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  cardBadgePeach: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  cardBadgeTextLight: {
    color: RevCheckColors.white,
  },
  cardBadgeTextAmber: {
    color: RevCheckColors.amberText,
  },
  cardBadgeTextCoral: {
    color: RevCheckColors.coralDark,
  },
  cardSubtitle: {
    color: RevCheckColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  cardTitle: {
    color: RevCheckColors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
  },
  cardPrompt: {
    color: RevCheckColors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: -4,
  },
  textOnViolet: {
    color: RevCheckColors.white,
  },
  textOnVioletMuted: {
    color: 'rgba(245, 245, 245, 0.8)',
  },
  optionsList: {
    gap: 8,
    marginTop: 2,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    padding: 11,
    borderWidth: 1.5,
  },
  optionOnViolet: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  optionOnVioletSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderColor: RevCheckColors.coral,
  },
  optionLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  optionLightSelected: {
    backgroundColor: RevCheckColors.cardWhite,
    borderColor: RevCheckColors.violet,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: RevCheckColors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterViolet: {
    borderColor: RevCheckColors.lavender,
  },
  radioOuterSelected: {
    borderColor: RevCheckColors.coral,
    backgroundColor: RevCheckColors.coral,
  },
  radioInner: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: RevCheckColors.white,
  },
  optionTextCol: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    color: RevCheckColors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  optionDetail: {
    color: RevCheckColors.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 15,
    backgroundColor: RevCheckColors.lavender,
    borderWidth: 1,
    borderColor: RevCheckColors.lavenderBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: RevCheckColors.violet,
    fontSize: 13,
    fontWeight: '800',
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 7,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 15,
    backgroundColor: RevCheckColors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: RevCheckColors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  dispatchShortcut: {
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.violet,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  dispatchShortcutText: {
    color: RevCheckColors.violet,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.8,
  },
});
