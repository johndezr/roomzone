import { test, expect } from '@playwright/test';

// SKIP: la home `/` ya no muestra el healthcheck — desde feature 02 está protegida
// por auth y redirige a /login. Healthcheck verificable directo con
// `curl http://localhost:3001/api/v1/health`.
test.describe.skip('Smoke — scaffolding feature 01', () => {
  test('home muestra título y healthcheck del backend', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Roomzone');

    await expect(page.getByRole('heading', { name: 'Roomzone', level: 1 })).toBeVisible();

    // Tras hidratación, el fetch del healthcheck rellena "backend status: ok".
    await expect(page.getByText(/backend status:\s*ok/i)).toBeVisible({ timeout: 10_000 });
  });
});
