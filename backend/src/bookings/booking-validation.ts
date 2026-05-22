import { addDays, addMinutes } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { ALLOWED_DURATIONS, MAX_FUTURE_DAYS, TIMEZONE } from './booking-config';
import {
  closingInstant,
  isWeekend,
  overlaps,
  slotStartsForDate,
} from './booking-time';
import { violatesCooldown } from './cooldown';
import type { BookingInterval } from './slots';

export type BookingError =
  | 'SlotEnPasado'
  | 'FueraDeHorario'
  | 'DiaCerrado'
  | 'SlotOcupado'
  | 'MasDe30DiasEnFuturo'
  | 'CooldownActivo';

export interface BookingProposal {
  startsAt: Date;
  durationMinutes: number;
}

export interface ValidateBookingInput {
  proposal: BookingProposal;
  /** Reservas existentes del mismo día (de cualquier usuario). */
  dayBookings: BookingInterval[];
  /** Usuario que reserva — necesario para evaluar su cooldown. */
  userId: string;
  isHoliday: boolean;
  now: Date;
}

export type ValidateResult =
  | { ok: true }
  | { ok: false; error: 'CooldownActivo'; cooldownBooking: BookingInterval }
  | { ok: false; error: Exclude<BookingError, 'CooldownActivo'> };

/**
 * Valida una reserva propuesta. Función pura — sin BD, sin `Date.now()`.
 *
 * El orden de comprobación fija la prioridad cuando varios errores aplican:
 * día cerrado → pasado → fuera de antelación → fuera de horario → ocupado →
 * cooldown.
 */
export function validateBooking(input: ValidateBookingInput): ValidateResult {
  const { startsAt, durationMinutes } = input.proposal;
  const endsAt = addMinutes(startsAt, durationMinutes);
  const date = formatInTimeZone(startsAt, TIMEZONE, 'yyyy-MM-dd');

  if (isWeekend(date) || input.isHoliday) {
    return { ok: false, error: 'DiaCerrado' };
  }
  if (startsAt < input.now) {
    return { ok: false, error: 'SlotEnPasado' };
  }
  if (startsAt > addDays(input.now, MAX_FUTURE_DAYS)) {
    return { ok: false, error: 'MasDe30DiasEnFuturo' };
  }
  if (!isWithinSchedule(startsAt, endsAt, durationMinutes, date)) {
    return { ok: false, error: 'FueraDeHorario' };
  }
  if (input.dayBookings.some((b) => overlaps({ startsAt, endsAt }, b))) {
    return { ok: false, error: 'SlotOcupado' };
  }
  const cooldownBooking = violatesCooldown(
    { startsAt, endsAt },
    input.dayBookings,
    input.userId,
  );
  if (cooldownBooking) {
    return { ok: false, error: 'CooldownActivo', cooldownBooking };
  }
  return { ok: true };
}

/** True si la reserva encaja en la rejilla y horario operativo del día. */
function isWithinSchedule(
  startsAt: Date,
  endsAt: Date,
  durationMinutes: number,
  date: string,
): boolean {
  const durationOk = (ALLOWED_DURATIONS as readonly number[]).includes(
    durationMinutes,
  );
  const alignedToGrid = slotStartsForDate(date).some(
    (s) => s.getTime() === startsAt.getTime(),
  );
  const endsBeforeClosing = endsAt <= closingInstant(date);
  return durationOk && alignedToGrid && endsBeforeClosing;
}
