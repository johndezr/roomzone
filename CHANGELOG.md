# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Fase de planificación completa

Sin código todavía. Toda la base documental, de diseño y descomposición está lista para arrancar implementación.

#### Added

- `CLAUDE.md` con contexto del proyecto, requisitos de negocio, stack técnico y coding standards.
- `features/00-changelog.md` con instrucciones de la propia feature 0.
- `features/01-…` a `features/13-…` — 13 vertical slices (tracer bullets) cubriendo scaffolding, auth, perfil, reservas, cooldown, concurrencia, admin de usuarios, email, cierres custom. Cada uno con What to build + Acceptance criteria + Blocked by + Design reference.
- Skills personalizadas del proyecto en `.claude/skills/`:
  - `to-prd-local` — variante de `to-prd` que escribe `PRD.md` local sin issue tracker.
  - `to-features` — variante de `to-issues` que escribe `features/0X-*.md` sin issue tracker.
  - `design-to-code` — workflow para integrar export de Claude Design en el repo.
- `.gitignore` y `README.md` base.

#### Artefactos internos no versionados

- PRD del producto (43 user stories + decisiones técnicas) y sistema de diseño completo (paleta OKLCH light + dark, tipografía, componentes shadcn-vue, layouts mobile-first + desktop, accesibilidad) viven en local fuera del repo. Las features referencian sus rutas locales en sus secciones "Design reference".

## [0.1.0] — 2026-05-19 — Feature 01: Scaffolding e infraestructura

### Added

- **Backend** (`/backend`): NestJS 11 inicializado con CLI oficial. Configurado con:
  - Global prefix `/api/v1`.
  - `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted`, `transform`.
  - `cookie-parser` middleware (preparado para JWT cookie de feature 02).
  - CORS habilitado para `FRONTEND_ORIGIN`.
  - `ConfigModule` global (lee `.env` automáticamente).
  - Endpoint público `GET /api/v1/health` que devuelve `{ status: 'ok' }`.
  - Prisma 6 con schema vacío (modelos llegan en features 02, 05, 13).
  - `.env.example` con todas las variables previstas para el MVP.
- **Frontend** (`/frontend`): Nuxt 4 con `app/` directory layout.
  - Tailwind v4 vía `@tailwindcss/vite`.
  - shadcn-vue inicializado con estilo `default`, base-color `neutral`, font Inter, icon-library lucide. Componentes `button` y `card` instalados.
  - Tokens del DESIGN.md aplicados en `app/assets/css/main.css` (OKLCH light + dark mode con selector `.dark`).
  - `@fontsource-variable/inter` y `@fontsource-variable/jetbrains-mono` cargados localmente.
  - Página `/` que hace `useFetch` al healthcheck y muestra el resultado con `<Card>` y `<Button>` de shadcn-vue.
  - `<html lang="es">` configurado en `nuxt.config.ts`.
- **E2E** (`/e2e`): Playwright con un único test smoke en preset `Pixel 5` (mobile chromium).
- **Infraestructura**: `docker-compose.yml` con `postgres:16-alpine` en puerto 5433 del host (5432 ocupado por otra instancia local). Script de init crea automáticamente `roomzone_dev` y `roomzone_test`.
- **README** completo con setup paso a paso desde clone.

### Changed

- Cambio de plan **Nuxt 3 → Nuxt 4**: Nuxt 3 ya no es la versión estable más reciente — Nuxt 4 lo es y trae el nuevo `app/` directory por defecto. El minimal template actual es Nuxt 4.
- Cambio de plan **Tailwind v3 → Tailwind v4**: shadcn-vue 2.x ya asume Tailwind v4. Mantenimiento del ecosistema apunta hacia v4. El módulo `@nuxtjs/tailwindcss` queda fuera; se usa el plugin Vite oficial.
- **Prisma 7 → Prisma 6**: Prisma 7 (recién salida) cambió la API (datasource URL ya no va en schema). Prisma 6 mantiene el patrón estándar bien documentado para NestJS.

### Notas

- Postgres expone el puerto **5433** en el host (no 5432), porque ya había una instancia local ocupando 5432. Se documenta tanto en `docker-compose.yml` como en el README. El `DATABASE_URL` del backend refleja este puerto.
- Las skills de mattpocock (caveman, diagnose, grill-me, etc.) viven como symlinks en `.claude/skills/` apuntando a `.agents/skills/`. Se ignoran del repo — repopular con `npx skills add mattpocock/skills -y` tras clone.
