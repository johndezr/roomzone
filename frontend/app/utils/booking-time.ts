import { addDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';

/** Zona horaria fija de la sala — toda hora se muestra aquí, no en la del navegador. */
export const TIMEZONE = 'Atlantic/Canary';

/** Fecha de hoy (YYYY-MM-DD) en hora de Canarias. */
export function todayInCanary(): string {
  return formatInTimeZone(new Date(), TIMEZONE, 'yyyy-MM-dd');
}

/** Suma (o resta) días naturales a una fecha YYYY-MM-DD. */
export function shiftDay(date: string, days: number): string {
  return format(addDays(calendarDate(date), days), 'yyyy-MM-dd');
}

/** Cabecera legible de un día: "Lunes 18 mayo". */
export function formatDayHeading(date: string): string {
  const text = format(calendarDate(date), "EEEE d LLLL", { locale: es });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Hora de pared de un instante ISO, en Canarias: "08:30". */
export function formatTime(iso: string): string {
  return formatInTimeZone(new Date(iso), TIMEZONE, 'HH:mm');
}

/** Rango de un slot: "08:00 – 08:30". */
export function formatSlotRange(startsAt: string, endsAt: string): string {
  return `${formatTime(startsAt)} – ${formatTime(endsAt)}`;
}

/** Fecha compacta de un instante ISO, en Canarias: "Mar 19 may". */
export function formatCompactDate(iso: string): string {
  const text = formatInTimeZone(new Date(iso), TIMEZONE, 'EEE d LLL', {
    locale: es,
  }).replace('.', '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Día largo de un instante ISO, en Canarias, sin capitalizar: "martes 19 mayo". */
export function formatLongDate(iso: string): string {
  return formatInTimeZone(new Date(iso), TIMEZONE, 'EEEE d LLLL', {
    locale: es,
  });
}

/** Próximo día entre semana (salta sábado y domingo). */
export function nextWeekday(date: string): string {
  let next = shiftDay(date, 1);
  while (isWeekend(next)) next = shiftDay(next, 1);
  return next;
}

/** True si la fecha YYYY-MM-DD cae en sábado o domingo. */
function isWeekend(date: string): boolean {
  const day = calendarDate(date).getDay();
  return day === 0 || day === 6;
}

/** Construye un Date a mediodía del día indicado — evita saltos por DST al formatear. */
function calendarDate(date: string): Date {
  return new Date(`${date}T12:00:00`);
}
