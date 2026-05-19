# Feature 08 — Concurrencia y race condition de reservas

## What to build

Endurecer la creación de reservas para que dos usuarios que pulsan "Reservar" sobre el mismo slot a la vez tengan un resultado determinista: uno gana, el otro recibe un error claro y ve la disponibilidad refrescada.

Backend:

- Migración Prisma que añade la extensión `btree_gist` a la BD y crea un **constraint de exclusión** sobre `tstzrange(startsAt, endsAt, '[)')` por reserva: garantiza a nivel de Postgres que no pueden existir dos reservas con rangos solapados, incluso si la lógica de aplicación fallase.
- `POST /api/v1/bookings` rediseñado para ejecutarse dentro de una **transacción Postgres**:
  - `SELECT ... FOR UPDATE` sobre las reservas que podrían solapar con la propuesta (rango temporal acotado).
  - Re-validación del solapamiento ya con el lock pesimista.
  - INSERT.
  - Si la transacción aborta por violación del constraint de exclusión (race ganada por otro), capturar el error y devolver `409 Conflict` con código `code: 'SLOT_TAKEN'` y mensaje "El slot acaba de ser reservado por otro usuario."
- Tests unit/integration que disparan dos `POST` concurrentes (con `Promise.all`) sobre el mismo slot y verifican que solo uno triunfa.

Frontend:

- `useApi` (composable existente desde feature 02) extendido para detectar respuestas `409 Conflict` con `code: 'SLOT_TAKEN'`:
  - Muestra `Sonner` toast warning: "Otro usuario ha reservado este slot. Hemos refrescado la disponibilidad."
  - Llama a refetch de `/bookings/day` para el día visible.
  - Cierra el Sheet/Dialog si estaba abierto.
- El componente `<TimeSlot>` y el flujo de optimistic update ya manejan revert: cuando el POST devuelve 409, revierte el estado del slot.

## Workflow

- **TDD**: parcial. Lo que se puede testear como módulo puro va con TDD; la parte transaccional va con tests de integración concurrentes (no unit TDD puro).
  - **Back puro (TDD)**: si extraes un helper tipo `findOverlappingBookings(propuesta, todasGlobales)` o similar para localizar candidatos a solapamiento antes del lock, ese helper va con TDD.
  - **Back integración**: el flujo transaccional con `SELECT FOR UPDATE` + INSERT se valida con un test de integración que dispara dos requests concurrentes con `Promise.all` contra una BD real (`roomzone_test`). No es TDD puro pero el patrón red-green sigue siendo útil.
- **Implementación directa**: transacción Postgres, migración Prisma con extensión `btree_gist` + exclusion constraint sobre `tstzrange(startsAt, endsAt, '[)')`, manejo de `409 Conflict` en frontend (`useApi`), refetch de `GET /bookings/day` tras conflicto, toast warning.
- **feature-dev**: phases 2, 4, 5, 6, 7.
- **Notas**: incluyo fase 4 (Architecture design) porque hay decisión real entre estrategias (lock pesimista + exclusion constraint a nivel BD vs solo aplicación, vs optimistic concurrency control con versión). La fase 2 explora `validateBooking` de feature 05 para entender el punto exacto de integración del lock.

> Recordatorio: TDD se ejecuta dentro de la fase 5 de feature-dev, concretamente en el GREEN pass de cada ciclo red-green-refactor. La fase 5 son ciclos TDD para lo marcado arriba + implementación directa para el resto, no dos procesos paralelos.

## Acceptance criteria

- [ ] Dos `POST /api/v1/bookings` concurrentes sobre el mismo slot exacto: solo uno devuelve 200/201, el otro devuelve 409 con `code: 'SLOT_TAKEN'`.
- [ ] El constraint a nivel BD impide insertar reservas solapadas incluso ejecutando SQL directo que se salte la lógica de la aplicación.
- [ ] Frontend del usuario que pierde la carrera muestra el toast warning y refresca los slots del día automáticamente.
- [ ] La lista de slots tras el refresh muestra el slot como `ocupado-otro` (porque el ganador ya está).
- [ ] La transacción de creación no deja registros parciales si aborta.
- [ ] Test unit de concurrencia con `Promise.all` documenta el comportamiento.
- [ ] E2E: dos sesiones (dos browser contexts en Playwright) navegan al mismo día, pulsan reservar el mismo slot casi simultáneamente, una recibe confirmación y la otra ve el toast de conflicto.

## Design reference

No tiene screen dedicado. La UI relevante es el **toast warning** que se muestra al usuario que pierde la carrera:

- Showcase: `designs/code/screens/foundations.jsx` → sección "Toasts · Sonner", tercer toast con copy: "Otro usuario ha reservado este slot." + sublínea "Hemos refrescado la disponibilidad."
- Estilo del toast: `designs/code/tokens.css` → `.rz-toast--warning` (background `warning` 75% + black, color blanco).
- Icono usado: `Icon.Info` (`designs/code/icons.jsx`).

> Referencia visual únicamente. El toast se implementa con `sonner-vue` (incluido en shadcn-vue) con variante warning.

## Blocked by

- 05 — Booking foundation
