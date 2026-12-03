import React, { useEffect, useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { AlertCircle, ArrowRight, Bell, Check, Cpu, Droplets, MessageCircle, Sparkles } from 'lucide-react-native';
import { F, FlowButton, FlowHeader, FlowShell, H1, Lead, SetupStepper, SoftCard } from '@/components/flow/FlowKit';
import { SetupReadyIllustration } from '@/components/flow/Illustrations';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useAuth } from '@/context/AuthContext';
import { linkDevice } from '@/services/api/apiClient';
import { ensureBackendSession } from '@/services/api/backendSession';
import { getApiBaseUrl, hydrateRuntimeApiBaseUrl, isBackendEnabled, setRuntimeApiBaseUrl } from '@/utils/config';
import { useOnboardingDraft } from '@/context/OnboardingDraftContext';
import { useSensor } from '@/context/SensorContext';

const COPANBYTE_WHATSAPP_NUMBER = '50400000000';
const SOURCE_LABELS = {
  red_municipal: 'Red municipal por turnos',
  bomba_automatica: 'Bomba automática',
  turno_programado: 'Pipa / Llenado manual',
} as const;

const CheckBadge = () => (
  <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: F.success, alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
    <Check size={12} color="#fff" strokeWidth={3} />
  </View>
);

const SummaryRow: React.FC<{ icon: React.ReactNode; label: string; title: string; text: string; done?: boolean }> = ({ icon, label, title, text, done }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#EBF4FC', alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 12, fontWeight: '500', color: F.muted }}>{label}</Text>
      <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: '700', color: F.ink }}>{title}</Text>
      <Text style={{ fontSize: 12, color: F.muted }}>{text}</Text>
    </View>
    {done ? <CheckBadge /> : null}
  </View>
);

export default function SetupCompleteScreen() {
  const { user, isGuest } = useAuth();
  const aqua = useAquaSense();
  const sensor = useSensor();
  const { tankDraft, measurement, createdTankId, setCreatedTankId, clear } = useOnboardingDraft();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [sensorConflict, setSensorConflict] = useState(false);
  // Dirección del backend: se guarda ANTES de vincular, así no hay que abrir el simulador primero.
  const [backendUrl, setBackendUrl] = useState('');
  useEffect(() => {
    let mounted = true;
    void hydrateRuntimeApiBaseUrl().then(() => { if (mounted) setBackendUrl(getApiBaseUrl()); });
    return () => { mounted = false; };
  }, []);

  if (!tankDraft || !measurement) return <Redirect href="/(onboarding)/tank-setup" />;

  const isAutomatic = measurement.measurementMode === 'sensor' && measurement.hasSensor;
  const isPending = measurement.sensorPurchaseRequested === true;
  const whatsappUrl = `https://wa.me/${COPANBYTE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola equipo Copanbyte AquaSense, soy ${user?.name ?? 'un usuario'}. Terminé la configuración de "${tankDraft.name}" (${tankDraft.capacityLiters} L) y me interesa adquirir un sensor.`
  )}`;

  /**
   * 1) si eligió sensor y el backend (FastAPI) está configurado, vincula el dispositivo con el tanque;
   *    un 409 (código ya usado en otro tanque) se muestra sin romper el flujo;
   *    si el backend no responde o no está configurado, se continúa en modo local (sensor simulado);
   * 2) agrega el tanque al Dashboard y marca la configuración inicial como completada.
   */
  const finish = async (forceManual = false) => {
    if (saving) return;
    setSaving(true);
    setError('');

    // El id se genera una sola vez: reintentar no crea tanques nuevos y el backend lo trata como idempotente.
    const tankId = createdTankId ?? `tank_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (!createdTankId) setCreatedTankId(tankId);

    let linkedToBackend = false;
    if (isAutomatic && !forceManual) {
      await hydrateRuntimeApiBaseUrl();
      try {
        // Solo se toca si cambió: así una URL ya guardada (o la de la compilación) no se pisa.
        if (backendUrl.trim() !== getApiBaseUrl()) await setRuntimeApiBaseUrl(backendUrl);
      } catch (urlError) {
        setError(urlError instanceof Error ? urlError.message : 'La dirección del backend no es válida.');
        setSaving(false);
        return;
      }
      if (isBackendEnabled()) {
        // la app vincula con la sesión del usuario (token), no con llaves de administrador
        const session = user ? await ensureBackendSession(user) : null;
        const result = session?.ok
          ? await linkDevice({
              deviceId: measurement.sensorId?.trim() || 'AQS-000123',
              tankId,
              name: tankDraft.name,
              capacityLiters: tankDraft.capacityLiters,
              usableHeightCm: tankDraft.usableHeightCm,
              lowThresholdPercent: tankDraft.lowAlertThreshold,
            })
          : session ?? { ok: false as const, error: { kind: 'configuration' as const, status: null, code: 'NO_SESSION', message: 'No hay sesión con el backend.' } };
        if (result.ok) {
          linkedToBackend = true;
        } else if (result.error.status === 409) {
          setSensorConflict(true);
          setError(`${result.error.message} Vuelve atrás para usar otro código o continúa en modo manual.`);
          setSaving(false);
          return;
        } else {
          // sin conexión, sin URL o sesión no válida: no se bloquea la configuración
          aqua.showToast({ message: `Sin conexión con el backend (${result.error.message}). Se usará el modo local.`, variant: 'info' });
        }
      }
    }

    aqua.addConfiguredTank({
      id: tankId,
      name: tankDraft.name,
      capacityLiters: tankDraft.capacityLiters,
      currentPercent: tankDraft.currentPercent,
      lowAlertThreshold: tankDraft.lowAlertThreshold,
      sourceType: tankDraft.sourceType,
      turnSchedule: tankDraft.turnSchedule,
      measurementMode: forceManual || !isAutomatic ? 'manual' : 'sensor',
      sensorId: isAutomatic && !forceManual ? measurement.sensorId : undefined,
      // 'physical' = el nivel lo reporta el backend (ESP32 / Wokwi); 'simulated' = lo simula la app
      sensorMode: isAutomatic && !forceManual ? (linkedToBackend ? 'physical' : 'simulated') : undefined,
      sensorPurchaseRequested: measurement.sensorPurchaseRequested,
    });
    // El guardián de rutas del layout raíz abre el Dashboard.
    sensor.finishOnboarding(isAutomatic && !forceManual && measurement.sensorId ? { id: measurement.sensorId, model: 'AquaSense Nivel v1' } : null);
    clear();
  };

  return (
    <FlowShell header={<><FlowHeader onBack={() => router.back()} /><SetupStepper currentStep={3} /></>}>
      <View style={{ alignItems: 'center' }}>
        <SetupReadyIllustration />
        <H1 size={24} style={{ marginTop: 6 }}>¡Todo listo para empezar!</H1>
        <Lead style={{ marginTop: 6, fontSize: 13.5, maxWidth: 305 }}>Tu configuración quedó guardada. Ya puedes ingresar a tu panel principal de AquaSense.</Lead>
      </View>

      <View style={{ marginTop: 16, borderRadius: 16, borderWidth: 1, borderColor: F.border, backgroundColor: '#fff', padding: 16, gap: 12 }}>
        <SummaryRow done icon={<Droplets size={18} color={F.link} />} label="Tanque configurado" title={tankDraft.name} text={`${tankDraft.capacityLiters.toLocaleString('es-MX')} L · Nivel inicial ${tankDraft.currentPercent}%`} />
        <View style={{ height: 1, backgroundColor: '#EEF4FA' }} />
        <SummaryRow
          done
          icon={<Cpu size={18} color={F.link} />}
          label="Modalidad de medición"
          title={isAutomatic ? 'Con sensor (Automática)' : isPending ? 'Manual (mientras adquieres sensor)' : 'Manual'}
          text={isAutomatic ? `Sensor vinculado: ${measurement.sensorId || 'AQ-2026-041'} · Señal activa` : 'Podrás registrar niveles manualmente y vincular un sensor después.'}
        />
        <View style={{ height: 1, backgroundColor: '#EEF4FA' }} />
        <SummaryRow icon={<Bell size={18} color={F.link} />} label="Suministro y alertas" title={`Alerta al ${tankDraft.lowAlertThreshold}% · ${SOURCE_LABELS[tankDraft.sourceType]}`} text={tankDraft.turnSchedule} />
      </View>

      {isPending ? (
        <View style={{ marginTop: 12, borderRadius: 16, borderWidth: 1, borderColor: '#CBEAD6', backgroundColor: '#F2FBF5', padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#14532D' }}>¿Aún necesitas cotizar tu sensor?</Text>
            <Text style={{ fontSize: 11.5, color: '#166534' }}>Escríbenos por WhatsApp antes de entrar al panel.</Text>
          </View>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(whatsappUrl).catch(() => {})} style={{ minHeight: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: F.success, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MessageCircle size={14} color="#fff" />
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#fff' }}>WhatsApp</Text>
          </Pressable>
        </View>
      ) : null}

      <SoftCard style={{ marginTop: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: F.softIcon, alignItems: 'center', justifyContent: 'center' }}>
          <Sparkles size={18} color={F.link} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: F.ink }}>{isGuest ? 'Modalidad invitado activa' : 'Configuración lista'}</Text>
          <Text style={{ marginTop: 2, fontSize: 12, color: F.muted, lineHeight: 16 }}>
            {isGuest
              ? 'Tus tanques se guardan en este dispositivo. Puedes crear una cuenta más adelante.'
              : 'Puedes agregar más cisternas o cambiar tu modalidad de medición en cualquier momento.'}
          </Text>
        </View>
      </SoftCard>

      {isAutomatic ? (
        <View style={{ marginTop: 12, gap: 6 }}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.ink }}>Dirección del backend</Text>
          <TextInput
            accessibilityLabel="Dirección del backend"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            value={backendUrl}
            onChangeText={setBackendUrl}
            placeholder="http://192.168.0.6:8000"
            placeholderTextColor={F.muted}
            style={{ minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: F.border, backgroundColor: '#fff', paddingHorizontal: 14, color: F.ink }}
          />
          <Text style={{ fontSize: 11.5, color: F.muted, lineHeight: 16 }}>
            Dirección de tu laptop con el backend encendido, con http:// y sin / al final (la ves con ipconfig). Si la dejas vacía, el tanque queda en modo local.
          </Text>
        </View>
      ) : null}

      {error ? (
        <View accessibilityRole="alert" style={{ marginTop: 12, borderRadius: 16, borderWidth: 1, borderColor: '#FECACA', backgroundColor: '#FEF2F2', padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <AlertCircle size={16} color={F.danger} style={{ marginTop: 2 }} />
            <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: '#991B1B' }}>{error}</Text>
          </View>
          {sensorConflict ? <FlowButton label="Continuar en modo manual" variant="outline" style={{ height: 44 }} onPress={() => void finish(true)} /> : null}
        </View>
      ) : null}

      <FlowButton label="Ir a mi panel" iconRight={<ArrowRight size={16} color="#fff" />} loading={saving} loadingLabel="Guardando..." style={{ marginTop: 16 }} onPress={() => void finish()} />
    </FlowShell>
  );
}
