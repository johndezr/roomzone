# Feature 12 — Admin: desactivar y reactivar usuarios

## What to build

Acción de desactivar un usuario que (a) le impide hacer login y (b) cancela automáticamente todas sus reservas futuras en una sola operación atómica. Acción contraria para reactivar.

Backend:

- `POST /api/v1/admin/users/:id/deactivate`:
  - Ejecuta dentro de una transacción Postgres:
    - `UPDATE User SET active=false`.
    - `DELETE FROM Booking WHERE userId=:id AND startsAt > now()`.
  - Devuelve `{ deactivated: true, cancelledBookingsCount: N }`.
- `POST /api/v1/admin/users/:id/activate`: `UPDATE User SET active=true`. Devuelve `200`.
- Endpoint de login (`POST /auth/login`) actualizado: si el usuario tiene `active === false`, devuelve `401` con código específico (ej. `code: 'ACCOUNT_DEACTIVATED'`) y mensaje "Tu cuenta está desactivada. Contacta con el administrador."
- Si un admin se intenta desactivar a sí mismo: bloquearlo con `400` y mensaje claro ("No puedes desactivar tu propia cuenta") para evitar auto-bloqueo.

Frontend:

- En `/admin/usuarios/[id]`, sección "Acciones":
  - Si el usuario está activo, mostrar botón "Desactivar usuario" (variant destructive).
  - Si el usuario está desactivado, mostrar botón "Reactivar usuario" (variant default).
  - Para el propio usuario logueado: botón "Desactivar" deshabilitado con tooltip "No puedes desactivar tu propia cuenta".
- Botón "Desactivar" abre `Dialog` destructive con texto dinámico que menciona el número de reservas futuras a cancelar:
  - "Desactivar a [nombre]. Esto cancelará sus [N] reservas futuras y le impedirá iniciar sesión. ¿Continuar?"
  - El número N se obtiene previamente con una llamada o se incluye en el GET de detalle del usuario.
- Tras éxito: recarga la página, toast "Usuario desactivado. [N] reservas futuras canceladas."
- Botón "Reactivar" igual flujo más simple: dialog "Reactivar a [nombre]. Podrá volver a iniciar sesión." → toast tras éxito.
- En `/login`: si el backend devuelve `code: 'ACCOUNT_DEACTIVATED'`, mostrar mensaje específico en lugar del genérico "credenciales inválidas".
- En `/admin/usuarios`: usuarios desactivados ya se filtran por defecto (toggle de feature 09); badge `DESACTIVADO` ya visible cuando toggle ON.

## Workflow

- **TDD**: parcial, en:
  - **Back puro (TDD)**: si extraes un helper tipo `findFutureBookingsForUser(userId, allBookings, ahora)`, eso va con TDD (función pura).
  - **Back integración**: la cascada en sí (transacción UPDATE+DELETE) se valida con test de integración contra BD real.
- **Implementación directa**: `POST /admin/users/:id/deactivate` (transacción), `POST /admin/users/:id/activate`, check `active === false` en login con código específico `ACCOUNT_DEACTIVATED`, bloqueo de auto-desactivación, Dialog destructive con N reservas a cancelar, Alert en login para cuenta desactivada.
- **feature-dev**: phases 2, 5, 6, 7.
- **Notas**: la fase 2 explora el endpoint de login de feature 02 (para insertar el check de `active` sin romper su comportamiento previo) y el modelo Booking de feature 05 (para la cascada).

> Recordatorio: TDD se ejecuta dentro de la fase 5 de feature-dev, concretamente en el GREEN pass de cada ciclo red-green-refactor. La fase 5 son ciclos TDD para lo marcado arriba + implementación directa para el resto, no dos procesos paralelos.

## Acceptance criteria

- [ ] Admin desactiva usuario con N reservas futuras → en BD el usuario queda `active=false` y sus reservas futuras son eliminadas.
- [ ] Las reservas pasadas del usuario desactivado se mantienen intactas.
- [ ] Los slots que ocupaban esas reservas vuelven a "libres" en `/reservar`.
- [ ] Usuario desactivado intenta login → mensaje "Tu cuenta está desactivada, contacta con el administrador".
- [ ] Admin reactiva al usuario → puede volver a hacer login normalmente (mantiene `passwordChangedAt` previo, no se le fuerza cambio).
- [ ] Admin no puede desactivarse a sí mismo (botón deshabilitado en UI + backend lo rechaza).
- [ ] Dialog de desactivación menciona el número exacto de reservas a cancelar.
- [ ] Toast tras desactivar/reactivar visible y claro.
- [ ] Toggle "Mostrar desactivados" en `/admin/usuarios` (feature 09) ya lista al desactivado con badge.
- [ ] E2E: desactivar borra futuras, login bloqueado con mensaje específico, reactivar restaura acceso, auto-desactivación bloqueada.

## Design reference

No tiene screen dedicado para el dialog "Desactivar usuario". Referencias visuales:

- **Patrón de dialog destructive**: `ScreenCancelDialog` en `designs/code/screens/admin-screens.jsx` (screenshot: `designs/screens/08-Dialog-cancelar.png`). Mismo layout — título "¿Desactivar usuario?" + descripción explicando consecuencias con la cifra de reservas a cancelar + botones "Volver" (outline) y "Desactivar usuario" (destructive) en grid de 2 columnas.
- **Botones "Desactivar" / "Reactivar"** en página de detalle: ya visibles en `ScreenAdminUsuarioDetail` (`designs/screens/11-Admin Usuario detalle.png`), sección "Acciones".
- **Error de cuenta desactivada en login**: usar `Alert` variant `destructive` con icono `AlertCircle` y título "Cuenta desactivada" — ver showcase en `designs/code/screens/foundations.jsx` (sección Components > Alert variant destructive).

> Referencia visual únicamente.

## Blocked by

- 06 — Mis reservas y cancelar
- 11 — Admin: editar usuario y resetear contraseña
