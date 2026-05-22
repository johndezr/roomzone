# Feature 07 — Cooldown de 2 horas entre reservas

## What to build

Regla anti-monopolización: un usuario no puede tener reservas cuyo inicio caiga dentro de las 2 horas posteriores al fin de otra reserva suya. El cooldown se aplica tanto al crear (rechazo) como en la visualización (slots marcados como "bloqueado por cooldown"). Cancelar una reserva libera automáticamente el cooldown asociado.

Backend:

- Módulo puro de **cálculo de cooldown** `violatesCooldown(propuesta, reservas, userId)`: filtra `reservas` a las del usuario y devuelve la reserva propia que bloquea la propuesta, o `null` si ninguna. Una reserva propia `B` bloquea la propuesta `P` cuando el hueco entre ambas es **menor que 2h** — un hueco de exactamente 2h es válido:
  - `B` antes de `P`: `B.fin <= P.inicio < B.fin + 2h`.
  - `B` después de `P`: `P.fin <= B.inicio < P.fin + 2h`.
  - Las reservas de otros usuarios y los solapamientos (eso es `SlotOcupado`) no cuentan.
- Integración en `POST /api/v1/bookings`: si viola cooldown, devuelve `400` con código de error específico (ej. `code: 'COOLDOWN_ACTIVE'`) y mensaje claro en español indicando qué reserva concreta lo bloquea ("Tu reserva del [día] a las [hora] está dentro de tu ventana de cooldown.").
- Integración en `GET /api/v1/bookings/day`: el módulo de generación de slots ahora también recibe `reservasDelUsuario` y marca los slots que están bloqueados por cooldown del propio usuario con estado `cooldown`. Slot libre para otros usuarios sigue ocupando ese estado; "cooldown" es siempre relativo al usuario que pide.
- Cancelar una reserva (feature 06) ya libera el cooldown automáticamente porque la próxima llamada a `/bookings/day` ya no incluirá esa reserva en el cálculo.

Frontend:

- Componente `<TimeSlot>` extendido para soportar el estado `cooldown` siguiendo DESIGN sección 4: background `bg-warning/10`, borde `border-warning/40`, texto secundario "Bloqueado: cooldown 2h", icono `clock` a la derecha con tooltip "Has tenido una reserva cercana. Espera 2 horas tras el fin de tu reserva."
- Manejo del error `COOLDOWN_ACTIVE` al intentar reservar: el Sheet/Dialog se cierra y aparece toast warning con el mensaje del backend.

## Workflow

- **TDD**: sí, EXHAUSTIVO — módulo puro `violatesCooldown(propuesta, reservasDelUsuario)`. Cobertura: boundary exacto a 2h, validación bidireccional (hacia adelante y hacia atrás), encadenamientos múltiples, y que no afecta a reservas de otros usuarios.
- **Pasos**:
  1. Explora los módulos puros de la feature 05 (`booking-validation.ts`, `slots.ts`, `booking-time.ts`, `booking-config.ts`) y cómo `bookings.service.ts` les pasa las reservas — para extenderlos sin romper sus tests previos.
  2. Implementa:
     - Ciclos TDD red-green-refactor del módulo puro de cooldown.
     - Integración en `validateBooking` (rechazo de `POST /bookings` con error `CooldownActivo`) y en `generateSlots` (marca slots con estado `cooldown` en `GET /bookings/day`).
     - Extensión del componente `TimeSlot` para soportar el estado `cooldown`.
  3. Revisa el diff con el skill `code-review` y corrige lo que aplique.
  4. Actualiza `CHANGELOG.md` con lo construido.
- **Notas**: si algo en este proyecto GRITA TDD, es esto — las reglas de cooldown tienen boundaries precisos donde un off-by-one rompe el comportamiento entero.

## Acceptance criteria

- [ ] Reservar 10:00–11:00 y luego intentar reservar 11:00–11:30 → falla con mensaje claro de cooldown.
- [ ] Reservar 10:00–11:00 y luego intentar reservar 12:30–13:00 → falla (12:30 < 11 + 2h).
- [ ] Reservar 10:00–11:00 y luego reservar 13:00–13:30 → OK (límite exacto, aplicable a slots de 30 min).
- [ ] Tras cancelar una reserva, los slots que estaban en cooldown por ella vuelven a aparecer como libres en `/reservar`.
- [ ] En vista día, los slots bloqueados por cooldown para el usuario actual se muestran con estilo warning + texto + tooltip.
- [ ] El cooldown se aplica también hacia atrás: si reservo 12:30–13:00 y luego intento reservar 10:00–11:00, también falla (hueco de 1h30 < 2h).
- [ ] El cooldown solo afecta al propio usuario; las reservas de otros usuarios no generan cooldown para mí.
- [ ] Módulo de cooldown cubierto por tests unit: caso boundary exacto, encadenamientos múltiples, validación bidireccional (hacia adelante y hacia atrás), no afecta a otros usuarios.
- [ ] E2E: cooldown bloquea reserva inmediatamente posterior, mensaje claro, cancelar libera y permite volver a reservar.

## Design reference

No tiene screen dedicado: el estado `cooldown` del slot ya se ve en `ScreenDayView` (`designs/screens/03-Vista dia.png`, slots 11:00 y 11:30) y en el showcase de Foundations.

- Estilo del estado en `designs/code/tokens.css` → `.rz-slot--cooldown` (background `warning/10`, borde `warning/40`).
- Definición visual del componente: `designs/code/components.jsx` → `TimeSlot` con `state="cooldown"`, icono `Clock` automático, texto "Bloqueado: cooldown 2h".
- Showcase del estado: `designs/code/screens/foundations.jsx` → sección "TimeSlot · Estados".

Esta feature **extiende** el `<TimeSlot>` que ya existe desde feature 05 para soportar el nuevo estado. Ya está visualmente diseñado — aquí se cablea con la lógica de cooldown del backend.

> Referencia visual únicamente.

## Blocked by

- 06 — Mis reservas y cancelar
