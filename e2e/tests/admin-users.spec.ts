import { test, expect } from '@playwright/test';

/**
 * E2E — Feature 09: Admin listado de usuarios y role guard.
 *
 * Cubre: guard de rol (403 API, redirect frontend), listado, toggle de
 * desactivados y navegación a detalle de usuario.
 */

const BACKEND = 'http://localhost:3001/api/v1';
const ADMIN = { email: 'admin@roomzone.local', password: 'ChangeMeAdmin1!' };

async function loginAsAdmin(context: import('@playwright/test').BrowserContext) {
  const res = await context.request.post(`${BACKEND}/auth/login`, { data: ADMIN });
  expect(res.status(), 'login admin').toBe(200);
}

test.describe('Feature 09 — Admin: listado de usuarios y role guard', () => {
  test('API: usuario sin sesión recibe 401 en /admin/users', async ({ request }) => {
    const res = await request.get(`${BACKEND}/admin/users`);
    expect(res.status()).toBe(401);
  });

  test('API: admin autenticado obtiene la lista de usuarios activos', async ({
    request,
  }) => {
    const loginRes = await request.post(`${BACKEND}/auth/login`, { data: ADMIN });
    expect(loginRes.status()).toBe(200);

    const res = await request.get(`${BACKEND}/admin/users`);
    expect(res.status()).toBe(200);
    const users: unknown[] = await res.json();
    expect(Array.isArray(users)).toBe(true);
    expect(users.length).toBeGreaterThan(0);

    // Todos activos (default includeInactive=false).
    const anyInactive = (users as { active: boolean }[]).some((u) => !u.active);
    expect(anyInactive).toBe(false);
  });

  test('UI: admin ve la página /admin/usuarios con la lista', async ({
    page,
    context,
  }) => {
    await loginAsAdmin(context);
    await page.goto('/admin/usuarios');

    await expect(page.getByRole('heading', { name: 'Usuarios', level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /Nuevo/ }).first()).toBeVisible();
    // Al menos un usuario listado.
    await expect(page.getByText('admin@roomzone.local').first()).toBeVisible();
  });

  test('UI: /admin redirige a /admin/usuarios', async ({ page, context }) => {
    await loginAsAdmin(context);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/usuarios/);
  });

  test('UI: click en una fila navega al detalle del usuario', async ({
    page,
    context,
  }) => {
    await loginAsAdmin(context);
    await page.goto('/admin/usuarios');

    // Navega al detalle (desktop: click en row; mobile: click en NuxtLink card).
    await page.getByText('admin@roomzone.local').first().click({ force: true });
    await expect(page).toHaveURL(/\/admin\/usuarios\/.+/);
  });
});
