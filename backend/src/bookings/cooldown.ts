import { addMinutes } from 'date-fns';
import { COOLDOWN_MINUTES } from './booking-config';
import type { TimeInterval } from './booking-time';
import type { BookingInterval } from './slots';

/**
 * Cooldown anti-monopolización: entre dos reservas del mismo usuario debe haber
 * un hueco de al menos 2h. Función pura.
 *
 * Devuelve la reserva propia que bloquea la propuesta, o `null` si ninguna lo
 * hace. Una reserva propia `B` bloquea la propuesta `P` cuando el hueco entre
 * ambas es menor que 2h — un hueco de exactamente 2h es válido. Los
 * solapamientos (eso es `SlotOcupado`) y las reservas de otros usuarios no
 * cuentan.
 */
export function violatesCooldown(
  proposal: TimeInterval,
  bookings: BookingInterval[],
  userId: string,
): BookingInterval | null {
  for (const b of bookings) {
    if (b.userId === userId && withinCooldown(proposal, b)) {
      return b;
    }
  }
  return null;
}

/** True si el hueco entre `proposal` y la reserva `b` es menor que 2h. */
function withinCooldown(proposal: TimeInterval, b: TimeInterval): boolean {
  // `b` termina antes de que empiece `proposal`: hueco = proposal.inicio − b.fin.
  const bBeforeProposal =
    b.endsAt <= proposal.startsAt &&
    proposal.startsAt < addMinutes(b.endsAt, COOLDOWN_MINUTES);
  // `b` empieza después de que termine `proposal`: hueco = b.inicio − proposal.fin.
  const bAfterProposal =
    proposal.endsAt <= b.startsAt &&
    b.startsAt < addMinutes(proposal.endsAt, COOLDOWN_MINUTES);
  return bBeforeProposal || bAfterProposal;
}
