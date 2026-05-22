/** Estado de un slot tal y como lo devuelve el backend (sin cooldown todavía). */
export type SlotState = 'libre' | 'ocupado-mio' | 'ocupado-otro' | 'pasado';

export interface DaySlot {
  startsAt: string;
  endsAt: string;
  state: SlotState;
}

export type DayResponse =
  | { date: string; closed: true; reason: 'weekend' | 'holiday' }
  | { date: string; closed: false; slots: DaySlot[] };

export interface CreateBookingPayload {
  startsAt: string;
  duration: 30 | 60;
}

/**
 * useBookings — acceso a la API de reservas (vista día + crear reserva).
 *
 * Sin estado propio: cada vista mantiene su día y sus slots. Las llamadas pasan
 * por `useApi().request` para heredar credenciales y manejo de 401.
 */
export function useBookings() {
  const { request } = useApi();

  function getDay(date: string): Promise<DayResponse> {
    return request<DayResponse>('/bookings/day', { query: { date } });
  }

  function create(payload: CreateBookingPayload) {
    return request('/bookings', { method: 'POST', body: payload });
  }

  return { getDay, create };
}
