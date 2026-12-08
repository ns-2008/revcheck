import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LatLng } from 'react-native-maps';

import { resultSource } from '@/data/diagnostics';

import {
  DEFAULT_USER_PIN,
  MECHANICS,
  type DiagnosticResult,
  type DispatchStatus,
  type Mechanic,
  type VehicleType,
} from '@/data/revcheck';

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
  isDispatched: boolean;
  dispatchStatus: DispatchStatus;
  etaSecondsRemaining: number;
  dispatchProgress: number;
  requestDispatch: (mechanicId?: string, labelOverride?: string) => void;
  cancelDispatch: () => void;
  toggleCompleteDispatch: () => void;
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

  const [isDispatched, setIsDispatched] = useState(false);
  const [dispatchStatus, setDispatchStatus] = useState<DispatchStatus>('en_route');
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

  // Live 1-second ETA countdown while a mechanic is dispatched
  useEffect(() => {
    if (!isDispatched || dispatchStatus === 'completed' || dispatchStatus === 'arrived') {
      return;
    }

    const timerId = setInterval(() => {
      setEtaSecondsRemaining((prev) => {
        const next = Math.max(0, prev - 1);
        if (next === 0) {
          setDispatchStatus('arrived');
        } else if (next <= 45) {
          setDispatchStatus('arriving');
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [dispatchStatus, isDispatched]);

  const dispatchProgress = useMemo(() => {
    if (!isDispatched || totalEtaSeconds <= 0) return 0;
    if (dispatchStatus === 'completed' || dispatchStatus === 'arrived') return 1;
    const raw = 1 - etaSecondsRemaining / totalEtaSeconds;
    return Math.max(0.08, Math.min(1, raw));
  }, [dispatchStatus, etaSecondsRemaining, isDispatched, totalEtaSeconds]);

  const selectMechanic = useCallback(
    (id: string) => {
      setSelectedMechanicId(id);
      if (isDispatched) {
        const nextMech = MECHANICS.find((m) => m.id === id) ?? MECHANICS[0];
        const nextSeconds = nextMech.etaMinutes * 60;
        setTotalEtaSeconds(nextSeconds);
        setEtaSecondsRemaining(nextSeconds);
        setDispatchStatus('en_route');
      }
    },
    [isDispatched],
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

  const requestDispatch = useCallback(
    (mechanicId?: string, labelOverride?: string) => {
      const targetId = mechanicId ?? selectedMechanicId;
      const mech = MECHANICS.find((m) => m.id === targetId) ?? MECHANICS[0];
      setSelectedMechanicId(mech.id);
      const initialSeconds = mech.etaMinutes * 60;
      setTotalEtaSeconds(initialSeconds);
      setEtaSecondsRemaining(initialSeconds);
      setDispatchStatus('en_route');
      setIsDispatched(true);
      setActivityLog((prev) => [
        {
          id: `act-disp-${Date.now()}`,
          kind: 'dispatch',
          title: labelOverride ?? `${mech.name} Dispatched • ${mech.specialty}`,
          subtitle: `${mech.vehicleRig} (${mech.plateNumber}) • ${mech.etaMinutes} mins away`,
          estimate: diagnostic?.repairEstimate ?? '₹850 – ₹1,400',
          createdAt: new Date().toISOString(),
          status: 'Requested (demo)',
        },
        ...prev,
      ]);
    },
    [diagnostic?.repairEstimate, selectedMechanicId],
  );

  const cancelDispatch = useCallback(() => {
    setIsDispatched(false);
    setDispatchStatus('en_route');
  }, []);

  const toggleCompleteDispatch = useCallback(() => {
    setDispatchStatus((prev) => {
      if (prev === 'completed') {
        return etaSecondsRemaining === 0 ? 'arrived' : etaSecondsRemaining <= 45 ? 'arriving' : 'en_route';
      }
      return 'completed';
    });
  }, [etaSecondsRemaining]);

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
      isDispatched,
      dispatchStatus,
      etaSecondsRemaining,
      dispatchProgress,
      requestDispatch,
      cancelDispatch,
      toggleCompleteDispatch,
      activityLog,
      addBookingActivity,
    }),
    [
      diagnosticHistory,
      clearHistory,
      activityLog,
      addBookingActivity,
      cancelDispatch,
      clearDiagnostic,
      diagnostic,
      dispatchProgress,
      dispatchStatus,
      etaSecondsRemaining,
      isDispatched,
      recordDiagnostic,
      requestDispatch,
      selectMechanic,
      selectedMechanic,
      selectedMechanicId,
      toggleCompleteDispatch,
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
