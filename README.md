# Roomzone

Aplicación web mobile-first para gestionar las reservas de la única sala de reuniones de un coworking.

## Estado

Scaffolding e infraestructura base completados (feature 01). El resto de funcionalidad (auth, reservas, admin) está descrita en `features/` y pendiente de implementar.

## Stack

- **Frontend**: Nuxt 4, Tailwind v4, shadcn-vue, VeeValidate + Zod (a partir de feature 02)
- **Backend**: NestJS 11, Prisma 6, Postgres 16 (en Docker)
- **Tests**: Jest (backend), Vitest (frontend, a partir de feature 02), Playwright (E2E)

## Requisitos

- Node 22+ (probado en 24).
- npm 11+.
- Docker + Docker Compose.

## Estructura

```
roomzone/
  CLAUDE.md           Contexto y coding standards para asistentes IA
  CHANGELOG.md        Historial de cambios
  README.md           Este archivo
  features/           Features descompuestas como vertical slices (00–13)
  backend/            NestJS + Prisma
  frontend/           Nuxt 4 + Tailwind v4 + shadcn-vue
  e2e/                Playwright
  docker/             Init scripts de servicios docker
  docker-compose.yml  Postgres 16
```

El PRD del producto, el sistema de diseño y otra documentación interna se mantienen fuera del repo por decisión deliberada.

## Setup local

### 1. Clonar e instalar dependencias

```bash
git clone <repo-url> roomzone
cd roomzone

# Backend
cd backend && npm install && cp .env.example .env && cd ..

# Frontend
cd frontend && npm install && cd ..

# E2E
cd e2e && npm install && npx playwright install chromium && cd ..
```

### 2. Levantar Postgres

```bash
docker compose up -d
```

Esto arranca Postgres 16 en el puerto **5433** (para no chocar con instancias en 5432) y crea automáticamente las dos bases de datos: `roomzone_dev` y `roomzone_test`.

### 3. Configurar env vars

```bash
cp backend/.env.example backend/.env
```

Edita `backend/.env` y rellena los valores que apliquen. Los defaults funcionan para desarrollo local.

### 4. Aplicar migraciones

```bash
cd backend && npx prisma migrate dev
```

(En el scaffolding inicial no hay modelos todavía — esto solo inicializa la tabla `_prisma_migrations`. Los modelos se añaden en features posteriores.)

### 5. Arrancar backend y frontend

En dos terminales separadas:

```bash
# Terminal 1 — backend en http://localhost:3001
cd backend && npm run start:dev

# Terminal 2 — frontend en http://localhost:3000
cd frontend && npm run dev
```

Abre http://localhost:3000 — deberías ver la home con `backend status: ok`.

### 6. Tests

```bash
# Backend (unit)
cd backend && npm test

# Frontend (lint + typecheck)
cd frontend && npm run lint

# E2E (requiere backend y frontend arrancados)
cd e2e && npm test
```

## Skills personalizadas

Este proyecto incluye 3 skills en `.claude/skills/` para usar con Claude Code:

- **to-prd-local**: convierte la conversación en `PRD.md` local sin issue tracker.
- **to-features**: descompone un plan en archivos `features/0X-*.md` con vertical slices y workflow per-feature.
- **design-to-code**: integra exports de Claude Design (screenshots + JSX + tokens) con las features del repo.

Skills externas instaladas vía `npx skills add mattpocock/skills -y` (registradas en `skills-lock.json`).

## Licencia

Privada. Todos los derechos reservados.
