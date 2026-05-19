# Feature 11 — Admin: editar usuario y resetear contraseña

## What to build

Página de detalle de un usuario para el admin, con edición completa de sus datos y acción de "Resetear contraseña" que reaprovecha el EmailService de feature 10.

Backend:

- `GET /api/v1/admin/users/:id`: devuelve datos completos del usuario (sin password).
- `PATCH /api/v1/admin/users/:id`: actualiza `email`, `firstName`, `lastName`, `phone`, `role`. Valida unicidad de email si cambia. Devuelve el usuario actualizado.
- `POST /api/v1/admin/users/:id/reset-password`:
  - Genera nueva contraseña (mismo helper de feature 10).
  - Hashea con bcrypt y guarda.
  - Pone `passwordChangedAt = null` para forzar cambio en próximo login.
  - Llama `EmailService` con el template "Tu contraseña ha sido reseteada".
  - Devuelve `200` con mensaje de confirmación.

Frontend:

- Página `/admin/usuarios/[id]` siguiendo DESIGN sección 5.7:
  - Header con back a `/admin/usuarios`, nombre completo, badge rol, email, estado, fecha de creación.
  - Card "Datos" con form editable (email, nombre, apellidos, teléfono, rol). Botón "Guardar cambios".
  - Card "Acciones" con botones:
    - "Resetear contraseña" (default).
    - "Desactivar usuario" (variant destructive) — funcional en feature 12. En esta feature aparece pero no hace nada (placeholder) o queda disabled con tooltip.
- "Resetear contraseña" abre `Dialog` de confirmación con texto: "Se generará una nueva contraseña para [nombre] y se le enviará por email. Su contraseña actual dejará de funcionar." Botones Cancelar / Resetear.
- Tras éxito: toast "Nueva contraseña enviada a [email]." + recarga la página (refresca el último timestamp de cambio si se muestra).
- Cambio de email valida unicidad con error inline si falla.

## Workflow

- **TDD**: no — endpoints CRUD + reuso del flujo de feature 10 (`passwordGenerator` y `EmailService` ya testeados). No hay lógica de negocio nueva.
- **Implementación directa**: `GET/PATCH /admin/users/:id`, `POST /admin/users/:id/reset-password` (regenera + reenvía email + pone `passwordChangedAt=null`), página Vue de detalle con header de usuario + Card datos + Card acciones, Dialog de confirmación de reset.
- **feature-dev**: phases 2, 5, 6, 7.
- **Notas**: la fase 2 explora cómo quedó el endpoint `POST /admin/users` de feature 10 para reusar exactamente el mismo flujo de generación de contraseña + envío de email.

## Acceptance criteria

- [ ] Admin ve la página de detalle de cualquier usuario con sus datos completos.
- [ ] Editar nombre / apellidos / teléfono / rol y guardar persiste cambios y muestra toast.
- [ ] Cambiar email a uno duplicado muestra error inline.
- [ ] "Resetear contraseña" abre Dialog de confirmación.
- [ ] Confirmar reset genera nueva contraseña, la loguea (transporte console) o la envía (Resend), pone `passwordChangedAt=null`, y muestra toast de éxito.
- [ ] El usuario afectado, en su próximo login, es redirigido a `/cambiar-password-inicial` con la nueva contraseña recibida.
- [ ] La contraseña vieja deja de funcionar tras el reset.
- [ ] E2E: editar nombre persiste, cambiar email a duplicado falla, resetear contraseña genera nueva en logs, login con vieja falla, login con nueva fuerza cambio.

## Design reference

- Screenshot mobile: `designs/screens/11-Admin Usuario detalle.png`
- Componente JSX: `designs/code/screens/admin-screens.jsx` → `ScreenAdminUsuarioDetail`

**Detalles de UX a respetar**:
- Header del detalle: `Avatar size-48` con iniciales del usuario + nombre (text-lg semibold) + `Badge variant="secondary"` con rol, email en `muted-foreground`, línea de meta con indicador circular `success` + "Activo · Creado [fecha]".
- AppBar con flecha `ArrowLeft` + "Usuarios" como back button.
- Card "Datos" con Field por cada campo + Select de rol con `Icon.ChevronDown` absoluto posicionado.
- Card "Acciones" con dos botones `block`: "Resetear contraseña" (outline) + "Desactivar usuario" (destructive). La acción "Desactivar" se cablea en feature 12.

El dialog de confirmación de reset sigue el mismo patrón que `ScreenCancelDialog` (en `admin-screens.jsx`): título, descripción explicando consecuencias, botones outline/destructive en grid de 2 columnas.

> Referencia visual únicamente.

## Blocked by

- 10 — Admin: crear usuario + EmailService
