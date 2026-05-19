# Feature 03 — Cambio forzado de contraseña en primer login

## What to build

Cuando un usuario tiene `passwordChangedAt === null` (recién creado o reseteado por admin), se le obliga a cambiar la contraseña antes de poder usar cualquier otra ruta de la app.

Backend:

- `POST /api/v1/me/password/initial` (o el nombre que prefieras): acepta `nuevaPassword` y `confirmarPassword`. No pide contraseña actual (la viene del email, no la conoce el usuario). Solo permitido si `passwordChangedAt === null`. Si OK, hashea con bcrypt (cost 10), actualiza `passwordHash` y pone `passwordChangedAt` al momento actual.
- Política de contraseñas validada: mínimo 8 caracteres, al menos una letra y un número.
- Guard o interceptor `FirstLoginGuard` (o lógica equivalente): cualquier request a una ruta protegida que no sea el endpoint de cambio inicial, cuando el usuario tiene `passwordChangedAt === null`, responde con un código que el frontend interpreta como "redirigir a cambio inicial". Posibles soluciones: header custom, código de error específico en el cuerpo (`code: 'FIRST_LOGIN_REQUIRED'`), o status 403 con cuerpo discriminable. Implementación a elección del desarrollador siempre que el frontend pueda reaccionar.
- El seed admin (feature 02) crea el usuario con `passwordChangedAt = null` → el primer login del admin también pasa por este flujo (importante para validarlo en E2E con el seed).

Frontend:

- Ruta `/cambiar-password-inicial` siguiendo DESIGN sección 5.2: Alert persistente arriba ("Por seguridad, debes cambiar la contraseña que te enviamos por email antes de continuar."), card con dos inputs (nueva, confirmar nueva), botón primary "Cambiar contraseña y continuar".
- Validación inline con VeeValidate + Zod (8+, letra+número, ambas coinciden).
- `useAuth` se actualiza para detectar el código de "first login required" y redirigir automáticamente, incluso desde rutas que ya estaban abiertas.
- Tras éxito: redirige a `/` (vista día placeholder hasta feature 05).

## Workflow

- **TDD**: sí, aplicar red-green-refactor en:
  - **Back**: módulo puro `passwordPolicy.validate(pwd)` que verifica longitud mínima 8 + al menos una letra + al menos un número. Función pura, ideal para TDD (un test por cada caso de error y el caso `Ok`).
- **Implementación directa (sin TDD)**: endpoint `POST /me/password/initial`, FirstLoginGuard (o interceptor equivalente), página Vue `/cambiar-password-inicial`, lógica de redirect en `useAuth` tras detectar `passwordChangedAt === null`.
- **feature-dev**: phases 5-6-7.

> Recordatorio: TDD se ejecuta dentro de la fase 5 de feature-dev, concretamente en el GREEN pass de cada ciclo red-green-refactor. La fase 5 son ciclos TDD para lo marcado arriba + implementación directa para el resto, no dos procesos paralelos.

## Acceptance criteria

- [ ] Admin recién seedeado, tras login, es redirigido a `/cambiar-password-inicial`.
- [ ] Intentar navegar a cualquier ruta protegida con `passwordChangedAt === null` redirige siempre a `/cambiar-password-inicial`.
- [ ] El endpoint de cambio inicial solo funciona si `passwordChangedAt === null`; intentarlo después devuelve error (use el endpoint de feature 04 en su lugar).
- [ ] Nueva password rechaza menos de 8 chars, sin letra, o sin número, con mensajes inline.
- [ ] Las dos contraseñas deben coincidir (error inline si no).
- [ ] Tras éxito, `passwordChangedAt` se setea y el siguiente login va a `/` directamente.
- [ ] Refresh en `/cambiar-password-inicial` mantiene el usuario en esa ruta.
- [ ] E2E: seed admin → login → forzado a cambiar → cambia → entra normalmente. Reintentar login → directamente a `/`.

## Design reference

- Screenshot mobile: `designs/screens/02-Cambiar contrase_a.png`
- Componente JSX: `designs/code/screens/user-screens.jsx` → `ScreenChangePassword`
- Primitivas usadas: `Alert` (variant default, con título), `Card`, `Field` (con helper text "8+ caracteres, letra y número."), `Button block`

> Referencia visual únicamente. La página Vue se construye desde cero.

## Blocked by

- 02 — Autenticación core
