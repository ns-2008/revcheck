import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LatLng } from 'react-native-maps';

import { resultSource } from '@/data/diagnostics';

import {
  DEFAULT_USER_PIN,
  MECHANICS,
  type DiagnosticResult,
  type Mechanic,
  type VehicleType,
} from '@/data/revcheck';
import {
  advance,
  confirm,
  IDLE,
  lookAgain as searchAgain,
  SEARCH_STEPS,
  startSearch,
  type HelpRequest,
} from '@/lib/helpRequest';

export interface ActivityEntry {
  id: string;
  kind: 'scan' | 'triage' | 'dispatch' | 'booking';
  title: string;
  subtitle: string;
  estimate: string;
  /** ISO time the user did this. */
  createdAt: string;
  status: string;
  /** For scans/triage: whether the result was flagged critical. */
  critical?: boolean;
}

/** A diagnosis the user actually ran, kept for history and the Diagnose overview. */
export interface DiagnosticRecord {
  id: string;
  createdAt: string;
  result: DiagnosticResult;
}

const HISTORY_KEY = 'revcheck.history.v1';

interface RevCheckContextValue {
  vehicleType: VehicleType;
  setVehicleType: (type: VehicleType) => void;
  mechanics: Mechanic[];
  selectedMechanicId: string;
  selectedMechanic: Mechanic;
  selectMechanic: (id: string) => void;
  userPin: LatLng;
  setUserPin: (coord: LatLng) => void;
  diagnostic: DiagnosticResult | null;
  recordDiagnostic: (result: DiagnosticResult) => void;
  clearDiagnostic: () => void;
  etaSecondsRemaining: number;
  dispatchProgress: number;
  /** Where a request for help has got to; see lib/helpRequest.ts. */
  help: HelpRequest;
  requestHelp: (options?: { mechanicId?: string; trade?: string; label?: string }) => void;
  lookAgain: () => void;
  confirmHelp: () => void;
  cancelHelp: () => void;
  finishHelp: () => void;
  activityLog: ActivityEntry[];
  diagnosticHistory: DiagnosticRecord[];
  clearHistory: () => void;
  addBookingActivity: (title: string, subtitle: string, estimate: string) => void;
}

const RevCheckContext = createContext<RevCheckContextValue | null>(null);

// Starts empty: history only contains things the user actually did.
const INITIAL_ACTIVITY: ActivityEntry[] = [];

export function RevCheckProvider({ children }: { children: ReactNode }) {
  const [vehicleType, setVehicleType] = useState<VehicleType>('car');
  const [selectedMechanicId, setSelectedMechanicId] = useState<string>(MECHANICS[0].id);
  const [userPin, setUserPin] = useState<LatLng>(DEFAULT_USER_PIN);
  const [diagnostic, setDiagnostic] = useState<DiagnosticResult | null>(null);

  const [help, setHelp] = useState<HelpRequest>(IDLE);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const isDispatched = help.phase === 'booked';
  const [totalEtaSeconds, setTotalEtaSeconds] = useState<number>(MECHANICS[0].etaMinutes * 60);
  const [etaSecondsRemaining, setEtaSecondsRemaining] = useState<number>(
    MECHANICS[0].etaMinutes * 60,
  );
  const [activityLog, setActivityLog] = useState<ActivityEntry[]>(INITIAL_ACTIVITY);
  const [diagnosticHistory, setDiagnosticHistory] = useState<DiagnosticRecord[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Load saved history once, then save whenever it changes.
  useEffect(() => {
    void AsyncStorage.getItem(HISTORY_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as { activity?: ActivityEntry[]; diagnostics?: DiagnosticRecord[] };
        if (Array.isArray(saved.activity)) setActivityLog(saved.activity.filter((a) => typeof a.createdAt === 'string'));
        if (Array.isArray(saved.diagnostics)) setDiagnosticHistory(saved.diagnostics);
      })
      .catch(() => {})
      .finally(() => setHistoryLoaded(true));
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    void AsyncStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({ activity: activityLog.slice(0, 200), diagnostics: diagnosticHistory.slice(0, 100) }),
    ).catch(() => {});
  }, [activityLog, diagnosticHistory, historyLoaded]);

  const selectedMechanic = useMemo(
    () => MECHANICS.find((m) => m.id === selectedMechanicId) ?? MECHANICS[0],
    [selectedMechanicId],
  );

  // The search moves on in stages, wherever the driver is in the app.
  useEffect(() => {
    if (help.phase !== 'searching') return undefined;
    const t = setTimeout(() => {
      const next = advance(help, MECHANICS);
      setHelp(next);
      if (next.mechanicId) setSelectedMechanicId(next.mechanicId);
    }, SEARCH_STEPS[help.step]!.ms);
    return () => clearTimeout(t);
  }, [help]);

  // Counts down once a mechanic is confirmed.
  useEffect(() => {
    if (!isDispatched) return undefined;
    const t = setInterval(() => setEtaSecondsRemaining((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [isDispatched]);

  const dispatchProgress = isDispatched && totalEtaSeconds > 0 ? 1 - etaSecondsRemaining / totalEtaSeconds : 0;

  const selectMechanic = useCallback(
    // Once a search has started, the mechanic comes from the search.
    (id: string) => {
      if (help.phase === 'idle') setSelectedMechanicId(id);
    },
    [help.phase],
  );

  const recordDiagnostic = useCallback((result: DiagnosticResult) => {
    setDiagnostic(result);
    setSelectedMechanicId(result.recommendedMechanicId);
    const now = new Date().toISOString();
    setDiagnosticHistory((prev) => [{ id: `diag-${Date.now()}`, createdAt: now, result }, ...prev]);
    setActivityLog((prev) => [
      {
        id: `act-${Date.now()}`,
        kind: result.source === 'triage' ? 'triage' : 'scan',
        title: result.detectedFault,
        subtitle: result.frequencySignature,
        estimate: result.repairEstimate,
        createdAt: now,
        status:
          (result.isCritical ? 'Attention needed' : 'Recorded') +
          (resultSource(result) === 'demo' ? ' (demo)' : ''),
        critical: result.isCritical,
      },
      ...prev,
    ]);
  }, []);

  const clearDiagnostic = useCallback(() => {
    setDiagnostic(null);
  }, []);

  const requestHelp = useCallback((options?: { mechanicId?: string; trade?: string; label?: string }) => {
    // One request at a time: asking again just returns to the one in progress.
    setHelp((h) => (h.phase === 'idle' ? startSearch(options) : h));
  }, []);

  const lookAgain = useCallback(() => setHelp(searchAgain), []);

  /** The only place a mechanic is booked: after the driver says yes. */
  const confirmHelp = useCallback(() => {
    if (help.phase !== 'found') return;
    const seconds = selectedMechanic.etaMinutes * 60;
    const id = `act-disp-${Date.now()}`;
    setTotalEtaSeconds(seconds);
    setEtaSecondsRemaining(seconds);
    setBookingId(id);
    setHelp(confirm(help));
    setActivityLog((prev) => [
      {
        id,
        kind: 'dispatch',
        title: `${help.label}: ${selectedMechanic.name}`,
        subtitle: `${selectedMechanic.specialty} • ${selectedMechanic.etaMinutes} min away`,
        estimate: selectedMechanic.specialty,
        createdAt: new Date().toISOString(),
        status: 'Confirmed (demo)',
      },
      ...prev,
    ]);
  }, [help, selectedMechanic]);

  const close = useCallback(
    (status: string) => {
      if (bookingId) setActivityLog((prev) => prev.map((a) => (a.id === bookingId ? { ...a, status } : a)));
      setBookingId(null);
      setHelp(IDLE);
    },
    [bookingId],
  );
  const cancelHelp = useCallback(() => close('Cancelled (demo)'), [close]);
  const finishHelp = useCallback(() => close('Finished (demo)'), [close]);

  const addBookingActivity = useCallback((title: string, subtitle: string, estimate: string) => {
    setActivityLog((prev) => [
      {
        id: `act-book-${Date.now()}`,
        kind: 'booking',
        title,
        subtitle,
        estimate,
        createdAt: new Date().toISOString(),
        status: 'Saved (demo)',
      },
      ...prev,
    ]);
  }, []);

  const clearHistory = useCallback(() => {
    setActivityLog([]);
    setDiagnosticHistory([]);
    setDiagnostic(null);
  }, []);

  const value = useMemo<RevCheckContextValue>(
    () => ({
      diagnosticHistory,
      clearHistory,
      vehicleType,
      setVehicleType,
      mechanics: MECHANICS,
      selectedMechanicId,
      selectedMechanic,
      selectMechanic,
      userPin,
      setUserPin,
      diagnostic,
      recordDiagnostic,
      clearDiagnostic,
      etaSecondsRemaining,
      dispatchProgress,
      help,
      requestHelp,
      lookAgain,
      confirmHelp,
      cancelHelp,
      finishHelp,
      activityLog,
      addBookingActivity,
    }),
    [
      diagnosticHistory,
      clearHistory,
      activityLog,
      addBookingActivity,
      cancelHelp,
      clearDiagnostic,
      confirmHelp,
      diagnostic,
      dispatchProgress,
      etaSecondsRemaining,
      finishHelp,
      help,
      lookAgain,
      recordDiagnostic,
      requestHelp,
      selectMechanic,
      selectedMechanic,
      selectedMechanicId,
      userPin,
      vehicleType,
    ],
  );

  return <RevCheckContext.Provider value={value}>{children}</RevCheckContext.Provider>;
}

export function useRevCheck() {
  const ctx = useContext(RevCheckContext);
  if (!ctx) {
    throw new Error('useRevCheck must be used inside RevCheckProvider');
  }
  return ctx;
}
