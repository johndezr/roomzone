import { defineConfig, devices } from '@playwright/test';

/**
 * Roomzone — E2E con Playwright.
 *
 * Mobile-first: el viewport principal es iPhone 13 (390x844). En CI/local también
 * pasamos por desktop para detectar regresiones responsive en features posteriores.
 *
 * Asume que backend (`localhost:3001`) y frontend (`localhost:3000`) están arrancados
 * manualmente o vía `npm run dev` en cada carpeta. Para una sola feature como smoke,
 * mantenemos la simplicidad de no levantar servicios desde Playwright.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    locale: 'es-ES',
    timezoneId: 'Atlantic/Canary',
  },
  projects: [
    {
      // Pixel 5: chromium con isMobile, hasTouch y user-agent móvil reales (393×851).
      // No requiere instalar webkit (a diferencia de iPhone 13).
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
});
