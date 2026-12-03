import React, { createContext, useContext, useMemo, useState } from 'react';

export type TankSourceType = 'red_municipal' | 'bomba_automatica' | 'turno_programado';

export interface TankDraft {
  name: string;
  capacityLiters: number;
  currentPercent: number;
  lowAlertThreshold: number;
  /** distancia del sensor al fondo con el tanque vacío (el backend calcula nivel = altura − distancia) */
  usableHeightCm: number;
  sourceType: TankSourceType;
  turnSchedule: string;
}

export interface MeasurementSelection {
  measurementMode: 'sensor' | 'manual';
  hasSensor: boolean;
  sensorId?: string;
  sensorPurchaseRequested?: boolean;
}

interface Value {
  tankDraft: TankDraft | null;
  measurement: MeasurementSelection | null;
  /** id del tanque que se está configurando: se genera una vez para que reintentar «Ir a mi panel» no cree duplicados */
  createdTankId: string | null;
  setCreatedTankId: (id: string | null) => void;
  setTankDraft: (d: TankDraft | null) => void;
  setMeasurement: (m: MeasurementSelection | null) => void;
  clear: () => void;
}

const Ctx = createContext<Value | null>(null);

/** Estado en memoria de los pasos 1 → 3 de la configuración inicial */
export function OnboardingDraftProvider({ children }: React.PropsWithChildren) {
  const [tankDraft, setTankDraft] = useState<TankDraft | null>(null);
  const [measurement, setMeasurement] = useState<MeasurementSelection | null>(null);
  const [createdTankId, setCreatedTankId] = useState<string | null>(null);
  const value = useMemo(
    () => ({
      tankDraft,
      measurement,
      createdTankId,
      setCreatedTankId,
      // si el usuario edita el tanque, se genera un id nuevo
      setTankDraft: (d: TankDraft | null) => { setTankDraft(d); setCreatedTankId(null); },
      setMeasurement,
      clear: () => { setTankDraft(null); setMeasurement(null); setCreatedTankId(null); },
    }),
    [tankDraft, measurement, createdTankId]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOnboardingDraft(): Value {
  const v = useContext(Ctx);
  if (!v) throw new Error('useOnboardingDraft requiere OnboardingDraftProvider');
  return v;
}
