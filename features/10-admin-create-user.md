# Feature 10 — Admin: crear usuario + EmailService

## What to build

Permite al admin dar de alta a un nuevo usuario, generando una contraseña aleatoria y enviándole sus credenciales por email. Incluye la implementación del `EmailService` con dos transportes (`console` y `resend`) seleccionable por env, ya que es la primera feature que lo necesita.

Backend:

- **EmailService** con dos transports inyectables según `EMAIL_TRANSPORT`:
  - `console`: imprime el email completo en `Logger` (subject, destinatario, body con la contraseña en texto plano).
  - `resend`: envía vía SDK oficial de Resend usando `RESEND_API_KEY`. Remitente configurable por env (default `onboarding@resend.dev`).
- **Template único** HTML reutilizable con título variable. Casos de uso definidos: "Bienvenido a Roomzone" (creación) y "Tu contraseña ha sido reseteada" (feature 11). Body común: saludo, contraseña en monoespaciado, instrucciones para entrar y cambiarla.
- **Generador de contraseñas**: 12 caracteres, mezcla de mayúsculas, minúsculas, números y 1-2 símbolos seguros (`!@#$%&*?`). Sin caracteres ambiguos (0/O, 1/l).
- `POST /api/v1/admin/users` (body: `email`, `firstName`, `lastName`, `phone?`, `role`):
  - Valida unicidad de email (case insensitive). Si duplicado, `409` con mensaje claro.
  - Genera contraseña, la hashea con bcrypt (cost 10).
  - Crea User con `active=true`, `passwordChangedAt=null`.
  - Llama `EmailService` para enviar credenciales.
  - Devuelve el usuario creado (sin password).
- Validación con `class-validator` (email válido, requeridos, rol enum).

Frontend:

- Página `/admin/usuarios/nuevo` siguiendo DESIGN sección 5.7:
  - Form con inputs: Email, Nombre, Apellidos, Teléfono (opcional), Rol (Select USER/ADMIN, default USER).
  - Botón "Crear usuario y enviar credenciales".
  - Validación inline con VeeValidate + Zod.
- Tras éxito:
  - Toast positivo: "Usuario creado. Credenciales enviadas a [email]."
  - Navega a `/admin/usuarios/[id]` (página de detalle de feature 11; mientras tanto puede navegar a `/admin/usuarios`).
- Tras error de email duplicado: error inline en el campo email.

## Workflow

- **TDD**: sí, en:
  - **Back**: `EmailService` con transport `console` — interfaz pura testeable (input email payload → assertion sobre el log del Logger interceptado). Un test por cada plantilla (credenciales iniciales, reset de contraseña).
  - **Back**: `passwordGenerator` se reutiliza de feature 02 (ya con TDD); el flujo aquí solo verifica integración (en E2E), no se vuelve a tocar el módulo puro.
- **Implementación directa**: `POST /admin/users` (orquesta validación de unicidad + creación + envío email en transacción), plantilla HTML reusable, transport `resend`, formulario Vue `/admin/usuarios/nuevo` con VeeValidate+Zod.
- **feature-dev**: phases 2, 5, 6, 7.
- **Notas**: la fase 2 explora el módulo de auth de feature 02 (`passwordHasher`, `passwordGenerator`, schema User, `passwordChangedAt`) y el patrón de role guard de feature 09 para reusar exactamente la misma arquitectura.

> Recordatorio: TDD se ejecuta dentro de la fase 5 de feature-dev, concretamente en el GREEN pass de cada ciclo red-green-refactor. La fase 5 son ciclos TDD para lo marcado arriba + implementación directa para el resto, no dos procesos paralelos.

## Acceptance criteria

- [ ] `EMAIL_TRANSPORT=console` en `.env` hace que los emails se loguen en consola con subject, destinatario, y body completo incluyendo la contraseña generada.
- [ ] `EMAIL_TRANSPORT=resend` con `RESEND_API_KEY` válida envía emails reales.
- [ ] Admin completa el form de "Nuevo usuario" y se crea el registro en BD.
- [ ] Tras crear, el log del backend muestra el email con la contraseña en plano.
- [ ] Toast de éxito visible tras crear.
- [ ] Intentar crear con email duplicado falla con `409` y mensaje claro en el campo email.
- [ ] Form valida formato de email, campos requeridos y rol válido.
- [ ] El nuevo usuario tiene `passwordChangedAt=null` y `active=true`.
- [ ] El nuevo usuario puede hacer login con la contraseña del log y es redirigido a `/cambiar-password-inicial` (validación cruzada con feature 03).
- [ ] Contraseña generada cumple política: 12 chars, mezcla de tipos, sin ambiguos.
- [ ] E2E: admin crea usuario, log contiene credenciales, ese usuario hace login y es forzado a cambiar contraseña.

## Design reference

No tiene screen dedicado para el form de "Nuevo usuario". Como referencia visual usar:

- `ScreenAdminUsuarioDetail` en `designs/code/screens/admin-screens.jsx` — la sección "Datos" tiene la estructura exacta del form a construir (Card con CardHeader + CardBody, Field por cada campo, Select de Rol con `Icon.ChevronDown` posicionado, Button "Guardar cambios" — sustituido aquí por "Crear usuario y enviar credenciales").
- Screenshot equivalente: `designs/screens/11-Admin Usuario detalle.png` (sección Datos).
- El form de "Nuevo usuario" es esencialmente el mismo sin el header con avatar y sin la sección "Acciones".

EmailService no tiene UI propia: en `console` se imprime en logs, en `resend` se envía sin feedback visual al admin más allá del toast post-creación.

> Referencia visual únicamente.

## Blocked by

- 03 — Cambio forzado de contraseña en primer login
- 09 — Admin: listado de usuarios y role guard
