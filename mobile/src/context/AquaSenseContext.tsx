import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import {
  buildConfiguredTankUnit,
  buildSeededInitialState,
  mergeBackendTanks,
  type ConfiguredTankInput,
  calculateLiters,
  getActiveTank,
  simulationService,
} from '../services/simulationService';
import { storageService } from '../services/storageService';
import { buildPalette, type Palette } from '../theme';
import type {
  AlertPreferences,
  AppearanceConfig,
  AquaSensePersistedState,
  TankConfig,
  TankUnitData,
  ToastMessage,
} from '../types/aquasense';
import type { TankSetup } from '../types/sensor';
import { useAuth } from '@/context/AuthContext';
import { useTankLevelPolling, type BackendConnectionState } from '@/services/api/useTankLevelPolling';

/** Nivel que devuelve el backend para un tanque (ver backend/app/routers/tanks.py) */
export interface BackendLevelReading {
  percent: number;
  liters: number;
  lastReadingAt: string | null;
  sensorOnline: boolean;
  serviceState: 'tanque_lleno' | 'agua_llegando' | 'sin_agua';
}

interface AquaSenseContextValue {
  state: AquaSensePersistedState;
  activeTank: TankUnitData;
  hydrated: boolean;
  palette: Palette;
  isDarkActive: boolean;
  isSimulatorOpen: boolean;
  setSimulatorOpen: (open: boolean) => void;
  isAppearanceOpen: boolean;
  setAppearanceOpen: (open: boolean) => void;
  unreadAlertsCount: number;
  toasts: ToastMessage[];
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  selectTank: (tankId: string) => void;
  setDirectLevelPct: (pct: number) => void;
  simulateWaterArrival: (stepPct?: number) => void;
  stopWaterSupply: () => void;
  simulateConsumption: (dropLiters?: number) => void;
  simulateLowLevel: () => void;
  simulateFullTank: () => void;
  toggleSensorConnection: () => void;
  toggleAutoSimulation: () => void;
  resetDemo: () => void;
  markAlertRead: (alertId: string) => void;
  markAlertUnread: (alertId: string) => void;
  markAllAlertsRead: () => void;
  updateTankConfig: (partial: Partial<TankConfig>) => void;
  updateAlertPreferences: (partial: Partial<AlertPreferences>) => void;
  updateAppearance: (partial: Partial<AppearanceConfig>) => void;
  addConfiguredTank: (input: ConfiguredTankInput) => void;
  /** agrega los tanques guardados en el backend que este celular no tiene */
  importBackendTanks: (tanks: ConfiguredTankInput[]) => void;
  configureLinkedTank: (tank: TankSetup, sensorId: string, levelPct: number, addingSensor?: boolean) => void;
  applyBackendLevel: (tankId: string, reading: BackendLevelReading) => void;
  /** estado de la conexión con el backend para el tanque activo ('disabled' = tanque en modo local) */
  backendConnection: BackendConnectionState;
}

const AquaSenseContext = createContext<AquaSenseContextValue | null>(null);

function mapActive(
  prev: AquaSensePersistedState,
  fn: (t: TankUnitData) => TankUnitData
): AquaSensePersistedState {
  return {
    ...prev,
    tanks: prev.tanks.map((t) => (t.tankConfig.id === prev.activeTankId ? fn(t) : t)),
  };
}

export const AquaSenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? user?.id ?? null : null;
  const [state, setState] = useState<AquaSensePersistedState>(() => buildSeededInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [isSimulatorOpen, setSimulatorOpen] = useState(false);
  const [isAppearanceOpen, setAppearanceOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const systemScheme = useColorScheme();
  const toastTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const [loadedOwner, setLoadedOwner] = useState<string | null | undefined>(undefined);
  // El estado de tanques, lecturas y alertas se separa por cuenta.
  useEffect(() => {
    let cancelled = false;
    if (!userId) { Promise.resolve().then(() => { if (!cancelled) { setState(buildSeededInitialState()); setLoadedOwner(null); setHydrated(true); } }); return () => { cancelled = true; }; }
    storageService.loadState(userId).then((saved) => {
      if (cancelled) return;
      if (saved) {
        setState({
          ...saved,
          appearance: {
            mode: saved.appearance?.mode ?? 'claro',
            accent: saved.appearance?.accent ?? 'azul',
            background: saved.appearance?.background ?? 'aqua',
          },
        });
      } else {
        setState(buildSeededInitialState());
      }
      setLoadedOwner(userId);
      setHydrated(true);
    }).catch(() => { if (!cancelled) { setState(buildSeededInitialState()); setLoadedOwner(userId); setHydrated(true); } });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!hydrated) return;
    if (userId && loadedOwner === userId) storageService.saveState(state, userId);
  }, [state, hydrated, userId, loadedOwner]);

  const ownerMatches = loadedOwner === userId;
  const scopedState = useMemo(() => ownerMatches ? state : buildSeededInitialState(), [ownerMatches, state]);
  const isHydrated = hydrated && ownerMatches;

  const isDarkActive =
    scopedState.appearance.mode === 'oscuro' ||
    (scopedState.appearance.mode === 'sistema' && systemScheme === 'dark');

  const palette = useMemo(
    () =>
      buildPalette(
        isDarkActive,
        scopedState.appearance.accent,
        scopedState.appearance.background ?? 'aqua'
      ),
    [isDarkActive, scopedState.appearance.accent, scopedState.appearance.background]
  );

  const activeTank = useMemo(() => getActiveTank(scopedState), [scopedState]);

  // Bucle de simulación automática
  useEffect(() => {
    if (!isHydrated || !userId || !scopedState.autoSimulationEnabled || activeTank.tankState.sensorStatus === 'sin_conexion' || activeTank.tankConfig.sensorMode === 'physical') {
      return;
    }
    const timer = setInterval(() => {
      setState((prev) => simulationService.runSimulationTick(prev));
    }, 2200);
    return () => clearInterval(timer);
  }, [isHydrated, userId, scopedState.autoSimulationEnabled, activeTank.tankState.sensorStatus, activeTank.tankConfig.sensorMode]);

  const dismissToast = useCallback((id: string) => {
    clearTimeout(toastTimers.current[id]);
    delete toastTimers.current[id];
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      toastTimers.current[id] = setTimeout(() => dismissToast(id), 3200);
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = toastTimers.current;
    return () => Object.values(timers).forEach(clearTimeout);
  }, []);

  const selectTank = useCallback((tankId: string) => {
    setState((prev) => ({ ...prev, activeTankId: tankId, autoSimulationEnabled: false }));
  }, []);

  const setDirectLevelPct = useCallback((pct: number) => {
    setState((prev) => simulationService.setDirectLevelPct(prev, pct));
  }, []);
  const simulateWaterArrival = useCallback((stepPct = 10) => {
    setState((prev) => simulationService.simulateWaterArrival(prev, stepPct));
  }, []);
  const stopWaterSupply = useCallback(() => {
    setState((prev) => simulationService.stopWaterSupply(prev));
  }, []);
  const simulateConsumption = useCallback((dropLiters = 120) => {
    setState((prev) => simulationService.simulateConsumption(prev, dropLiters));
  }, []);
  const simulateLowLevel = useCallback(() => {
    setState((prev) => simulationService.simulateLowLevel(prev));
  }, []);
  const simulateFullTank = useCallback(() => {
    setState((prev) => simulationService.simulateFullTank(prev));
  }, []);
  const toggleSensorConnection = useCallback(() => {
    setState((prev) => simulationService.toggleSensorConnection(prev));
  }, []);

  const toggleAutoSimulation = useCallback(() => {
    setState((prev) => {
      const current = getActiveTank(prev);
      if (current.tankState.sensorStatus === 'sin_conexion') return prev;
      const nextAuto = !prev.autoSimulationEnabled;
      if (
        nextAuto &&
        current.tankState.supplyStatus === 'sin_entrada' &&
        current.tankState.levelPct < 90
      ) {
        return { ...simulationService.simulateWaterArrival(prev, 4), autoSimulationEnabled: true };
      }
      return { ...prev, autoSimulationEnabled: nextAuto };
    });
  }, []);

  const resetDemo = useCallback(() => {
    storageService.clearState(userId);
    setState(buildSeededInitialState());
    showToast({ message: 'Datos de demostración restablecidos (35 % · 700 L).', variant: 'success' });
  }, [showToast, userId]);

  const markAlertRead = useCallback((alertId: string) => {
    setState((prev) =>
      mapActive(prev, (t) => ({
        ...t,
        alerts: t.alerts.map((a) => (a.id === alertId ? { ...a, read: true } : a)),
      }))
    );
  }, []);
  const markAlertUnread = useCallback((alertId: string) => {
    setState((prev) =>
      mapActive(prev, (t) => ({
        ...t,
        alerts: t.alerts.map((a) => (a.id === alertId ? { ...a, read: false } : a)),
      }))
    );
  }, []);
  const markAllAlertsRead = useCallback(() => {
    setState((prev) =>
      mapActive(prev, (t) => ({ ...t, alerts: t.alerts.map((a) => ({ ...a, read: true })) }))
    );
    showToast({ message: 'Todas las alertas marcadas como leídas.', variant: 'success' });
  }, [showToast]);

  const updateTankConfig = useCallback((partial: Partial<TankConfig>) => {
    setState((prev) =>
      mapActive(prev, (t) => {
        const nextConfig: TankConfig = { ...t.tankConfig, ...partial };
        return {
          ...t,
          tankConfig: nextConfig,
          tankState: {
            ...t.tankState,
            availableLiters: calculateLiters(t.tankState.levelPct, nextConfig.capacityLiters),
          },
        };
      })
    );
  }, []);

  const updateAlertPreferences = useCallback((partial: Partial<AlertPreferences>) => {
    setState((prev) => ({ ...prev, alertPreferences: { ...prev.alertPreferences, ...partial } }));
  }, []);
  const updateAppearance = useCallback((partial: Partial<AppearanceConfig>) => {
    setState((prev) => ({ ...prev, appearance: { ...prev.appearance, ...partial } }));
  }, []);

  const importBackendTanks = useCallback((tanks: ConfiguredTankInput[]) => {
    setState((prev) => mergeBackendTanks(prev, tanks));
  }, []);

  const addConfiguredTank = useCallback((input: ConfiguredTankInput) => {
    setState((prev) => {
      const unit = buildConfiguredTankUnit(input);
      return {
        ...prev,
        // el primer tanque real reemplaza a los de demostración; los siguientes se suman
        tanks: prev.demoSeed ? [unit] : [...prev.tanks, unit],
        activeTankId: unit.tankConfig.id,
        autoSimulationEnabled: false,
        demoSeed: false,
      };
    });
  }, []);

  const configureLinkedTank = useCallback((tank: TankSetup, sensorId: string, levelPct: number, addingSensor = false) => {
    setState((prev) => {
      const current = getActiveTank(prev);
      const target = addingSensor ? prev.tanks.find((unit) => unit.tankConfig.id !== prev.activeTankId) ?? current : current;
      const config: TankConfig = {
        ...target.tankConfig,
        name: addingSensor ? `${tank.name} 2` : tank.name,
        type: tank.type,
        capacityLiters: tank.capacityLiters,
        lowThresholdPct: tank.lowThresholdPct,
        locationLabel: tank.zone || current.tankConfig.locationLabel,
        sensorId,
      };
      const pct = Math.max(0, Math.min(100, levelPct));
      const now = new Date().toISOString();
      return {
        ...prev,
        activeTankId: config.id,
        tanks: prev.tanks.map((unit) => unit.tankConfig.id === target.tankConfig.id ? {
          ...unit,
          tankConfig: config,
          tankState: { ...unit.tankState, levelPct: pct, availableLiters: calculateLiters(pct, config.capacityLiters), sensorStatus: 'en_linea', lastReadingAt: now },
          readings: [...unit.readings, { id: `onboarding_${Date.now()}`, timestamp: now, levelPct: pct, liters: calculateLiters(pct, config.capacityLiters) }].slice(-240),
        } : unit),
      };
    });
  }, []);

  /**
   * Aplica el nivel que reporta el backend (sensor real o Wokwi) al tanque indicado.
   * Pasa por el mismo camino que cualquier cambio de nivel, así se generan los eventos,
   * el historial y las alertas (llegó el agua, nivel bajo, tanque lleno).
   */
  const applyBackendLevel = useCallback((tankId: string, reading: BackendLevelReading) => {
    if (!reading.lastReadingAt) return; // el sensor todavía no ha enviado nada
    setState((prev) =>
      simulationService.applyExternalReading(prev, tankId, reading.percent, reading.lastReadingAt as string, {
        online: reading.sensorOnline,
        supply: reading.serviceState === 'tanque_lleno' ? 'tanque_lleno' : reading.serviceState === 'agua_llegando' ? 'agua_llegando' : 'sin_entrada',
      })
    );
  }, []);

  // El nivel del tanque activo se consulta al backend en cualquier pantalla, solo si tiene un dispositivo vinculado
  // (sensorMode 'physical'); los tanques con sensor simulado siguen con el motor local.
  const polledTankId = activeTank.tankConfig.id;
  const onBackendLevel = useCallback((level: BackendLevelReading) => applyBackendLevel(polledTankId, level), [applyBackendLevel, polledTankId]);
  const backendConnection = useTankLevelPolling(
    polledTankId,
    onBackendLevel,
    isHydrated && !!userId && activeTank.tankConfig.sensorMode === 'physical'
  );

  const unreadAlertsCount = useMemo(
    () => activeTank.alerts.filter((a) => !a.read).length,
    [activeTank.alerts]
  );

  const value = useMemo<AquaSenseContextValue>(
    () => ({
      state: scopedState,
      activeTank,
      hydrated: isHydrated,
      palette,
      isDarkActive,
      isSimulatorOpen,
      setSimulatorOpen,
      isAppearanceOpen,
      setAppearanceOpen,
      unreadAlertsCount,
      toasts,
      showToast,
      dismissToast,
      selectTank,
      setDirectLevelPct,
      simulateWaterArrival,
      stopWaterSupply,
      simulateConsumption,
      simulateLowLevel,
      simulateFullTank,
      toggleSensorConnection,
      toggleAutoSimulation,
      resetDemo,
      markAlertRead,
      markAlertUnread,
      markAllAlertsRead,
      updateTankConfig,
      updateAlertPreferences,
      updateAppearance,
      configureLinkedTank,
      applyBackendLevel,
      backendConnection,
      addConfiguredTank,
      importBackendTanks,
    }),
    [
      scopedState, activeTank, isHydrated, palette, isDarkActive, isSimulatorOpen, isAppearanceOpen,
      unreadAlertsCount, toasts, showToast, dismissToast, selectTank, setDirectLevelPct,
      simulateWaterArrival, stopWaterSupply, simulateConsumption, simulateLowLevel,
      simulateFullTank, toggleSensorConnection, toggleAutoSimulation, resetDemo,
      markAlertRead, markAlertUnread, markAllAlertsRead, updateTankConfig,
      updateAlertPreferences, updateAppearance,
      configureLinkedTank,
      applyBackendLevel,
      backendConnection,
      addConfiguredTank,
      importBackendTanks,
    ]
  );

  return <AquaSenseContext.Provider value={value}>{children}</AquaSenseContext.Provider>;
};

export function useAquaSense(): AquaSenseContextValue {
  const ctx = useContext(AquaSenseContext);
  if (!ctx) throw new Error('useAquaSense debe usarse dentro de AquaSenseProvider');
  return ctx;
}
