import type { BackendAlertDto, BackendArrivalDto } from './api/apiClient';
import type {
  ActiveAlertConditions,
  AlertItem,
  AlertPreferences,
  AlertType,
  AppearanceConfig,
  AquaSensePersistedState,
  ReadingPoint,
  SupplyStatus,
  TankConfig,
  TankState,
  TankUnitData,
  WaterEvent,
  WaterEventType,
} from '../types/aquasense';

export const DEFAULT_TANK_CONFIG: TankConfig = {
  id: 'cisterna-casa',
  name: 'Cisterna de casa',
  locationLabel: 'Patio principal · Tegucigalpa',
  type: 'cisterna',
  capacityLiters: 2000,
  lowThresholdPct: 20,
  dailyConsumptionLiters: 350,
  sensorId: 'AQ-SNS-104 (Simulado)',
};

export const SECONDARY_TANK_CONFIG: TankConfig = {
  id: 'tanque-azotea',
  name: 'Tanque elevado',
  locationLabel: 'Azotea · Respaldo',
  type: 'tanque_elevado',
  capacityLiters: 1100,
  lowThresholdPct: 25,
  dailyConsumptionLiters: 200,
  sensorId: 'AQ-SNS-208 (Simulado)',
};

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  notifyOnArrival: true,
  notifyOnLowLevel: true,
  notifyOnFullTank: true,
  notifyOnSensorOffline: true,
};

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  mode: 'claro',
  accent: 'azul',
  background: 'aqua',
};

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function clampPct(pct: number): number {
  return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
}

export function calculateLiters(levelPct: number, capacityLiters: number): number {
  return Math.round((clampPct(levelPct) / 100) * capacityLiters);
}

export function calculateEstimatedReserveDays(
  availableLiters: number,
  dailyConsumptionLiters: number
): number | null {
  if (dailyConsumptionLiters <= 0) return null;
  return Math.round((availableLiters / dailyConsumptionLiters) * 10) / 10;
}

function buildSeededTankUnit(
  config: TankConfig,
  initialPct: number,
  seedOffset: number
): TankUnitData {
  const now = new Date();
  const capacity = config.capacityLiters;
  const readings: ReadingPoint[] = [];
  const events: WaterEvent[] = [];

  const totalPoints = 120; // 30 days * 4 readings/day
  let simulatedPct = 58 + seedOffset;

  for (let i = totalPoints; i >= 1; i--) {
    const pointDate = new Date(now.getTime() - i * 6 * 60 * 60 * 1000);
    const prevPct = simulatedPct;

    const cyclePos = (i + seedOffset) % 14;
    if (cyclePos === 12) {
      simulatedPct = Math.min(96, simulatedPct + 42);
      const litersBefore = calculateLiters(prevPct, capacity);
      const litersAfter = calculateLiters(simulatedPct, capacity);
      events.push({
        id: `seed_${config.id}_arr_${i}`,
        timestamp: pointDate.toISOString(),
        type: 'llegada',
        title: 'Llegó el agua',
        description: 'Inicio de turno de suministro municipal detectado.',
        levelPctBefore: clampPct(prevPct),
        levelPctAfter: clampPct(simulatedPct),
        litersBefore,
        litersAfter,
        deltaPct: clampPct(simulatedPct - prevPct),
        deltaLiters: litersAfter - litersBefore,
        supplyStatus: 'agua_llegando',
      });
    } else if (cyclePos === 11 && simulatedPct >= 88) {
      simulatedPct = 100;
      const litersBefore = calculateLiters(prevPct, capacity);
      const litersAfter = capacity;
      events.push({
        id: `seed_${config.id}_full_${i}`,
        timestamp: pointDate.toISOString(),
        type: 'tanque_lleno',
        title: 'Tanque lleno',
        description: 'El almacenamiento alcanzó el 100 % de su capacidad máxima.',
        levelPctBefore: clampPct(prevPct),
        levelPctAfter: 100,
        litersBefore,
        litersAfter,
        deltaPct: clampPct(100 - prevPct),
        deltaLiters: litersAfter - litersBefore,
        supplyStatus: 'tanque_lleno',
      });
    } else {
      const drop = 4 + ((i * 3 + seedOffset) % 3);
      simulatedPct = Math.max(16, simulatedPct - drop);

      if (i <= 28 && prevPct > config.lowThresholdPct && simulatedPct <= config.lowThresholdPct) {
        const litersBefore = calculateLiters(prevPct, capacity);
        const litersAfter = calculateLiters(simulatedPct, capacity);
        events.push({
          id: `seed_${config.id}_low_${i}`,
          timestamp: pointDate.toISOString(),
          type: 'nivel_bajo',
          title: 'Nivel bajo alcanzado',
          description: `El nivel descendió por debajo del umbral del ${config.lowThresholdPct} %.`,
          levelPctBefore: clampPct(prevPct),
          levelPctAfter: clampPct(simulatedPct),
          litersBefore,
          litersAfter,
          deltaPct: clampPct(simulatedPct - prevPct),
          deltaLiters: litersAfter - litersBefore,
          supplyStatus: 'sin_entrada',
        });
      } else if (i % 7 === 0) {
        const litersBefore = calculateLiters(prevPct, capacity);
        const litersAfter = calculateLiters(simulatedPct, capacity);
        events.push({
          id: `seed_${config.id}_con_${i}`,
          timestamp: pointDate.toISOString(),
          type: 'consumo',
          title: 'Consumo registrado',
          description: 'Uso doméstico habitual durante la jornada.',
          levelPctBefore: clampPct(prevPct),
          levelPctAfter: clampPct(simulatedPct),
          litersBefore,
          litersAfter,
          deltaPct: clampPct(simulatedPct - prevPct),
          deltaLiters: litersAfter - litersBefore,
          supplyStatus: 'sin_entrada',
        });
      }
    }

    readings.push({
      id: `seed_${config.id}_rd_${i}`,
      timestamp: pointDate.toISOString(),
      levelPct: clampPct(simulatedPct),
      liters: calculateLiters(simulatedPct, capacity),
    });
  }

  const sixHoursAgo = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const lastReadingTime = new Date(now.getTime() - 2 * 60 * 1000);

  const p1 = Math.min(95, initialPct + 13);
  const p2 = Math.min(92, initialPct + 7);
  const p3 = Math.min(90, initialPct + 3);

  const trimmedReadings = readings.slice(0, -2);
  trimmedReadings.push(
    {
      id: `seed_${config.id}_t1`,
      timestamp: sixHoursAgo.toISOString(),
      levelPct: p1,
      liters: calculateLiters(p1, capacity),
    },
    {
      id: `seed_${config.id}_t2`,
      timestamp: threeHoursAgo.toISOString(),
      levelPct: p2,
      liters: calculateLiters(p2, capacity),
    },
    {
      id: `seed_${config.id}_t3`,
      timestamp: oneHourAgo.toISOString(),
      levelPct: p3,
      liters: calculateLiters(p3, capacity),
    },
    {
      id: `seed_${config.id}_now`,
      timestamp: lastReadingTime.toISOString(),
      levelPct: initialPct,
      liters: calculateLiters(initialPct, capacity),
    }
  );

  const recentEvents: WaterEvent[] = [
    {
      id: `seed_${config.id}_rec_1`,
      timestamp: oneHourAgo.toISOString(),
      type: 'consumo',
      title: 'Consumo vespertino',
      description: 'Descenso moderado por uso en cocina y limpieza.',
      levelPctBefore: p3,
      levelPctAfter: initialPct,
      litersBefore: calculateLiters(p3, capacity),
      litersAfter: calculateLiters(initialPct, capacity),
      deltaPct: clampPct(initialPct - p3),
      deltaLiters: calculateLiters(initialPct, capacity) - calculateLiters(p3, capacity),
      supplyStatus: 'sin_entrada',
    },
    {
      id: `seed_${config.id}_rec_2`,
      timestamp: threeHoursAgo.toISOString(),
      type: 'consumo',
      title: 'Consumo de mediodía',
      description: 'Consumo regular registrado por el sensor.',
      levelPctBefore: p2,
      levelPctAfter: p3,
      litersBefore: calculateLiters(p2, capacity),
      litersAfter: calculateLiters(p3, capacity),
      deltaPct: clampPct(p3 - p2),
      deltaLiters: calculateLiters(p3, capacity) - calculateLiters(p2, capacity),
      supplyStatus: 'sin_entrada',
    },
    {
      id: `seed_${config.id}_rec_3`,
      timestamp: sixHoursAgo.toISOString(),
      type: 'consumo',
      title: 'Consumo matutino',
      description: 'Demanda de primera hora en la vivienda.',
      levelPctBefore: p1,
      levelPctAfter: p2,
      litersBefore: calculateLiters(p1, capacity),
      litersAfter: calculateLiters(p2, capacity),
      deltaPct: clampPct(p2 - p1),
      deltaLiters: calculateLiters(p2, capacity) - calculateLiters(p1, capacity),
      supplyStatus: 'sin_entrada',
    },
  ];

  const allEvents = [...events, ...recentEvents].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const yesterday = new Date(now.getTime() - 26 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 52 * 60 * 60 * 1000);
  const alerts: AlertItem[] = [
    {
      id: `seed_${config.id}_al_full`,
      type: 'tanque_lleno',
      title: 'Tanque lleno',
      description: 'Tu tanque ha alcanzado su capacidad máxima.',
      timestamp: yesterday.toISOString(),
      read: false,
    },
    {
      id: `seed_${config.id}_al_arr`,
      type: 'llegada',
      title: 'Llegó el agua',
      description: 'El suministro de agua ha comenzado a llegar.',
      timestamp: twoDaysAgo.toISOString(),
      read: true,
    },
  ];

  const tankState: TankState = {
    levelPct: initialPct,
    availableLiters: calculateLiters(initialPct, capacity),
    supplyStatus: 'sin_entrada',
    sensorStatus: 'en_linea',
    lastReadingAt: lastReadingTime.toISOString(),
  };

  const activeConditions: ActiveAlertConditions = {
    llegada: false,
    nivel_bajo: false,
    tanque_lleno: false,
    sensor_sin_conexion: false,
  };

  return {
    tankConfig: { ...config },
    tankState,
    events: allEvents,
    readings: trimmedReadings,
    alerts,
    activeConditions,
  };
}

export interface ConfiguredTankInput {
  /** id del tanque en el backend (si no se da, se genera uno local) */
  id?: string;
  name: string;
  capacityLiters: number;
  currentPercent: number;
  lowAlertThreshold: number;
  sourceType: NonNullable<TankConfig['sourceType']>;
  turnSchedule: string;
  measurementMode: 'sensor' | 'manual';
  sensorId?: string;
  sensorMode?: 'simulated' | 'physical';
  sensorPurchaseRequested?: boolean;
}

/** Tanque nuevo creado desde la configuración inicial: sin historial inventado */
export function buildConfiguredTankUnit(input: ConfiguredTankInput): TankUnitData {
  const now = new Date();
  const pct = clampPct(input.currentPercent);
  const config: TankConfig = {
    id: input.id ?? `tank_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    name: input.name,
    locationLabel: input.turnSchedule || 'Sin horario definido',
    type: 'cisterna',
    capacityLiters: input.capacityLiters,
    lowThresholdPct: input.lowAlertThreshold,
    dailyConsumptionLiters: Math.max(20, Math.round(input.capacityLiters * 0.15)),
    sensorId: input.measurementMode === 'sensor' && input.sensorId ? input.sensorId : 'Modo manual',
    sourceType: input.sourceType,
    turnSchedule: input.turnSchedule,
    measurementMode: input.measurementMode,
    sensorMode: input.measurementMode === 'sensor' && input.sensorId ? input.sensorMode ?? 'simulated' : undefined,
    sensorPurchaseRequested: input.sensorPurchaseRequested,
  };
  const liters = calculateLiters(pct, config.capacityLiters);
  const earlier = new Date(now.getTime() - 60 * 60 * 1000);
  return {
    tankConfig: config,
    tankState: {
      levelPct: pct,
      availableLiters: liters,
      supplyStatus: pct >= 100 ? 'tanque_lleno' : 'sin_entrada',
      sensorStatus: 'en_linea',
      lastReadingAt: now.toISOString(),
    },
    events: [],
    readings: [
      { id: createId('rd'), timestamp: earlier.toISOString(), levelPct: pct, liters },
      { id: createId('rd'), timestamp: now.toISOString(), levelPct: pct, liters },
    ],
    alerts: [],
    activeConditions: { llegada: false, nivel_bajo: pct <= config.lowThresholdPct, tanque_lleno: pct >= 100, sensor_sin_conexion: false },
  };
}

/**
 * Agrega al estado los tanques guardados en el backend que este celular aún no tiene (misma cuenta en otro
 * celular o app reinstalada). El primero reemplaza a los tanques de demostración; es idempotente (compara por id).
 */
export function mergeBackendTanks(state: AquaSensePersistedState, tanks: ConfiguredTankInput[]): AquaSensePersistedState {
  const missing = tanks.filter((t) => t.id && !state.tanks.some((u) => u.tankConfig.id === t.id));
  if (missing.length === 0) return state;
  const units = missing.map(buildConfiguredTankUnit);
  return {
    ...state,
    tanks: state.demoSeed ? units : [...state.tanks, ...units],
    activeTankId: state.demoSeed ? units[0].tankConfig.id : state.activeTankId,
    autoSimulationEnabled: false,
    demoSeed: false,
  };
}

/* ---------- Datos que genera el backend para tanques con sensor físico ---------- */

const BACKEND_ALERT_TITLES: Record<BackendAlertDto['type'], string> = {
  llegada: 'Llegó el agua',
  nivel_bajo: 'Nivel bajo',
  tanque_lleno: 'Tanque lleno',
};
const BACKEND_ALERT_PREFERENCE: Record<BackendAlertDto['type'], keyof AlertPreferences> = {
  llegada: 'notifyOnArrival',
  nivel_bajo: 'notifyOnLowLevel',
  tanque_lleno: 'notifyOnFullTank',
};

/** Alerta del backend en el formato que ya muestra la pantalla Alertas (id `be_<id>`; el texto lo escribe el backend). */
export function backendAlertToItem(alert: BackendAlertDto): AlertItem {
  return {
    id: `be_${alert.alertId}`,
    type: alert.type,
    title: BACKEND_ALERT_TITLES[alert.type],
    description: alert.message,
    timestamp: alert.createdAt,
    read: alert.read,
  };
}

/** Las alertas que el usuario tiene activadas en Ajustes y que este celular aún no conoce. */
export function newBackendAlerts(state: AquaSensePersistedState, tankId: string, alerts: BackendAlertDto[]): AlertItem[] {
  const unit = state.tanks.find((t) => t.tankConfig.id === tankId);
  if (!unit) return [];
  const known = new Set(unit.alerts.map((a) => a.id));
  return alerts
    .filter((a) => state.alertPreferences[BACKEND_ALERT_PREFERENCE[a.type]] && !known.has(`be_${a.alertId}`))
    .map(backendAlertToItem);
}

/** Fusiona alertas del backend en la lista del tanque, sin duplicados. Lo ya leído en el celular no vuelve a "no leído". */
export function mergeBackendAlerts(state: AquaSensePersistedState, tankId: string, alerts: BackendAlertDto[]): AquaSensePersistedState {
  if (alerts.length === 0) return state;
  return {
    ...state,
    tanks: state.tanks.map((unit) => {
      if (unit.tankConfig.id !== tankId) return unit;
      const byId = new Map(unit.alerts.map((a) => [a.id, a]));
      for (const alert of alerts) {
        const existing = byId.get(`be_${alert.alertId}`);
        if (existing) continue; // ya la tenemos: se respeta lo que el usuario hizo aquí
        if (state.alertPreferences[BACKEND_ALERT_PREFERENCE[alert.type]]) byId.set(`be_${alert.alertId}`, backendAlertToItem(alert));
      }
      const merged = [...byId.values()].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      return { ...unit, alerts: merged.slice(0, 80) };
    }),
  };
}

/** Llegadas CERRADAS del backend como eventos «Llegó el agua» (alimentan Movimientos y las tarjetas de turnos). */
export function mergeBackendArrivals(state: AquaSensePersistedState, tankId: string, arrivals: BackendArrivalDto[]): AquaSensePersistedState {
  return {
    ...state,
    tanks: state.tanks.map((unit) => {
      if (unit.tankConfig.id !== tankId) return unit;
      const known = new Set(unit.events.map((e) => e.id));
      const capacity = unit.tankConfig.capacityLiters;
      const fresh: WaterEvent[] = arrivals
        .filter((a) => a.endedAt && a.litersGained !== null && a.endLiters !== null && !known.has(`be_arr_${a.arrivalId}`))
        .map((a) => ({
          id: `be_arr_${a.arrivalId}`,
          timestamp: a.startedAt,
          type: 'llegada' as const,
          title: 'Llegó el agua',
          description: `El tanque ganó ${(a.litersGained as number).toLocaleString('en-US')} L en esta llegada del servicio.`,
          levelPctBefore: clampPct((a.startLiters / capacity) * 100),
          levelPctAfter: clampPct(((a.endLiters as number) / capacity) * 100),
          litersBefore: a.startLiters,
          litersAfter: a.endLiters as number,
          deltaPct: clampPct((((a.endLiters as number) - a.startLiters) / capacity) * 100),
          deltaLiters: a.litersGained as number,
          supplyStatus: 'agua_llegando' as const,
        }));
      if (fresh.length === 0) return unit;
      const events = [...fresh, ...unit.events].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      return { ...unit, events: events.slice(0, 180) };
    }),
  };
}

/** Lecturas históricas del backend para la gráfica (sin duplicar las que el celular ya tiene por la misma hora). */
export function mergeBackendReadings(
  state: AquaSensePersistedState,
  tankId: string,
  readings: { readingId: number; createdAt: string; percent: number; liters: number }[]
): AquaSensePersistedState {
  if (readings.length === 0) return state;
  return {
    ...state,
    tanks: state.tanks.map((unit) => {
      if (unit.tankConfig.id !== tankId) return unit;
      const seen = new Set(unit.readings.map((r) => r.timestamp));
      const fresh: ReadingPoint[] = readings
        .filter((r) => !seen.has(r.createdAt))
        .map((r) => ({ id: `be_r_${r.readingId}`, timestamp: r.createdAt, levelPct: r.percent, liters: r.liters }));
      if (fresh.length === 0) return unit;
      const merged = [...unit.readings, ...fresh].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      return { ...unit, readings: merged.slice(-500) };
    }),
  };
}

export function buildSeededInitialState(): AquaSensePersistedState {
  const primaryTank = buildSeededTankUnit(DEFAULT_TANK_CONFIG, 35, 0);
  const secondaryTank = buildSeededTankUnit(SECONDARY_TANK_CONFIG, 68, 5);

  return {
    version: 2,
    activeTankId: primaryTank.tankConfig.id,
    tanks: [primaryTank, secondaryTank],
    alertPreferences: { ...DEFAULT_ALERT_PREFERENCES },
    appearance: { ...DEFAULT_APPEARANCE },
    autoSimulationEnabled: false,
    demoSeed: true,
  };
}

interface AlertMetadata {
  title: string;
  description: string;
  preferenceKey: keyof AlertPreferences;
}

const ALERT_CATALOG: Record<AlertType, AlertMetadata> = {
  llegada: {
    title: 'Llegó el agua',
    description: 'El suministro de agua ha comenzado a llegar.',
    preferenceKey: 'notifyOnArrival',
  },
  nivel_bajo: {
    title: 'Nivel bajo',
    description: 'El nivel de agua está por debajo del límite configurado.',
    preferenceKey: 'notifyOnLowLevel',
  },
  tanque_lleno: {
    title: 'Tanque lleno',
    description: 'Tu tanque ha alcanzado su capacidad máxima.',
    preferenceKey: 'notifyOnFullTank',
  },
  sensor_sin_conexion: {
    title: 'Sensor simulado sin conexión',
    description: 'No se están recibiendo nuevas lecturas simuladas.',
    preferenceKey: 'notifyOnSensorOffline',
  },
};

function maybeAppendAlert(
  type: AlertType,
  alerts: AlertItem[],
  activeConditions: ActiveAlertConditions,
  preferences: AlertPreferences,
  timestamp: string
): { alerts: AlertItem[]; activeConditions: ActiveAlertConditions } {
  if (activeConditions[type]) {
    return { alerts, activeConditions };
  }

  const nextConditions: ActiveAlertConditions = {
    ...activeConditions,
    [type]: true,
  };

  const meta = ALERT_CATALOG[type];
  if (!preferences[meta.preferenceKey]) {
    return { alerts, activeConditions: nextConditions };
  }

  const newAlert: AlertItem = {
    id: createId('alrt'),
    type,
    title: meta.title,
    description: meta.description,
    timestamp,
    read: false,
  };

  return {
    alerts: [newAlert, ...alerts],
    activeConditions: nextConditions,
  };
}

function evaluateLevelConditions(
  levelPct: number,
  supplyStatus: SupplyStatus,
  config: TankConfig,
  alerts: AlertItem[],
  activeConditions: ActiveAlertConditions,
  preferences: AlertPreferences,
  timestamp: string
): { alerts: AlertItem[]; activeConditions: ActiveAlertConditions } {
  let nextAlerts = alerts;
  let nextConditions = { ...activeConditions };

  if (supplyStatus === 'agua_llegando') {
    const res = maybeAppendAlert('llegada', nextAlerts, nextConditions, preferences, timestamp);
    nextAlerts = res.alerts;
    nextConditions = res.activeConditions;
  } else {
    nextConditions.llegada = false;
  }

  if (levelPct <= config.lowThresholdPct) {
    const res = maybeAppendAlert('nivel_bajo', nextAlerts, nextConditions, preferences, timestamp);
    nextAlerts = res.alerts;
    nextConditions = res.activeConditions;
  } else {
    nextConditions.nivel_bajo = false;
  }

  if (levelPct >= 100 || supplyStatus === 'tanque_lleno') {
    const res = maybeAppendAlert('tanque_lleno', nextAlerts, nextConditions, preferences, timestamp);
    nextAlerts = res.alerts;
    nextConditions = res.activeConditions;
  } else {
    nextConditions.tanque_lleno = false;
  }

  return { alerts: nextAlerts, activeConditions: nextConditions };
}

function mapActiveTank(
  state: AquaSensePersistedState,
  updater: (unit: TankUnitData) => TankUnitData
): AquaSensePersistedState {
  return {
    ...state,
    tanks: state.tanks.map((t) =>
      t.tankConfig.id === state.activeTankId ? updater(t) : t
    ),
  };
}

export function getActiveTank(state: AquaSensePersistedState): TankUnitData {
  return (
    state.tanks.find((t) => t.tankConfig.id === state.activeTankId) ?? state.tanks[0]
  );
}

export const simulationService = {
  applyLevelTransition(
    state: AquaSensePersistedState,
    params: {
      nextPct: number;
      nextSupplyStatus: SupplyStatus;
      eventType: WaterEventType;
      eventTitle: string;
      eventDescription: string;
      /** no agrega el evento al historial (las llegadas de un sensor físico vienen del backend) */
      skipEvent?: boolean;
    }
  ): AquaSensePersistedState {
    const current = getActiveTank(state);
    if (current.tankState.sensorStatus === 'sin_conexion') {
      return state;
    }

    const nowIso = new Date().toISOString();
    const capacity = current.tankConfig.capacityLiters;
    const prevPct = current.tankState.levelPct;
    const prevLiters = current.tankState.availableLiters;

    const clampedNextPct = clampPct(params.nextPct);
    const nextLiters = calculateLiters(clampedNextPct, capacity);

    let resolvedSupply = params.nextSupplyStatus;
    if (clampedNextPct >= 100) {
      resolvedSupply = 'tanque_lleno';
    } else if (resolvedSupply === 'tanque_lleno' && clampedNextPct < 100) {
      resolvedSupply = 'sin_entrada';
    }

    const newEvent: WaterEvent = {
      id: createId('evt'),
      timestamp: nowIso,
      type: params.eventType,
      title: params.eventTitle,
      description: params.eventDescription,
      levelPctBefore: prevPct,
      levelPctAfter: clampedNextPct,
      litersBefore: prevLiters,
      litersAfter: nextLiters,
      deltaPct: clampPct(clampedNextPct - prevPct),
      deltaLiters: nextLiters - prevLiters,
      supplyStatus: resolvedSupply,
    };

    const newReading: ReadingPoint = {
      id: createId('rd'),
      timestamp: nowIso,
      levelPct: clampedNextPct,
      liters: nextLiters,
    };

    // Las alertas de un tanque con sensor físico las genera SOLO el backend (se fusionan con mergeBackendAlerts):
    // aquí no se crean alertas locales, para no mezclarlas ni duplicarlas.
    const evaluated =
      current.tankConfig.sensorMode === 'physical'
        ? { alerts: current.alerts, activeConditions: current.activeConditions }
        : evaluateLevelConditions(
            clampedNextPct,
            resolvedSupply,
            current.tankConfig,
            current.alerts,
            current.activeConditions,
            state.alertPreferences,
            nowIso
          );

    return mapActiveTank(state, (unit) => ({
      ...unit,
      tankState: {
        ...unit.tankState,
        levelPct: clampedNextPct,
        availableLiters: nextLiters,
        supplyStatus: resolvedSupply,
        lastReadingAt: nowIso,
      },
      events: params.skipEvent ? unit.events : [newEvent, ...unit.events].slice(0, 180),
      readings: [...unit.readings, newReading].slice(-240),
      alerts: evaluated.alerts.slice(0, 80),
      activeConditions: evaluated.activeConditions,
    }));
  },

  setDirectLevelPct(
    state: AquaSensePersistedState,
    targetPct: number
  ): AquaSensePersistedState {
    const current = getActiveTank(state);
    if (current.tankState.sensorStatus === 'sin_conexion') return state;
    const clamped = clampPct(targetPct);
    const diff = clamped - current.tankState.levelPct;
    if (Math.abs(diff) < 0.5) return state;

    const isFull = clamped >= 100;
    const isLow = clamped <= current.tankConfig.lowThresholdPct;

    return simulationService.applyLevelTransition(state, {
      nextPct: clamped,
      nextSupplyStatus: isFull
        ? 'tanque_lleno'
        : diff > 0
        ? current.tankState.supplyStatus
        : 'sin_entrada',
      eventType: isFull
        ? 'tanque_lleno'
        : isLow && current.tankState.levelPct > current.tankConfig.lowThresholdPct
        ? 'nivel_bajo'
        : 'ajuste_manual',
      eventTitle: isFull
        ? 'Tanque lleno'
        : isLow && current.tankState.levelPct > current.tankConfig.lowThresholdPct
        ? 'Nivel bajo detectado'
        : 'Nivel ajustado en simulador',
      eventDescription: `Nivel ajustado manualmente a ${Math.round(clamped)} %.`,
    });
  },

  simulateWaterArrival(state: AquaSensePersistedState, stepPct = 10): AquaSensePersistedState {
    const current = getActiveTank(state);
    if (current.tankState.sensorStatus === 'sin_conexion') return state;
    if (current.tankState.levelPct >= 100) {
      return simulationService.simulateFullTank(state);
    }

    const targetPct = Math.min(100, current.tankState.levelPct + stepPct);
    const isNowFull = targetPct >= 100;

    return simulationService.applyLevelTransition(state, {
      nextPct: targetPct,
      nextSupplyStatus: isNowFull ? 'tanque_lleno' : 'agua_llegando',
      eventType: isNowFull ? 'tanque_lleno' : 'llegada',
      eventTitle: isNowFull ? 'Tanque lleno' : 'Agua llegando al tanque',
      eventDescription: isNowFull
        ? `El suministro completó el llenado al 100 % (${current.tankConfig.capacityLiters.toLocaleString('en-US')} L).`
        : 'Entrada activa de agua registrada por el sensor simulado.',
    });
  },

  stopWaterSupply(state: AquaSensePersistedState): AquaSensePersistedState {
    const current = getActiveTank(state);
    if (current.tankState.sensorStatus === 'sin_conexion') return state;
    const nowIso = new Date().toISOString();
    const nextSupply: SupplyStatus =
      current.tankState.levelPct >= 100 ? 'tanque_lleno' : 'sin_entrada';

    const updated = mapActiveTank(state, (unit) => ({
      ...unit,
      tankState: {
        ...unit.tankState,
        supplyStatus: nextSupply,
        lastReadingAt: nowIso,
      },
      activeConditions: {
        ...unit.activeConditions,
        llegada: false,
      },
    }));

    return {
      ...updated,
      autoSimulationEnabled: false,
    };
  },

  simulateConsumption(
    state: AquaSensePersistedState,
    dropLiters = 120
  ): AquaSensePersistedState {
    const current = getActiveTank(state);
    if (current.tankState.sensorStatus === 'sin_conexion') return state;

    const capacity = current.tankConfig.capacityLiters;
    const dropPct = (dropLiters / capacity) * 100;
    const targetPct = Math.max(0, current.tankState.levelPct - dropPct);
    const hitLow =
      targetPct <= current.tankConfig.lowThresholdPct &&
      current.tankState.levelPct > current.tankConfig.lowThresholdPct;

    return simulationService.applyLevelTransition(state, {
      nextPct: targetPct,
      nextSupplyStatus: targetPct >= 100 ? 'tanque_lleno' : 'sin_entrada',
      eventType: hitLow ? 'nivel_bajo' : 'consumo',
      eventTitle: hitLow ? 'Nivel bajo detectado' : 'Consumo de agua registrado',
      eventDescription: hitLow
        ? `El consumo redujo la reserva por debajo del límite de ${current.tankConfig.lowThresholdPct} %.`
        : `Se registró un consumo de ${Math.round(dropLiters)} litros.`,
    });
  },

  simulateLowLevel(state: AquaSensePersistedState): AquaSensePersistedState {
    const current = getActiveTank(state);
    if (current.tankState.sensorStatus === 'sin_conexion') return state;
    const targetPct = Math.max(8, Math.min(current.tankConfig.lowThresholdPct - 5, 14));

    return simulationService.applyLevelTransition(state, {
      nextPct: targetPct,
      nextSupplyStatus: 'sin_entrada',
      eventType: 'nivel_bajo',
      eventTitle: 'Alerta de nivel bajo',
      eventDescription: `Reserva crítica por debajo del umbral configurado (${current.tankConfig.lowThresholdPct} %).`,
    });
  },

  simulateFullTank(state: AquaSensePersistedState): AquaSensePersistedState {
    const current = getActiveTank(state);
    if (current.tankState.sensorStatus === 'sin_conexion') return state;

    return simulationService.applyLevelTransition(state, {
      nextPct: 100,
      nextSupplyStatus: 'tanque_lleno',
      eventType: 'tanque_lleno',
      eventTitle: 'Tanque lleno',
      eventDescription: `Capacidad máxima alcanzada (${current.tankConfig.capacityLiters.toLocaleString('en-US')} L).`,
    });
  },

  toggleSensorConnection(state: AquaSensePersistedState): AquaSensePersistedState {
    const current = getActiveTank(state);
    const nowIso = new Date().toISOString();
    const goingOffline = current.tankState.sensorStatus === 'en_linea';

    if (goingOffline) {
      const evaluated = maybeAppendAlert(
        'sensor_sin_conexion',
        current.alerts,
        current.activeConditions,
        state.alertPreferences,
        nowIso
      );

      const offlineEvent: WaterEvent = {
        id: createId('evt'),
        timestamp: nowIso,
        type: 'sensor_sin_conexion',
        title: 'Sensor sin conexión',
        description: 'Se interrumpió la recepción de lecturas simuladas.',
        levelPctBefore: current.tankState.levelPct,
        levelPctAfter: current.tankState.levelPct,
        litersBefore: current.tankState.availableLiters,
        litersAfter: current.tankState.availableLiters,
        deltaPct: 0,
        deltaLiters: 0,
        supplyStatus: current.tankState.supplyStatus,
      };

      const updated = mapActiveTank(state, (unit) => ({
        ...unit,
        tankState: {
          ...unit.tankState,
          sensorStatus: 'sin_conexion',
        },
        events: [offlineEvent, ...unit.events].slice(0, 180),
        alerts: evaluated.alerts.slice(0, 80),
        activeConditions: evaluated.activeConditions,
      }));

      return {
        ...updated,
        autoSimulationEnabled: false,
      };
    }

    const reconnectEvent: WaterEvent = {
      id: createId('evt'),
      timestamp: nowIso,
      type: 'sensor_reconectado',
      title: 'Sensor reconectado',
      description: 'Se reanudó la recepción de lecturas simuladas.',
      levelPctBefore: current.tankState.levelPct,
      levelPctAfter: current.tankState.levelPct,
      litersBefore: current.tankState.availableLiters,
      litersAfter: current.tankState.availableLiters,
      deltaPct: 0,
      deltaLiters: 0,
      supplyStatus: current.tankState.supplyStatus,
    };

    return mapActiveTank(state, (unit) => ({
      ...unit,
      tankState: {
        ...unit.tankState,
        sensorStatus: 'en_linea',
        lastReadingAt: nowIso,
      },
      events: [reconnectEvent, ...unit.events].slice(0, 180),
      activeConditions: {
        ...unit.activeConditions,
        sensor_sin_conexion: false,
      },
    }));
  },

  /**
   * Aplica una lectura que llegó del backend (sensor físico o Wokwi) al tanque indicado.
   * Genera eventos y alertas como cualquier cambio de nivel y guarda el punto en el historial.
   * - `opts.online`: estado del sensor según el backend (si falta, se considera en línea si la lectura tiene < 5 min).
   * - `opts.supply`: estado del suministro que calcula el backend (llegó el agua / tanque lleno / sin agua).
   */
  applyExternalReading(
    state: AquaSensePersistedState,
    tankId: string,
    levelPct: number,
    readingAtIso: string,
    opts: { online?: boolean; supply?: SupplyStatus } = {}
  ): AquaSensePersistedState {
    const unit = state.tanks.find((t) => t.tankConfig.id === tankId);
    if (!unit) return state;
    const next = clampPct(levelPct);
    const diff = next - unit.tankState.levelPct;
    const fresh = opts.online ?? Date.now() - new Date(readingAtIso).getTime() <= 5 * 60 * 1000;
    const sensorStatus = fresh ? 'en_linea' : 'sin_conexion';
    const liters = calculateLiters(next, unit.tankConfig.capacityLiters);

    const withTank = (st: AquaSensePersistedState, fn: (u: TankUnitData) => TankUnitData): AquaSensePersistedState => ({
      ...st,
      tanks: st.tanks.map((t) => (t.tankConfig.id === tankId ? fn(t) : t)),
    });
    // un punto por lectura en la gráfica (sin duplicar la misma lectura)
    const addPoint = (u: TankUnitData): ReadingPoint[] =>
      u.readings.some((r) => r.id === `ext_${readingAtIso}`)
        ? u.readings
        : [...u.readings, { id: `ext_${readingAtIso}`, timestamp: readingAtIso, levelPct: next, liters }].slice(-240);

    // Sin cambio real de nivel: solo se actualiza la hora, el estado del sensor y el suministro
    if (Math.abs(diff) < 0.5) {
      return withTank(state, (u) => ({
        ...u,
        readings: addPoint(u),
        tankState: {
          ...u.tankState,
          sensorStatus,
          lastReadingAt: readingAtIso,
          supplyStatus:
            opts.supply ??
            (u.tankState.supplyStatus === 'agua_llegando' ? (u.tankState.levelPct >= 100 ? 'tanque_lleno' : 'sin_entrada') : u.tankState.supplyStatus),
        },
      }));
    }
    if (!fresh) return withTank(state, (u) => ({ ...u, tankState: { ...u.tankState, sensorStatus } }));

    const { tankConfig } = unit;
    const hitLow = next <= tankConfig.lowThresholdPct && unit.tankState.levelPct > tankConfig.lowThresholdPct;
    const scoped = withTank({ ...state, activeTankId: tankId }, (u) => ({ ...u, tankState: { ...u.tankState, sensorStatus: 'en_linea' } }));
    const result = simulationService.applyLevelTransition(scoped, {
      nextPct: next,
      // El backend solo confirma «llegando» tras varias lecturas al alza: si lo afirma o dice «lleno» se respeta;
      // si dice «sin agua» pero el nivel acaba de subir, manda la inferencia de la app.
      nextSupplyStatus:
        opts.supply && opts.supply !== 'sin_entrada'
          ? opts.supply
          : diff > 0 ? (next >= 100 ? 'tanque_lleno' : 'agua_llegando') : 'sin_entrada',
      eventType: diff > 0 ? (next >= 100 ? 'tanque_lleno' : 'llegada') : hitLow ? 'nivel_bajo' : 'consumo',
      eventTitle: diff > 0 ? (next >= 100 ? 'Tanque lleno' : 'Agua llegando al tanque') : hitLow ? 'Nivel bajo detectado' : 'Consumo de agua registrado',
      eventDescription: `El sensor reporta ${Math.round(next)} % (${diff > 0 ? '+' : ''}${Math.round(diff)} puntos).`,
      skipEvent: diff > 0, // las llegadas y los «tanque lleno» entran como eventos desde el backend (mergeBackendArrivals)
    });
    return withTank({ ...result, activeTankId: state.activeTankId }, (u) => ({
      ...u,
      readings: addPoint({ ...u, readings: u.readings.filter((r) => !r.id.startsWith('rd_') || r.timestamp !== u.tankState.lastReadingAt) }),
      tankState: { ...u.tankState, sensorStatus, lastReadingAt: readingAtIso },
    }));
  },

  runSimulationTick(state: AquaSensePersistedState): AquaSensePersistedState {
    const current = getActiveTank(state);
    if (!state.autoSimulationEnabled || current.tankState.sensorStatus === 'sin_conexion') {
      return state;
    }

    if (current.tankState.supplyStatus === 'agua_llegando') {
      const next = simulationService.simulateWaterArrival(state, 4);
      const nextTank = getActiveTank(next);
      if (nextTank.tankState.levelPct >= 100) {
        return { ...next, autoSimulationEnabled: false };
      }
      return next;
    }

    const dropLiters = Math.max(20, Math.round(current.tankConfig.capacityLiters * 0.02));
    const next = simulationService.simulateConsumption(state, dropLiters);
    const nextTank = getActiveTank(next);
    if (nextTank.tankState.levelPct <= 5) {
      return { ...next, autoSimulationEnabled: false };
    }
    return next;
  },
};
