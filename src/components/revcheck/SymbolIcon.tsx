import type { ReactNode } from 'react';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { palette } from '@/theme/tokens';

/**
 * Simple drawings of common dashboard symbols, made for RevCheck, so a driver
 * can compare them with the light in front of them. Same on iOS and Android.
 */
const arcs = (
  <>
    <Path d="M9 11 A19 19 0 0 0 9 37" />
    <Path d="M39 11 A19 19 0 0 1 39 37" />
  </>
);
const bang = (cx: number, top: number) => (
  <>
    <Line x1={cx} y1={top} x2={cx} y2={top + 9} />
    <Circle cx={cx} cy={top + 13.5} r={0.7} />
  </>
);
const person = (
  <>
    <Circle cx={17} cy={9} r={4} />
    <Path d="M17 16 C12 17 12 23 13 31 L26 31 L32 41" />
    <Path d="M17 16 C21 17 21 20 22 25" />
  </>
);

const SYMBOLS: Record<string, ReactNode> = {
  abs: (
    <>
      <Circle cx={24} cy={24} r={13.5} />
      {arcs}
      <SvgText x={24} y={27.6} fontSize={10} fontWeight="700" textAnchor="middle" fill={palette.white} strokeWidth={0}>
        ABS
      </SvgText>
    </>
  ),
  airbag: (
    <>
      {person}
      <Circle cx={32} cy={20} r={8} />
    </>
  ),
  battery: (
    <>
      <Rect x={6} y={15} width={36} height={23} rx={1.5} />
      <Path d="M11 15 V10 H18 V15 M30 15 V10 H37 V15" />
      <Path d="M11 26 H18 M30 26 H37 M33.5 22.5 V29.5" />
    </>
  ),
  brake_system: (
    <>
      <Circle cx={24} cy={24} r={13.5} />
      {arcs}
      {bang(24, 16)}
    </>
  ),
  check_engine: (
    <>
      <Path d="M13 17 H20 V13 M16 12.5 H30 M26 13 V17 H31 L35 21 H38 V17.5 H42 V34 H38 V30 H35 V36 H20 L16 32 H11 V17 M11 24.5 H6 M6 19 V30" />
    </>
  ),
  coolant_temperature: (
    <>
      <Path d="M21 28 V8 H27 V28 A5 5 0 1 1 21 28" />
      <Path d="M27 12 H34 M27 18 H34 M27 24 H34" />
      <Path d="M5 32 Q8.5 28.5 12 32 T17 32 M31 32 Q34.5 28.5 38 32 T43 32 M5 41 Q8.5 37.5 12 41 T19 41 T26 41 T33 41 T40 41" />
    </>
  ),
  low_fuel: (
    <>
      <Path d="M10 40 V10 A2 2 0 0 1 12 8 H26 A2 2 0 0 1 28 10 V40 M7 40 H31" />
      <Rect x={14} y={13} width={10} height={9} />
      <Path d="M28 25 H31 V33 A3 3 0 0 0 37 33 V18 L31 12" />
    </>
  ),
  oil_pressure: (
    <>
      <Path d="M4 19 L11 22 V33 H29 L42 19 L30 24 L27 21 H11" />
      <Path d="M15 21 V16 M11 16 H20" />
      <Path d="M43 26 C41 29 41 31 43 31 C45 31 45 29 43 26" />
    </>
  ),
  seatbelt: (
    <>
      <Circle cx={24} cy={10} r={5} />
      <Path d="M13 40 V26 A8 8 0 0 1 21 19 H27 A8 8 0 0 1 35 26 V40 Z" />
      <Line x1={31} y1={20} x2={14} y2={38} />
    </>
  ),
  tyre_pressure: (
    <>
      <Path d="M14 8 C5 18 5 28 12 37 H36 C43 28 43 18 34 8" />
      <Path d="M14 37 V41 M20.7 37 V41 M27.3 37 V41 M34 37 V41" />
      {bang(24, 14)}
    </>
  ),
};

export function SymbolIcon({ id, size = 34 }: { id: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G fill="none" stroke={palette.white} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        {SYMBOLS[id]}
      </G>
    </Svg>
  );
}
