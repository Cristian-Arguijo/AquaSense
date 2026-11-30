export type AlertSeverity = 'warning' | 'info' | 'success';

export interface DemoAlert {
  id: string;
  title: string;
  description: string;
  time: string;
  severity: AlertSeverity;
  unread?: boolean;
}

export interface LevelReading {
  time: string;
  level: number;
}

export const currentReading = {
  level: 72,
  capacity: 850,
  updatedAt: 'Hoy, 10:42 a. m.',
  tankName: 'Tinaco principal',
  connection: 'Conectado',
} as const;

export const demoAlerts: DemoAlert[] = [
  { id: 'low-level', title: 'Nivel bajo', description: 'El nivel descendió por debajo del 25%.', time: 'Ayer, 6:18 p. m.', severity: 'warning', unread: true },
  { id: 'refill', title: 'Tinaco en llenado', description: 'El nivel está aumentando con normalidad.', time: 'Ayer, 2:05 p. m.', severity: 'info' },
  { id: 'connection', title: 'Sensor conectado', description: 'La lectura del sensor se recibió correctamente.', time: 'Lun, 8:30 a. m.', severity: 'success' },
];

export const weeklyReadings: LevelReading[] = [
  { time: 'Lun', level: 56 }, { time: 'Mar', level: 68 }, { time: 'Mié', level: 61 },
  { time: 'Jue', level: 79 }, { time: 'Vie', level: 70 }, { time: 'Sáb', level: 86 }, { time: 'Dom', level: 72 },
];

export const demoHistory = [
  { time: 'Hoy, 10:42 a. m.', event: 'Lectura registrada', value: '72%', tone: 'success' as const },
  { time: 'Hoy, 9:42 a. m.', event: 'Lectura registrada', value: '69%', tone: 'success' as const },
  { time: 'Hoy, 8:42 a. m.', event: 'Lectura registrada', value: '65%', tone: 'success' as const },
  { time: 'Ayer, 6:18 p. m.', event: 'Alerta de nivel bajo', value: '24%', tone: 'warning' as const },
];
