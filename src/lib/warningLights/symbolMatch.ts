import type { DiagnosticResult } from '@/data/revcheck';

import { WARNING_LIGHT_CLASSES, type LampColour, type WarningLightClass } from './classes';

const URGENCY = { stop: 'Stop when safe', caution: 'Have it checked soon', info: 'For information' } as const;
const BADGE = { stop: 'STOP SAFELY', caution: 'CHECK SOON', info: 'INFORMATION' } as const;

/** Symbols to choose from. With a lamp colour, those that usually have it come first. */
export function symbolChoices(colour: LampColour | null): WarningLightClass[] {
  const all = WARNING_LIGHT_CLASSES.filter((c) => c.id !== 'other');
  if (!colour) return all;
  // sort() is stable, so the order inside each half stays the same.
  return all.sort((a, b) => Number(b.colours.includes(colour)) - Number(a.colours.includes(colour)));
}

/** Fields shared by every real warning-light result, however the symbol was identified. */
export function lightResult(
  cls: WarningLightClass,
  own: Pick<DiagnosticResult, 'id' | 'detectedFault' | 'frequencySignature' | 'explanation'>,
): DiagnosticResult {
  return {
    ...own,
    source: 'vision',
    simulated: false,
    badgeText: BADGE[cls.level],
    isCritical: cls.level === 'stop',
    repairEstimate: 'Depends on the cause; needs inspection',
    severity: URGENCY[cls.level],
    recommendedSpecialty: cls.specialty,
    recommendedMechanicId: cls.mechanicId,
    summary: cls.meaning,
  };
}

/** Report entry for a symbol the user matched themselves. Never claims RevCheck recognised it. */
export function matchedResult(cls: WarningLightClass, colour: LampColour | null): DiagnosticResult {
  return lightResult(cls, {
    id: `diag-match-${cls.id}`,
    detectedFault: cls.name,
    frequencySignature: colour
      ? `Symbol matched by you · lamp colour read from your photo: ${colour}`
      : 'Symbol matched by you',
    explanation: `${cls.advice} The light names a system, not the failed part, so have the cause checked.`,
  });
}
