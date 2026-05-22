/** Estado de un slot tal y como lo devuelve el backend. */
export type SlotState =
  | 'libre'
  | 'ocupado-mio'
  | 'ocupado-otro'
  | 'pasado'
  | 'cooldown';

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

/** Una reserva del usuario, tal y como la devuelve `GET /bookings/mine`. */
export interface MyBooking {
  id: string;
  startsAt: string;
  endsAt: string;
}

export interface MyBookings {
  /** Reservas futuras, ordenadas ascendente. */
  upcoming: MyBooking[];
  /** Reservas de los últimos 7 días, ordenadas descendente. */
  past: MyBooking[];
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

  function listMine(): Promise<MyBookings> {
    return request<MyBookings>('/bookings/mine');
  }

  function cancel(id: string): Promise<void> {
    // `$fetch` infiere tipos de ruta del path; un path dinámico dispara una
    // recursión de tipos infinita. El cast a una ruta literal lo evita.
    return request<void>(`/bookings/${id}` as '/bookings', {
      method: 'DELETE',
    });
  }

  return { getDay, create, listMine, cancel };
}
