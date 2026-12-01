import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, MoreVertical, X } from 'lucide-react-native';
import { useAquaSense } from '../../context/AquaSenseContext';
import { radii } from '../../theme';
import { Caption, IconButton, PrimaryButton, SecondaryButton, usePalette } from './Base';

/* ---------- BottomSheet ---------- */
export const BottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
        <Pressable
          accessibilityLabel="Cerrar panel"
          onPress={onClose}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: p.backdrop }}
        />
        <View
          style={{
            maxHeight: '88%',
            backgroundColor: p.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingBottom: Math.max(insets.bottom, 16),
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: p.border }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: p.textPrimary }}>{title}</Text>
              {subtitle ? <Caption>{subtitle}</Caption> : null}
            </View>
            <IconButton label="Cerrar" onPress={onClose}>
              <X size={20} color={p.textMuted} />
            </IconButton>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8, paddingTop: 4 }}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

/* ---------- Diálogos centrados ---------- */
const CenterModal: React.FC<{ open: boolean; onClose: () => void; children: React.ReactNode }> = ({
  open,
  onClose,
  children,
}) => {
  const p = usePalette();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Cerrar"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: p.backdrop }}
        />
        <View style={{ backgroundColor: p.surface, borderRadius: 24, padding: 20, gap: 12 }}>{children}</View>
      </View>
    </Modal>
  );
};

export const ConfirmationDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel, destructive, onConfirm, onCancel }) => {
  const p = usePalette();
  return (
    <CenterModal open={open} onClose={onCancel}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: p.textPrimary }}>{title}</Text>
      <Text style={{ fontSize: 13, lineHeight: 19, color: p.textSecondary }}>{description}</Text>
      <View style={{ gap: 8, marginTop: 4 }}>
        <PrimaryButton label={confirmLabel} onPress={onConfirm} destructive={destructive} />
        <SecondaryButton label="Cancelar" onPress={onCancel} />
      </View>
    </CenterModal>
  );
};

export const ModalDialog: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, onClose, children }) => {
  const p = usePalette();
  return (
    <CenterModal open={open} onClose={onClose}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: p.textPrimary }}>{title}</Text>
      {children}
      <PrimaryButton label="Entendido" onPress={onClose} />
    </CenterModal>
  );
};

/* ---------- Menú contextual (hoja de acciones) ---------- */
export interface MenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onSelect: () => void;
}

export const ContextMenu: React.FC<{
  label: string;
  items: MenuItem[];
  color?: string;
}> = ({ label, items, color }) => {
  const p = usePalette();
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton label={label} onPress={() => setOpen(true)}>
        <MoreVertical size={18} color={color ?? p.textMuted} />
      </IconButton>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={label}>
        <View style={{ paddingBottom: 8 }}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => {
                setOpen(false);
                // dejar que el modal cierre antes de ejecutar la acción
                setTimeout(item.onSelect, 120);
              }}
              style={({ pressed }) => ({
                minHeight: 52,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              {item.icon}
              <Text style={{ fontSize: 15, fontWeight: '500', color: p.textPrimary }}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </>
  );
};

/* ---------- Selector desplegable ---------- */
export function DropdownSelect<T extends string>({
  options,
  value,
  onChange,
  title,
  compact,
}: {
  options: { id: T; label: string; subtitle?: string }[];
  value: T;
  onChange: (v: T) => void;
  title: string;
  compact?: boolean;
}) {
  const p = usePalette();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value) ?? options[0];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: compact ? 36 : 48,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          paddingHorizontal: compact ? 12 : 4,
          borderRadius: radii.md,
          backgroundColor: compact ? p.surface : 'transparent',
          borderWidth: compact ? 0.5 : 0,
          borderColor: p.border,
          opacity: pressed ? 0.75 : 1,
          alignSelf: compact ? 'flex-start' : 'stretch',
        })}
      >
        <Text
          numberOfLines={1}
          style={{ flexShrink: 1, fontSize: compact ? 12 : 22, fontWeight: compact ? '600' : '700', letterSpacing: compact ? 0 : -0.4, color: p.textPrimary }}
        >
          {current.label}
        </Text>
        <ChevronDown size={compact ? 14 : 20} color={p.textMuted} />
      </Pressable>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={title}>
        <View style={{ paddingBottom: 8 }}>
          {options.map((opt) => (
            <Pressable
              key={opt.id}
              accessibilityRole="button"
              onPress={() => {
                setOpen(false);
                onChange(opt.id);
              }}
              style={({ pressed }) => ({
                minHeight: 56,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: p.textPrimary }}>{opt.label}</Text>
                {opt.subtitle ? <Caption>{opt.subtitle}</Caption> : null}
              </View>
              {opt.id === value && <Check size={18} color={p.accent} />}
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </>
  );
}

/* ---------- Snackbar (toasts) ---------- */
export const SnackbarHost: React.FC<{ bottomOffset?: number }> = ({ bottomOffset = 12 }) => {
  const { toasts, dismissToast } = useAquaSense();
  const insets = useSafeAreaInsets();
  if (toasts.length === 0) return null;
  const colors = { info: '#0B2039', success: '#15803D', warning: '#B45309', error: '#B91C1C' } as const;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 16, right: 16, bottom: bottomOffset + insets.bottom, gap: 8 }}
    >
      {toasts.map((t) => (
        <Pressable
          key={t.id}
          accessibilityRole="alert"
          onPress={() => dismissToast(t.id)}
          style={{
            backgroundColor: colors[t.variant ?? 'info'],
            borderRadius: 14,
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            elevation: 8,
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <Text style={{ flex: 1, color: '#fff', fontSize: 13, fontWeight: '500' }}>{t.message}</Text>
          {t.actionLabel && t.onAction ? (
            <Text
              onPress={() => {
                t.onAction?.();
                dismissToast(t.id);
              }}
              style={{ color: '#7DD3FC', fontSize: 13, fontWeight: '700' }}
            >
              {t.actionLabel}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
};
