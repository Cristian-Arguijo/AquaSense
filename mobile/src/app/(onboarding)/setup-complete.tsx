import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { ArrowRight, Bell, Check, Cpu, Droplets, MessageCircle, Sparkles } from 'lucide-react-native';
import { F, FlowButton, FlowHeader, FlowShell, H1, Lead, SetupStepper, SoftCard } from '@/components/flow/FlowKit';
import { SetupReadyIllustration } from '@/components/flow/Illustrations';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useAuth } from '@/context/AuthContext';
import { useOnboardingDraft } from '@/context/OnboardingDraftContext';
import { useSensor } from '@/context/SensorContext';
import { linkDevice } from '@/services/api/apiClient';
import { hydrateRuntimeApiBaseUrl, isBackendEnabled } from '@/utils/config';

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
  const { tankDraft, measurement, clear } = useOnboardingDraft();
  const [saving, setSaving] = useState(false);

  if (!tankDraft || !measurement) return <Redirect href="/(onboarding)/tank-setup" />;

  const isAutomatic = measurement.measurementMode === 'sensor' && measurement.hasSensor;
  const isPending = measurement.sensorPurchaseRequested === true;
  const whatsappUrl = `https://wa.me/${COPANBYTE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola equipo Copanbyte AquaSense, soy ${user?.name ?? 'un usuario'}. Terminé la configuración de "${tankDraft.name}" (${tankDraft.capacityLiters} L) y me interesa adquirir un sensor.`
  )}`;

  const finish = async () => {
    if (saving) return;
    setSaving(true);
    await hydrateRuntimeApiBaseUrl();
    if (isAutomatic && isBackendEnabled()) {
      const result = await linkDevice({
        deviceId: measurement.sensorId?.trim() || 'AQS-000123',
        tankId: 'tank-1',
        name: tankDraft.name,
        capacityLiters: tankDraft.capacityLiters,
        usableHeightCm: 120,
        lowThresholdPercent: tankDraft.lowAlertThreshold,
      });
      if (!result.ok) {
        aqua.showToast({ message: `No se pudo vincular el dispositivo: ${result.error.message}`, variant: 'error' });
        setSaving(false);
        return;
      }
    }
    // 1) guarda el tanque en el estado del Dashboard (queda seleccionado)
    aqua.addConfiguredTank({
      name: tankDraft.name,
      capacityLiters: tankDraft.capacityLiters,
      currentPercent: tankDraft.currentPercent,
      lowAlertThreshold: tankDraft.lowAlertThreshold,
      sourceType: tankDraft.sourceType,
      turnSchedule: tankDraft.turnSchedule,
      measurementMode: measurement.measurementMode,
      sensorId: measurement.sensorId,
      sensorPurchaseRequested: measurement.sensorPurchaseRequested,
    });
    // 2) marca la configuración inicial como completada (y vincula el sensor si lo hay).
    //    El guardián de rutas del layout raíz abre el Dashboard.
    sensor.finishOnboarding(isAutomatic && measurement.sensorId ? { id: measurement.sensorId, model: 'AquaSense Nivel v1' } : null);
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

      <FlowButton label="Ir a mi panel" iconRight={<ArrowRight size={16} color="#fff" />} loading={saving} style={{ marginTop: 16 }} onPress={finish} />
    </FlowShell>
  );
}
