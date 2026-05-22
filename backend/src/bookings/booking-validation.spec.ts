import { addMinutes, subDays } from 'date-fns';
import { slotStartsForDate } from './booking-time';
import type { BookingInterval } from './slots';
import { validateBooking } from './booking-validation';

const WEEKDAY = '2026-06-04'; // jueves
const SATURDAY = '2026-06-06';
const FAR_WEEKDAY = '2026-09-03'; // jueves, a más de 30 días

const BEFORE = new Date('2026-06-01T00:00:00Z'); // antes del día de prueba
const AFTER = new Date('2026-06-10T00:00:00Z'); // después del día de prueba

const USER = 'user-1';
const OTHER = 'user-2';

/** Inicio del slot `index` de un día. */
function slot(date: string, index: number): Date {
  return slotStartsForDate(date)[index];
}

function booking(
  date: string,
  index: number,
  durationMin: number,
  userId: string = USER,
): BookingInterval {
  const startsAt = slot(date, index);
  return { startsAt, endsAt: addMinutes(startsAt, durationMin), userId };
}

describe('validateBooking', () => {
  it('acepta un slot de 30 min válido, futuro y libre en día laborable', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 0), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: true });
  });

  it('acepta una reserva de 60 min que termina justo al cierre (18:00–19:00)', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 20), durationMinutes: 60 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: true });
  });

  it('rechaza con DiaCerrado si el día es fin de semana', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(SATURDAY, 0), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'DiaCerrado' });
  });

  it('rechaza con DiaCerrado si el día es festivo', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 0), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: true,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'DiaCerrado' });
  });

  it('rechaza con SlotEnPasado si el inicio es anterior a ahora', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 0), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: AFTER,
    });
    expect(result).toEqual({ ok: false, error: 'SlotEnPasado' });
  });

  it('rechaza con MasDe30DiasEnFuturo si la reserva supera la antelación máxima', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(FAR_WEEKDAY, 0), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'MasDe30DiasEnFuturo' });
  });

  it('acepta una reserva exactamente a 30 días de antelación (límite incluido)', () => {
    const startsAt = slot(WEEKDAY, 0);
    const result = validateBooking({
      proposal: { startsAt, durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: subDays(startsAt, 30), // ahora == startsAt - 30 días exactos
    });
    expect(result).toEqual({ ok: true });
  });

  it('rechaza con MasDe30DiasEnFuturo un slot 30 min más allá del límite de 30 días', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 1), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: subDays(slot(WEEKDAY, 0), 30), // límite cae justo en el slot 0
    });
    expect(result).toEqual({ ok: false, error: 'MasDe30DiasEnFuturo' });
  });

  it('rechaza con FueraDeHorario si el inicio no está alineado a la rejilla', () => {
    const result = validateBooking({
      proposal: { startsAt: addMinutes(slot(WEEKDAY, 0), 15), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'FueraDeHorario' });
  });

  it('rechaza con FueraDeHorario si el inicio es anterior a la apertura', () => {
    const result = validateBooking({
      proposal: { startsAt: addMinutes(slot(WEEKDAY, 0), -30), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'FueraDeHorario' });
  });

  it('rechaza con FueraDeHorario una reserva de 60 min que se pasa del cierre (18:30)', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 21), durationMinutes: 60 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'FueraDeHorario' });
  });

  it('rechaza con FueraDeHorario una duración no permitida', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 0), durationMinutes: 45 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'FueraDeHorario' });
  });

  it('rechaza con SlotOcupado si solapa con una reserva existente', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 0), durationMinutes: 30 },
      dayBookings: [booking(WEEKDAY, 0, 30)],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'SlotOcupado' });
  });

  it('día cerrado tiene prioridad sobre slot en pasado', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(SATURDAY, 0), durationMinutes: 30 },
      dayBookings: [],
      userId: USER,
      isHoliday: false,
      now: AFTER,
    });
    expect(result).toEqual({ ok: false, error: 'DiaCerrado' });
  });

  it('rechaza con CooldownActivo si hay una reserva propia adyacente', () => {
    const propia = booking(WEEKDAY, 4, 60, USER); // 10:00–11:00
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 6), durationMinutes: 30 }, // 11:00–11:30
      dayBookings: [propia],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({
      ok: false,
      error: 'CooldownActivo',
      cooldownBooking: propia,
    });
  });

  it('acepta una reserva con hueco de exactamente 2h respecto a una propia', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 10), durationMinutes: 30 }, // 13:00–13:30
      dayBookings: [booking(WEEKDAY, 4, 60, USER)], // 10:00–11:00
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: true });
  });

  it('una reserva adyacente de otro usuario no dispara cooldown', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 6), durationMinutes: 30 }, // 11:00–11:30
      dayBookings: [booking(WEEKDAY, 4, 60, OTHER)], // 10:00–11:00 de otro
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: true });
  });

  it('SlotOcupado tiene prioridad sobre CooldownActivo', () => {
    const result = validateBooking({
      proposal: { startsAt: slot(WEEKDAY, 4), durationMinutes: 30 }, // 10:00–10:30
      dayBookings: [
        booking(WEEKDAY, 4, 30, USER), // 10:00–10:30 — solapa la propuesta
        booking(WEEKDAY, 8, 30, USER), // 12:00–12:30 — dentro del cooldown
      ],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ ok: false, error: 'SlotOcupado' });
  });
});
