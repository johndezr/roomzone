import { addMinutes } from 'date-fns';
import { SLOT_MINUTES } from './booking-config';
import {
  isWeekend,
  overlaps,
  slotStartsForDate,
  type TimeInterval,
} from './booking-time';
import { violatesCooldown } from './cooldown';

export type SlotState =
  | 'libre'
  | 'ocupado-mio'
  | 'ocupado-otro'
  | 'pasado'
  | 'cooldown';

/** Una reserva existente, con el usuario que la hizo. */
export interface BookingInterval extends TimeInterval {
  userId: string;
}

export interface Slot {
  startsAt: Date;
  endsAt: Date;
  state: SlotState;
}

export interface GenerateSlotsInput {
  /** Día a generar, YYYY-MM-DD en hora de Canarias. */
  date: string;
  /** Reservas que solapan con el día (de cualquier usuario). */
  bookings: BookingInterval[];
  /** Usuario para el que se calcula el estado (distingue mío / de otro). */
  userId: string;
  /** Si el día es festivo en Canarias. */
  isHoliday: boolean;
  /** Si el día tiene un cierre custom registrado por el admin. */
  isCustomClosure?: boolean;
  /** Instante actual. */
  now: Date;
}

export type DaySlots =
  | { closed: true; reason: 'weekend' | 'holiday' | 'custom-closure' }
  | { closed: false; slots: Slot[] };

/**
 * Genera la rejilla de slots de un día con el estado de cada uno para un usuario.
 *
 * Función pura: reservas, festivo y "ahora" llegan por parámetro — sin acceso a
 * BD ni a `Date.now()`. Es el corazón de la vista de reservas.
 */
export function generateSlots(input: GenerateSlotsInput): DaySlots {
  if (isWeekend(input.date)) return { closed: true, reason: 'weekend' };
  if (input.isHoliday) return { closed: true, reason: 'holiday' };
  if (input.isCustomClosure) return { closed: true, reason: 'custom-closure' };

  const slots = slotStartsForDate(input.date).map<Slot>((startsAt) => {
    const endsAt = addMinutes(startsAt, SLOT_MINUTES);
    return {
      startsAt,
      endsAt,
      state: slotState({ startsAt, endsAt }, input),
    };
  });
  return { closed: false, slots };
}

function slotState(slot: TimeInterval, input: GenerateSlotsInput): SlotState {
  // Un slot ya empezado es pasado, aunque estuviera reservado.
  if (slot.startsAt < input.now) return 'pasado';

  const booking = input.bookings.find((b) => overlaps(slot, b));
  if (booking) {
    return booking.userId === input.userId ? 'ocupado-mio' : 'ocupado-otro';
  }
  // Slot libre, salvo que caiga en la ventana de cooldown del propio usuario.
  if (violatesCooldown(slot, input.bookings, input.userId)) {
    return 'cooldown';
  }
  return 'libre';
}
