import { fromZonedTime } from 'date-fns-tz';
import {
  CLOSING_HOUR,
  OPENING_HOUR,
  SLOT_MINUTES,
  SLOTS_PER_DAY,
  TIMEZONE,
} from './booking-config';

/** Intervalo temporal genérico — una reserva existente o un slot. */
export interface TimeInterval {
  startsAt: Date;
  endsAt: Date;
}

/** True si `date` (YYYY-MM-DD) cae en sábado o domingo. */
export function isWeekend(date: string): boolean {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

/** Instante UTC en que abre la sala ese día (08:00 hora de Canarias). */
export function openingInstant(date: string): Date {
  return zonedClock(date, OPENING_HOUR, 0);
}

/** Instante UTC en que cierra la sala ese día (19:00 hora de Canarias). */
export function closingInstant(date: string): Date {
  return zonedClock(date, CLOSING_HOUR, 0);
}

/** Los instantes de inicio de cada slot del día, en orden (8:00 … 18:30). */
export function slotStartsForDate(date: string): Date[] {
  const starts: Date[] = [];
  for (let i = 0; i < SLOTS_PER_DAY; i++) {
    const minutes = OPENING_HOUR * 60 + i * SLOT_MINUTES;
    starts.push(zonedClock(date, Math.floor(minutes / 60), minutes % 60));
  }
  return starts;
}

/** True si los intervalos [aStart, aEnd) y [bStart, bEnd) se solapan. */
export function overlaps(a: TimeInterval, b: TimeInterval): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}

/** Convierte una hora de pared de Canarias a su instante UTC absoluto. */
function zonedClock(date: string, hour: number, minute: number): Date {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return fromZonedTime(`${date}T${hh}:${mm}:00`, TIMEZONE);
}
