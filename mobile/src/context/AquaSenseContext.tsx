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
  buildSeededInitialState,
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
  configureLinkedTank: (tank: TankSetup, sensorId: string, levelPct: number, addingSensor?: boolean) => void;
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
  const [state, setState] = useState<AquaSensePersistedState>(() => buildSeededInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [isSimulatorOpen, setSimulatorOpen] = useState(false);
  const [isAppearanceOpen, setAppearanceOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const systemScheme = useColorScheme();
  const toastTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Hidratar desde AsyncStorage una sola vez
  useEffect(() => {
    let cancelled = false;
    storageService.loadState().then((saved) => {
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
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    storageService.saveState(state);
  }, [state, hydrated]);

  const isDarkActive =
    state.appearance.mode === 'oscuro' ||
    (state.appearance.mode === 'sistema' && systemScheme === 'dark');

  const palette = useMemo(
    () =>
      buildPalette(
        isDarkActive,
        state.appearance.accent,
        state.appearance.background ?? 'aqua'
      ),
    [isDarkActive, state.appearance.accent, state.appearance.background]
  );

  const activeTank = useMemo(() => getActiveTank(state), [state]);

  // Bucle de simulación automática
  useEffect(() => {
    if (!state.autoSimulationEnabled || activeTank.tankState.sensorStatus === 'sin_conexion') {
      return;
    }
    const timer = setInterval(() => {
      setState((prev) => simulationService.runSimulationTick(prev));
    }, 2200);
    return () => clearInterval(timer);
  }, [state.autoSimulationEnabled, activeTank.tankState.sensorStatus]);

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
    storageService.clearState();
    setState(buildSeededInitialState());
    showToast({ message: 'Datos de demostración restablecidos (35 % · 700 L).', variant: 'success' });
  }, [showToast]);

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

  const unreadAlertsCount = useMemo(
    () => activeTank.alerts.filter((a) => !a.read).length,
    [activeTank.alerts]
  );

  const value = useMemo<AquaSenseContextValue>(
    () => ({
      state,
      activeTank,
      hydrated,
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
    }),
    [
      state, activeTank, hydrated, palette, isDarkActive, isSimulatorOpen, isAppearanceOpen,
      unreadAlertsCount, toasts, showToast, dismissToast, selectTank, setDirectLevelPct,
      simulateWaterArrival, stopWaterSupply, simulateConsumption, simulateLowLevel,
      simulateFullTank, toggleSensorConnection, toggleAutoSimulation, resetDemo,
      markAlertRead, markAlertUnread, markAllAlertsRead, updateTankConfig,
      updateAlertPreferences, updateAppearance,
      configureLinkedTank,
    ]
  );

  return <AquaSenseContext.Provider value={value}>{children}</AquaSenseContext.Provider>;
};

export function useAquaSense(): AquaSenseContextValue {
  const ctx = useContext(AquaSenseContext);
  if (!ctx) throw new Error('useAquaSense debe usarse dentro de AquaSenseProvider');
  return ctx;
}
