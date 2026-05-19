# Feature 09 — Admin: listado de usuarios y role guard

## What to build

Sección admin de la app: guard de rol, ruta `/admin`, listado de usuarios con filtros y navegación a las páginas de detalle (que se construyen en features posteriores). Esta feature establece la "carcasa" admin.

Backend:

- Decorador `@Roles('ADMIN')` que, combinado con el guard JWT global, exige rol `ADMIN`. Si un usuario sin ese rol llega a una ruta protegida con `@Roles`, devuelve `403 Forbidden`.
- `GET /api/v1/admin/users?includeInactive=true|false` (default `false`): devuelve la lista de usuarios. Sin paginación. Ordenada por `firstName, lastName`.

Frontend:

- Ruta `/admin` → redirige a `/admin/usuarios`.
- Ruta `/admin/usuarios` siguiendo DESIGN sección 5.6:
  - Header admin (puede reutilizar el header normal con un breadcrumb/badge "Admin").
  - Título "Usuarios" + botón "+ Nuevo usuario" (enlaza a `/admin/usuarios/nuevo`, vista placeholder hasta feature 10).
  - Switch "Mostrar desactivados" (default off) — controla `includeInactive`.
  - **Mobile**: lista de card-rows (nombre + badge rol + email + estado + menú `⋯` de 3 puntos).
  - **Desktop**: tabla shadcn-vue con columnas Nombre / Email / Rol / Estado / Acciones.
  - Tap/click en la row navega a `/admin/usuarios/[id]` (vista placeholder hasta feature 11).
  - Badge `ADMIN` solo cuando rol es admin (sin badge para USER).
  - Badge `DESACTIVADO` cuando `active === false` (visible solo si toggle ON).
  - Menú `⋯` de cada usuario con items placeholders (Editar / Resetear contraseña / Desactivar) que se cablearán en features 11 y 12. En esta feature pueden quedar como botones no funcionales o disabled con tooltip "Disponible próximamente".
- Botón "Admin" visible en el header de la app **solo si** el usuario actual tiene rol `ADMIN`. Enlaza a `/admin`.
- Middleware Nuxt o lógica en `useAuth` que, en cualquier ruta `/admin/*`, redirige a `/` si el usuario no es admin.

## Workflow

- **TDD**: no — endpoint CRUD básico (GET con filtro `includeInactive`) + UI tabla/cards. Sin lógica de negocio nueva.
- **Implementación directa**: decorador y guard `@Roles('ADMIN')` aplicado sobre el guard JWT global de feature 02, `GET /admin/users`, redirect en `useAuth` para usuarios no-admin que entren a `/admin/*`, página Vue `/admin/usuarios` (card-rows mobile, tabla desktop), Switch de filtro, botón "Admin" condicional en header.
- **feature-dev**: phases 2, 5, 6, 7.
- **Notas**: la fase 2 explora el JWT guard global de feature 02 para extenderlo con role-based access. También revisa los componentes shadcn-vue ya instalados (`Badge`, `Switch`, `Table`, `DropdownMenu`).

## Acceptance criteria

- [ ] Usuario con rol `USER` que intenta acceder a `/admin/*` es redirigido a `/` (o ve un mensaje claro).
- [ ] Usuario con rol `USER` que llama directamente a un endpoint `/api/v1/admin/*` recibe `403`.
- [ ] Admin ve la lista completa de usuarios activos por defecto.
- [ ] Toggle "Mostrar desactivados" muestra/oculta los inactivos.
- [ ] Mobile: cada usuario aparece como card-row con nombre, email, rol, estado.
- [ ] Desktop: tabla clásica con las mismas columnas.
- [ ] Badge `ADMIN` aparece solo en admins; badge `DESACTIVADO` aparece solo en inactivos.
- [ ] Botón "Admin" en el header solo es visible para admins y enlaza a `/admin`.
- [ ] Click/tap en una row navega a `/admin/usuarios/[id]` (página placeholder permitida en esta feature).
- [ ] E2E: user normal bloqueado en `/admin`, admin ve lista, toggle muestra/oculta desactivados, navegación a detalle abre la página placeholder.

## Design reference

**Screenshots**:
- Mobile (card rows): `designs/screens/10-Admin _ Usuarios.png`
- Desktop (tabla): `designs/screens/Desktop_2 Admin usuarios.png`

**JSX**:
- `designs/code/screens/admin-screens.jsx` → `ScreenAdminUsuarios`, helper `UserRow` (mobile).
- `designs/code/screens/desktop-screens.jsx` → `ScreenDesktopAdminUsers`.

**Detalles de UX a respetar**:
- Mobile: cada fila con nombre + Badge `ADMIN` (solo admins), email en `muted-foreground`, indicador circular verde `success` 6×6 + "Activo" o badge `Desactivado` destructive. Filas desactivadas con `opacity: 0.72`.
- Desktop tabla: header con `bg-muted` + `uppercase tracking-wide text-xs`. Columna Nombre incluye `Avatar size-7` con iniciales antes del nombre. Subtítulo bajo "Usuarios": "N activos · M desactivado".
- Switch "Mostrar desactivados" en una pill `bg-muted rounded-lg`.
- Botón "+ Nuevo" en mobile (size sm) / "+ Nuevo usuario" en desktop (size default).

> Referencia visual únicamente.

## Blocked by

- 02 — Autenticación core
