import type { LatLng, MapStyleElement, Region } from 'react-native-maps';

export type VehicleType = 'car' | 'bike';
export type SheetMode = 'scan' | 'triage' | 'dispatch';
export type DispatchStatus = 'en_route' | 'arriving' | 'arrived' | 'completed';

export interface Mechanic {
  id: string;
  name: string;
  specialty: string;
  etaMinutes: number;
  badgeText: string;
  area: string;
  rating: number;
  jobsCompleted: number;
  vehicleRig: string;
  plateNumber: string;
  distanceKm: number;
  coordinate: LatLng;
  routeToPin: LatLng[];
  accentColor: string;
}

export interface DiagnosticResult {
  id: string;
  source: 'acoustic' | 'vision' | 'triage';
  /** True when the result came from a demo preset rather than the user's own input. */
  simulated?: boolean;
  badgeText: string;
  isCritical: boolean;
  detectedFault: string;
  frequencySignature: string;
  repairEstimate: string;
  severity: string;
  recommendedSpecialty: string;
  recommendedMechanicId: string;
  summary: string;
  explanation: string;
}

/**
 * Legacy colour names used by the original feature components (BottomSheet,
 * MechanicMap, triage, warning light). Mapped onto the current dark
 * automotive palette in src/theme/tokens.ts so those screens match the rest
 * of the app. New code should import `palette` from '@/theme/tokens'.
 */
export const RevCheckColors = {
  bg: '#000000',
  surface: '#0B0B0B',
  cardWhite: '#141414',
  lavender: '#1E1E1E',
  lavenderBorder: 'rgba(255, 255, 255, 0.12)',
  peach: '#1E1E1E',
  peachBorder: 'rgba(255, 255, 255, 0.12)',
  coral: '#3A3A3A', // primary action fill (charcoal, white label)
  coralDark: '#D4D4D4',
  coralSoft: 'rgba(255, 255, 255, 0.08)',
  violet: '#3A3A3A',
  violetDeep: '#2A2A2A',
  violetSoft: 'rgba(255, 255, 255, 0.08)',
  amber: '#1E1E1E',
  amberBorder: 'rgba(255, 255, 255, 0.22)',
  amberText: '#D4D4D4',
  amberAccent: '#D4D4D4',
  viewfinder: '#141414',
  viewfinderElevated: '#1E1E1E',
  viewfinderBorder: 'rgba(255, 255, 255, 0.12)',
  textPrimary: '#F5F5F5',
  textSecondary: 'rgba(245, 245, 245, 0.64)',
  textMuted: 'rgba(245, 245, 245, 0.40)',
  border: 'rgba(255, 255, 255, 0.08)',
  emerald: '#E6E6E6',
  emeraldSoft: 'rgba(255, 255, 255, 0.08)',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const DEFAULT_USER_PIN: LatLng = {
  latitude: 12.9562,
  longitude: 77.6318,
};

export const BENGALURU_REGION: Region = {
  latitude: 12.9575,
  longitude: 77.6322,
  latitudeDelta: 0.058,
  longitudeDelta: 0.058,
};

export const MECHANICS: Mechanic[] = [
  {
    id: 'mech-ramesh',
    name: 'Ramesh',
    specialty: 'Engine & Exhaust',
    etaMinutes: 4,
    badgeText: 'Ramesh • Engine & Exhaust • 4 mins away',
    area: 'Indiranagar 100ft Rd',
    rating: 4.9,
    jobsCompleted: 642,
    vehicleRig: 'Mobile Diagnostic Van',
    plateNumber: 'KA-03-MX-4821',
    distanceKm: 1.4,
    coordinate: { latitude: 12.9718, longitude: 77.6412 },
    routeToPin: [
      { latitude: 12.9718, longitude: 77.6412 },
      { latitude: 12.9682, longitude: 77.6401 },
      { latitude: 12.9635, longitude: 77.6378 },
      { latitude: 12.9598, longitude: 77.6352 },
      { latitude: 12.9562, longitude: 77.6318 },
    ],
    accentColor: '#F25C3B',
  },
  {
    id: 'mech-karthik',
    name: 'Karthik',
    specialty: 'Brakes & Suspension',
    etaMinutes: 7,
    badgeText: 'Karthik • Brakes & Suspension • 7 mins away',
    area: 'Koramangala 4th Block',
    rating: 4.8,
    jobsCompleted: 518,
    vehicleRig: 'Rapid Bike & Car Pod',
    plateNumber: 'KA-01-ER-9104',
    distanceKm: 2.6,
    coordinate: { latitude: 12.9365, longitude: 77.6248 },
    routeToPin: [
      { latitude: 12.9365, longitude: 77.6248 },
      { latitude: 12.9412, longitude: 77.6269 },
      { latitude: 12.9468, longitude: 77.6288 },
      { latitude: 12.9519, longitude: 77.6305 },
      { latitude: 12.9562, longitude: 77.6318 },
    ],
    accentColor: '#4B3F9E',
  },
  {
    id: 'mech-imran',
    name: 'Imran',
    specialty: 'Electrical & Alternator',
    etaMinutes: 5,
    badgeText: 'Imran • Electrical & Alternator • 5 mins away',
    area: 'Domlur Inner Ring Rd',
    rating: 4.9,
    jobsCompleted: 710,
    vehicleRig: 'EV & ICE Belt Unit',
    plateNumber: 'KA-05-NC-2279',
    distanceKm: 1.8,
    coordinate: { latitude: 12.9609, longitude: 77.6468 },
    routeToPin: [
      { latitude: 12.9609, longitude: 77.6468 },
      { latitude: 12.9597, longitude: 77.6425 },
      { latitude: 12.9585, longitude: 77.6382 },
      { latitude: 12.9571, longitude: 77.6349 },
      { latitude: 12.9562, longitude: 77.6318 },
    ],
    accentColor: '#D97706',
  },
  {
    id: 'mech-suresh',
    name: 'Suresh',
    specialty: 'Clutch & Transmission',
    etaMinutes: 9,
    badgeText: 'Suresh • Clutch & Transmission • 9 mins away',
    area: 'Koramangala 80ft Rd',
    rating: 4.7,
    jobsCompleted: 389,
    vehicleRig: 'Heavy Torque Rig',
    plateNumber: 'KA-04-HB-7730',
    distanceKm: 3.1,
    coordinate: { latitude: 12.9438, longitude: 77.6146 },
    routeToPin: [
      { latitude: 12.9438, longitude: 77.6146 },
      { latitude: 12.9471, longitude: 77.6194 },
      { latitude: 12.9504, longitude: 77.6242 },
      { latitude: 12.9535, longitude: 77.6285 },
      { latitude: 12.9562, longitude: 77.6318 },
    ],
    accentColor: '#0F9D68',
  },
];

export const ACOUSTIC_SCENARIOS: DiagnosticResult[] = [
  {
    id: 'diag-quiet-idle',
    source: 'acoustic',
    badgeText: 'NORMAL IDLE',
    isCritical: false,
    detectedFault: 'Quiet / Normal Idle — 96% Confidence',
    frequencySignature: '68 Hz – 190 Hz steady combustion hum',
    repairEstimate: '₹0 • No repair required',
    severity: 'Healthy • Engine acoustics within baseline spec',
    recommendedSpecialty: 'Engine & Exhaust',
    recommendedMechanicId: 'mech-ramesh',
    summary:
      'Low ambient noise floor with even cylinder firing intervals and zero metallic knock or belt slip harmonics.',
    explanation:
      'AI Spectrum Clean: Your engine idle sounds healthy with balanced RPM cadence. If the car still refuses to start or crank, switch to the 3-step Silent Triage wizard.',
  },
  {
    id: 'diag-knock-chain',
    source: 'acoustic',
    badgeText: 'CRITICAL / DETECTED',
    isCritical: true,
    detectedFault: 'Timing Chain / Valve Knock — 92% Confidence',
    frequencySignature: '1.3 kHz rhythmic metallic impulse spikes',
    repairEstimate: '₹2,400 – ₹4,200 parts + labor',
    severity: 'High • Avoid high RPM; mobile inspection advised',
    recommendedSpecialty: 'Engine & Exhaust',
    recommendedMechanicId: 'mech-ramesh',
    summary:
      'Rhythmic transient dB spikes detected every ~115ms, matching timing chain guide slack or excessive tappet lash.',
    explanation:
      'Why It Flagged: Sharp periodic knock pulses separate cleanly from steady road noise. Request Ramesh nearby for a tensioner and valve-lash check at your pin.',
  },
  {
    id: 'diag-belt-slip',
    source: 'acoustic',
    badgeText: 'CRITICAL / DETECTED',
    isCritical: true,
    detectedFault: 'Alternator Serpentine Belt Slippage — 94% Confidence',
    frequencySignature: '2.4 kHz sustained high-pitched squeal',
    repairEstimate: '₹850 – ₹1,400 parts + labor',
    severity: 'Moderate • Inspect tensioner & rib wear today',
    recommendedSpecialty: 'Electrical & Alternator',
    recommendedMechanicId: 'mech-imran',
    summary:
      'Sustained high-amplitude energy around 2.4 kHz indicates glazed serpentine belt ribs slipping on the alternator pulley.',
    explanation:
      'Why It Flagged: Continuous friction squeal drops alternator charging output and overheats pulley bearings. Imran carries replacement belts in Domlur.',
  },
  {
    id: 'diag-exhaust-leak',
    source: 'acoustic',
    badgeText: 'CRITICAL / DETECTED',
    isCritical: true,
    detectedFault: 'Exhaust Manifold / Muffler Leak — 91% Confidence',
    frequencySignature: '410 Hz sustained low-band resonance',
    repairEstimate: '₹1,200 – ₹2,100 parts + labor',
    severity: 'Moderate • Exhaust blowby & fuel trim drift',
    recommendedSpecialty: 'Engine & Exhaust',
    recommendedMechanicId: 'mech-ramesh',
    summary:
      'Dense, sustained acoustic energy in the 350–500 Hz band indicates a blown exhaust flange gasket or silencer joint leak.',
    explanation:
      'Why It Flagged: Sustained low-band rumble elevates cabin noise and skews downstream O2 sensor readings during city idling.',
  },
];

/**
 * Classifies 6-second expo-audio dB metering samples into distinct acoustic diagnostics.
 */
export function classifyAcousticSamples(dbSamples: number[]): DiagnosticResult {
  if (dbSamples.length === 0) {
    return ACOUSTIC_SCENARIOS[0];
  }

  const clamped = dbSamples.map((db) => Math.max(-80, Math.min(0, db)));
  const avgDb = clamped.reduce((acc, v) => acc + v, 0) / clamped.length;
  const peakDb = Math.max(...clamped);
  const crestDb = peakDb - avgDb;

  let spikeEvents = 0;
  let inSpike = false;
  for (let i = 0; i < clamped.length; i++) {
    const isAboveSpikeThreshold = clamped[i] - avgDb >= 7.5;
    if (isAboveSpikeThreshold && !inSpike) {
      spikeEvents += 1;
      inSpike = true;
    } else if (!isAboveSpikeThreshold) {
      inSpike = false;
    }
  }

  const highEnergyCount = clamped.filter((v) => v >= -24).length;
  const highEnergyRatio = highEnergyCount / clamped.length;

  // 1. Quiet input -> Quiet / Normal Idle
  if (avgDb < -35 && peakDb < -22 && spikeEvents < 2) {
    return ACOUSTIC_SCENARIOS[0];
  }

  // 2. Rhythmic spikes -> Timing Chain / Valve Knock
  if (spikeEvents >= 3 || (crestDb >= 11 && highEnergyRatio < 0.5)) {
    return ACOUSTIC_SCENARIOS[1];
  }

  // 3. High-amplitude sustained sound -> Belt or Exhaust fault
  if (avgDb >= -15 && highEnergyRatio >= 0.65) {
    return ACOUSTIC_SCENARIOS[3];
  }

  return ACOUSTIC_SCENARIOS[2];
}

export interface WarningLightPreset {
  id: string;
  code: string;
  label: string;
  diagnostic: DiagnosticResult;
}

export const WARNING_LIGHT_PRESETS: WarningLightPreset[] = [
  {
    id: 'wl-battery',
    code: 'ALT-CHG',
    label: 'Battery / Alternator',
    diagnostic: {
      id: 'diag-vision-alt',
      source: 'vision',
      badgeText: 'CRITICAL / DETECTED',
      isCritical: true,
      detectedFault: 'Alternator Charge Circuit Fault — 94% Confidence',
      frequencySignature: 'Cluster Red Battery Lamp (< 12.4V)',
      repairEstimate: '₹850 – ₹1,800 parts + labor',
      severity: 'High • Vehicle may stall once battery drains',
      recommendedSpecialty: 'Electrical & Alternator',
      recommendedMechanicId: 'mech-imran',
      summary:
        'Battery/Alternator icon detected on cluster. Belt tensioner slip or worn alternator regulator brush suspected.',
      explanation:
        'Why It Flagged: Illuminated charging symbol while engine is running means the 12V battery is not replenishing. Turn off A/C & dispatch Imran.',
    },
  },
  {
    id: 'wl-cel',
    code: 'MIL-P0420',
    label: 'Check Engine',
    diagnostic: {
      id: 'diag-vision-cel',
      source: 'vision',
      badgeText: 'CRITICAL / DETECTED',
      isCritical: true,
      detectedFault: 'O2 Sensor / Exhaust Lean Trim — 91% Confidence',
      frequencySignature: 'OBD-II MIL Steady Amber Lamp',
      repairEstimate: '₹1,650 – ₹2,800 parts + labor',
      severity: 'Moderate • Fuel economy reduced ~14%',
      recommendedSpecialty: 'Engine & Exhaust',
      recommendedMechanicId: 'mech-ramesh',
      summary:
        'Amber Engine Management icon detected. Downstream oxygen sensor or intake vacuum hose leak requires OBD-II live scan.',
      explanation:
        'Why It Flagged: Steady amber Check Engine light indicates emission or air-fuel mixture drift. Ramesh carries a wireless OBD-II scanner.',
    },
  },
  {
    id: 'wl-abs',
    code: 'ABS-WS',
    label: 'ABS Wheel Sensor',
    diagnostic: {
      id: 'diag-vision-abs',
      source: 'vision',
      badgeText: 'CRITICAL / DETECTED',
      isCritical: true,
      detectedFault: 'Front Wheel Speed Sensor Fault — 89% Confidence',
      frequencySignature: 'Cluster ABS Amber Warning Lamp',
      repairEstimate: '₹1,100 – ₹2,200 parts + labor',
      severity: 'Moderate • Anti-lock braking disabled',
      recommendedSpecialty: 'Brakes & Suspension',
      recommendedMechanicId: 'mech-karthik',
      summary:
        'ABS warning symbol detected. Debris on front magnetic tone ring or worn wheel speed sensor harness.',
      explanation:
        'Why It Flagged: Standard braking works, but wet-road ABS modulation is offline. Karthik specializes in brakes & wheel sensors.',
    },
  },
];

export interface TriageStepOption {
  id: string;
  label: string;
  detail: string;
}

export interface TriageStep {
  stepNumber: 1 | 2 | 3;
  id: 'battery' | 'relay' | 'fuel_spark';
  title: string;
  subtitle: string;
  prompt: string;
  badge: string;
  cardTheme: 'violet' | 'amber' | 'peach';
  options: TriageStepOption[];
}

export const SILENT_TRIAGE_STEPS: TriageStep[] = [
  {
    stepNumber: 1,
    id: 'battery',
    title: 'Battery / No Crank',
    subtitle: '12V Power & Terminal Health',
    prompt: 'What happens when you turn the key or press Start?',
    badge: 'STEP 1 • ELECTRICAL',
    cardTheme: 'violet',
    options: [
      {
        id: 'bat-dead',
        label: 'Total Blackout',
        detail: 'No dash lights, no horn, cabin dome light is off',
      },
      {
        id: 'bat-clicks',
        label: 'Dim Dash + Rapid Clicks',
        detail: 'Headlights dim sharply with fast clicking sounds',
      },
      {
        id: 'bat-bright',
        label: 'Dash Bright — Proceed to Relay',
        detail: 'Cluster & headlights look normal, engine stays silent',
      },
    ],
  },
  {
    stepNumber: 2,
    id: 'relay',
    title: 'Starter Relay',
    subtitle: 'Solenoid & Fuse Box Check',
    prompt: 'Do you hear a click near the hood or under the seat?',
    badge: 'STEP 2 • STARTER CIRCUIT',
    cardTheme: 'amber',
    options: [
      {
        id: 'rel-single-click',
        label: 'Single Loud Clunk',
        detail: 'One heavy click on ignition, starter motor won’t spin',
      },
      {
        id: 'rel-silent',
        label: 'Faint Click or Dead Silent',
        detail: 'Relay clicks softly or zero sound from engine bay',
      },
      {
        id: 'rel-cranks',
        label: 'Starter Spins Strongly',
        detail: 'Engine turns over normally — check Fuel / Spark next',
      },
    ],
  },
  {
    stepNumber: 3,
    id: 'fuel_spark',
    title: 'Fuel / Spark Issue',
    subtitle: 'Combustion & Ignition Check',
    prompt: 'How does the engine behave while cranking?',
    badge: 'STEP 3 • FUEL & IGNITION',
    cardTheme: 'peach',
    options: [
      {
        id: 'fuel-no-prime',
        label: 'No Fuel Pump Hum',
        detail: 'Silent tank on key-on; cranks freely without firing',
      },
      {
        id: 'fuel-spark-weak',
        label: 'Strong Crank, No Ignition',
        detail: 'Faint fuel odor from exhaust but zero combustion',
      },
      {
        id: 'fuel-sputter',
        label: 'Catches & Immediately Stalls',
        detail: 'Fires for 1–2 seconds then dies at idle',
      },
    ],
  },
];

export function buildTriageDiagnostic(selections: Record<string, string>): DiagnosticResult {
  const batteryChoice = selections.battery ?? 'bat-bright';
  const relayChoice = selections.relay ?? 'rel-cranks';
  const fuelChoice = selections.fuel_spark ?? 'fuel-spark-weak';

  if (batteryChoice === 'bat-dead' || batteryChoice === 'bat-clicks') {
    return {
      id: 'diag-triage-battery',
      source: 'triage',
      badgeText: 'CRITICAL / DETECTED',
      isCritical: true,
      detectedFault: '12V Battery Discharge / Terminal Corrosion — 95% Confidence',
      frequencySignature: 'Silent Triage • Step 1 Voltage Drop (< 10.8V)',
      repairEstimate: '₹450 jump-start / ₹3,800 – ₹5,400 battery swap',
      severity: 'Critical • Immobilized at pin; mobile boost unit ready',
      recommendedSpecialty: 'Electrical & Alternator',
      recommendedMechanicId: 'mech-imran',
      summary:
        batteryChoice === 'bat-dead'
          ? 'Complete electrical blackout points to a deeply discharged 12V cell or blown main fusible link.'
          : 'Dimming dash with rapid solenoid chatter confirms insufficient cranking amps from the battery.',
      explanation:
        'Triage Verdict: Imran can arrive with a portable lithium jump-pack, load tester, and fresh Amaron/Exide replacement battery.',
    };
  }

  if (relayChoice === 'rel-single-click' || relayChoice === 'rel-silent') {
    return {
      id: 'diag-triage-relay',
      source: 'triage',
      badgeText: 'CRITICAL / DETECTED',
      isCritical: true,
      detectedFault: 'Starter Relay / Solenoid Contact Failure — 91% Confidence',
      frequencySignature: 'Silent Triage • Step 2 Starter Circuit Open',
      repairEstimate: '₹650 – ₹1,850 relay / brush service',
      severity: 'High • Starter motor not engaging flywheel',
      recommendedSpecialty: 'Electrical & Alternator',
      recommendedMechanicId: 'mech-imran',
      summary:
        relayChoice === 'rel-single-click'
          ? 'Single heavy solenoid clunk with bright dash indicates pitted starter copper contacts or seized pinion.'
          : 'Bright cluster with silent starter points to a faulty starter relay, clutch/neutral safety switch, or fuse.',
      explanation:
        'Triage Verdict: Avoid repeated crank attempts that overheat the relay coil. Imran carries universal 4-pin/5-pin relays and multimeter probes.',
    };
  }

  return {
    id: 'diag-triage-fuel',
    source: 'triage',
    badgeText: 'CRITICAL / DETECTED',
    isCritical: true,
    detectedFault:
      fuelChoice === 'fuel-no-prime'
        ? 'Fuel Pump Relay / Pressure Loss — 90% Confidence'
        : 'Ignition Coil / Spark Delivery Fault — 89% Confidence',
    frequencySignature: 'Silent Triage • Step 3 Crank-No-Start',
    repairEstimate: '₹950 – ₹2,600 parts + labor',
    severity: 'High • Engine cranks cleanly but lacks fuel or spark',
    recommendedSpecialty: 'Engine & Exhaust',
    recommendedMechanicId: 'mech-ramesh',
    summary:
      fuelChoice === 'fuel-no-prime'
        ? 'Healthy cranking without the 2-second tank prime hum points to a blown fuel pump fuse, relay, or clogged filter.'
        : 'Strong cranking without catching indicates fouled spark plugs, failing ignition coil pack, or crank sensor fault.',
    explanation:
      'Triage Verdict: Stop cranking to prevent flooding the catalytic converter. Ramesh brings spark testers, OBD-II live data, and fuel pressure gauges.',
  };
}

/** Dark map style matching the app palette (name kept for existing imports). */
export const LIGHT_MAP_STYLE: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#101317' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8b9099' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#08090b' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#121a16' }] },
  { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#1e2228' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#14171b' }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#2a3038' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#14171b' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0b1520' }] },
];

/**
 * Computes an interpolated coordinate along a polyline for progress t in [0, 1].
 */
export function interpolateAlongRoute(route: LatLng[], progress: number): LatLng {
  if (route.length === 0) return DEFAULT_USER_PIN;
  if (route.length === 1 || progress <= 0) return route[0];
  if (progress >= 1) return route[route.length - 1];

  const totalSegments = route.length - 1;
  const scaled = progress * totalSegments;
  const index = Math.min(Math.floor(scaled), totalSegments - 1);
  const localT = scaled - index;

  const start = route[index];
  const end = route[index + 1];

  return {
    latitude: start.latitude + (end.latitude - start.latitude) * localT,
    longitude: start.longitude + (end.longitude - start.longitude) * localT,
  };
}
