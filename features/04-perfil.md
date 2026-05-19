# Feature 04 — Vista de perfil (editar datos + cambiar contraseña)

## What to build

Página `/perfil` que permite al usuario ver y editar sus datos personales y cambiar su contraseña (flujo no forzado, requiere contraseña actual). También aloja el botón "Cerrar sesión" definitivo.

Backend:

- `PATCH /api/v1/me`: actualiza `firstName`, `lastName`, `phone`. No permite cambiar `email` ni `role` ni `active`.
- `POST /api/v1/me/password`: requiere `currentPassword`, `nuevaPassword`, `confirmarPassword`. Valida `currentPassword` con bcrypt antes de cambiar. Aplica la misma política (8+, letra+número). Actualiza `passwordHash` y `passwordChangedAt`.
- Validaciones con `class-validator`.

Frontend:

- Página `/perfil` siguiendo DESIGN sección 5.5: dos cards separadas.
  - **Datos personales**: email disabled con helper "Contacta con el administrador para cambiar tu email", inputs editables para nombre, apellidos, teléfono. Botón "Guardar cambios".
  - **Seguridad — Cambiar contraseña**: tres inputs (actual, nueva, confirmar). Botón "Cambiar contraseña".
- Cada card tiene su propio form con su propio submit, independientes.
- Toasts de éxito tras cada submit. Errores inline o alert según corresponda.
- Avatar circular con iniciales en el header de la app, enlazado a `/perfil`.
- Botón "Cerrar sesión" al final de la página (variant ghost con texto destructive). Mueve aquí el botón provisional de feature 02.

## Workflow

- **TDD**: no — son forms CRUD sin lógica de negocio nueva. La política de contraseña ya está cubierta por TDD en feature 03 y se reutiliza tal cual.
- **Implementación directa**: endpoints `PATCH /me` y `POST /me/password` (con verificación de `currentPassword`), página Vue `/perfil` con dos cards (datos + seguridad), Avatar con iniciales en header, botón "Cerrar sesión" definitivo.
- **feature-dev**: phases 2, 5, 6, 7.
- **Notas**: la fase 2 explora qué patrones quedaron implementados en features 02-03 para reusar (forms con VeeValidate+Zod, manejo de toasts, estructura de Card del `/login`, password policy ya testada).

## Acceptance criteria

- [ ] Usuario logueado ve sus datos actuales en `/perfil`.
- [ ] Editar nombre/apellidos/teléfono y guardar persiste cambios y muestra toast.
- [ ] Email aparece disabled con helper text.
- [ ] Cambiar contraseña con contraseña actual correcta y nueva válida persiste y muestra toast.
- [ ] Contraseña actual incorrecta muestra error inline o alert.
- [ ] Política de nueva contraseña (8+, letra+número, coincidencia) valida con mensajes inline.
- [ ] Avatar con iniciales en header navega a `/perfil`.
- [ ] Logout funciona desde el botón de `/perfil` y redirige a `/login`.
- [ ] El botón provisional de logout de feature 02 está eliminado o reemplazado por enlace a `/perfil`.
- [ ] E2E: editar perfil, cambiar contraseña con actual válida, intentar con actual inválida, logout desde perfil.

## Design reference

- Screenshot mobile: `designs/screens/09-Perfil.png`
- Componente JSX: `designs/code/screens/user-screens.jsx` → `ScreenPerfil`
- Estructura: dos `Card` (`Datos personales`, `Seguridad` con `CardDesc`), email `Field` `disabled` con helper, botón "Cerrar sesión" `ghost-destructive` con icono `LogOut`.
- Avatar con iniciales: `Avatar` size 32 en header, definido en `components.jsx`.

> Referencia visual únicamente.

## Blocked by

- 03 — Cambio forzado de contraseña en primer login
