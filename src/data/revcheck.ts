import type { LatLng, MapStyleElement, Region } from 'react-native-maps';

export type VehicleType = 'car' | 'bike';
export type SheetMode = 'browse' | 'dispatch';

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
  /** Present only for a real engine recording analysed on the phone. */
  measurements?: {
    levelDbfs: number;
    dominantHz: number;
    firingHz: number | null;
    rpm: number | null;
    cylinders: number;
    firingVariation: number | null;
    mfcc: number[];
  };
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
    detectedFault: 'Quiet / Normal Idle',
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
    detectedFault: 'Timing Chain / Valve Knock',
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
    detectedFault: 'Alternator Serpentine Belt Slippage',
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
    detectedFault: 'Exhaust Manifold / Muffler Leak',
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
      detectedFault: 'Alternator Charge Circuit Fault',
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
      detectedFault: 'O2 Sensor / Exhaust Lean Trim',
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
      detectedFault: 'Front Wheel Speed Sensor Fault',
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
