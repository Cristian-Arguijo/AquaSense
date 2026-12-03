import { useEffect, useState } from 'react';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useAuth } from '@/context/AuthContext';
import { useSensor } from '@/context/SensorContext';
import { hydrateRuntimeApiBaseUrl, isBackendEnabled } from '@/utils/config';
import { getTankLevel } from './apiClient';
import { clearBackendSession, ensureBackendSession } from './backendSession';

/**
 * Al iniciar sesión (o abrir la app con sesión) abre la sesión en el backend y trae los tanques de la cuenta que
 * este celular no tiene: así la misma cuenta funciona en dos celulares y no se repite la configuración inicial.
 * Devuelve `true` cuando ya se puede decidir a qué pantalla ir. Si el backend no está configurado o no responde
 * (máx. unos segundos) no bloquea: la app sigue en modo local.
 */
export function useBackendTankSync(): boolean {
  const { user, isAuthenticated } = useAuth();
  const aqua = useAquaSense();
  const sensor = useSensor();
  const [doneFor, setDoneFor] = useState<string | null>(null);

  const uid = isAuthenticated ? user?.id ?? null : null;
  const hydrated = aqua.hydrated && sensor.hydrated;
  const { importBackendTanks } = aqua;
  const { skipOnboarding } = sensor;

  useEffect(() => {
    if (!uid) {
      clearBackendSession();
      return;
    }
    if (!hydrated || doneFor === uid || !user) return;
    let alive = true;
    (async () => {
      try {
        await hydrateRuntimeApiBaseUrl();
        if (!isBackendEnabled()) return;
        const session = await ensureBackendSession(user);
        if (!alive || !session.ok || session.data.tanks.length === 0) return;
        const tanks = await Promise.all(
          session.data.tanks.map(async (t) => {
            const level = t.deviceId ? await getTankLevel(t.tankId) : null;
            return {
              id: t.tankId,
              name: t.name,
              capacityLiters: t.capacityLiters,
              currentPercent: level?.ok ? level.data.percent : 0,
              lowAlertThreshold: t.lowThresholdPercent,
              sourceType: 'red_municipal' as const, // el backend no guarda fuente ni horario de turnos
              turnSchedule: '',
              measurementMode: t.deviceId ? ('sensor' as const) : ('manual' as const),
              sensorId: t.deviceId ?? undefined,
              sensorMode: t.deviceId ? ('physical' as const) : undefined,
            };
          })
        );
        if (!alive) return;
        importBackendTanks(tanks);
        skipOnboarding(); // la cuenta ya tiene tanques: no hace falta repetir la configuración inicial
      } finally {
        if (alive) setDoneFor(uid);
      }
    })();
    return () => {
      alive = false;
    };
  }, [uid, user, hydrated, doneFor, importBackendTanks, skipOnboarding]);

  return !uid || doneFor === uid;
}
