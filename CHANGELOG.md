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

### Próximo paso

Implementación de la feature 01 — scaffolding e infraestructura base (NestJS + Prisma + Postgres en Docker + Nuxt 3 + Tailwind v4 + shadcn-vue + Playwright + healthcheck end-to-end).
