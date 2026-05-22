import { test, expect, type APIRequestContext } from '@playwright/test';

/**
 * E2E — Feature 08: concurrencia de reservas.
 *
 * Test de API: dos POST /bookings simultáneos sobre el mismo slot con
 * Promise.all — solo uno gana, el otro recibe 409 SLOT_TAKEN.
 *
 * No hay test de UI de dos browsers simultáneos porque la hidratación de
 * Vue 4 + shadcn-vue + reka-ui bloquea los clicks en E2E (documentado desde
 * 0.2.0). La cobertura de UI se obtiene revisando el manejo de 409 en
 * reservar.vue + los tests unitarios del backend.
 */

const BACKEND = 'http://localhost:3001/api/v1';
const ADMIN = { email: 'admin@roomzone.local', password: 'ChangeMeAdmin1!' };

interface DaySlot {
  startsAt: string;
  state: string;
}
type DayResponse =
  | { date: string; closed: true; reason: string }
  | { date: string; closed: false; slots: DaySlot[] };

async function login(api: APIRequestContext) {
  const res = await api.post(`${BACKEND}/auth/login`, { data: ADMIN });
  expect(res.status(), 'login').toBe(200);
}

function createBooking(api: APIRequestContext, startsAt: string, duration: number) {
  return api.post(`${BACKEND}/bookings`, { data: { startsAt, duration } });
}

async function deleteBooking(api: APIRequestContext, id: string) {
  await api.delete(`${BACKEND}/bookings/${id}`);
}

/** Fecha YYYY-MM-DD a `offset` días de hoy. */
function dayOffset(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

/** Primer slot libre de `day`, o null. */
function firstFreeSlot(day: DayResponse): string | null {
  if (day.closed) return null;
  return day.slots.find((s) => s.state === 'libre')?.startsAt ?? null;
}

test.describe('Feature 08 — concurrencia de reservas', () => {
  test('dos POST concurrentes sobre el mismo slot: uno gana (201), el otro pierde (409 SLOT_TAKEN)', async ({
    request,
  }) => {
    await login(request);

    // Busca un día laborable con al menos un slot libre.
    let slotIso: string | null = null;
    for (let offset = 10; offset <= 28 && !slotIso; offset++) {
      const date = dayOffset(offset);
      const res = await request.get(`${BACKEND}/bookings/day`, { params: { date } });
      expect(res.ok(), `GET /bookings/day?date=${date}`).toBeTruthy();
      const day: DayResponse = await res.json();
      slotIso = firstFreeSlot(day);
    }
    expect(slotIso, 'slot libre encontrado').not.toBeNull();

    const created: string[] = [];
    try {
      // Dos POST simultáneos sobre el mismo slot.
      const [r1, r2] = await Promise.all([
        createBooking(request, slotIso!, 30),
        createBooking(request, slotIso!, 30),
      ]);

      const statuses = [r1.status(), r2.status()].sort();
      expect(statuses, 'un 201 y un 409').toEqual([201, 409]);

      // El ganador devuelve la reserva creada.
      const winner = r1.status() === 201 ? r1 : r2;
      const winnerBody = await winner.json();
      expect(winnerBody.id, 'reserva con id').toBeTruthy();
      created.push(winnerBody.id);

      // El perdedor devuelve 409 con código SLOT_TAKEN.
      const loser = r1.status() === 409 ? r1 : r2;
      const loserBody = await loser.json();
      expect(loserBody.code ?? loserBody.error, 'código SLOT_TAKEN').toMatch(/SLOT_TAKEN/i);
    } finally {
      for (const id of created) await deleteBooking(request, id);
    }
  });
});
