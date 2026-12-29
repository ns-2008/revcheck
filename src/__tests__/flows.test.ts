import { describe, expect, it } from '@jest/globals';

import { resultSource } from '@/data/diagnostics';
import { MECHANICS } from '@/data/revcheck';
import { advance, confirm, IDLE, lookAgain, SEARCH_STEPS, startSearch, type HelpRequest } from '@/lib/helpRequest';
import { nextQuestion, QUESTIONS, triageResult, type Answers } from '@/lib/triage';

const finishSearch = (r: HelpRequest) => {
  let next = r;
  for (let i = 0; i < SEARCH_STEPS.length; i++) next = advance(next, MECHANICS);
  return next;
};

describe('requesting a mechanic', () => {
  it('searches first, and books nobody until the driver confirms', () => {
    const asked = startSearch();
    expect(asked).toMatchObject({ phase: 'searching', mechanicId: null });
    expect(advance(asked, MECHANICS).phase).toBe('searching');
    const found = finishSearch(asked);
    expect(found.phase).toBe('found');
    expect(confirm(asked).phase).toBe('searching'); // cannot confirm early
    expect(confirm(found).phase).toBe('booked');
  });
  it('takes several seconds', () => {
    expect(SEARCH_STEPS.reduce((n, s) => n + s.ms, 0)).toBeGreaterThan(6000);
  });
  it('offers the nearest, the right trade, or the one the driver picked', () => {
    const nearest = [...MECHANICS].sort((a, b) => a.etaMinutes - b.etaMinutes)[0]!;
    expect(finishSearch(startSearch()).mechanicId).toBe(nearest.id);
    const electrical = finishSearch(startSearch({ trade: 'Electrical' })).mechanicId;
    expect(MECHANICS.find((m) => m.id === electrical)!.specialty).toContain('Electrical');
    const last = MECHANICS[MECHANICS.length - 1]!.id;
    expect(finishSearch(startSearch({ mechanicId: last })).mechanicId).toBe(last);
  });
  it('never offers someone already passed over, then runs out', () => {
    let r = finishSearch(startSearch());
    const seen = new Set([r.mechanicId]);
    for (let i = 1; i < MECHANICS.length; i++) {
      r = finishSearch(lookAgain(r));
      expect(seen.has(r.mechanicId)).toBe(false);
      seen.add(r.mechanicId);
    }
    r = finishSearch(lookAgain(r));
    expect(r.phase).toBe('none');
    expect(finishSearch(lookAgain(r)).phase).toBe('found'); // searching again starts fresh
  });
  it('does nothing when idle', () => {
    expect(advance(IDLE, MECHANICS)).toBe(IDLE);
  });
});

/** Every complete path through the questions. */
function paths(answers: Answers = {}): Answers[] {
  const q = nextQuestion(answers);
  return q ? q.options.flatMap((o) => paths({ ...answers, [q.id]: o.id })) : [answers];
}

describe("won't start questions", () => {
  it('starts with nothing answered and stops as soon as the answers are enough', () => {
    expect(nextQuestion({})).toBe(QUESTIONS[0]);
    expect(nextQuestion({ press: 'dead' })).toBeNull();
    expect(nextQuestion({ press: 'bright' })).toBe(QUESTIONS[1]);
    expect(paths()).toHaveLength(7);
  });
  it('always gives a likely cause, never a certainty, a reading or a confidence figure', () => {
    for (const p of paths()) {
      const r = triageResult(p);
      expect(r.detectedFault).toMatch(/^Likely/);
      expect(JSON.stringify(r)).not.toMatch(/%|confidence|\d+(\.\d+)? ?V\b/i);
      expect(resultSource(r)).toBe('estimate');
      expect(MECHANICS.some((m) => m.id === r.recommendedMechanicId)).toBe(true);
    }
  });
});
