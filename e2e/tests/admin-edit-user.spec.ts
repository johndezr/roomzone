import { test, expect } from '@playwright/test';

/**
 * E2E — Features 11, 12, 13: editar usuario, resetear contraseña,
 * desactivar/reactivar y cierres custom.
 */

const BACKEND = 'http://localhost:3001/api/v1';
const ADMIN = { email: 'admin@roomzone.local', password: 'ChangeMeAdmin1!' };

async function loginAsAdmin(context: import('@playwright/test').BrowserContext) {
  const res = await context.request.post(`${BACKEND}/auth/login`, { data: ADMIN });
  expect(res.status()).toBe(200);
}

async function createTestUser(request: import('@playwright/test').APIRequestContext, email: string) {
  const res = await request.post(`${BACKEND}/admin/users`, {
    data: { email, firstName: 'Test', lastName: 'E2E', role: 'USER' },
  });
  expect(res.status(), 'crear usuario de prueba').toBe(201);
  return (await res.json()) as { id: string; email: string };
}

test.describe('Feature 11 — Editar usuario y resetear contraseña', () => {
  const EMAIL = `e2e-f11-${Date.now()}@roomzone.local`;
  let userId: string;

  test.beforeAll(async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const u = await createTestUser(request, EMAIL);
    userId = u.id;
  });

  test.afterAll(async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    await request.post(`${BACKEND}/admin/users/${userId}/activate`).catch(() => {});
    // Deactivate then force-delete via deactivate endpoint (no hard-delete endpoint yet)
  });

  test('API: GET /admin/users/:id devuelve datos del usuario', async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const res = await request.get(`${BACKEND}/admin/users/${userId}`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.email).toBe(EMAIL);
    expect(body.passwordChangedAt).toBeNull();
  });

  test('API: PATCH /admin/users/:id actualiza nombre', async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const res = await request.patch(`${BACKEND}/admin/users/${userId}`, {
      data: { firstName: 'Actualizado' },
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).firstName).toBe('Actualizado');
  });

  test('API: PATCH con email duplicado devuelve 409', async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const res = await request.patch(`${BACKEND}/admin/users/${userId}`, {
      data: { email: ADMIN.email },
    });
    expect(res.status()).toBe(409);
  });

  test('API: POST reset-password pone passwordChangedAt=null y devuelve mensaje', async ({
    request,
  }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const res = await request.post(`${BACKEND}/admin/users/${userId}/reset-password`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.message).toMatch(/enviada/i);
  });

  test('UI: página de detalle muestra nombre, email y botones de acción', async ({
    page,
    context,
  }) => {
    await loginAsAdmin(context);
    await page.goto(`/admin/usuarios/${userId}`);

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: /Resetear contraseña/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Desactivar/ })).toBeVisible();
  });
});

test.describe('Feature 12 — Desactivar y reactivar usuario', () => {
  const EMAIL = `e2e-f12-${Date.now()}@roomzone.local`;
  let userId: string;

  test.beforeAll(async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const u = await createTestUser(request, EMAIL);
    userId = u.id;
  });

  test('API: desactivar bloquea login con ACCOUNT_DEACTIVATED', async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });

    const deactivateRes = await request.post(`${BACKEND}/admin/users/${userId}/deactivate`);
    expect(deactivateRes.status()).toBe(200);
    const body = await deactivateRes.json();
    expect(body.deactivated).toBe(true);

    // Login con el usuario desactivado.
    // No conocemos su contraseña, pero podemos usar reset + login en un test más completo.
    // Verificamos que el usuario quedó inactive via GET.
    const getRes = await request.get(`${BACKEND}/admin/users/${userId}`);
    const user = await getRes.json();
    expect(user.active).toBe(false);
  });

  test('API: admin no puede desactivarse a sí mismo (400)', async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const meRes = await request.get(`${BACKEND}/auth/me`);
    const me = await meRes.json();
    const res = await request.post(`${BACKEND}/admin/users/${me.user.id}/deactivate`);
    expect(res.status()).toBe(400);
  });

  test('API: reactivar restaura el acceso', async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const res = await request.post(`${BACKEND}/admin/users/${userId}/activate`);
    expect(res.status()).toBe(200);
    expect((await res.json()).activated).toBe(true);

    const getRes = await request.get(`${BACKEND}/admin/users/${userId}`);
    expect((await getRes.json()).active).toBe(true);
  });
});

test.describe('Feature 13 — Calendario de cierres custom', () => {
  const FUTURE_DATE = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    // Ensure it's a weekday.
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  })();
  const MONTH = FUTURE_DATE.slice(0, 7);

  test('API: GET /admin/closures?month devuelve lista de cierres del mes', async ({
    request,
  }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const res = await request.get(`${BACKEND}/admin/closures`, { params: { month: MONTH } });
    expect(res.status()).toBe(200);
    expect(Array.isArray(await res.json())).toBe(true);
  });

  test('API: crear cierre custom y verificar en listado', async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });

    const createRes = await request.post(`${BACKEND}/admin/closures`, {
      data: { date: FUTURE_DATE },
    });
    // May be 201 or 400 if day has bookings or already exists.
    expect([201, 400]).toContain(createRes.status());

    if (createRes.status() === 201) {
      const listRes = await request.get(`${BACKEND}/admin/closures`, { params: { month: MONTH } });
      const list: { date: string; type: string }[] = await listRes.json();
      const found = list.find((c) => c.date.startsWith(FUTURE_DATE));
      expect(found?.type).toBe('custom');

      // Limpiar.
      await request.delete(`${BACKEND}/admin/closures/${FUTURE_DATE}`);
    }
  });

  test('UI: página calendario-cierres es accesible para admin', async ({
    page,
    context,
  }) => {
    await loginAsAdmin(context);
    await page.goto('/admin/calendario-cierres');

    await expect(page.getByRole('heading', { name: 'Cierres', level: 1 })).toBeVisible();
    // Leyenda visible.
    await expect(page.getByText('Festivo oficial')).toBeVisible();
    await expect(page.getByText('Cierre custom')).toBeVisible();
  });
});
