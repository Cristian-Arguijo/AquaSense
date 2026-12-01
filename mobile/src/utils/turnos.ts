import type { WaterEvent } from '../types/aquasense';

export interface Turno {
  start: string;
  end: string;
  liters: number;
  maxPct: number;
}

const GAP_MS = 8 * 60 * 60 * 1000;

/**
 * Agrupa los eventos de entrada de agua (llegada / tanque lleno con aumento de nivel)
 * en "turnos": cada llegada del servicio, aunque se registre en varias lecturas.
 * Devuelve los turnos del más reciente al más antiguo.
 */
export function computeTurnos(events: WaterEvent[]): Turno[] {
  const inflow = events
    .filter((e) => (e.type === 'llegada' || e.type === 'tanque_lleno') && e.deltaLiters > 0)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const turnos: Turno[] = [];
  for (const e of inflow) {
    const t = new Date(e.timestamp).getTime();
    const last = turnos[turnos.length - 1];
    if (last && t - new Date(last.end).getTime() <= GAP_MS) {
      last.end = e.timestamp;
      last.liters += e.deltaLiters;
      last.maxPct = Math.max(last.maxPct, e.levelPctAfter);
    } else {
      turnos.push({ start: e.timestamp, end: e.timestamp, liters: e.deltaLiters, maxPct: e.levelPctAfter });
    }
  }
  return turnos.reverse();
}

/** Intervalo promedio entre llegadas, en días (null si hay menos de 2 turnos) */
export function averageIntervalDays(turnos: Turno[]): number | null {
  if (turnos.length < 2) return null;
  const spans: number[] = [];
  for (let i = 0; i < turnos.length - 1; i++) {
    spans.push(new Date(turnos[i].start).getTime() - new Date(turnos[i + 1].start).getTime());
  }
  const avg = spans.reduce((a, b) => a + b, 0) / spans.length;
  return Math.round((avg / 86_400_000) * 10) / 10;
}

/** Turnos consecutivos (desde el más reciente) en los que el tanque llegó a ≥ 90 % */
export function streak(turnos: Turno[]): number {
  let n = 0;
  for (const t of turnos) {
    if (t.maxPct >= 90) n++;
    else break;
  }
  return n;
}

/** Duración legible; null si el turno se registró en una sola lectura (menos de 5 min) */
export function formatDuration(startIso: string, endIso: string): string | null {
  const mins = Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000);
  if (mins < 5) return null;
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
