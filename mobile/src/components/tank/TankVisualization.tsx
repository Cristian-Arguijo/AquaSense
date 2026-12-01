import React, { useEffect, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { ArrowDownToLine, WifiOff } from 'lucide-react-native';
import type { SensorStatus, SupplyStatus, TankType } from '../../types/aquasense';
import { formatLiters } from '../../utils/formatters';
import { usePalette } from '../ui/Base';

interface TankVisualizationProps {
  levelPct: number;
  availableLiters: number;
  capacityLiters: number;
  lowThresholdPct: number;
  supplyStatus: SupplyStatus;
  sensorStatus: SensorStatus;
  tankType: TankType;
  size?: 'compact' | 'expanded';
}

export const WAVE_A = 'M0,12 C40,2 60,22 100,12 C140,2 160,22 200,12 C240,2 260,22 300,12 C340,2 360,22 400,12 L400,24 L0,24 Z';
export const WAVE_B = 'M0,14 C50,4 50,22 100,14 C150,4 150,22 200,14 C250,4 250,22 300,14 C350,4 350,22 400,14 L400,24 L0,24 Z';

/** Ola que se desplaza en bucle (ancho doble, traslación del 50 %) */
export const Wave: React.FC<{
  path: string;
  color: string;
  opacity: number;
  width: number;
  height: number;
  durationMs: number;
  reverse?: boolean;
  top?: number;
}> = ({ path, color, opacity, width, height, durationMs, reverse, top = 0 }) => {
  const x = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (width <= 0) return;
    x.setValue(reverse ? -width : 0);
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: reverse ? 0 : -width,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [x, width, durationMs, reverse]);
  return (
    <Animated.View
      style={{ position: 'absolute', top, left: 0, width: width * 2, height, opacity, transform: [{ translateX: x }] }}
    >
      <Svg width={width * 2} height={height} viewBox="0 0 400 24" preserveAspectRatio="none">
        <Path d={path} fill={color} />
      </Svg>
    </Animated.View>
  );
};

export const TankVisualization: React.FC<TankVisualizationProps> = ({
  levelPct,
  availableLiters,
  capacityLiters,
  lowThresholdPct,
  supplyStatus,
  sensorStatus,
  tankType,
  size = 'expanded',
}) => {
  const p = usePalette();
  const clamped = Math.max(0, Math.min(100, levelPct));
  const displayPct = Math.round(clamped);
  const isLow = clamped <= lowThresholdPct;
  const isCritical = clamped <= 10;
  const isFull = clamped >= 100 || supplyStatus === 'tanque_lleno';
  const isArriving = supplyStatus === 'agua_llegando' && sensorStatus === 'en_linea';
  const isOffline = sensorStatus === 'sin_conexion';
  const compact = size === 'compact';

  let gradient: [string, string, string] = [p.waterTop, p.waterMid, p.waterDeep];
  let waveFront = '#38D9F5';
  let waveBack = p.waterTop;
  let caption = 'Nivel estable';
  if (isOffline) {
    gradient = ['#94A3B8', '#64748B', '#334155'];
    waveFront = '#CBD5E1';
    waveBack = '#94A3B8';
    caption = 'Último nivel';
  } else if (isCritical) {
    gradient = ['#F87171', '#DC2626', '#7F1D1D'];
    waveFront = '#FCA5A5';
    waveBack = '#F87171';
    caption = 'Reserva crítica';
  } else if (isLow) {
    gradient = ['#FBBF24', '#D97706', '#78350F'];
    waveFront = '#FDE68A';
    waveBack = '#FBBF24';
    caption = 'Nivel bajo';
  } else if (isFull) {
    gradient = ['#34D399', '#16A34A', '#14532D'];
    waveFront = '#6EE7B7';
    waveBack = '#34D399';
    caption = 'Tanque lleno';
  } else if (isArriving) {
    caption = 'Llenando';
  }

  // altura animada del nivel
  const [box, setBox] = useState({ w: 0, h: 0 });
  const level = useState(() => new Animated.Value(clamped))[0];
  useEffect(() => {
    Animated.timing(level, { toValue: clamped, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [clamped, level]);
  const waterHeight = level.interpolate({ inputRange: [0, 100], outputRange: [0, box.h] });

  const waveH = compact ? 11 : 17;
  const showWave = clamped > 1 && clamped < 100;

  // pulso del chorro de entrada
  const pulse = useState(() => new Animated.Value(0.4))[0];
  useEffect(() => {
    if (!isArriving) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isArriving, pulse]);

  const vessel = (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Nivel de agua al ${displayPct} por ciento, ${formatLiters(availableLiters)} de ${formatLiters(capacityLiters)}`}
      onLayout={(e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={
        compact
          ? { width: 94, height: 126, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(7,24,44,0.7)' }
          : { width: '100%', maxWidth: 244, height: 244, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: p.isDark ? '#334155' : '#CBD5E1', backgroundColor: p.isDark ? 'rgba(15,23,42,0.75)' : 'rgba(241,245,249,0.8)' }
      }
    >
      {/* brillo izquierdo */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', zIndex: 20, left: compact ? 8 : 12, top: compact ? 10 : 12, bottom: compact ? 10 : 12, width: compact ? 4 : 6, borderRadius: 3, backgroundColor: p.isDark || compact ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.6)' }}
      />

      {/* chorro de entrada */}
      {isArriving && (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', zIndex: 20, top: 0, alignSelf: 'center', alignItems: 'center', opacity: pulse }}>
          {!compact && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#006DAD', paddingHorizontal: 10, paddingVertical: 4, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }}>
              <ArrowDownToLine size={14} color="#fff" />
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600' }}>Entrando</Text>
            </View>
          )}
          <LinearGradient colors={['#00B8D9', 'rgba(0,184,217,0)']} style={{ width: 4, height: compact ? 24 : 32, borderRadius: 2 }} />
        </Animated.View>
      )}

      {/* columna de agua */}
      <Animated.View style={{ position: 'absolute', zIndex: 10, left: 0, right: 0, bottom: 0, height: waterHeight }}>
        {showWave && box.w > 0 && (
          <View pointerEvents="none" style={{ position: 'absolute', top: -(waveH - 1), left: 0, right: 0, height: waveH, overflow: 'hidden' }}>
            <Wave path={WAVE_A} color={waveBack} opacity={0.6} width={box.w} height={waveH} durationMs={7000} />
            <Wave path={WAVE_B} color={waveFront} opacity={1} width={box.w} height={waveH} durationMs={isArriving ? 4500 : 7000} reverse={isArriving} top={2} />
          </View>
        )}
        <LinearGradient colors={gradient} locations={[0, 0.6, 1]} style={{ flex: 1 }} />
      </Animated.View>

      {/* escala (solo expandido) */}
      {!compact && (
        <View pointerEvents="none" style={{ position: 'absolute', zIndex: 20, right: 10, top: 12, bottom: 12, justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 5, paddingVertical: 4, borderRadius: 10, backgroundColor: p.isDark ? 'rgba(11,32,57,0.6)' : 'rgba(255,255,255,0.65)' }}>
          {[100, 75, 50, 25, 0].map((t) => (
            <Text key={t} style={{ fontSize: 11, fontWeight: '500', color: p.isDark ? '#CBD5E1' : '#475569' }}>
              {t}
            </Text>
          ))}
        </View>
      )}

      {/* línea del umbral mínimo */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', zIndex: 20, left: 0, right: 0, bottom: `${lowThresholdPct}%`, borderTopWidth: compact ? 1 : 2, borderStyle: 'dashed', borderColor: compact ? 'rgba(252,211,77,0.8)' : '#F59E0B' }}
      >
        {!compact && (
          <Text style={{ position: 'absolute', left: 12, top: -22, fontSize: 11, fontWeight: '600', color: '#78350F', backgroundColor: 'rgba(254,243,199,0.95)', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: 'hidden' }}>
            Mín. {lowThresholdPct} %
          </Text>
        )}
      </View>

      {/* lectura central */}
      <View pointerEvents="none" style={{ position: 'absolute', zIndex: 30, top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', padding: 12 }}>
        {compact ? (
          <Text style={{ fontSize: 13, fontWeight: '700', color: '#fff', backgroundColor: 'rgba(11,32,57,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' }}>
            {displayPct}%
          </Text>
        ) : (
          <View style={{ alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 18, borderWidth: 1, borderColor: p.isDark ? '#334155' : 'rgba(255,255,255,0.7)', backgroundColor: p.isDark ? 'rgba(11,32,57,0.88)' : 'rgba(255,255,255,0.9)' }}>
            {isOffline && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                <WifiOff size={14} color={p.isDark ? '#FBBF24' : '#B45309'} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: p.isDark ? '#FBBF24' : '#B45309' }}>Sin señal</Text>
              </View>
            )}
            <Text style={{ fontSize: 36, fontWeight: '700', letterSpacing: -1, color: p.textPrimary }}>{displayPct}%</Text>
            <Text style={{ fontSize: 12, fontWeight: '500', color: p.textSecondary, marginTop: 2 }}>
              {formatLiters(availableLiters)} / {formatLiters(capacityLiters)}
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '500', color: p.textMuted, marginTop: 2 }}>{caption}</Text>
          </View>
        )}
      </View>
    </View>
  );

  if (compact) return vessel;

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 244, marginBottom: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: '500', color: p.textMuted }}>
          {tankType === 'cisterna' ? 'Cisterna subterránea' : 'Tanque elevado'}
        </Text>
        <Text style={{ fontSize: 12, fontWeight: '500', color: p.textMuted }}>Máx. 100 %</Text>
      </View>
      {vessel}
    </View>
  );
};
