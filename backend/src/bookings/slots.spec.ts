import { addMinutes } from 'date-fns';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { TIMEZONE } from './booking-config';
import { slotStartsForDate } from './booking-time';
import { generateSlots, type BookingInterval } from './slots';

const WEEKDAY = '2026-06-04'; // jueves
const SATURDAY = '2026-06-06';
const SUNDAY = '2026-06-07';
const USER = 'user-1';
const OTHER = 'user-2';

const BEFORE = new Date('2026-06-01T00:00:00Z'); // antes de abrir el día
const AFTER = new Date('2026-06-10T00:00:00Z'); // después de cerrar el día

/** Construye una reserva alineada al slot `index` del día. */
function booking(
  date: string,
  index: number,
  durationMin: number,
  userId: string,
): BookingInterval {
  const startsAt = slotStartsForDate(date)[index];
  return { startsAt, endsAt: addMinutes(startsAt, durationMin), userId };
}

describe('generateSlots', () => {
  it('un día laborable sin reservas devuelve 22 slots, todos libres', () => {
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result.closed).toBe(false);
    if (result.closed) return;
    expect(result.slots).toHaveLength(22);
    expect(result.slots.every((s) => s.state === 'libre')).toBe(true);
  });

  it('el sábado está cerrado por fin de semana', () => {
    const result = generateSlots({
      date: SATURDAY,
      bookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ closed: true, reason: 'weekend' });
  });

  it('el domingo está cerrado por fin de semana', () => {
    const result = generateSlots({
      date: SUNDAY,
      bookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    expect(result).toEqual({ closed: true, reason: 'weekend' });
  });

  it('un festivo en día laborable está cerrado por festivo', () => {
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [],
      userId: USER,
      isHoliday: true,
      now: BEFORE,
    });
    expect(result).toEqual({ closed: true, reason: 'holiday' });
  });

  it('el fin de semana tiene prioridad sobre el flag de festivo', () => {
    const result = generateSlots({
      date: SATURDAY,
      bookings: [],
      userId: USER,
      isHoliday: true,
      now: BEFORE,
    });
    expect(result).toEqual({ closed: true, reason: 'weekend' });
  });

  it('un día completamente pasado marca todos los slots como pasado', () => {
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [],
      userId: USER,
      isHoliday: false,
      now: AFTER,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots.every((s) => s.state === 'pasado')).toBe(true);
  });

  it('marca el slot reservado por otro usuario como ocupado-otro', () => {
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [booking(WEEKDAY, 0, 30, OTHER)],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots[0].state).toBe('ocupado-otro');
    expect(result.slots[1].state).toBe('libre');
  });

  it('marca el slot reservado por el propio usuario como ocupado-mio', () => {
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [booking(WEEKDAY, 0, 30, USER)],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots[0].state).toBe('ocupado-mio');
  });

  it('una reserva de 60 min ocupa dos slots consecutivos', () => {
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [booking(WEEKDAY, 0, 60, USER)],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots[0].state).toBe('ocupado-mio');
    expect(result.slots[1].state).toBe('ocupado-mio');
    // El slot 2 ya no está ocupado; queda en cooldown por la reserva propia.
    expect(result.slots[2].state).toBe('cooldown');
  });

  it('con "ahora" a mitad de día, los slots ya empezados son pasado y el resto libre', () => {
    const now = fromZonedTime(`${WEEKDAY}T12:00:00`, TIMEZONE);
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [],
      userId: USER,
      isHoliday: false,
      now,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots.filter((s) => s.state === 'pasado')).toHaveLength(8);
    expect(result.slots.filter((s) => s.state === 'libre')).toHaveLength(14);
  });

  it('el primer slot empieza a las 08:00 y el último a las 18:30 hora de Canarias', () => {
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    const first = result.slots[0];
    const last = result.slots[result.slots.length - 1];
    expect(formatInTimeZone(first.startsAt, TIMEZONE, 'HH:mm')).toBe('08:00');
    expect(formatInTimeZone(last.startsAt, TIMEZONE, 'HH:mm')).toBe('18:30');
    expect(formatInTimeZone(last.endsAt, TIMEZONE, 'HH:mm')).toBe('19:00');
  });

  it('un slot pasado reservado por el usuario se muestra como pasado, no como ocupado-mio', () => {
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [booking(WEEKDAY, 0, 30, USER)],
      userId: USER,
      isHoliday: false,
      now: AFTER,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots[0].state).toBe('pasado');
  });

  it('marca con cooldown los slots libres dentro de la ventana de 2h del usuario', () => {
    // Reserva propia 10:00–11:00 (slots 4 y 5).
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [booking(WEEKDAY, 4, 60, USER)],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots[4].state).toBe('ocupado-mio');
    expect(result.slots[6].state).toBe('cooldown'); // 11:00, hueco 0
    expect(result.slots[9].state).toBe('cooldown'); // 12:30, hueco 1h30
    expect(result.slots[10].state).toBe('libre'); // 13:00, hueco 2h exactas
  });

  it('el cooldown solo afecta al propio usuario, no por reservas de otros', () => {
    // Reserva 10:00–11:00 de OTRO usuario.
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [booking(WEEKDAY, 4, 60, OTHER)],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots[6].state).toBe('libre');
  });

  it('el cooldown también se aplica a slots anteriores a una reserva del usuario', () => {
    // Reserva propia 12:30–13:00 (slot 9).
    const result = generateSlots({
      date: WEEKDAY,
      bookings: [booking(WEEKDAY, 9, 30, USER)],
      userId: USER,
      isHoliday: false,
      now: BEFORE,
    });
    if (result.closed) throw new Error('no debería estar cerrado');
    expect(result.slots[6].state).toBe('cooldown'); // 11:00–11:30, hueco 1h
    expect(result.slots[2].state).toBe('libre'); // 09:00–09:30, hueco 3h
  });
});
