import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = 'admin@roomzone.local';
const ADMIN_PASSWORD = 'NewSecure3';
const BACKEND_BASE = 'http://localhost:3001/api/v1';

/**
 * Login vía API (no clickamos el submit del form) — sortea el hydration mismatch
 * de Vue 4 + shadcn-vue que rompe los E2E que dependen de @click/@submit.
 * La cookie de sesión se setea en el context del browser automáticamente.
 */
async function loginAsAdmin(context: import('@playwright/test').BrowserContext) {
  const res = await context.request.post(`${BACKEND_BASE}/auth/login`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  expect(res.status()).toBe(200);
}

test.describe('Default layout — header con avatar y nav (feature 04)', () => {
  test('header se renderiza con wordmark, avatar y Admin link para admin', async ({ page, context }) => {
    await loginAsAdmin(context);
    await page.goto('/');

    const wordmark = page.getByRole('link', { name: 'Roomzone' });
    await expect(wordmark).toBeVisible();
    await expect(wordmark).toHaveAttribute('href', '/');

    const adminLink = page.getByRole('link', { name: 'Admin', exact: true });
    await expect(adminLink).toBeVisible();
    await expect(adminLink).toHaveAttribute('href', '/admin');

    // Avatar link — aria-label contiene "Perfil de <firstName>", iniciales en el text
    const avatar = page.getByRole('link', { name: /^Perfil de/i });
    await expect(avatar).toBeVisible();
    await expect(avatar).toHaveAttribute('href', '/perfil');
    // Las iniciales son 2 letras mayúsculas
    await expect(avatar).toHaveText(/^[A-Z]{2}$/);
  });

  test('en /perfil el header sigue mostrando avatar y Admin link', async ({ page, context }) => {
    await loginAsAdmin(context);
    await page.goto('/perfil');

    await expect(page.getByRole('link', { name: 'Admin', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Perfil de/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Perfil', level: 1 })).toBeVisible();
  });

  test('rutas auth (/login) NO muestran el header del layout', async ({ page }) => {
    await page.goto('/login');
    // Sin sesión + layout: false en login.vue → no debe haber Admin link ni avatar
    await expect(page.getByRole('link', { name: 'Admin', exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Perfil de/i })).toHaveCount(0);
  });
});
