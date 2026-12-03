import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { CheckCircle2, Droplets, Minus, Plus, RotateCcw, Square, Wifi, WifiOff } from 'lucide-react-native';
import { useAquaSense } from '../../context/AquaSenseContext';
import { formatLiters } from '../../utils/formatters';
import {
  Caption,
  IconTile,
  SecondaryButton,
  SectionTitle,
  SegmentedControl,
  Slider,
  Switch,
  toneColor,
  usePalette,
} from '../ui/Base';
import { BottomSheet, ConfirmationDialog } from '../ui/Overlays';
import { getApiBaseUrl, hydrateRuntimeApiBaseUrl, setRuntimeApiBaseUrl } from '../../utils/config';

export const SimulatorSheet: React.FC = () => {
  const p = usePalette();
  const {
    state,
    activeTank,
    isSimulatorOpen,
    setSimulatorOpen,
    setDirectLevelPct,
    simulateWaterArrival,
    stopWaterSupply,
    simulateConsumption,
    simulateFullTank,
    toggleSensorConnection,
    toggleAutoSimulation,
    resetDemo,
    showToast,
  } = useAquaSense();
  const [confirmReset, setConfirmReset] = useState(false);
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [savingApiUrl, setSavingApiUrl] = useState(false);
  const [apiStatus, setApiStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let mounted = true;
    void hydrateRuntimeApiBaseUrl().then(() => { if (mounted) setApiUrl(getApiBaseUrl()); });
    return () => { mounted = false; };
  }, []);
  const { tankState, tankConfig } = activeTank;
  const isOffline = tankState.sensorStatus === 'sin_conexion';
  const isArriving = tankState.supplyStatus === 'agua_llegando';
  const isFull = tankState.supplyStatus === 'tanque_lleno';

  const badge = isOffline
    ? { label: 'Sin conexión', bg: 'rgba(245,158,11,0.15)', fg: toneColor(p, 'amber') }
    : isArriving
    ? { label: 'Agua llegando', bg: p.accentSoft, fg: p.accent }
    : isFull
    ? { label: 'Tanque lleno', bg: 'rgba(16,185,129,0.15)', fg: toneColor(p, 'green') }
    : { label: 'Sin entrada', bg: p.surfaceMuted, fg: p.textSecondary };

  return (
    <>
      <BottomSheet
        open={isSimulatorOpen}
        onClose={() => setSimulatorOpen(false)}
        title="Simulador IoT"
        subtitle="Centro de control · Modo demostración"
      >
        <View style={{ gap: 20, paddingBottom: 8 }}>
          {/* Resumen en vivo */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: p.surfaceMuted, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12 }}>
            <View style={{ flex: 1 }}>
              <Caption>{tankConfig.name}</Caption>
              <Text style={{ fontSize: 18, fontWeight: '700', color: p.textPrimary }}>
                {Math.round(tankState.levelPct)} % · {formatLiters(tankState.availableLiters)}
              </Text>
            </View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: badge.fg, backgroundColor: badge.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' }}>
              {badge.label}
            </Text>
          </View>

          <View style={{ gap: 10 }}>
            <SectionTitle upper>Conexión del backend</SectionTitle>
            <TextInput
              accessibilityLabel="URL del backend"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              value={apiUrl}
              onChangeText={setApiUrl}
              placeholder="https://xxxx.trycloudflare.com"
              placeholderTextColor={p.textMuted}
              style={{ minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: p.border, backgroundColor: p.surfaceMuted, paddingHorizontal: 14, color: p.textPrimary }}
            />
            <SecondaryButton
              label={savingApiUrl ? 'Guardando…' : 'Guardar URL'}
              disabled={savingApiUrl}
              onPress={() => {
                setSavingApiUrl(true);
                setApiStatus(null);
                void (async () => {
                  try {
                    await setRuntimeApiBaseUrl(apiUrl);
                    const base = getApiBaseUrl();
                    if (!base) {
                      setApiStatus({ ok: true, text: 'URL eliminada; se usará la configurada en Expo.' });
                      return;
                    }
                    // El aviso (toast) queda detrás de esta ventana: el resultado se muestra aquí mismo.
                    const controller = new AbortController();
                    const timer = setTimeout(() => controller.abort(), 6000);
                    try {
                      const res = await fetch(`${base}/health`, { signal: controller.signal });
                      setApiStatus(
                        res.ok
                          ? { ok: true, text: 'URL guardada y backend conectado ✓' }
                          : { ok: false, text: `URL guardada, pero el backend respondió con error ${res.status}.` }
                      );
                    } catch {
                      setApiStatus({ ok: false, text: 'URL guardada, pero no se pudo conectar. Revisa que el backend esté encendido, la IP/URL y que el celular esté en la misma red.' });
                    } finally {
                      clearTimeout(timer);
                    }
                  } catch (error: unknown) {
                    setApiStatus({ ok: false, text: error instanceof Error ? error.message : 'No se pudo guardar la URL.' });
                  } finally {
                    setSavingApiUrl(false);
                  }
                })();
              }}
            />
            {apiStatus ? (
              <Text style={{ fontSize: 13, fontWeight: '600', color: apiStatus.ok ? toneColor(p, 'green') : toneColor(p, 'amber') }}>
                {apiStatus.text}
              </Text>
            ) : (
              <Caption>La nueva dirección se usará en la siguiente consulta del panel.</Caption>
            )}
          </View>

          {/* Suministro */}
          <View style={{ gap: 10 }}>
            <SectionTitle upper>Suministro</SectionTitle>
            <SegmentedControl
              value={isArriving ? 'llegando' : 'detenido'}
              onChange={(val) => {
                if (isOffline) return;
                if (val === 'llegando') {
                  simulateWaterArrival(8);
                  showToast({ message: 'Llegada de agua iniciada.', variant: 'info' });
                } else {
                  stopWaterSupply();
                  showToast({ message: 'Entrada de agua detenida.', variant: 'info' });
                }
              }}
              options={[
                { id: 'llegando', label: 'Iniciar llegada', icon: <Droplets size={14} color={p.textSecondary} /> },
                { id: 'detenido', label: 'Detener', icon: <Square size={13} color={p.textSecondary} /> },
              ]}
            />
            <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderWidth: 0.5, borderColor: p.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: p.textPrimary }}>Flujo continuo en vivo</Text>
                <Caption>Actualiza el nivel automáticamente cada 2 s</Caption>
              </View>
              <Switch label="Flujo continuo en vivo" disabled={isOffline} value={state.autoSimulationEnabled} onChange={() => toggleAutoSimulation()} />
            </View>
          </View>

          {/* Nivel */}
          <View style={{ gap: 10, borderTopWidth: 0.5, borderColor: p.border, paddingTop: 16 }}>
            <SectionTitle upper>Nivel</SectionTitle>
            <View style={{ borderWidth: 0.5, borderColor: p.border, borderRadius: 16, padding: 16, gap: 8 }}>
              <Slider
                label="Ajuste directo de nivel"
                value={tankState.levelPct}
                min={0}
                max={100}
                disabled={isOffline}
                commitOnRelease
                onChange={(v) => setDirectLevelPct(v)}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <SecondaryButton
                  style={{ flex: 1 }}
                  disabled={isOffline}
                  label="Reducir 10 %"
                  icon={<Minus size={14} color={p.textPrimary} />}
                  onPress={() => setDirectLevelPct(Math.max(0, tankState.levelPct - 10))}
                />
                <SecondaryButton
                  style={{ flex: 1 }}
                  disabled={isOffline}
                  label="Aumentar 10 %"
                  icon={<Plus size={14} color={p.textPrimary} />}
                  onPress={() => setDirectLevelPct(Math.min(100, tankState.levelPct + 10))}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <SecondaryButton
                  style={{ flex: 1 }}
                  disabled={isOffline}
                  label="Simular consumo"
                  onPress={() => {
                    simulateConsumption(150);
                    showToast({ message: 'Consumo de 150 L simulado.', variant: 'info' });
                  }}
                />
                <SecondaryButton
                  style={{ flex: 1 }}
                  disabled={isOffline}
                  label="Llenar tanque"
                  icon={<CheckCircle2 size={14} color={p.textPrimary} />}
                  onPress={() => {
                    simulateFullTank();
                    showToast({ message: 'Tanque llenado al 100 %.', variant: 'success' });
                  }}
                />
              </View>
            </View>
          </View>

          {/* Conectividad */}
          <View style={{ gap: 10, borderTopWidth: 0.5, borderColor: p.border, paddingTop: 16 }}>
            <SectionTitle upper>Conectividad</SectionTitle>
            <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderWidth: 0.5, borderColor: p.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <IconTile tone={isOffline ? 'amber' : 'green'}>
                  {isOffline ? <WifiOff size={18} color={toneColor(p, 'amber')} /> : <Wifi size={18} color={toneColor(p, 'green')} />}
                </IconTile>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: p.textPrimary }}>
                    {isOffline ? 'Sensor desconectado' : 'Sensor simulado conectado'}
                  </Text>
                  <Caption>{isOffline ? 'Conecta para reanudar lecturas' : 'Recibiendo lecturas simuladas'}</Caption>
                </View>
              </View>
              <Switch label="Estado de conexión del sensor simulado" value={!isOffline} onChange={() => toggleSensorConnection()} />
            </View>
          </View>

          <View style={{ borderTopWidth: 0.5, borderColor: p.border, paddingTop: 16 }}>
            <SecondaryButton
              danger
              label="Reiniciar demostración"
              icon={<RotateCcw size={16} color="#E11D48" />}
              onPress={() => setConfirmReset(true)}
            />
          </View>
        </View>
      </BottomSheet>

      <ConfirmationDialog
        open={confirmReset}
        title="¿Reiniciar demostración?"
        description="Se restablecerán los niveles iniciales (35 % · 700 L), el historial simulado, las alertas y las configuraciones predeterminadas."
        confirmLabel="Sí, reiniciar"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetDemo();
          setSimulatorOpen(false);
        }}
      />
    </>
  );
};
