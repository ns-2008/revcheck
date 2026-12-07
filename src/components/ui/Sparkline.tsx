import { useMemo } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { palette } from '@/theme/tokens';

export interface SparklineProps {
  /** Real samples only. Fewer than 2 points renders nothing. */
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  fill?: boolean;
  /** Fixed domain; defaults to the data's min/max. */
  min?: number;
  max?: number;
}

export function Sparkline({ data, width = 140, height = 44, color = palette.steel, fill = false, min, max }: SparklineProps) {
  const { line, area } = useMemo(() => {
    if (data.length < 2) return { line: '', area: '' };
    const lo = min ?? Math.min(...data);
    const hi = max ?? Math.max(...data);
    const span = hi - lo || 1;
    const pad = 2;
    const pts = data.map((v, i) => [
      (i / (data.length - 1)) * width,
      pad + (1 - (v - lo) / span) * (height - pad * 2),
    ]);
    const l = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return { line: l, area: `${l} L${width},${height} L0,${height} Z` };
  }, [data, height, max, min, width]);

  if (!line) return null;
  const gradId = `spark-${color.replace(/[^a-z0-9]/gi, '')}`;
  return (
    <Svg width={width} height={height}>
      {fill && (
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
      )}
      {fill && <Path d={area} fill={`url(#${gradId})`} />}
      <Path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
