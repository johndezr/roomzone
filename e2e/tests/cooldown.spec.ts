import { test, expect, type APIRequestContext } from '@playwright/test';

/**
 * E2E de la feature 07 — cooldown de 2h.
 *
 * El test de API ejercita el stack completo (HTTP → NestJS → validación →
 * Prisma → Postgres). El test de UI comprueba el render de la vista día (SSR,
 * no depende de la hidratación). Cada test limpia las reservas que crea.
 */

const BACKEND = 'http://localhost:3001/api/v1';
const ADMIN = { email: 'admin@roomzone.local', password: 'ChangeMeAdmin1!' };
const COOLDOWN_TEXT = 'Bloqueado: cooldown 2h';

interface DaySlot {
  startsAt: string;
  endsAt: string;
  state: string;
}
type DayResponse =
  | { date: string; closed: true; reason: string }
  | { date: string; closed: false; slots: DaySlot[] };

async function login(api: APIRequestContext) {
  const res = await api.post(`${BACKEND}/auth/login`, { data: ADMIN });
  expect(res.status(), 'login admin').toBe(200);
}

async function getDay(api: APIRequestContext, date: string): Promise<DayResponse> {
  const res = await api.get(`${BACKEND}/bookings/day`, { params: { date } });
  expect(res.ok(), `GET /bookings/day?date=${date}`).toBeTruthy();
  return res.json();
}

function createBooking(api: APIRequestContext, startsAt: string, duration: number) {
  return api.post(`${BACKEND}/bookings`, { data: { startsAt, duration } });
}

async function deleteBooking(api: APIRequestContext, id: string) {
  await api.delete(`${BACKEND}/bookings/${id}`); // 404 si ya no existe: inocuo
}

/** Fecha YYYY-MM-DD a `offset` días de hoy. */
function dayOffset(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

/** Primer índice de una racha de `n` slots libres consecutivos, o -1. */
function freeRun(slots: DaySlot[], n: number): number {
  for (let i = 0; i + n <= slots.length; i++) {
    if (slots.slice(i, i + n).every((s) => s.state === 'libre')) return i;
  }
  return -1;
}

test.describe('Feature 07 — cooldown de 2h', () => {
  test('el backend bloquea la reserva adyacente, respeta el límite de 2h y la libera al cancelar', async ({
    request,
  }) => {
    await login(request);

    // Un día laborable abierto con 7 slots libres consecutivos: reserva de
    // 60 min + hueco + slot a 2h exactas del fin.
    let date = '';
    let start = -1;
    let slots: DaySlot[] = [];
    for (let offset = 10; offset <= 28 && start === -1; offset++) {
      const day = await getDay(request, dayOffset(offset));
      if (day.closed) continue;
      const i = freeRun(day.slots, 7);
      if (i !== -1) {
        date = day.date;
        start = i;
        slots = day.slots;
      }
    }
    expect(start, 'día con 7 slots libres consecutivos').toBeGreaterThanOrEqual(0);
    test.info().annotations.push({ type: 'día de prueba', description: date });

    const created: string[] = [];
    try {
      // Reserva de 60 min: ocupa [start, start+1], termina en slots[start+2].
      const r1 = await createBooking(request, slots[start].startsAt, 60);
      expect(r1.status(), 'crear reserva de 60 min').toBe(201);
      const id1: string = (await r1.json()).id;
      created.push(id1);

      // Reserva inmediatamente posterior (hueco 0) → rechazada por cooldown.
      const adj = await createBooking(request, slots[start + 2].startsAt, 30);
      expect(adj.status(), 'reserva adyacente rechazada con 400').toBe(400);
      const adjBody = await adj.json();
      expect(adjBody.code, 'código de error de cooldown').toBe('COOLDOWN_ACTIVE');
      expect(adjBody.message, 'mensaje de cooldown').toMatch(/cooldown/i);

      // A 2h exactas del fin → aceptada (boundary).
      const r2h = await createBooking(request, slots[start + 6].startsAt, 30);
      expect(r2h.status(), 'reserva a 2h exactas aceptada').toBe(201);
      created.push((await r2h.json()).id);

      // Cancelar la reserva de 60 min libera su cooldown.
      await deleteBooking(request, created[1]); // la de 2h, para que no estorbe
      await deleteBooking(request, id1); // la de 60 min
      const retry = await createBooking(request, slots[start + 2].startsAt, 30);
      expect(retry.status(), 'tras cancelar, la adyacente ya se acepta').toBe(201);
      created.push((await retry.json()).id);
    } finally {
      for (const id of created) await deleteBooking(request, id);
    }
  });

  test('la vista de día muestra los slots en cooldown con su aviso', async ({
    page,
    context,
  }) => {
    await login(context.request);

    const today = dayOffset(0);
    const day = await getDay(context.request, today);
    test.skip(day.closed, 'hoy el coworking está cerrado');
    if (day.closed) return;

    const created: string[] = [];
    try {
      // Si hoy aún no hay slots en cooldown, los provocamos reservando 30 min
      // en un slot libre (el siguiente quedará en cooldown).
      if (!day.slots.some((s) => s.state === 'cooldown')) {
        const start = freeRun(day.slots, 2);
        test.skip(
          start === -1,
          'hoy no hay cooldown ni 2 slots libres para provocarlo',
        );
        const r = await createBooking(
          context.request,
          day.slots[start].startsAt,
          30,
        );
        expect(r.status(), 'crear reserva de 30 min hoy').toBe(201);
        created.push((await r.json()).id);
      }

      await page.goto('/reservar');
      await expect(page.getByText(COOLDOWN_TEXT).first()).toBeVisible();
    } finally {
      for (const id of created) await deleteBooking(context.request, id);
    }
  });
});
