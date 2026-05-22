import { addMinutes } from 'date-fns';
import { slotStartsForDate } from './booking-time';
import type { BookingInterval } from './slots';
import { violatesCooldown } from './cooldown';

const DAY = '2026-06-04'; // jueves
const USER = 'user-1';
const OTHER = 'user-2';

// Índices de slot del día: 0 = 08:00, y +30 min por índice.
//   4 = 10:00 · 6 = 11:00 · 8 = 12:00 · 9 = 12:30 · 10 = 13:00 · 11 = 13:30
function at(index: number): Date {
  return slotStartsForDate(DAY)[index];
}

/** Intervalo (una propuesta, sin usuario). */
function interval(index: number, durationMin: number) {
  const startsAt = at(index);
  return { startsAt, endsAt: addMinutes(startsAt, durationMin) };
}

/** Una reserva existente con su usuario. */
function booking(
  index: number,
  durationMin: number,
  userId = USER,
): BookingInterval {
  return { ...interval(index, durationMin), userId };
}

describe('violatesCooldown', () => {
  it('sin reservas del usuario devuelve null', () => {
    expect(violatesCooldown(interval(4, 60), [], USER)).toBeNull();
  });

  it('hacia adelante: reserva adyacente (hueco 0) bloquea', () => {
    const reserva = booking(4, 60); // 10:00–11:00
    // propuesta 11:00–11:30
    expect(violatesCooldown(interval(6, 30), [reserva], USER)).toEqual(reserva);
  });

  it('hacia adelante: hueco de 1h30 bloquea', () => {
    const reserva = booking(4, 60); // 10:00–11:00
    // propuesta 12:30–13:00 → hueco 11:00→12:30 = 1h30
    expect(violatesCooldown(interval(9, 30), [reserva], USER)).toEqual(reserva);
  });

  it('hacia adelante: hueco de exactamente 2h es válido (boundary)', () => {
    const reserva = booking(4, 60); // 10:00–11:00
    // propuesta 13:00–13:30 → hueco 11:00→13:00 = 2h exactas
    expect(violatesCooldown(interval(10, 30), [reserva], USER)).toBeNull();
  });

  it('hacia adelante: hueco mayor que 2h es válido', () => {
    const reserva = booking(4, 60); // 10:00–11:00
    // propuesta 13:30–14:00 → hueco 2h30
    expect(violatesCooldown(interval(11, 30), [reserva], USER)).toBeNull();
  });

  it('hacia atrás: hueco de 1h30 bloquea', () => {
    const reserva = booking(9, 30); // 12:30–13:00
    // propuesta 10:00–11:00 → hueco 11:00→12:30 = 1h30
    expect(violatesCooldown(interval(4, 60), [reserva], USER)).toEqual(reserva);
  });

  it('hacia atrás: hueco de exactamente 2h es válido (boundary)', () => {
    const reserva = booking(10, 30); // 13:00–13:30
    // propuesta 10:00–11:00 → hueco 11:00→13:00 = 2h exactas
    expect(violatesCooldown(interval(4, 60), [reserva], USER)).toBeNull();
  });

  it('hacia atrás: hueco mayor que 2h es válido', () => {
    const reserva = booking(11, 30); // 13:30–14:00
    expect(violatesCooldown(interval(4, 60), [reserva], USER)).toBeNull();
  });

  it('una reserva de otro usuario dentro de la ventana no cuenta', () => {
    const ajena = booking(6, 30, OTHER); // 11:00–11:30 de otro
    // propuesta 10:00–11:00 (adyacente a la ajena)
    expect(violatesCooldown(interval(4, 60), [ajena], USER)).toBeNull();
  });

  it('un solapamiento no es cooldown (eso es SlotOcupado)', () => {
    const reserva = booking(4, 60); // 10:00–11:00
    // propuesta idéntica → solapa, no es cooldown
    expect(violatesCooldown(interval(4, 60), [reserva], USER)).toBeNull();
  });

  it('encadenamiento múltiple: todas con hueco >= 2h devuelve null', () => {
    const reservas = [
      booking(0, 30), // 08:00–08:30 → hueco a 12:00 = 3h30
      booking(14, 30), // 15:00–15:30 → hueco desde 12:30 = 2h30
    ];
    // propuesta 12:00–12:30
    expect(violatesCooldown(interval(8, 30), reservas, USER)).toBeNull();
  });

  it('encadenamiento múltiple: devuelve la reserva que bloquea', () => {
    const lejana = booking(0, 30); // 08:00–08:30 → hueco amplio
    const cercana = booking(12, 30); // 14:00–14:30 → hueco 12:30→14:00 = 1h30
    // propuesta 12:00–12:30
    expect(violatesCooldown(interval(8, 30), [lejana, cercana], USER)).toEqual(
      cercana,
    );
  });

  it('mezcla: ignora la reserva ajena que bloquearía y no falla por la propia lejana', () => {
    const ajenaCercana = booking(9, 30, OTHER); // 12:30–13:00 de otro
    const propiaLejana = booking(0, 30, USER); // 08:00–08:30 propia, hueco amplio
    // propuesta 12:00–12:30
    expect(
      violatesCooldown(interval(8, 30), [ajenaCercana, propiaLejana], USER),
    ).toBeNull();
  });
});
