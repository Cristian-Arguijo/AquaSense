import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Switch as RNSwitch,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import SliderBase from '@react-native-community/slider';
import { ChevronDown, Info } from 'lucide-react-native';
import { useAquaSense } from '../../context/AquaSenseContext';
import { cardShadow, radii, type Palette } from '../../theme';
import { tap } from '../../utils/haptics';

export function usePalette(): Palette {
  return useAquaSense().palette;
}

/* ---------- Card ---------- */
export const Card: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}> = ({ children, style, padded = true }) => {
  const p = usePalette();
  return (
    <View
      style={[
        {
          backgroundColor: p.surface,
          borderColor: p.border,
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: radii.lg,
          padding: padded ? 16 : 0,
        },
        cardShadow,
        style,
      ]}
    >
      {children}
    </View>
  );
};

/* ---------- Texto con estilos del sistema ---------- */
export const Heading: React.FC<{ children: React.ReactNode; style?: object }> = ({
  children,
  style,
}) => {
  const p = usePalette();
  return (
    <Text style={[{ fontSize: 24, fontWeight: '700', letterSpacing: -0.4, color: p.textPrimary }, style]}>
      {children}
    </Text>
  );
};

export const Caption: React.FC<{ children: React.ReactNode; style?: object; numberOfLines?: number }> = ({
  children,
  style,
  numberOfLines,
}) => {
  const p = usePalette();
  return (
    <Text numberOfLines={numberOfLines} style={[{ fontSize: 12, color: p.textMuted, lineHeight: 17 }, style]}>
      {children}
    </Text>
  );
};

export const SectionTitle: React.FC<{ children: React.ReactNode; upper?: boolean }> = ({
  children,
  upper,
}) => {
  const p = usePalette();
  return (
    <Text
      style={
        upper
          ? { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', color: p.textMuted, paddingHorizontal: 4 }
          : { fontSize: 16, fontWeight: '600', letterSpacing: -0.2, color: p.textPrimary }
      }
    >
      {children}
    </Text>
  );
};

/* ---------- Separador y filas ---------- */
export const Divider: React.FC = () => {
  const p = usePalette();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.border }} />;
};

/** Contenedor de lista con divisores hairline */
export const DividedList: React.FC<{ children: React.ReactNode[] | React.ReactNode; bordered?: boolean }> = ({
  children,
  bordered = true,
}) => {
  const p = usePalette();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View
      style={
        bordered
          ? { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: p.border }
          : undefined
      }
    >
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 && <Divider />}
          {child}
        </View>
      ))}
    </View>
  );
};

/* ---------- Icono en cuadro redondeado ---------- */
export const IconTile: React.FC<{
  children: React.ReactNode;
  tone?: 'accent' | 'amber' | 'green' | 'slate' | 'rose';
  size?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ children, tone = 'accent', size = 36, style }) => {
  const p = usePalette();
  const bg =
    tone === 'amber'
      ? 'rgba(245,158,11,0.15)'
      : tone === 'green'
      ? 'rgba(16,185,129,0.15)'
      : tone === 'rose'
      ? 'rgba(244,63,94,0.12)'
      : tone === 'slate'
      ? p.isDark
        ? '#1E293B'
        : 'rgba(226,232,240,0.8)'
      : p.surfaceMuted;
  return (
    <View
      style={[
        { width: size, height: size, borderRadius: 12, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export function toneColor(p: Palette, tone: 'accent' | 'amber' | 'green' | 'slate' | 'rose'): string {
  switch (tone) {
    case 'amber':
      return p.isDark ? '#FBBF24' : '#D97706';
    case 'green':
      return p.isDark ? '#34D399' : '#059669';
    case 'rose':
      return p.isDark ? '#FB7185' : '#E11D48';
    case 'slate':
      return p.isDark ? '#CBD5E1' : '#475569';
    default:
      return p.accent;
  }
}

/* ---------- Badge de notificaciones ---------- */
export const NotificationBadge: React.FC<{ count: number; style?: StyleProp<ViewStyle> }> = ({
  count,
  style,
}) => {
  const p = usePalette();
  if (count <= 0) return null;
  return (
    <View
      style={[
        {
          minWidth: 17,
          height: 17,
          borderRadius: 9,
          paddingHorizontal: 4,
          backgroundColor: '#DC2626',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1.5,
          borderColor: p.surface,
        },
        style,
      ]}
    >
      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{count > 9 ? '9+' : count}</Text>
    </View>
  );
};

/* ---------- Botones ---------- */
export const PrimaryButton: React.FC<{
  label: string;
  onPress: () => void;
  disabled?: boolean;
  destructive?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ label, onPress, disabled, destructive, style }) => {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: 48,
          borderRadius: radii.lg,
          backgroundColor: destructive ? '#DC2626' : p.accent,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      <Text style={{ color: p.isDark && !destructive ? '#071321' : '#fff', fontSize: 14, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );
};

export const SecondaryButton: React.FC<{
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  danger?: boolean;
}> = ({ label, onPress, icon, disabled, style, danger }) => {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: 44,
          borderRadius: radii.md,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: p.border,
          backgroundColor: p.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingHorizontal: 12,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {icon}
      <Text style={{ color: danger ? '#E11D48' : p.textPrimary, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
};

export const IconButton: React.FC<{
  label: string;
  onPress: () => void;
  children: React.ReactNode;
  surface?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ label, onPress, children, surface, style }) => {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        {
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: surface ? p.surface : 'transparent',
          borderWidth: surface ? StyleSheet.hairlineWidth : 0,
          borderColor: p.border,
          opacity: pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
};

/* ---------- FilterChip ---------- */
export const FilterChip: React.FC<{
  label: string;
  active: boolean;
  onPress: () => void;
  count?: number;
}> = ({ label, active, onPress, count }) => {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        minHeight: 36,
        paddingHorizontal: 14,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: active ? p.accent : p.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: active ? p.accent : p.border,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: '600', color: active ? (p.isDark ? '#071321' : '#fff') : p.textSecondary }}>
        {label}
      </Text>
      {typeof count === 'number' && count > 0 && (
        <Text style={{ fontSize: 11, fontWeight: '700', color: active ? (p.isDark ? '#071321' : '#fff') : p.textMuted }}>
          {count}
        </Text>
      )}
    </Pressable>
  );
};

/* ---------- SegmentedControl ---------- */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string; icon?: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const p = usePalette();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', backgroundColor: p.surfaceMuted, borderRadius: radii.md, padding: 3, gap: 2 }}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <Pressable
            key={opt.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.id)}
            style={{
              flex: 1,
              minHeight: 38,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              backgroundColor: active ? p.surface : 'transparent',
              ...(active ? cardShadow : null),
            }}
          >
            {opt.icon}
            <Text style={{ fontSize: 13, fontWeight: active ? '600' : '500', color: active ? p.textPrimary : p.textMuted }}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Switch ---------- */
export const Switch: React.FC<{
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}> = ({ value, onChange, label, disabled }) => {
  const p = usePalette();
  return (
    <RNSwitch
      accessibilityLabel={label}
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ false: p.isDark ? '#334155' : '#CBD5E1', true: p.accent }}
      thumbColor="#FFFFFF"
      // @ts-expect-error activeThumbColor solo existe en react-native-web
      activeThumbColor="#FFFFFF"
    />
  );
};

/* ---------- Slider con etiqueta ---------- */
export const Slider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (v: number) => void;
  /** si true, solo notifica al soltar */
  commitOnRelease?: boolean;
}> = ({ label, value, min, max, step = 1, disabled, onChange, commitOnRelease }) => {
  const p = usePalette();
  const [dragValue, setDragValue] = useState<number | null>(null);
  const shown = dragValue ?? value;
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: p.textPrimary }}>{label}</Text>
        <Text style={{ fontSize: 13, fontWeight: '700', color: p.accent }}>{Math.round(shown)} %</Text>
      </View>
      <SliderBase
        accessibilityLabel={label}
        value={shown}
        minimumValue={min}
        maximumValue={max}
        step={step}
        disabled={disabled}
        minimumTrackTintColor={p.accent}
        maximumTrackTintColor={p.isDark ? '#334155' : '#CBD5E1'}
        thumbTintColor={p.accent}
        onValueChange={(v) => {
          setDragValue(v);
          if (!commitOnRelease) onChange(v);
        }}
        onSlidingComplete={(v) => {
          if (commitOnRelease) onChange(v);
          setDragValue(null);
        }}
        style={{ height: 40 }}
      />
    </View>
  );
};

/* ---------- Estado vacío ---------- */
export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => {
  const p = usePalette();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24, gap: 8 }}>
      <IconTile size={52} style={{ borderRadius: 18 }}>
        {icon}
      </IconTile>
      <Text style={{ fontSize: 15, fontWeight: '600', color: p.textPrimary, textAlign: 'center' }}>{title}</Text>
      <Text style={{ fontSize: 12, color: p.textMuted, textAlign: 'center', lineHeight: 18 }}>{description}</Text>
      {actionLabel && onAction && (
        <SecondaryButton label={actionLabel} onPress={onAction} style={{ marginTop: 8 }} />
      )}
    </View>
  );
};

/* ---------- Acordeón ---------- */
export const Accordion: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => {
  const p = usePalette();
  const [open, setOpen] = useState(false);
  return (
    <Card padded={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        style={{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: p.textPrimary }}>{title}</Text>
          {subtitle && <Caption>{subtitle}</Caption>}
        </View>
        <ChevronDown size={18} color={p.textMuted} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
      </Pressable>
      {open && <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>{children}</View>}
    </Card>
  );
};

/* ---------- Pista informativa (diálogo corto, sin posicionamiento absoluto) ---------- */
export const InfoHint: React.FC<{ text: string; color: string }> = ({ text, color }) => {
  const p = usePalette();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cómo se calcula"
        hitSlop={10}
        onPress={() => setOpen(true)}
      >
        <Info size={14} color={color} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          <Pressable
            accessibilityLabel="Cerrar"
            onPress={() => setOpen(false)}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: p.backdrop }}
          />
          <View style={{ backgroundColor: p.surface, borderRadius: 24, padding: 20, gap: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: p.textPrimary }}>Cómo se estima la reserva</Text>
            <Text style={{ fontSize: 13, lineHeight: 19, color: p.textSecondary }}>{text}</Text>
            <PrimaryButton label="Entendido" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
};

/* ---------- Número animado ---------- */
export const AnimatedNumber: React.FC<{
  value: number;
  formatter?: (v: number) => string;
  style?: object;
}> = ({ value, formatter = (v) => String(Math.round(v)), style }) => {
  const anim = useState(() => new Animated.Value(value))[0];
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    const id = anim.addListener(({ value: v }) => setDisplay(v));
    return () => anim.removeListener(id);
  }, [anim]);
  useEffect(() => {
    Animated.timing(anim, { toValue: value, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [value, anim]);
  return <Text style={style}>{formatter(display)}</Text>;
};
