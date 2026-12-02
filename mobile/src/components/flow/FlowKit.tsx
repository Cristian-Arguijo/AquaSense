import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, Check, ChevronLeft, Eye, EyeOff, X } from 'lucide-react-native';

/** Paleta del prototipo de bienvenida / autenticación / configuración inicial */
export const F = {
  ink: '#0F2744',
  muted: '#5C6F84',
  faint: '#64748B',
  blue: '#0068B4',
  blueHover: '#005899',
  link: '#0077CC',
  linkDark: '#005B9F',
  icon: '#0088DB',
  border: '#DCE7F2',
  soft: '#EDF5FC',
  softIcon: '#D8ECFA',
  line: '#E3ECF4',
  danger: '#DC2626',
  success: '#1EA952',
  placeholder: '#8A9BAE',
} as const;

const shadowBlue = {
  shadowColor: '#0068B4',
  shadowOpacity: 0.24,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
} as const;

/* ---------- Logo oficial del proyecto (assets/icon.png, sin el margen blanco) ---------- */
export function AquaSenseLogoMark({ size = 28 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E3EFF9',
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#0077CC',
        shadowOpacity: 0.14,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}
    >
      <Image source={require('../../../assets/icon.png')} accessibilityLabel="Logo de AquaSense" resizeMode="contain" style={{ width: size * 1.25, height: size * 1.25 }} />
    </View>
  );
}

export const FlowHeader: React.FC<{ onBack?: () => void; showBack?: boolean; right?: React.ReactNode }> = ({
  onBack,
  showBack = true,
  right,
}) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 }}>
    <View style={{ width: 44 }}>
      {showBack && onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver a la pantalla anterior"
          onPress={onBack}
          style={({ pressed }) => ({ minWidth: 44, minHeight: 44, marginLeft: -4, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: pressed ? '#E6F2FC' : 'transparent' })}
        >
          <ChevronLeft size={24} color={F.link} strokeWidth={2.2} />
        </Pressable>
      ) : null}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <AquaSenseLogoMark size={28} />
      <Text style={{ fontSize: 17, fontWeight: '700', letterSpacing: -0.3, color: F.ink }}>Copanbyte AquaSense</Text>
    </View>
    <View style={{ width: 44, alignItems: 'flex-end' }}>{right ?? null}</View>
  </View>
);

/* ---------- Contenedor de pantalla ---------- */
export const FlowShell: React.FC<{
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ children, header, footer }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#EAF3FB' }}>
      <LinearGradient colors={['#EDF6FD', '#F9FCFF', '#FFFFFF']} style={{ flex: 1, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 12) }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center' }}>
          {header}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16 }}
          >
            {children}
          </ScrollView>
          {footer}
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
};

/* ---------- Tipografía ---------- */
export const H1: React.FC<{ children: React.ReactNode; size?: number; style?: object }> = ({ children, size = 25, style }) => (
  <Text style={[{ fontSize: size, fontWeight: '700', letterSpacing: -0.5, lineHeight: size * 1.2, color: F.ink, textAlign: 'center' }, style]}>{children}</Text>
);
export const Lead: React.FC<{ children: React.ReactNode; style?: object }> = ({ children, style }) => (
  <Text style={[{ fontSize: 14, lineHeight: 20.5, color: F.muted, textAlign: 'center', maxWidth: 315, alignSelf: 'center' }, style]}>{children}</Text>
);

/* ---------- Botones ---------- */
type Variant = 'primary' | 'outline' | 'soft' | 'danger';
export const FlowButton: React.FC<{
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ label, onPress, variant = 'primary', icon, iconRight, loading, loadingLabel, disabled, style }) => {
  const bg = variant === 'primary' ? F.blue : variant === 'soft' ? '#EBF4FC' : '#fff';
  const border = variant === 'soft' ? '#D4E6F6' : variant === 'outline' ? F.border : variant === 'danger' ? '#FECACA' : 'transparent';
  const color = variant === 'primary' ? '#fff' : variant === 'danger' ? F.danger : F.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: '100%',
          height: 50,
          borderRadius: 25,
          backgroundColor: pressed && variant === 'primary' ? F.blueHover : bg,
          borderWidth: border === 'transparent' ? 0 : 1,
          borderColor: border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          opacity: disabled ? 0.55 : loading ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.99 : 1 }],
        },
        variant === 'primary' ? shadowBlue : null,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={color} /> : icon}
      <Text style={{ fontSize: 15, fontWeight: '600', color }}>{loading && loadingLabel ? loadingLabel : label}</Text>
      {!loading ? iconRight : null}
    </Pressable>
  );
};

export const TextLink: React.FC<{ label: string; onPress: () => void; size?: number; bold?: boolean }> = ({ label, onPress, size = 14.5, bold }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
    <Text style={{ fontSize: size, fontWeight: bold ? '700' : '600', color: F.link }}>{label}</Text>
  </Pressable>
);

/* ---------- Separador "o" ---------- */
export const OrDivider: React.FC = () => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 14 }}>
    <View style={{ flex: 1, height: 1, backgroundColor: F.line }} />
    <Text style={{ fontSize: 13, fontWeight: '600', color: F.faint }}>o</Text>
    <View style={{ flex: 1, height: 1, backgroundColor: F.line }} />
  </View>
);

/* ---------- Tarjeta informativa celeste ---------- */
export const SoftCard: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ children, style }) => (
  <View style={[{ borderRadius: 16, backgroundColor: F.soft, padding: 14 }, style]}>{children}</View>
);

export const InfoRow: React.FC<{ icon: React.ReactNode; title: string; text: string; big?: boolean }> = ({ icon, title, text, big }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={{ width: big ? 40 : 32, height: big ? 40 : 32, borderRadius: 20, backgroundColor: F.softIcon, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: big ? 13.5 : 13, fontWeight: '700', color: F.ink, lineHeight: 17 }}>{title}</Text>
      <Text style={{ fontSize: big ? 12 : 11.5, color: F.muted, lineHeight: 16, marginTop: 1 }}>{text}</Text>
    </View>
  </View>
);

/* ---------- Campo de texto con icono ---------- */
export const FlowField: React.FC<
  {
    label: string;
    value: string;
    onChange: (v: string) => void;
    icon: React.ReactNode;
    error?: string;
    secure?: boolean;
    suffix?: string;
  } & Pick<TextInputProps, 'placeholder' | 'keyboardType' | 'autoCapitalize' | 'autoComplete' | 'maxLength'>
> = ({ label, value, onChange, icon, error, secure, suffix, ...rest }) => {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ width: '100%' }}>
      <View
        style={{
          minHeight: 60,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: error ? F.danger : focused ? F.link : F.border,
          backgroundColor: '#fff',
          paddingHorizontal: 14,
          paddingVertical: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <View>{icon}</View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.ink }}>{label}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput
              accessibilityLabel={label}
              value={value}
              onChangeText={onChange}
              secureTextEntry={secure && !show}
              placeholderTextColor={F.placeholder}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              style={[{ flex: 1, paddingVertical: 2, fontSize: 14, color: F.ink, marginTop: 2 }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
              {...rest}
            />
            {suffix ? <Text style={{ fontSize: 13, fontWeight: '600', color: F.faint }}>{suffix}</Text> : null}
          </View>
        </View>
        {secure ? (
          <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onPress={() => setShow((s) => !s)} style={{ minWidth: 44, minHeight: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}>
            {show ? <Eye size={18} color={F.faint} /> : <EyeOff size={18} color={F.faint} />}
          </Pressable>
        ) : null}
      </View>
      {error ? <FieldError text={error} /> : null}
    </View>
  );
};

export const FieldError: React.FC<{ text: string }> = ({ text }) => (
  <View accessibilityRole="alert" style={{ marginTop: 6, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <AlertCircle size={14} color={F.danger} />
    <Text style={{ flex: 1, fontSize: 12, fontWeight: '500', color: F.danger }}>{text}</Text>
  </View>
);

/* ---------- Casilla ---------- */
export const CheckBox: React.FC<{ checked: boolean; onToggle: () => void; invalid?: boolean; label: string }> = ({ checked, onToggle, invalid, label }) => (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label} onPress={onToggle} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}>
    <View style={{ width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderColor: checked ? F.blue : invalid ? F.danger : '#94A3B8', backgroundColor: checked ? F.blue : '#fff', alignItems: 'center', justifyContent: 'center' }}>
      {checked ? <Check size={14} color="#fff" strokeWidth={3} /> : null}
    </View>
  </Pressable>
);

/* ---------- Stepper de 3 pasos ---------- */
const STEPS = [
  { step: 1, label: 'Tanque' },
  { step: 2, label: 'Medición' },
  { step: 3, label: 'Listo' },
] as const;
export const SetupStepper: React.FC<{ currentStep: 1 | 2 | 3 }> = ({ currentStep }) => (
  <View accessibilityLabel="Progreso de configuración" style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12 }}>
    {STEPS.map((item, idx) => {
      const done = item.step < currentStep;
      const active = item.step === currentStep;
      const last = idx === STEPS.length - 1;
      return (
        <React.Fragment key={item.step}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: done || active ? F.link : '#E9F0F6', alignItems: 'center', justifyContent: 'center' }}>
              {done ? <Check size={16} color="#fff" strokeWidth={2.8} /> : <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#fff' : F.faint }}>{item.step}</Text>}
            </View>
            <Text style={{ marginTop: 4, fontSize: 11.5, fontWeight: '600', color: active ? F.link : done ? '#334155' : F.faint }}>{item.label}</Text>
          </View>
          {!last ? <View style={{ flex: 1, maxWidth: 54, height: 1.5, marginHorizontal: 8, marginTop: 14, borderRadius: 1, backgroundColor: done ? F.link : F.border }} /> : null}
        </React.Fragment>
      );
    })}
  </View>
);

/* ---------- Diálogo centrado ---------- */
export const FlowDialog: React.FC<{ open: boolean; onClose: () => void; title: string; children: React.ReactNode; closable?: boolean }> = ({ open, onClose, title, children, closable = true }) => (
  <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <Pressable accessibilityLabel="Cerrar" onPress={closable ? onClose : undefined} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,39,68,0.5)' }} />
      <View style={{ width: '100%', maxWidth: 350, maxHeight: '90%', borderRadius: 24, backgroundColor: '#fff', padding: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: F.ink }}>{title}</Text>
          {closable ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} style={{ minWidth: 40, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
              <X size={20} color={F.faint} />
            </Pressable>
          ) : null}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ marginTop: 8 }}>
          {children}
        </ScrollView>
      </View>
    </View>
  </Modal>
);
