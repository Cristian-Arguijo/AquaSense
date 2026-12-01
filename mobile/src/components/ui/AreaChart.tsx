import React, { useMemo, useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { usePalette } from './Base';

export interface ChartPoint {
  label: string;
  value: number; // 0..100
  [key: string]: unknown;
}

interface AreaChartProps {
  data: ChartPoint[];
  height?: number;
  yTicks?: number[];
  thresholdPct?: number;
  /** cantidad máxima de etiquetas en el eje X */
  maxXLabels?: number;
  onSelect?: (point: ChartPoint, index: number) => void;
  selectedIndex?: number | null;
  /** sin etiquetas del eje Y ni cuadrícula (para tarjetas pequeñas) */
  compact?: boolean;
}

const PAD_FULL = { top: 8, right: 8, bottom: 22, left: 36 };
const PAD_COMPACT = { top: 6, right: 4, bottom: 20, left: 4 };

export const AreaChart: React.FC<AreaChartProps> = ({
  data,
  height = 160,
  yTicks = [0, 50, 100],
  thresholdPct,
  maxXLabels = 4,
  onSelect,
  selectedIndex = null,
  compact = false,
}) => {
  const p = usePalette();
  const PAD = compact ? PAD_COMPACT : PAD_FULL;
  const [width, setWidth] = useState(0);
  const stroke = p.accent;

  const geo = useMemo(() => {
    const w = Math.max(0, width - PAD.left - PAD.right);
    const h = height - PAD.top - PAD.bottom;
    const n = data.length;
    const x = (i: number) => PAD.left + (n <= 1 ? w / 2 : (i / (n - 1)) * w);
    const y = (v: number) => PAD.top + h - (Math.max(0, Math.min(100, v)) / 100) * h;
    if (n === 0 || w === 0) return { line: '', area: '', x, y, w, h };
    const pts = data.map((d, i) => `${x(i).toFixed(1)},${y(d.value).toFixed(1)}`);
    const line = `M${pts.join(' L')}`;
    const area = `${line} L${x(n - 1).toFixed(1)},${(PAD.top + h).toFixed(1)} L${x(0).toFixed(1)},${(PAD.top + h).toFixed(1)} Z`;
    return { line, area, x, y, w, h };
  }, [data, width, height, PAD]);

  const handleTouch = (e: GestureResponderEvent) => {
    if (!onSelect || data.length === 0 || geo.w === 0) return;
    const rel = (e.nativeEvent.locationX - PAD.left) / geo.w;
    const idx = Math.max(0, Math.min(data.length - 1, Math.round(rel * (data.length - 1))));
    onSelect(data[idx], idx);
  };

  const labelIdx = useMemo(() => {
    if (data.length === 0) return [] as number[];
    const count = Math.min(maxXLabels, data.length);
    if (count === 1) return [0];
    return Array.from({ length: count }, (_, i) => Math.round((i / (count - 1)) * (data.length - 1)));
  }, [data.length, maxXLabels]);

  return (
    <View
      style={{ height, width: '100%' }}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => !!onSelect}
      onMoveShouldSetResponder={() => !!onSelect}
      onResponderGrant={handleTouch}
      onResponderMove={handleTouch}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.05" stopColor={stroke} stopOpacity={0.32} />
              <Stop offset="0.95" stopColor="#00B8D9" stopOpacity={0.02} />
            </LinearGradient>
          </Defs>
          {!compact && yTicks.map((t) => (
            <Line
              key={t}
              x1={PAD.left}
              x2={width - PAD.right}
              y1={geo.y(t)}
              y2={geo.y(t)}
              stroke={p.border}
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          ))}
          {typeof thresholdPct === 'number' && (
            <Line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={geo.y(thresholdPct)}
              y2={geo.y(thresholdPct)}
              stroke="#F59E0B"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}
          {geo.area ? <Path d={geo.area} fill="url(#areaGrad)" /> : null}
          {geo.line ? (
            <Path d={geo.line} stroke={stroke} strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          ) : null}
          {selectedIndex !== null && data[selectedIndex] && (
            <>
              <Line
                x1={geo.x(selectedIndex)}
                x2={geo.x(selectedIndex)}
                y1={PAD.top}
                y2={PAD.top + geo.h}
                stroke={stroke}
                strokeOpacity={0.4}
                strokeWidth={1}
              />
              <Circle
                cx={geo.x(selectedIndex)}
                cy={geo.y(data[selectedIndex].value)}
                r={5}
                fill={stroke}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </>
          )}
        </Svg>
      )}
      {/* Etiquetas del eje Y */}
      {width > 0 && !compact &&
        yTicks.map((t) => (
          <Text
            key={`y${t}`}
            style={{ position: 'absolute', left: 0, width: PAD.left - 6, textAlign: 'right', top: geo.y(t) - 7, fontSize: 10, color: p.textMuted }}
          >
            {t}%
          </Text>
        ))}
      {/* Etiquetas del eje X */}
      {width > 0 &&
        labelIdx.map((i, k) => (
          <Text
            key={`x${i}`}
            numberOfLines={1}
            style={{
              position: 'absolute',
              bottom: 0,
              width: 70,
              left: Math.max(0, Math.min(width - 70, geo.x(i) - 35)),
              textAlign: k === 0 ? 'left' : k === labelIdx.length - 1 ? 'right' : 'center',
              fontSize: 10,
              color: p.textMuted,
            }}
          >
            {data[i].label}
          </Text>
        ))}
    </View>
  );
};
