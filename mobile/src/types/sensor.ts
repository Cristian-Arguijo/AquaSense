import type { TankType } from './aquasense';

export interface TankSetup {
  ownerName: string;
  contact: string;
  zone: string;
  name: string;
  type: TankType;
  capacityLiters: number;
  usefulHeightCm: number;
  lowThresholdPct: number;
}

export interface WifiNetwork { ssid: string; strength: 'Excelente' | 'Buena' | 'Baja'; secured: boolean }
export interface SensorInfo { id: string; model: string }
export interface SensorPersistedState {
  authenticated: boolean;
  sensorVinculado: boolean;
  sensor: SensorInfo | null;
  tank: TankSetup | null;
  currentStep: string;
  sawWelcome: boolean;
  /** el usuario terminó (o pospuso) la configuración inicial y puede ver el Dashboard */
  onboardingDone?: boolean;
  linkedSensors: SensorInfo[];
}
