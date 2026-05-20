# Feature 01 — Scaffolding e infraestructura base

## What to build

Bootstrap del repositorio en sus tres carpetas (`/backend`, `/frontend`, `/e2e`) con todas las herramientas, dependencias y configuración necesarias para que el resto de features puedan empezar. Sin lógica de producto: solo "armazón" verificable end-to-end con un healthcheck trivial.

Incluye:

- `/backend`: app NestJS inicializada (CLI oficial), Prisma instalado y configurado (esquema vacío, `prisma migrate dev` funciona), endpoint público `GET /api/v1/health` que devuelve `{ status: 'ok' }`, ValidationPipe global, prefix global `/api/v1`, configuración de cookies (cookie-parser o equivalente), Logger nativo de NestJS configurado, `.env.example` con todas las variables que se irán necesitando.
- `/frontend`: app Nuxt 3 inicializada, Tailwind v4 configurado con variables del DESIGN (paleta OKLCH, tipografía Inter Variable + JetBrains Mono Variable), shadcn-vue inicializado con su CLI, una página `/` mínima que hace fetch al healthcheck del backend y muestra el estado, layout base con `<html lang="es">`.
- `/e2e`: Playwright inicializado, configuración multi-browser y viewport móvil (375px), un único test "smoke" que abre `/` y verifica que aparece el texto del healthcheck.
- `/docker-compose.yml`: servicio único `postgres:16-alpine`, volumen persistente, puerto 5432, credenciales por env vars, base de datos `roomzone_dev` y `roomzone_test`.
- `/README.md`: instrucciones mínimas de setup (clonar, `docker compose up`, configurar `.env`, `npm install` en cada carpeta, `prisma migrate dev`, arrancar back y front, ejecutar tests).
- ESLint + Prettier con configs por defecto de Nest y Nuxt, sin reglas custom adicionales.

Backend y frontend se ejecutan en el host, no dockerizados. Solo Postgres vive en Docker.

  ## Workflow                                                                                                        
                                                                                                                     
  - **TDD**: no                                                             
  - **feature-dev**: phases 5-6-7


## Acceptance criteria

- [ ] `docker compose up -d` levanta Postgres y queda accesible en `localhost:5432`.
- [ ] En `/backend`: `npm run start:dev` arranca NestJS sin errores y `curl http://localhost:3000/api/v1/health` responde `200` con `{ status: 'ok' }`.
- [ ] En `/backend`: `npx prisma migrate dev` ejecuta sin errores contra `roomzone_dev`.
- [ ] En `/frontend`: `npm run dev` arranca Nuxt sin errores y la página `/` muestra el resultado del healthcheck.
- [ ] La página `/` aplica los tokens de color y tipografía del DESIGN (verificable visualmente: fondo casi blanco, tipografía Inter, color primary del DESIGN si se usa algún componente).
- [ ] En `/e2e`: `npx playwright test` pasa el test smoke en viewport 375px.
- [ ] Ambos proyectos pasan `npm run lint` sin errores.
- [ ] `/README.md` permite a alguien que clone el repo arrancar todo desde cero siguiendo solo sus pasos.
- [ ] `.env.example` está completo y commiteado; `.env` está en `.gitignore`.

## Design reference

Esta feature monta los tokens del sistema de diseño en Tailwind v4. Los siguientes archivos son la fuente:

- `designs/code/tokens.css` — variables CSS (importar al bloque `@theme` del frontend). Incluye tokens para light y dark mode.
- `designs/code/screens/foundations.jsx` — showcase visual de paleta, tipografía, estados de slot, componentes y toasts. Útil para verificar tras configurar Tailwind que los tokens renderizan como se espera.
- `designs/code/icons.jsx` — inventario de los 17 iconos usados en toda la app; todos disponibles en `lucide-vue-next`.

> **Recordatorio**: los artefactos en `designs/code/*` (JSX, HTML, clases `.rz-*`) son **referencia visual únicamente**. El código Vue se escribe desde cero. Solo los CSS variables del `tokens.css` se importan tal cual al `@theme` de Tailwind — el resto del CSS (`.rz-btn`, `.rz-card`, etc.) no se usa.

## Blocked by

None — se puede empezar inmediatamente.
