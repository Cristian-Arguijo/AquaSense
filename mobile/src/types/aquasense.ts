export type NavigationTab = 'inicio' | 'historial' | 'alertas' | 'ajustes';

export type TankType = 'cisterna' | 'tanque_elevado';

export type SupplyStatus = 'sin_entrada' | 'agua_llegando' | 'tanque_lleno';

export type SensorStatus = 'en_linea' | 'sin_conexion';

export type WaterEventType =
  | 'llegada'
  | 'consumo'
  | 'nivel_bajo'
  | 'tanque_lleno'
  | 'sensor_sin_conexion'
  | 'sensor_reconectado'
  | 'ajuste_manual';

export type AlertType =
  | 'llegada'
  | 'nivel_bajo'
  | 'tanque_lleno'
  | 'sensor_sin_conexion';

export type TimeRangeFilter = 'hoy' | '7d' | '30d';

export type ThemeMode = 'claro' | 'oscuro' | 'sistema';

export type AccentTheme = 'azul' | 'turquesa' | 'indigo';

export type BackgroundTheme = 'minimal' | 'aqua' | 'atardecer' | 'oceano';

export interface TankConfig {
  id: string;
  name: string;
  locationLabel: string;
  type: TankType;
  capacityLiters: number;
  lowThresholdPct: number;
  dailyConsumptionLiters: number;
  sensorId: string;
  /** datos de la configuración inicial (opcionales) */
  sourceType?: 'red_municipal' | 'bomba_automatica' | 'turno_programado';
  turnSchedule?: string;
  measurementMode?: 'sensor' | 'manual';
  /** 'simulated' = lo simula la app; 'physical' = lo reporta un ESP32 al servidor */
  sensorMode?: 'simulated' | 'physical';
  sensorPurchaseRequested?: boolean;
}

export interface AlertPreferences {
  notifyOnArrival: boolean;
  notifyOnLowLevel: boolean;
  notifyOnFullTank: boolean;
  notifyOnSensorOffline: boolean;
}

export interface AppearanceConfig {
  mode: ThemeMode;
  accent: AccentTheme;
  background: BackgroundTheme;
}

export interface TankState {
  levelPct: number;
  availableLiters: number;
  supplyStatus: SupplyStatus;
  sensorStatus: SensorStatus;
  lastReadingAt: string;
}

export interface WaterEvent {
  id: string;
  timestamp: string;
  type: WaterEventType;
  title: string;
  description: string;
  levelPctBefore: number;
  levelPctAfter: number;
  litersBefore: number;
  litersAfter: number;
  deltaPct: number;
  deltaLiters: number;
  supplyStatus: SupplyStatus;
}

export interface ReadingPoint {
  id: string;
  timestamp: string;
  levelPct: number;
  liters: number;
}

export interface AlertItem {
  id: string;
  type: AlertType;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
}

export interface ActiveAlertConditions {
  llegada: boolean;
  nivel_bajo: boolean;
  tanque_lleno: boolean;
  sensor_sin_conexion: boolean;
}

export interface TankUnitData {
  tankConfig: TankConfig;
  tankState: TankState;
  events: WaterEvent[];
  readings: ReadingPoint[];
  alerts: AlertItem[];
  activeConditions: ActiveAlertConditions;
}

export interface AquaSensePersistedState {
  version: number;
  activeTankId: string;
  tanks: TankUnitData[];
  alertPreferences: AlertPreferences;
  appearance: AppearanceConfig;
  autoSimulationEnabled: boolean;
  /** true mientras los tanques son los de demostración sembrados (se reemplazan al configurar el primero) */
  demoSeed?: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  variant?: 'info' | 'success' | 'warning' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}
