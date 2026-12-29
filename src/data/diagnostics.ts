import type { DataSource } from '@/components/ui/Badge';
import type { DiagnosticResult } from '@/data/revcheck';
import type { Severity } from '@/theme/tokens';

/**
 * How trustworthy a result is. Warning-light presets are always demo data; a
 * light the user matched, or the on-device model recognised, is an estimate.
 */
export function resultSource(r: DiagnosticResult): DataSource {
  if (r.simulated) return 'demo';
  if (r.measurements) return 'measured';
  if (r.source === 'vision') return isModelResult(r) || isMatchedResult(r) ? 'estimate' : 'demo';
  return 'estimate';
}

/** True for a warning light identified by the on-device model from the user's photo. */
export function isModelResult(r: DiagnosticResult): boolean {
  return r.source === 'vision' && !r.simulated && r.id.startsWith('diag-model-');
}

/** True for a warning light the user matched to a symbol themselves. */
export function isMatchedResult(r: DiagnosticResult): boolean {
  return r.source === 'vision' && !r.simulated && r.id.startsWith('diag-match-');
}

/** The one result that represents "nothing unusual" from a real recording. */
export function isNormalResult(r: DiagnosticResult): boolean {
  return r.id === 'diag-quiet-idle';
}

/**
 * "No issues" is only ever shown for a real recording. A demo preset of a
 * normal result is shown as neutral info, never as a clean bill of health.
 */
export function resultSeverity(r: DiagnosticResult): Severity {
  if (r.measurements) return 'info'; // a measurement, not a verdict
  if (isNormalResult(r)) return resultSource(r) === 'demo' ? 'info' : 'ok';
  return r.isCritical ? 'critical' : 'caution';
}

export function resultSeverityLabel(r: DiagnosticResult): string | undefined {
  const s = resultSeverity(r);
  if (s === 'ok') return 'No unusual sound';
  if (s === 'info') return r.measurements ? 'Measurement' : 'Sample result';
  return undefined;
}

export type DiagnosticCategoryId = 'engine' | 'warning' | 'triage' | 'battery' | 'obd';

export function categoryOf(r: DiagnosticResult): DiagnosticCategoryId {
  if (r.source === 'vision') return 'warning';
  if (r.source === 'triage') return 'triage';
  return 'engine';
}
