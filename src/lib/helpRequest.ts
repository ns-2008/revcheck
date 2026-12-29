import type { Mechanic } from '@/data/revcheck';

/**
 * Asking for a mechanic, as a sequence the driver controls:
 * search → someone is found → the driver confirms → on the way.
 * Nothing is booked before the driver confirms.
 *
 * This is a simulation with sample mechanics, and every screen says so.
 */
export type HelpPhase = 'idle' | 'searching' | 'found' | 'none' | 'booked';

export interface HelpRequest {
  phase: HelpPhase;
  /** What the driver asked for, shown in Activity once booked. */
  label: string;
  /** Only this mechanic, when the driver picked one. */
  only: string | null;
  /** Preferred trade, e.g. "Electrical". */
  trade: string | null;
  /** Mechanics the driver has passed over. */
  passed: string[];
  /** Position in SEARCH_STEPS while searching. */
  step: number;
  mechanicId: string | null;
}

/** How long each stage of the search is shown, in milliseconds. */
export const SEARCH_STEPS = [
  { text: 'Sending your request', ms: 2200 },
  { text: 'Checking who is free', ms: 3200 },
  { text: 'Waiting for a reply', ms: 3400 },
] as const;

export const IDLE: HelpRequest = { phase: 'idle', label: '', only: null, trade: null, passed: [], step: 0, mechanicId: null };

export function startSearch(options: { mechanicId?: string; trade?: string; label?: string } = {}): HelpRequest {
  return {
    ...IDLE,
    phase: 'searching',
    label: options.label ?? 'Roadside help',
    only: options.mechanicId ?? null,
    trade: options.trade ?? null,
  };
}

/** Best match: the chosen mechanic, otherwise the right trade first, then the nearest. */
export function bestMatch(r: HelpRequest, mechanics: Mechanic[]): Mechanic | null {
  const free = mechanics.filter((m) => !r.passed.includes(m.id) && (r.only === null || m.id === r.only));
  const rank = (m: Mechanic) => (r.trade && m.specialty.includes(r.trade) ? 0 : 1000) + m.etaMinutes;
  return free.sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

/** Move the search on by one stage. */
export function advance(r: HelpRequest, mechanics: Mechanic[]): HelpRequest {
  if (r.phase !== 'searching') return r;
  if (r.step < SEARCH_STEPS.length - 1) return { ...r, step: r.step + 1 };
  const match = bestMatch(r, mechanics);
  return match ? { ...r, phase: 'found', mechanicId: match.id } : { ...r, phase: 'none', mechanicId: null };
}

/** Pass on the mechanic offered and search again among everyone else. */
export function lookAgain(r: HelpRequest): HelpRequest {
  const passed = r.phase === 'none' ? [] : r.mechanicId ? [...r.passed, r.mechanicId] : r.passed;
  return { ...r, phase: 'searching', only: null, step: 0, passed, mechanicId: null };
}

export function confirm(r: HelpRequest): HelpRequest {
  return r.phase === 'found' ? { ...r, phase: 'booked' } : r;
}
