import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Cpu,
  Droplets,
  Gauge,
  Info,
  Layers,
  LogOut,
  Megaphone,
  BadgeCheck,
  Palette as PaletteIcon,
  Play,
  Radio,
  RotateCcw,
  Sliders,
  Tag,
  Waves,
  Truck,
} from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import {
  Caption,
  Card,
  DividedList,
  Heading,
  IconTile,
  PrimaryButton,
  SectionTitle,
  Slider,
  Switch,
  toneColor,
  usePalette,
} from '@/components/ui/Base';
import { BottomSheet, ConfirmationDialog, ModalDialog } from '@/components/ui/Overlays';
import { useAquaSense } from '@/context/AquaSenseContext';
import type { TankType } from '@/types/aquasense';
import { formatLiters } from '@/utils/formatters';
import { useSensor } from '@/context/SensorContext';
import { useAuth } from '@/context/AuthContext';
import { useAds } from '@/context/AdsContext';
import { SUBSCRIPTION_CTA_ENABLED } from '@/utils/config';

type Section = 'root' | 'tank' | 'notifications' | 'device' | 'demo' | 'profile';
type Field = 'name' | 'capacity' | 'type' | 'consumption' | 'threshold' | null;

const SettingRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  description?: string;
  value?: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
}> = ({ icon, label, description, value, onPress, trailing }) => {
  const p = usePalette();
  const body = (
    <>
      <IconTile>{icon}</IconTile>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '500', color: p.textPrimary }}>{label}</Text>
        {description ? <Caption style={{ marginTop: 2 }}>{description}</Caption> : null}
        {value ? <Caption style={{ marginTop: 2, fontWeight: '500' }}>{value}</Caption> : null}
      </View>
      {trailing ?? (onPress ? <ChevronRight size={16} color={p.textMuted} /> : null)}
    </>
  );
  const style = { minHeight: 56, paddingVertical: 12, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 };
  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [style, { opacity: pressed ? 0.75 : 1 }]}>
      {body}
    </Pressable>
  );
};

const SettingsGroup: React.FC<{ children: React.ReactNode[] }> = ({ children }) => (
  <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }} padded={false}>
    <DividedList bordered={false}>{children}</DividedList>
  </Card>
);

const SubHeader: React.FC<{ title: string; subtitle?: string; onBack: () => void }> = ({ title, subtitle, onBack }) => {
  const p = usePalette();
  return (
    <View style={{ gap: 4 }}>
      <Pressable onPress={onBack} accessibilityRole="button" style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <ArrowLeft size={16} color={p.accent} />
        <Text style={{ fontSize: 14, fontWeight: '600', color: p.accent }}>Ajustes</Text>
      </Pressable>
      <Heading>{title}</Heading>
      {subtitle ? <Caption>{subtitle}</Caption> : null}
    </View>
  );
};

const FieldInput: React.FC<React.ComponentProps<typeof TextInput>> = (props) => {
  const p = usePalette();
  return (
    <TextInput
      placeholderTextColor={p.textMuted}
      {...props}
      style={[
        { minHeight: 48, borderRadius: 16, borderWidth: 0.5, borderColor: p.border, backgroundColor: p.surfaceMuted, paddingHorizontal: 16, fontSize: 15, fontWeight: '600', color: p.textPrimary },
        props.style,
      ]}
    />
  );
};

export default function SettingsScreen() {
  const p = usePalette();
  const {
    state,
    activeTank,
    updateTankConfig,
    updateAlertPreferences,
    setAppearanceOpen,
    setSimulatorOpen,
    toggleSensorConnection,
    toggleAutoSimulation,
    resetDemo,
    showToast,
  } = useAquaSense();
  const sensorContext = useSensor();
  const auth = useAuth();
  const ads = useAds();
  const { tankConfig, tankState } = activeTank;
  const { alertPreferences, appearance, autoSimulationEnabled } = state;

  const [section, setSection] = useState<Section>('root');
  const [field, setField] = useState<Field>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'logout' | 'unlink' | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [draftName, setDraftName] = useState(tankConfig.name);
  const [draftCapacity, setDraftCapacity] = useState(String(tankConfig.capacityLiters));
  const [draftConsumption, setDraftConsumption] = useState(String(tankConfig.dailyConsumptionLiters));
  const [draftThreshold, setDraftThreshold] = useState(tankConfig.lowThresholdPct);
  const [draftType, setDraftType] = useState<TankType>(tankConfig.type);
  const [error, setError] = useState<string | null>(null);
  const [profileName, setProfileName] = useState(auth.user?.name ?? '');
  const [profileContact, setProfileContact] = useState(auth.user?.contact ?? '');
  const [profileZone, setProfileZone] = useState(auth.user?.zone ?? '');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const openEditor = (f: Field) => {
    setError(null);
    setDraftName(tankConfig.name);
    setDraftCapacity(String(tankConfig.capacityLiters));
    setDraftConsumption(String(tankConfig.dailyConsumptionLiters));
    setDraftThreshold(tankConfig.lowThresholdPct);
    setDraftType(tankConfig.type);
    setField(f);
  };

  const done = (message: string) => {
    setField(null);
    showToast({ message, variant: 'success' });
  };

  const modeLabel = { claro: 'Claro', oscuro: 'Oscuro', sistema: 'Sistema' }[appearance.mode];
  const alertsSummary = [
    alertPreferences.notifyOnArrival && 'Llegada',
    alertPreferences.notifyOnLowLevel && 'Nivel bajo',
    alertPreferences.notifyOnFullTank && 'Tanque lleno',
  ]
    .filter(Boolean)
    .join(', ');

  const fieldTitle: Record<Exclude<Field, null>, string> = {
    name: 'Nombre del tanque',
    capacity: 'Capacidad total',
    type: 'Tipo de almacenamiento',
    consumption: 'Consumo diario estimado',
    threshold: 'Umbral de nivel bajo',
  };

  return (
    <Screen gap={20}>
      {section === 'root' && (
        <>
          <View>
            <Heading>Ajustes</Heading>
            <Caption>Preferencias de {tankConfig.name} y la aplicación</Caption>
          </View>

          <SettingsGroup>
            {[
              <SettingRow key="profile" icon={<Info size={18} color={p.accent} />} label="Mis datos de cuenta" description={auth.user?.contact} onPress={() => { setProfileName(auth.user?.name ?? ''); setProfileContact(auth.user?.contact ?? ''); setProfileZone(auth.user?.zone ?? ''); setSection('profile'); }} />,
              <SettingRow key="t" icon={<Waves size={18} color={p.accent} />} label="Configuración de mi tanque" value={`${tankConfig.name} · ${formatLiters(tankConfig.capacityLiters)} · Mín. ${tankConfig.lowThresholdPct} %`} onPress={() => setSection('tank')} />,
              <SettingRow key="n" icon={<Bell size={18} color={toneColor(p, 'amber')} />} label="Preferencias de notificaciones" value={alertsSummary || 'Todas desactivadas'} onPress={() => setSection('notifications')} />,
              <SettingRow key="a" icon={<PaletteIcon size={18} color={p.accent} />} label="Apariencia" value={modeLabel} onPress={() => setAppearanceOpen(true)} />,
              ...(SUBSCRIPTION_CTA_ENABLED ? [<SettingRow key="plus" icon={<BadgeCheck size={18} color={p.accent} />} label="Mejorar a Plan Plus" description="Avisos por WhatsApp o SMS" onPress={() => router.push('/plan-plus')} />] : []),
              <SettingRow key="ads" icon={<Megaphone size={18} color={p.accent} />} label="Publicidad y privacidad" description="Por qué ves anuncios y qué datos no se comparten" onPress={() => ads.setDisclosureOpen(true)} />,
              <SettingRow key="pipas" icon={<Truck size={18} color={p.accent} />} label="Pipas de agua" description="Consulta tus pedidos y su estado" onPress={() => router.push('/pipas/history')} />,
              <SettingRow key="sensor-add" icon={<Cpu size={18} color={p.accent} />} label="Agregar otro sensor" description="Vincula un segundo sensor AquaSense" onPress={() => { sensorContext.beginAddingSensor(); router.push('/(onboarding)/scan-qr?add=1'); }} />,
              <SettingRow key="sensor-wifi" icon={<Radio size={18} color={p.accent} />} label="Cambiar red WiFi" description="Configura la red de tu sensor" onPress={() => { sensorContext.beginAddingSensor(); router.push('/(onboarding)/wifi?add=1'); }} />,
              <SettingRow key="sensor-unlink" icon={<RotateCcw size={18} color="#DC2626" />} label="Desvincular sensor" description={sensorContext.sensor?.id ?? tankConfig.sensorId} onPress={() => setConfirmAction('unlink')} />,
              <SettingRow key="signout" icon={<LogOut size={18} color={p.accent} />} label="Cerrar sesión" description="Sal de tu cuenta en este dispositivo" onPress={() => setConfirmAction('logout')} />,
              <SettingRow key="delete-account" icon={<RotateCcw size={18} color="#DC2626" />} label="Eliminar cuenta" description="Borra los datos asociados a tu cuenta" onPress={() => { setDeleteError(''); setDeletePassword(''); setDeleteOpen(true); }} />,
            ]}
          </SettingsGroup>

          <View style={{ gap: 6 }}>
            <SectionTitle upper>Sistema y demostración</SectionTitle>
            <SettingsGroup>
              {[
                <SettingRow key="d" icon={<Cpu size={18} color={p.accent} />} label="Información del dispositivo" value={`${tankConfig.sensorId} · ${tankState.sensorStatus === 'en_linea' ? 'En línea (simulado)' : 'Sin conexión (simulado)'}`} onPress={() => setSection('device')} />,
                <SettingRow key="m" icon={<Sliders size={18} color="#0D9488" />} label="Centro de demostración" value={autoSimulationEnabled ? 'Simulador IoT · Flujo en vivo activo' : 'Simulador IoT y restablecimiento'} onPress={() => setSection('demo')} />,
                <SettingRow key="i" icon={<Info size={18} color={p.accent} />} label="Acerca de AquaSense" value="Copanbyte AquaSense · Prototipo MVP v1.0" onPress={() => setAboutOpen(true)} />,
              ]}
            </SettingsGroup>
          </View>
        </>
      )}

      {section === 'profile' && (
        <>
          <SubHeader title="Mis datos de cuenta" subtitle="Edita tus datos y la zona aproximada" onBack={() => setSection('root')} />
          <SettingsGroup>{[
            <View key="name" style={{ paddingVertical: 8, gap: 6 }}><Caption>Nombre</Caption><FieldInput value={profileName} onChangeText={setProfileName} autoCapitalize="words" accessibilityLabel="Nombre de cuenta" /></View>,
            <View key="contact" style={{ paddingVertical: 8, gap: 6 }}><Caption>Correo o teléfono</Caption><FieldInput value={profileContact} onChangeText={setProfileContact} autoCapitalize="none" keyboardType="email-address" accessibilityLabel="Correo o teléfono de cuenta" /></View>,
            <View key="zone" style={{ paddingVertical: 8, gap: 6 }}><Caption>Colonia o zona aproximada</Caption><FieldInput value={profileZone} onChangeText={setProfileZone} autoCapitalize="words" placeholder="Opcional" accessibilityLabel="Colonia o zona aproximada" /></View>,
          ]}</SettingsGroup>
          <PrimaryButton label="Guardar mis datos" onPress={() => { void auth.updateProfile({ name: profileName, contact: profileContact, zone: profileZone }).then(() => { showToast({ message: 'Datos de cuenta actualizados.', variant: 'success' }); setSection('root'); }).catch((e: unknown) => setError(e instanceof Error ? e.message : 'No se pudieron guardar tus datos.')); }} />
          {!!error && <Text style={{ color: '#DC2626' }}>{error}</Text>}
        </>
      )}

      {section === 'tank' && (
        <>
          <SubHeader title="Configuración de mi tanque" subtitle={tankConfig.name} onBack={() => setSection('root')} />
          <SettingsGroup>
            {[
              <SettingRow key="1" icon={<Tag size={16} color={p.accent} />} label="Nombre del tanque" value={tankConfig.name} onPress={() => openEditor('name')} />,
              <SettingRow key="2" icon={<Droplets size={16} color={p.accent} />} label="Capacidad total" value={formatLiters(tankConfig.capacityLiters)} onPress={() => openEditor('capacity')} />,
              <SettingRow key="3" icon={<Layers size={16} color="#0D9488" />} label="Tipo de almacenamiento" value={tankConfig.type === 'cisterna' ? 'Cisterna' : 'Tanque elevado'} onPress={() => openEditor('type')} />,
              <SettingRow key="4" icon={<Gauge size={16} color={p.accent} />} label="Consumo diario estimado" value={`${formatLiters(tankConfig.dailyConsumptionLiters)} por día`} onPress={() => openEditor('consumption')} />,
              <SettingRow key="5" icon={<Waves size={16} color={toneColor(p, 'amber')} />} label="Umbral de alerta por nivel bajo" value={`Avisar por debajo del ${tankConfig.lowThresholdPct} %`} onPress={() => openEditor('threshold')} />,
            ]}
          </SettingsGroup>
        </>
      )}

      {section === 'notifications' && (
        <>
          <SubHeader title="Preferencias de notificaciones" subtitle="Alertas internas en la aplicación (modo demostración)" onBack={() => setSection('root')} />
          <SettingsGroup>
            {[
              <SettingRow key="1" icon={<Droplets size={16} color={p.accent} />} label="Llegada de agua" description="Notificar cuando el nivel suba de forma sostenida" trailing={<Switch label="Avisar llegada de agua" value={alertPreferences.notifyOnArrival} onChange={(v) => updateAlertPreferences({ notifyOnArrival: v })} />} />,
              <SettingRow key="2" icon={<Bell size={16} color={toneColor(p, 'amber')} />} label="Nivel bajo" description={`Alertar cuando baje de ${tankConfig.lowThresholdPct} %`} trailing={<Switch label="Avisar nivel bajo" value={alertPreferences.notifyOnLowLevel} onChange={(v) => updateAlertPreferences({ notifyOnLowLevel: v })} />} />,
              <SettingRow key="3" icon={<Waves size={16} color={toneColor(p, 'green')} />} label="Tanque lleno" description="Avisar al alcanzar el 100 % de capacidad" trailing={<Switch label="Avisar tanque lleno" value={alertPreferences.notifyOnFullTank} onChange={(v) => updateAlertPreferences({ notifyOnFullTank: v })} />} />,
            ]}
          </SettingsGroup>
        </>
      )}

      {section === 'device' && (
        <>
          <SubHeader title="Información del dispositivo" subtitle="Sensor virtual asociado al almacenamiento" onBack={() => setSection('root')} />
          <SettingsGroup>
            {[
              <SettingRow key="1" icon={<Radio size={16} color={tankState.sensorStatus === 'en_linea' ? '#10B981' : '#F59E0B'} />} label="Estado de conexión simulado" description={tankState.sensorStatus === 'en_linea' ? 'Sensor en línea recibiendo lecturas locales' : 'Sensor sin conexión simulada'} trailing={<Switch label="Estado de conexión simulado" value={tankState.sensorStatus === 'en_linea'} onChange={() => toggleSensorConnection()} />} />,
              <SettingRow key="2" icon={<Cpu size={16} color={p.accent} />} label="Identificador del sensor" value={tankConfig.sensorId} />,
              <SettingRow key="3" icon={<Waves size={16} color="#0D9488" />} label="Tipo de medición" value="Sensor ultrasónico virtual (simulación local)" />,
              <SettingRow key="4" icon={<Tag size={16} color={p.textMuted} />} label="Ubicación registrada" value={tankConfig.locationLabel} />,
            ]}
          </SettingsGroup>
          <Caption style={{ paddingHorizontal: 4, lineHeight: 18 }}>
            Este dispositivo opera mediante un servicio de simulación independiente en la aplicación, diseñado para sustituirse por telemetría real (Wokwi / sensor físico) en versiones futuras.
          </Caption>
        </>
      )}

      {section === 'demo' && (
        <>
          <SubHeader title="Centro de demostración" subtitle="Herramientas de prueba interactiva para AquaSense" onBack={() => setSection('root')} />
          <SettingsGroup>
            {[
              <SettingRow key="1" icon={<Sliders size={16} color={p.accent} />} label="Abrir simulador IoT" description="Ajusta el nivel, simula turnos de agua, consumo o desconexión" onPress={() => setSimulatorOpen(true)} />,
              <SettingRow key="2" icon={<Play size={16} color="#0D9488" />} label="Flujo continuo en vivo" description="Actualiza lecturas automáticamente cada 2 segundos" trailing={<Switch label="Flujo continuo en vivo" disabled={tankState.sensorStatus === 'sin_conexion'} value={autoSimulationEnabled} onChange={() => toggleAutoSimulation()} />} />,
              <SettingRow key="3" icon={<RotateCcw size={16} color="#F43F5E" />} label="Reiniciar datos de demostración" description="Restaura valores iniciales (35 % · 700 L), historial y alertas" onPress={() => setConfirmReset(true)} />,
            ]}
          </SettingsGroup>
        </>
      )}

      {/* Editor de campos del tanque */}
      <BottomSheet open={field !== null} onClose={() => setField(null)} title={field ? fieldTitle[field] : ''} subtitle={tankConfig.name}>
        <View style={{ gap: 14, paddingBottom: 8 }}>
          {field === 'name' && (
            <>
              <FieldInput
                maxLength={40}
                value={draftName}
                onChangeText={(t) => {
                  setDraftName(t);
                  setError(null);
                }}
                placeholder="Ej. Cisterna de casa"
                accessibilityLabel="Nombre del tanque"
              />
              {error && <Text style={{ fontSize: 12, fontWeight: '500', color: '#E11D48' }}>{error}</Text>}
              <PrimaryButton
                label="Guardar nombre"
                onPress={() => {
                  const t = draftName.trim();
                  if (t.length < 2) return setError('Ingresa un nombre de al menos 2 caracteres.');
                  updateTankConfig({ name: t });
                  done('Nombre actualizado.');
                }}
              />
            </>
          )}

          {field === 'capacity' && (
            <>
              <FieldInput keyboardType="number-pad" value={draftCapacity} onChangeText={(t) => { setDraftCapacity(t); setError(null); }} accessibilityLabel="Capacidad en litros" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[1100, 2000, 3000, 5000].map((preset) => (
                  <Pressable key={preset} onPress={() => setDraftCapacity(String(preset))} style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', borderWidth: 0.5, borderColor: p.border, backgroundColor: p.surfaceMuted }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: p.textPrimary }}>{formatLiters(preset)}</Text>
                  </Pressable>
                ))}
              </View>
              {error && <Text style={{ fontSize: 12, fontWeight: '500', color: '#E11D48' }}>{error}</Text>}
              <PrimaryButton
                label="Guardar capacidad"
                onPress={() => {
                  const n = Number(draftCapacity);
                  if (Number.isNaN(n) || n < 100 || n > 50000) return setError('Ingresa una capacidad entre 100 y 50,000 L.');
                  updateTankConfig({ capacityLiters: Math.round(n) });
                  done('Capacidad actualizada.');
                }}
              />
            </>
          )}

          {field === 'type' && (
            <>
              {([
                { id: 'cisterna', label: 'Cisterna', desc: 'Almacenamiento subterráneo o a nivel de suelo' },
                { id: 'tanque_elevado', label: 'Tanque elevado', desc: 'Tinaco o tanque en azotea' },
              ] as { id: TankType; label: string; desc: string }[]).map((opt) => (
                <Pressable
                  key={opt.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: draftType === opt.id }}
                  onPress={() => setDraftType(opt.id)}
                  style={{ padding: 14, borderRadius: 16, borderWidth: draftType === opt.id ? 2 : 0.5, borderColor: draftType === opt.id ? p.accent : p.border, backgroundColor: p.surfaceMuted }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '600', color: p.textPrimary }}>{opt.label}</Text>
                  <Caption>{opt.desc}</Caption>
                </Pressable>
              ))}
              <PrimaryButton
                label="Guardar tipo"
                onPress={() => {
                  updateTankConfig({ type: draftType });
                  done('Tipo de almacenamiento actualizado.');
                }}
              />
            </>
          )}

          {field === 'consumption' && (
            <>
              <FieldInput keyboardType="number-pad" value={draftConsumption} onChangeText={(t) => { setDraftConsumption(t); setError(null); }} accessibilityLabel="Litros por día" />
              {error && <Text style={{ fontSize: 12, fontWeight: '500', color: '#E11D48' }}>{error}</Text>}
              <PrimaryButton
                label="Guardar estimación"
                onPress={() => {
                  const n = Number(draftConsumption);
                  if (Number.isNaN(n) || n < 20 || n > 10000) return setError('Ingresa un valor entre 20 y 10,000 L.');
                  updateTankConfig({ dailyConsumptionLiters: Math.round(n) });
                  done('Consumo diario actualizado.');
                }}
              />
            </>
          )}

          {field === 'threshold' && (
            <>
              <Caption>Recibirás una alerta cuando el nivel de agua descienda por debajo de este porcentaje.</Caption>
              <Slider label="Límite mínimo" value={draftThreshold} min={5} max={50} step={5} onChange={setDraftThreshold} />
              <PrimaryButton
                label="Guardar umbral"
                onPress={() => {
                  updateTankConfig({ lowThresholdPct: draftThreshold });
                  done(`Umbral mínimo actualizado a ${draftThreshold} %.`);
                }}
              />
            </>
          )}
        </View>
      </BottomSheet>

      <ModalDialog open={aboutOpen} onClose={() => setAboutOpen(false)} title="Acerca de AquaSense">
        <Text style={{ fontSize: 13, lineHeight: 19, color: p.textSecondary }}>
          Copanbyte AquaSense — «No pierdas tu turno de agua». Monitoreo inteligente de agua almacenada para hogares, negocios y escuelas. Prototipo MVP v1.0 con datos simulados del sensor.
        </Text>
      </ModalDialog>

      <ConfirmationDialog
        open={confirmAction === 'logout'}
        title="¿Cerrar sesión?"
        description={auth.isGuest ? 'Tus tanques se guardan en este dispositivo: al volver a entrar como invitado los verás de nuevo.' : 'Tus tanques quedan guardados. Podrás volver a entrar con tu correo.'}
        confirmLabel={signingOut ? 'Cerrando...' : 'Cerrar sesión'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (signingOut) return;
          setSigningOut(true);
          void auth.signOut().finally(() => {
            setSigningOut(false);
            setConfirmAction(null);
            router.replace('/');
          });
        }}
      />
      <ConfirmationDialog
        open={confirmAction === 'unlink'}
        title="¿Desvincular sensor?"
        description="Se cerrará el Dashboard hasta que vuelvas a configurar tu tanque y vincular un sensor."
        confirmLabel="Desvincular"
        destructive
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          setConfirmAction(null);
          sensorContext.unlinkSensor();
          router.replace('/');
        }}
      />
      <ConfirmationDialog
        open={confirmReset}
        title="¿Reiniciar datos de demostración?"
        description="Se restablecerán los niveles iniciales (35 % · 700 L), el historial simulado, las alertas y las configuraciones predeterminadas."
        confirmLabel="Sí, reiniciar"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetDemo();
        }}
      />
      <BottomSheet open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Eliminar cuenta" subtitle="Esta acción no se puede deshacer.">
        <View style={{ gap: 14, paddingBottom: 12 }}>
          <Caption style={{ lineHeight: 20 }}>Se borrarán tu cuenta, el tanque, el historial y los pedidos, y se desvincularán los sensores asociados.</Caption>
          <FieldInput value={deletePassword} onChangeText={setDeletePassword} secureTextEntry autoComplete="current-password" textContentType="password" placeholder="Confirma tu contraseña" accessibilityLabel="Contraseña para eliminar cuenta" />
          {!!deleteError && <Text style={{ color: '#DC2626' }}>{deleteError}</Text>}
          <PrimaryButton label={deleting ? 'Eliminando…' : 'Eliminar cuenta'} destructive disabled={deleting || !deletePassword} onPress={() => { setDeleting(true); setDeleteError(''); void auth.deleteAccount(deletePassword).then(() => { setDeleteOpen(false); router.replace('/'); }).catch((e: unknown) => setDeleteError(e instanceof Error ? e.message : 'No se pudo eliminar la cuenta.')).finally(() => setDeleting(false)); }} />
        </View>
      </BottomSheet>
    </Screen>
  );
}
