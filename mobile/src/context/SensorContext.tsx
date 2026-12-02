import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SensorInfo, SensorPersistedState, TankSetup } from '@/types/sensor';
import { useAuth } from '@/context/AuthContext';
import { PRECONFIGURED_USER_IDS } from '@/services/auth/demoProfiles';

const initial: SensorPersistedState = { authenticated: false, sensorVinculado: false, sensor: null, tank: null, currentStep: 'welcome', sawWelcome: false, onboardingDone: false, linkedSensors: [] };
type Value = SensorPersistedState & { hydrated: boolean; addingSensor: boolean; beginAddingSensor: () => void; finishAddingSensor: () => void; setStep: (step: string) => void; completeWelcome: () => void; saveTank: (tank: TankSetup) => void; linkSensor: (sensor: SensorInfo) => void; unlinkSensor: () => void; skipOnboarding: () => void; finishOnboarding: (sensor?: SensorInfo | null) => void };
const Context = createContext<Value | null>(null);
export function SensorProvider({ children }: React.PropsWithChildren) {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? user?.id ?? null : null;
  const [state, setState] = useState(initial); const [hydrated, setHydrated] = useState(false); const [addingSensor, setAddingSensor] = useState(false);
  const [loadedOwner, setLoadedOwner] = useState<string | null | undefined>(undefined);
  useEffect(() => { let alive = true; if (!userId) { Promise.resolve().then(() => { if (alive) { setState(initial); setAddingSensor(false); setLoadedOwner(null); setHydrated(true); } }); return () => { alive = false; }; } AsyncStorage.getItem(`aquasense_sensor_onboarding_v1_${userId}`).then((raw) => { if (alive) { setState(raw ? { ...initial, ...JSON.parse(raw), authenticated: true } : { ...initial, authenticated: true }); setAddingSensor(false); setLoadedOwner(userId); setHydrated(true); } }).catch(() => { if (alive) { setState({ ...initial, authenticated: true }); setAddingSensor(false); setLoadedOwner(userId); setHydrated(true); } }); return () => { alive = false; }; }, [userId]);
  useEffect(() => { if (hydrated && userId && loadedOwner === userId) AsyncStorage.setItem(`aquasense_sensor_onboarding_v1_${userId}`, JSON.stringify({ ...state, authenticated: true })).catch(() => {}); }, [state, hydrated, userId, loadedOwner]);
  const setStep = useCallback((currentStep: string) => setState((s) => ({ ...s, currentStep })), []);
  const completeWelcome = useCallback(() => setState((s) => ({ ...s, sawWelcome: true, currentStep: 'has-sensor' })), []);
  const saveTank = useCallback((tank: TankSetup) => setState((s) => ({ ...s, tank, currentStep: 'scan-qr' })), []);
  const linkSensor = useCallback((sensor: SensorInfo) => setState((s) => ({ ...s, sensor, sensorVinculado: true, linkedSensors: [...s.linkedSensors.filter((item) => item.id !== sensor.id), sensor], currentStep: 'complete' })), []);
  const unlinkSensor = useCallback(() => setState((s) => ({ ...s, sensor: null, sensorVinculado: false, onboardingDone: false, tank: null, currentStep: 'tank-setup' })), []);
  const skipOnboarding = useCallback(() => setState((s) => ({ ...s, sawWelcome: true, onboardingDone: true })), []);
  const finishOnboarding = useCallback((sensor?: SensorInfo | null) => setState((s) => ({
    ...s,
    sawWelcome: true,
    onboardingDone: true,
    currentStep: 'complete',
    ...(sensor ? { sensor, sensorVinculado: true, linkedSensors: [...s.linkedSensors.filter((item) => item.id !== sensor.id), sensor] } : {}),
  })), []);
  const beginAddingSensor = useCallback(() => { setAddingSensor(true); setState((s) => ({ ...s, currentStep: 'scan-qr' })); }, []);
  const finishAddingSensor = useCallback(() => setAddingSensor(false), []);
  const ownerMatches = loadedOwner === userId;
  const preconfigured = !!userId && PRECONFIGURED_USER_IDS.includes(userId);
  const value = useMemo(() => ({ ...(ownerMatches ? state : initial), onboardingDone: ownerMatches && (!!state.onboardingDone || state.sensorVinculado || preconfigured), authenticated: isAuthenticated, hydrated: hydrated && ownerMatches, addingSensor, beginAddingSensor, finishAddingSensor, setStep, completeWelcome, saveTank, linkSensor, unlinkSensor, skipOnboarding, finishOnboarding }), [state, ownerMatches, preconfigured, skipOnboarding, finishOnboarding, isAuthenticated, hydrated, addingSensor, beginAddingSensor, finishAddingSensor, setStep, completeWelcome, saveTank, linkSensor, unlinkSensor]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSensor() { const value = useContext(Context); if (!value) throw new Error('useSensor requiere SensorProvider'); return value; }
