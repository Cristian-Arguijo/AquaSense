import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Vibración leve al tocar (no hace nada en web ni si el dispositivo no la soporta) */
export function tap(): void {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function success(): void {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
