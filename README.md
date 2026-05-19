# Roomzone

Aplicación web mobile-first para gestionar las reservas de la única sala de reuniones de un coworking.

## Estado

En fase de planificación. Toda la base documental está lista. Sin código todavía — próximo paso: feature 01 (scaffolding e infraestructura).

## Stack

- **Frontend**: Nuxt 3, Tailwind v4, shadcn-vue, VeeValidate + Zod
- **Backend**: NestJS, Prisma, Postgres 16 (en Docker)
- **Tests**: Jest (backend), Vitest (frontend), Playwright (E2E)

## Estructura

```
roomzone/
  CLAUDE.md           Contexto y coding standards para asistentes IA
  CHANGELOG.md        Historial de cambios
  features/           Features descompuestas como vertical slices (00–13)
  backend/            (pendiente — feature 01)
  frontend/           (pendiente — feature 01)
  e2e/                (pendiente — feature 01)
```

El PRD del producto, el sistema de diseño y otra documentación interna se mantienen fuera del repo por decisión deliberada.

## Setup local

Pendiente. Se completa al cerrar la feature 01.

## Licencia

Privada. Todos los derechos reservados.
