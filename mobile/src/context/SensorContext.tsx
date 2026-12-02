import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SensorInfo, SensorPersistedState, TankSetup } from '@/types/sensor';

const KEY = 'aquasense_sensor_onboarding_v1';
const initial: SensorPersistedState = { authenticated: false, sensorVinculado: false, sensor: null, tank: null, currentStep: 'welcome', sawWelcome: false, linkedSensors: [] };
type Value = SensorPersistedState & { hydrated: boolean; addingSensor: boolean; beginAddingSensor: () => void; finishAddingSensor: () => void; setStep: (step: string) => void; completeWelcome: () => void; saveTank: (tank: TankSetup) => void; linkSensor: (sensor: SensorInfo) => void; unlinkSensor: () => void; logout: () => void; login: () => void };
const Context = createContext<Value | null>(null);
export function SensorProvider({ children }: React.PropsWithChildren) {
  const [state, setState] = useState(initial); const [hydrated, setHydrated] = useState(false); const [addingSensor, setAddingSensor] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then((raw) => { if (raw) setState({ ...initial, ...JSON.parse(raw) }); }).catch(() => {}).finally(() => setHydrated(true)); }, []);
  useEffect(() => { if (hydrated) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {}); }, [state, hydrated]);
  const setStep = useCallback((currentStep: string) => setState((s) => ({ ...s, currentStep })), []);
  const completeWelcome = useCallback(() => setState((s) => ({ ...s, sawWelcome: true, currentStep: 'has-sensor' })), []);
  const saveTank = useCallback((tank: TankSetup) => setState((s) => ({ ...s, tank, currentStep: 'scan-qr' })), []);
  const linkSensor = useCallback((sensor: SensorInfo) => setState((s) => ({ ...s, sensor, sensorVinculado: true, linkedSensors: [...s.linkedSensors.filter((item) => item.id !== sensor.id), sensor], currentStep: 'complete' })), []);
  const unlinkSensor = useCallback(() => setState((s) => ({ ...s, sensor: null, sensorVinculado: false, tank: null, currentStep: 'has-sensor' })), []);
  const logout = useCallback(() => setState((s) => ({ ...initial, authenticated: false, sawWelcome: s.sawWelcome })), []);
  const login = useCallback(() => setState((s) => ({ ...s, authenticated: true, currentStep: s.sawWelcome ? 'has-sensor' : 'welcome' })), []);
  const beginAddingSensor = useCallback(() => { setAddingSensor(true); setState((s) => ({ ...s, currentStep: 'scan-qr' })); }, []);
  const finishAddingSensor = useCallback(() => setAddingSensor(false), []);
  const value = useMemo(() => ({ ...state, hydrated, addingSensor, beginAddingSensor, finishAddingSensor, setStep, completeWelcome, saveTank, linkSensor, unlinkSensor, logout, login }), [state, hydrated, addingSensor, beginAddingSensor, finishAddingSensor, setStep, completeWelcome, saveTank, linkSensor, unlinkSensor, logout, login]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSensor() { const value = useContext(Context); if (!value) throw new Error('useSensor requiere SensorProvider'); return value; }
