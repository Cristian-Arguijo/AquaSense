import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  getAlerts,
  getArrivals,
  getTankLevel,
  type BackendAlertDto,
  type BackendArrivalDto,
  type TankLevelDto,
} from '@/services/api/apiClient';
import { isBackendEnabled } from '@/utils/config';

export type BackendConnectionState = 'connecting' | 'connected' | 'offline' | 'disabled';

export interface TankPollingHandlers {
  onLevel: (level: TankLevelDto) => void;
  /** `initial` = primera descarga de este tanque (alertas ya existentes: no se avisan como nuevas) */
  onAlerts?: (alerts: BackendAlertDto[], initial: boolean) => void;
  onArrivals?: (arrivals: BackendArrivalDto[]) => void;
}

/** Cada cuántos ciclos (de 5 s) se vuelven a pedir las llegadas aunque no haya alertas nuevas. */
const ARRIVALS_EVERY_TICKS = 6;

/**
 * Cada 5 s, mientras la app está en primer plano (en cualquier pantalla), consulta al backend el nivel del tanque y,
 * en el mismo ciclo, sus alertas nuevas (con `since`) y, cuando cambian, sus llegadas.
 * `enabled = false` (tanque sin dispositivo vinculado) no hace ninguna petición y devuelve 'disabled'.
 * Los callbacks se leen de una referencia: cambiarlos NO reinicia la consulta.
 */
export function useTankLevelPolling(tankId: string, handlers: TankPollingHandlers, enabled = true): BackendConnectionState {
  const [connection, setConnection] = useState<BackendConnectionState>(isBackendEnabled() ? 'connecting' : 'disabled');
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let foreground = AppState.currentState === 'active';
    let inFlight = false;
    let interval: ReturnType<typeof setInterval> | undefined;
    // Memoria de este tanque: última alerta conocida (para `since`) y contador de ciclos.
    let since: string | undefined;
    let loadedAlerts = false;
    let ticks = 0;

    const poll = async () => {
      if (disposed || !foreground || inFlight) return;
      if (!isBackendEnabled()) {
        setConnection('disabled');
        return;
      }
      inFlight = true;
      setConnection((current) => (current === 'connected' ? current : 'connecting'));
      const level = await getTankLevel(tankId);
      if (disposed || !foreground) {
        inFlight = false;
        return;
      }
      if (!level.ok) {
        inFlight = false;
        setConnection(level.error.kind === 'configuration' ? 'disabled' : 'offline');
        return;
      }
      handlersRef.current.onLevel(level.data);
      setConnection('connected');

      let newArrivalEvent = false;
      const alerts = await getAlerts(tankId, { since, limit: 50 });
      if (!disposed && alerts.ok) {
        const initial = !loadedAlerts;
        loadedAlerts = true;
        if (alerts.data.length > 0) {
          since = alerts.data.reduce((latest, item) => (item.createdAt > latest ? item.createdAt : latest), since ?? alerts.data[0].createdAt);
          newArrivalEvent = alerts.data.some((item) => item.type !== 'nivel_bajo');
        }
        handlersRef.current.onAlerts?.(alerts.data, initial);
      }

      if (!disposed && (ticks % ARRIVALS_EVERY_TICKS === 0 || newArrivalEvent)) {
        const arrivals = await getArrivals(tankId, { limit: 30 });
        if (!disposed && arrivals.ok) handlersRef.current.onArrivals?.(arrivals.data);
      }
      ticks += 1;
      inFlight = false;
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
  }, [tankId, enabled]);

  return enabled ? connection : 'disabled';
}
