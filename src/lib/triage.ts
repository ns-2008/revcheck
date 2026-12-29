import type { DiagnosticResult } from '@/data/revcheck';

/**
 * "Won't start": plain questions that narrow down a likely cause. The result
 * comes only from the driver's answers. Nothing is measured, so there are no
 * confidence figures and no readings.
 */
export type QuestionId = 'press' | 'hear' | 'turning';

export type Answers = Partial<Record<QuestionId, string>>;

interface Option {
  id: string;
  label: string;
  detail: string;
}

export interface Question {
  id: QuestionId;
  title: string;
  hint: string;
  options: Option[];
}

export const QUESTIONS: Question[] = [
  {
    id: 'press',
    title: 'You press\nstart. Then?',
    hint: 'Try it once and watch the dashboard.',
    options: [
      { id: 'dead', label: 'Nothing at all', detail: 'No lights, no sound' },
      { id: 'clicks', label: 'Fast clicking', detail: 'The lights go dim' },
      { id: 'bright', label: 'Lights look normal', detail: 'But the engine does not run' },
    ],
  },
  {
    id: 'hear',
    title: 'What do\nyou hear?',
    hint: 'Try once more and listen near the hood.',
    options: [
      { id: 'clunk', label: 'One loud clunk', detail: 'Then nothing' },
      { id: 'silent', label: 'Almost nothing', detail: 'Silence, or one faint click' },
      { id: 'turns', label: 'The engine turns over', detail: 'It spins, but does not catch' },
    ],
  },
  {
    id: 'turning',
    title: 'It turns.\nWhat next?',
    hint: 'Switch on without starting. A soft hum from the back is the fuel pump.',
    options: [
      { id: 'no-hum', label: 'No hum from the back', detail: 'It spins but never starts' },
      { id: 'hum', label: 'I hear the hum', detail: 'It spins but never starts' },
      { id: 'dies', label: 'It starts, then dies', detail: 'Runs for a second or two' },
    ],
  },
];

/** The next question to ask, or null when the answers already point somewhere. */
export function nextQuestion(answers: Answers): Question | null {
  if (!answers.press) return QUESTIONS[0]!;
  if (answers.press !== 'bright') return null;
  if (!answers.hear) return QUESTIONS[1]!;
  if (answers.hear !== 'turns') return null;
  return answers.turning ? null : QUESTIONS[2]!;
}

type Outcome = Pick<DiagnosticResult, 'id' | 'detectedFault' | 'summary' | 'explanation' | 'repairEstimate' | 'recommendedSpecialty' | 'recommendedMechanicId'>;

const ELECTRICAL = { recommendedSpecialty: 'Electrical & Alternator', recommendedMechanicId: 'mech-imran' };
const ENGINE = { recommendedSpecialty: 'Engine & Exhaust', recommendedMechanicId: 'mech-ramesh' };

function outcome(a: Answers): Outcome {
  if (a.press === 'dead' || a.press === 'clicks') {
    return {
      ...ELECTRICAL,
      id: 'diag-triage-battery',
      detectedFault: 'Likely a flat battery',
      summary:
        a.press === 'dead'
          ? 'With no lights and no sound, the car is getting no power. A flat battery or a loose battery cable is the usual reason.'
          : 'Fast clicking with dim lights means the battery has some power, but not enough to turn the engine.',
      explanation: 'Check that both battery cables are tight. If they are, try a jump-start, then have the battery tested.',
      repairEstimate: 'Jump-start about ₹450. New battery about ₹3,800 – ₹5,400.',
    };
  }
  if (a.hear === 'clunk' || a.hear === 'silent') {
    return {
      ...ELECTRICAL,
      id: 'diag-triage-relay',
      detectedFault: 'Likely the starter or its relay',
      summary:
        a.hear === 'clunk'
          ? 'One heavy clunk with bright lights suggests the starter motor is being told to turn but cannot.'
          : 'Bright lights with silence suggest the signal is not reaching the starter: a relay, a fuse or a safety switch.',
      explanation:
        'In an automatic, try starting in Neutral. In a manual, press the clutch fully. If nothing changes, stop trying and have the starter checked.',
      repairEstimate: 'Relay or starter service about ₹650 – ₹1,850.',
    };
  }
  if (a.turning === 'no-hum') {
    return {
      ...ENGINE,
      id: 'diag-triage-fuel',
      detectedFault: 'Likely no fuel reaching the engine',
      summary: 'The engine turns well, but without the pump’s hum fuel may not be arriving. A fuse, a relay or the pump itself can cause this.',
      explanation: 'Check there is fuel in the tank, then the fuel pump fuse. If you smell fuel, stop trying and move away from the car.',
      repairEstimate: 'Parts and labour about ₹950 – ₹2,600.',
    };
  }
  return {
    ...ENGINE,
    id: a.turning === 'dies' ? 'diag-triage-stall' : 'diag-triage-spark',
    detectedFault: a.turning === 'dies' ? 'Likely a fuel or air supply problem' : 'Likely a spark problem',
    summary:
      a.turning === 'dies'
        ? 'Starting and then dying means there is spark, but the engine is not kept supplied with the right mix of fuel and air.'
        : 'The engine turns and the fuel pump runs, so the spark plugs, an ignition coil or a sensor is the next thing to check.',
    explanation: 'Stop trying after a few attempts, because unburnt fuel can damage the exhaust. If you smell fuel, move away from the car.',
    repairEstimate: 'Parts and labour about ₹950 – ₹2,600.',
  };
}

export function triageResult(answers: Answers): DiagnosticResult {
  return {
    ...outcome(answers),
    source: 'triage',
    badgeText: 'LIKELY CAUSE',
    isCritical: false,
    frequencySignature: 'Based on your answers. Nothing was measured.',
    severity: 'The car will not start until this is fixed',
  };
}
