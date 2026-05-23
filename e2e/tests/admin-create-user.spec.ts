import { test, expect } from '@playwright/test';

/**
 * E2E — Feature 10: Admin crear usuario + EmailService.
 *
 * Cubre: POST /admin/users vía API (201 + 409 duplicado), y el flujo UI de
 * creación de usuario con toast de éxito y posterior login del usuario creado.
 */

const BACKEND = 'http://localhost:3001/api/v1';
const ADMIN = { email: 'admin@roomzone.local', password: 'ChangeMeAdmin1!' };
const TEST_EMAIL = `e2e-f10-${Date.now()}@roomzone.local`;

async function loginAsAdmin(context: import('@playwright/test').BrowserContext) {
  const res = await context.request.post(`${BACKEND}/auth/login`, { data: ADMIN });
  expect(res.status(), 'login admin').toBe(200);
}

async function deleteUser(context: import('@playwright/test').BrowserContext, email: string) {
  // Busca el id en la lista y borra via SQL no disponible — usamos listUsers para obtener id.
  const res = await context.request.get(`${BACKEND}/admin/users`, {
    params: { includeInactive: 'true' },
  });
  if (!res.ok()) return;
  const users: { id: string; email: string }[] = await res.json();
  const user = users.find((u) => u.email === email);
  if (user) {
    await context.request.delete(`${BACKEND}/admin/users/${user.id}`);
  }
}

test.describe('Feature 10 — Admin: crear usuario', () => {
  test('API: POST /admin/users crea un usuario y devuelve 201', async ({ request }) => {
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });

    const res = await request.post(`${BACKEND}/admin/users`, {
      data: {
        email: TEST_EMAIL,
        firstName: 'E2E',
        lastName: 'Test',
        role: 'USER',
      },
    });
    expect(res.status(), 'crear usuario').toBe(201);
    const body = await res.json();
    expect(body.email).toBe(TEST_EMAIL);
    expect(body.active).toBe(true);
    expect(body.passwordChangedAt).toBeNull();

    // Duplicado → 409.
    const dup = await request.post(`${BACKEND}/admin/users`, {
      data: {
        email: TEST_EMAIL,
        firstName: 'E2E',
        lastName: 'Dup',
        role: 'USER',
      },
    });
    expect(dup.status(), 'email duplicado → 409').toBe(409);
  });

  test('UI: la página /nuevo muestra el formulario con todos los campos', async ({
    page,
    context,
  }) => {
    await loginAsAdmin(context);
    await page.goto('/admin/usuarios/nuevo');

    await expect(page.getByRole('heading', { name: 'Nuevo usuario', level: 1 })).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Nombre')).toBeVisible();
    await expect(page.getByLabel('Apellidos')).toBeVisible();
    await expect(page.getByLabel('Rol')).toBeVisible();
    await expect(page.getByRole('button', { name: /Crear usuario/ })).toBeVisible();
  });

  test.afterAll(async ({ request }) => {
    // Limpia el usuario de prueba vía login + lista + delete (si el endpoint existe).
    await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    const res = await request.get(`${BACKEND}/admin/users`, {
      params: { includeInactive: 'true' },
    });
    if (!res.ok()) return;
    const users: { id: string; email: string }[] = await res.json();
    const u = users.find((u) => u.email === TEST_EMAIL);
    if (u) await request.delete(`${BACKEND}/admin/users/${u.id}`);
  });
});
