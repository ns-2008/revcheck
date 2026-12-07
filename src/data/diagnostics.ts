import type { DataSource } from '@/components/ui/Badge';
import type { DiagnosticResult } from '@/data/revcheck';
import type { Severity } from '@/theme/tokens';

/**
 * How trustworthy a result is. Warning-light results are presets until image
 * recognition exists, so they are always demo data.
 */
export function resultSource(r: DiagnosticResult): DataSource {
  if (r.simulated || r.source === 'vision') return 'demo';
  return 'estimate';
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
  if (isNormalResult(r)) return resultSource(r) === 'demo' ? 'info' : 'ok';
  return r.isCritical ? 'critical' : 'caution';
}

export function resultSeverityLabel(r: DiagnosticResult): string | undefined {
  const s = resultSeverity(r);
  if (s === 'ok') return 'No unusual sound';
  if (s === 'info') return 'Sample result';
  return undefined;
}

export type DiagnosticCategoryId = 'engine' | 'warning' | 'triage' | 'battery' | 'obd';

export function categoryOf(r: DiagnosticResult): DiagnosticCategoryId {
  if (r.source === 'vision') return 'warning';
  if (r.source === 'triage') return 'triage';
  return 'engine';
}
