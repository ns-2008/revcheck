import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LatLng } from 'react-native-maps';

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
  timestamp: string;
  status: string;
}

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
  addBookingActivity: (title: string, subtitle: string, estimate: string) => void;
}

const RevCheckContext = createContext<RevCheckContextValue | null>(null);

const INITIAL_ACTIVITY: ActivityEntry[] = [
  {
    id: 'act-init-1',
    kind: 'scan',
    title: 'Baseline Idle Check • Indiranagar',
    subtitle: 'Quiet / Normal Idle • 96% Confidence',
    estimate: '₹0',
    timestamp: 'Earlier today',
    status: 'Healthy',
  },
];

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
    setActivityLog((prev) => [
      {
        id: `act-${Date.now()}`,
        kind: result.source === 'triage' ? 'triage' : 'scan',
        title: result.detectedFault,
        subtitle: result.frequencySignature,
        estimate: result.repairEstimate,
        timestamp: 'Just now',
        status: result.isCritical ? 'Detected' : 'Normal',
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
          timestamp: 'Active now',
          status: 'En Route',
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
        timestamp: 'Scheduled',
        status: 'Confirmed',
      },
      ...prev,
    ]);
  }, []);

  const value = useMemo<RevCheckContextValue>(
    () => ({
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
