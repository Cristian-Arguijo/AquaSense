import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { ChevronRight, Mail, ShieldCheck, User, UserPlus } from 'lucide-react-native';
import { DEMO_GOOGLE_ACCOUNTS, type DemoGoogleAccount } from '@/services/auth/demoProfiles';
import { F, FlowButton, FlowDialog } from './FlowKit';
import { GoogleLogoIcon } from './Illustrations';

/** Botón "Continuar con Google" (simulado) */
export const GoogleButton: React.FC<{ onPress: () => void }> = ({ onPress }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Continuar con Google"
    onPress={onPress}
    style={({ pressed }) => ({
      width: '100%',
      height: 50,
      borderRadius: 25,
      backgroundColor: pressed ? '#F8FBFF' : '#fff',
      borderWidth: 1,
      borderColor: F.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
    })}
  >
    <GoogleLogoIcon size={20} />
    <Text style={{ fontSize: 15, fontWeight: '600', color: F.ink }}>Continuar con Google</Text>
  </Pressable>
);

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const GoogleAccountModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelectAccount: (account: DemoGoogleAccount) => Promise<void> | void;
}> = ({ open, onClose, onSelectAccount }) => {
  const [loading, setLoading] = useState<DemoGoogleAccount | null>(null);
  const [custom, setCustom] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const reset = () => {
    setLoading(null);
    setCustom(false);
    setName('');
    setEmail('');
    setError('');
  };
  const close = () => {
    if (loading) return;
    reset();
    onClose();
  };
  const choose = async (account: DemoGoogleAccount) => {
    setLoading(account);
    try {
      await onSelectAccount(account);
    } finally {
      reset();
    }
  };
  const submitCustom = () => {
    const n = name.trim();
    const e = email.trim();
    if (!n) return setError('Ingresa un nombre ficticio para continuar.');
    if (!emailRegex.test(e)) return setError('Ingresa un correo de demostración válido.');
    setError('');
    void choose({
      userId: `demo_google_${e.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      name: n,
      email: e,
      avatarInitial: n.charAt(0).toUpperCase() || 'U',
      avatarColor: '#0284C7',
      hasPreconfiguredTanks: false,
    });
  };

  return (
    <FlowDialog open={open} onClose={close} title="" closable={!loading}>
      <View style={{ alignItems: 'center' }}>
        <GoogleLogoIcon size={40} />
        <Text style={{ marginTop: 12, fontSize: 21, fontWeight: '700', color: F.ink }}>Elegir una cuenta</Text>
        <Text style={{ marginTop: 4, fontSize: 13.5, color: F.muted }}>para continuar en</Text>
        <Text style={{ fontSize: 14.5, fontWeight: '700', color: F.link }}>Copanbyte AquaSense</Text>
      </View>

      {loading ? (
        <View style={{ paddingVertical: 36, alignItems: 'center' }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: loading.avatarColor, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 18 }}>{loading.avatarInitial}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ActivityIndicator size="small" color={F.link} />
            <Text style={{ fontSize: 15, fontWeight: '600', color: F.ink }}>Conectando cuenta simulada...</Text>
          </View>
          <Text style={{ marginTop: 4, fontSize: 12.5, color: F.muted }}>{loading.email}</Text>
        </View>
      ) : custom ? (
        <View style={{ marginTop: 18, gap: 10 }}>
          <View style={{ borderRadius: 16, backgroundColor: '#F4F9FD', borderWidth: 1, borderColor: F.border, padding: 10 }}>
            <Text style={{ fontSize: 12, color: F.muted }}>Perfil ficticio de prueba. No se solicitará contraseña ni se conectará a Google.</Text>
          </View>
          {[
            { label: 'Nombre ficticio', value: name, set: setName, ph: 'Ej. Lucía Demo', icon: <User size={16} color={F.icon} />, kb: 'default' as const },
            { label: 'Correo de demostración', value: email, set: setEmail, ph: 'Ej. lucia.demo@example.com', icon: <Mail size={16} color={F.icon} />, kb: 'email-address' as const },
          ].map((f) => (
            <View key={f.label} style={{ borderRadius: 16, borderWidth: 1, borderColor: F.border, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {f.icon}
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: F.ink }}>{f.label}</Text>
                <TextInput
                  accessibilityLabel={f.label}
                  value={f.value}
                  onChangeText={(t) => {
                    f.set(t);
                    setError('');
                  }}
                  placeholder={f.ph}
                  placeholderTextColor={F.placeholder}
                  keyboardType={f.kb}
                  autoCapitalize={f.kb === 'email-address' ? 'none' : 'words'}
                  style={{ fontSize: 13.5, color: F.ink, paddingVertical: 2 }}
                />
              </View>
            </View>
          ))}
          {error ? <Text style={{ fontSize: 12, fontWeight: '500', color: F.danger, paddingHorizontal: 4 }}>{error}</Text> : null}
          <FlowButton label="Continuar con perfil demo" onPress={submitCustom} style={{ height: 46 }} />
          <FlowButton
            label="Volver a las cuentas"
            variant="outline"
            style={{ height: 42 }}
            onPress={() => {
              setCustom(false);
              setError('');
            }}
          />
        </View>
      ) : (
        <>
          <View style={{ marginTop: 18, gap: 10 }}>
            {DEMO_GOOGLE_ACCOUNTS.map((account) => (
              <Pressable
                key={account.userId}
                accessibilityRole="button"
                accessibilityLabel={`${account.name}, ${account.email}`}
                onPress={() => void choose(account)}
                style={({ pressed }) => ({ minHeight: 58, borderRadius: 16, borderWidth: 1, borderColor: F.border, backgroundColor: pressed ? '#F5FAFF' : '#fff', paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 })}
              >
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: account.avatarColor, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>{account.avatarInitial}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: F.ink }}>{account.name}</Text>
                  <Text numberOfLines={1} style={{ fontSize: 12, color: F.muted }}>{account.email}</Text>
                </View>
                <ChevronRight size={16} color={F.faint} />
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setCustom(true)}
              style={({ pressed }) => ({ minHeight: 56, borderRadius: 16, borderWidth: 1, borderColor: F.border, backgroundColor: pressed ? '#F5FAFF' : '#fff', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 })}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#EBF4FC', alignItems: 'center', justifyContent: 'center' }}>
                <UserPlus size={18} color={F.link} />
              </View>
              <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: F.ink }}>Usar otra cuenta</Text>
              <ChevronRight size={16} color={F.faint} />
            </Pressable>
          </View>
          <View style={{ marginTop: 16, borderRadius: 16, backgroundColor: F.soft, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: F.softIcon, alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={18} color={F.link} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: F.ink }}>Acceso seguro con Google</Text>
              <Text style={{ marginTop: 4, fontSize: 11.5, color: F.muted, lineHeight: 16 }}>
                Copanbyte AquaSense solo recibirá tu nombre, correo y foto de perfil para crear tu cuenta.
              </Text>
            </View>
          </View>
        </>
      )}
    </FlowDialog>
  );
};
