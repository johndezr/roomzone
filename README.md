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

## Aprendizajes del proyecto práctico
 
Estas son las lecciones más valiosas, extraídas directamente de la experiencia con el proyecto Roomzone:
 
### Flujo de desarrollo encontrado
 
```
grill-me → to-prd (genera PRD.md) → to-issues (genera feature files) 
→ design.md → Claude Design (interfaces) → export diseño → Claude Code (implementación por feature)
```
 
### Errores y lecciones críticas
 
**1. El LLM se salta el Workflow del feature file**
 
*Causa raíz identificada:*
- Las secciones "What to build" y "Acceptance criteria" van primero y se leen como instrucciones inmediatas
- El `## Workflow` va después y se lee como metadata, no como gate obligatorio
- El prompt "implementa los pasos" refuerza ir directo al código
- No había regla en `CLAUDE.md` que dijera "el Workflow es obligatorio"
- Las fases del skill (`2, 5, 6, 7`) no significan nada sin conocer el skill
*Solución:* Añadir en `CLAUDE.md` una regla explícita: *"Todo feature tiene un `## Workflow` y es obligatorio seguirlo antes de escribir código."* Hacer el Workflow la primera sección del feature file.
 
**2. Cambiar de modelo a mitad del proyecto rompe el contexto**
 
El nuevo modelo no tiene memoria de la sesión anterior. El `CLAUDE.md` + `changelog.md` actualizado son el puente mínimo necesario. Antes de cambiar: actualizar ambos archivos.
 
**3. No todos los features requieren TDD ni E2E**
 
Definir explícitamente en el feature file qué tipo de tests aplica. El skill `/tdd` desarrolla para pasar el test pero sin contexto de cómo quieres el desarrollo — combinarlo siempre con el skill `feature-dev`.
 
**4. E2E con Playwright — problema de escaping**
 
El error `Contains brace with quote character` es un problema de construcción de comandos shell por parte del agente. Solución: usar scripts npm (`npm run test:e2e`) en vez de comandos directos de Playwright. Especificar en `CLAUDE.md` cómo se ejecutan los tests.
 
**5. Los sub-agentes no tienen contexto de la sesión padre**
 
Si un skill lanza un sub-agente, hay que pasarle explícitamente el contexto necesario. No se hereda automáticamente.
 
**6. El LLM ejecutando Python para leer un JSON es una señal de alarma**
 
```bash
cat package.json | python3 -c "import json,sys; ..."
```
Esto indica que el agente está sobre-complicando tareas triviales. Añadir en `CLAUDE.md`: *"Para leer archivos de configuración, usa `cat` directamente."*
 
**7. El scaffolding inicial es mejor hacerlo manualmente**
 
El LLM puede instalar librerías innecesarias. Definir el stack desde el inicio y bloquearlo en `CLAUDE.md`.

## Licencia

Privada. Todos los derechos reservados.
