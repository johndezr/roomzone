# Feature 06 — Mis reservas y cancelar

## What to build

Ruta dedicada `/mis-reservas` donde el usuario ve sus reservas futuras (y pasadas recientes) en formato lista, con posibilidad de cancelar las futuras. Cancelar libera el slot inmediatamente en la vista día.

## Workflow

> EMPIEZA POR AQUÍ — leer antes de escribir o editar cualquier código.

- **TDD**: no — endpoints CRUD + UI lista. La regla "solo se cancelan reservas futuras" es una condición simple, no merece TDD propio (se cubre en E2E).
- **Implementación directa**: `GET /bookings/mine` (dos secciones: futuras + últimos 7 días), `DELETE /bookings/:id` (con check de owner y futura), página Vue `/mis-reservas`, Dialog de confirmación de cancelar, empty state, optimistic remove.
- **feature-dev**: invoca el skill `feature-dev` y ejecuta SOLO las fases 2, 5, 6, 7. No ejecutes fases que no estén en la lista. Si algo no esta claro, pregunta antes de ejecutar el skill. Para qué y cómo utilizar cada fase del skill en esta feature en particular:
  - Invoca del skill feature-dev la fase 2 del mismo y explora cómo quedaron implementadas las reservas en feature 05 (modelo Prisma Booking, formato de respuesta de `POST /bookings`, manejo de fechas con TIMESTAMPTZ) para reusar patrones.
  - Invoca del skill feature-dev la fase 5: aqui es donde desarrollamos, es la parte de implementación donde comenzamos a desarrollar todo lo que tenemos en el apartado de backend, frontend, Acceptance criteria y las referencias a diseño, basicamente es todo lo que se encuentra debajo de esta sección.
  - la fase 6: Goal: Ensure code is simple, DRY, elegant, and functionally correct
  - la fase 7: Goal: Document what was accomplished

## Backend:

- `GET /api/v1/bookings/mine`: devuelve las reservas del usuario autenticado. Dos secciones en la respuesta: `upcoming` (futuras, ordenadas asc) y `past` (últimos 7 días, ordenadas desc).
- `DELETE /api/v1/bookings/:id`:
  - Verifica que la reserva pertenece al usuario autenticado (`403 Forbidden` si no).
  - Verifica que la reserva es **futura** — su `startsAt` debe ser estrictamente mayor que `ahora`. Si ya empezó o pasó, devuelve `400` con mensaje "No se pueden cancelar reservas ya empezadas o pasadas".
  - Elimina físicamente el registro (no hay soft delete de reservas en MVP).

## Frontend:

- Página `/mis-reservas` siguiendo DESIGN sección 5.4:
  - Sección "Próximas" prominente arriba con todas las reservas futuras como cards (formato variante compacta del DESIGN: "Mar 19 may · 10:00 – 11:00" + botón "Cancelar").
  - Sección "Pasadas (últimos 7 días)" debajo, mismo formato pero sin botón cancelar.
  - Empty state si no hay reservas: icono `CalendarOff`, "Aún no tienes reservas", botón "Reservar la sala" → `/reservar`.
- Cancelar abre `Dialog` con texto: "¿Cancelar reserva del [día] [hora]? Liberarás el slot y se restablecerá tu cooldown." (El texto menciona cooldown aunque feature 07 aún no exista — el copy es definitivo, la lógica del cooldown se añade después.)
- Optimistic remove: al confirmar, la reserva desaparece inmediatamente. Si el DELETE falla, revertir + toast destructive.
- Toast de éxito tras cancelar.
- Enlace a `/mis-reservas` accesible desde el menú o el header (a decisión durante implementación; en mobile puede ser parte del menú hamburguesa, en desktop una nav simple).

## Acceptance criteria

- [ ] `/mis-reservas` muestra futuras ordenadas asc y pasadas (últimos 7 días) ordenadas desc.
- [ ] Empty state con CTA a `/reservar` cuando no hay reservas.
- [ ] Cancelar abre Dialog de confirmación.
- [ ] Confirmar cancelación elimina la reserva, desaparece de la lista, y el slot vuelve a "libre" en `/reservar`.
- [ ] Backend rechaza DELETE de reserva ajena con 403.
- [ ] Backend rechaza DELETE de reserva ya empezada o pasada con 400.
- [ ] Optimistic remove con revert si falla.
- [ ] Toast de éxito tras cancelar.
- [ ] Sección "Pasadas" no muestra botón cancelar.
- [ ] E2E: ver mis reservas, cancelar futura, slot vuelve a libre en vista día, intentar cancelar pasada falla, intentar cancelar ajena falla.

## Design reference

**Screenshots**:
- Mobile lista: `designs/screens/06-Mis-reservas.png`
- Mobile empty state: `designs/screens/07-Mis reservas-vacio.png`
- Mobile dialog cancelar: `designs/screens/08-Dialog-cancelar.png`

**JSX**:
- `designs/code/screens/user-screens.jsx` → `ScreenMisReservas`, `ScreenMisReservasEmpty`, helper `ReservationRow`.
- `designs/code/screens/admin-screens.jsx` → `ScreenCancelDialog` (a pesar del nombre del archivo, este dialog aplica también a la cancelación de usuario normal — mismo patrón).

**Detalles de UX a respetar**:
- Cada sección ("Próximas", "Últimos 7 días") con título + contador alineado a la derecha.
- `ReservationRow` reutiliza el estilo del `TimeSlot` con estado `mio` (futuras) o `pasado` (las 7 días).
- Empty state con `border-dashed` + `CalendarOff size-12` + título + subtítulo + botón primary.
- Dialog confirmar: `Volver` (outline) + `Cancelar reserva` (destructive) en grid de 2 columnas dentro del dialog.

> Referencia visual únicamente.

## Blocked by

- 05 — Booking foundation
