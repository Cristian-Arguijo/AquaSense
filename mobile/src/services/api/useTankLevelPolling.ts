import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getTankLevel, type TankLevelDto } from '@/services/api/apiClient';
import { isBackendEnabled } from '@/utils/config';

export type BackendConnectionState = 'connecting' | 'connected' | 'offline' | 'disabled';

/**
 * Consulta el nivel del tanque en el backend cada 5 s mientras la pantalla está enfocada y la app activa.
 * `enabled = false` (tanque sin dispositivo vinculado) no hace ninguna petición y devuelve 'disabled'.
 */
export function useTankLevelPolling(
  tankId: string,
  onLevel: (level: TankLevelDto) => void,
  enabled = true,
): BackendConnectionState {
  const [connection, setConnection] = useState<BackendConnectionState>(isBackendEnabled() ? 'connecting' : 'disabled');

  useFocusEffect(useCallback(() => {
    if (!enabled) return;
    let disposed = false;
    let foreground = AppState.currentState === 'active';
    let inFlight = false;
    let interval: ReturnType<typeof setInterval> | undefined;

    const poll = async () => {
      if (disposed || !foreground || inFlight) return;
      if (!isBackendEnabled()) {
        setConnection('disabled');
        return;
      }
      inFlight = true;
      setConnection((current) => current === 'connected' ? current : 'connecting');
      const result = await getTankLevel(tankId);
      inFlight = false;
      if (disposed || !foreground) return;
      if (result.ok) {
        onLevel(result.data);
        setConnection('connected');
      } else {
        setConnection(result.error.kind === 'configuration' ? 'disabled' : 'offline');
      }
    };

    const start = () => {
      if (interval) clearInterval(interval);
      void poll();
      interval = setInterval(() => void poll(), 5000);
    };
    const stop = () => {
      if (interval) clearInterval(interval);
      interval = undefined;
    };

    if (foreground) start();
    const subscription = AppState.addEventListener('change', (nextState) => {
      foreground = nextState === 'active';
      if (foreground) start();
      else stop();
    });

    return () => {
      disposed = true;
      stop();
      subscription.remove();
    };
  }, [tankId, onLevel, enabled]));

  return enabled ? connection : 'disabled';
}
