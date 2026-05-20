# Feature 02 — Autenticación core (login, JWT, seed admin)

## What to build

Sistema completo de autenticación para el resto de la app: modelo `User`, seed del admin inicial, endpoints de login/logout/me, JWT en cookie `httpOnly`, guard global, y página de login funcional en el frontend.

Backend:

- Modelo `User` en Prisma con todos los campos del PRD (`id`, `email`, `passwordHash`, `role` enum `ADMIN`/`USER`, `active`, `firstName`, `lastName`, `phone?`, `passwordChangedAt` nullable, `createdAt`, `updatedAt`). Migración aplicada.
- Script `npm run seed` que lee `SUPER_ADMIN_EMAIL` y `SUPER_ADMIN_PASSWORD` de env, crea un único usuario con rol `ADMIN` si no existe. Idempotente. Falla con mensaje claro si faltan las variables.
- `POST /api/v1/auth/login` (body: `email`, `password`): valida credenciales con bcrypt, si OK firma JWT y devuelve cookie `httpOnly Secure SameSite=Lax` con expiración 24h. Si falla devuelve `401` con mensaje en español.
- `POST /api/v1/auth/logout`: limpia la cookie. Siempre 200.
- `GET /api/v1/auth/me`: devuelve datos del usuario autenticado.
- Guard JWT **global** que rechaza requests sin cookie válida. Decorador `@Public()` que la excluye (usado en `/health` y `/auth/login`).
- Validación de campos con `class-validator` en el DTO de login.

Frontend:

- Página `/login` siguiendo DESIGN sección 5.1 (form centrado, inputs Email y Contraseña, botón "Iniciar sesión" ancho completo).
- Validación con VeeValidate + Zod (email válido, password requerido).
- Composable `useAuth`: estado del usuario logueado, funciones `login()`, `logout()`, `fetchMe()`. Persistencia entre recargas leyendo `/auth/me` al hidratar.
- Composable `useApi`: wrapper de `$fetch` que añade `credentials: 'include'` y centraliza el manejo de errores (401 → redirige a login, otros errores devuelven el body para que cada llamada decida).
- Middleware global de Nuxt: lee la cookie en SSR, llama a `/auth/me`. Si falta o falla, redirige a `/login`. Si está autenticado y visita `/login`, redirige a `/` (placeholder con texto "Bienvenido [nombre]" — la vista día se construye en feature 05).
- Botón "Cerrar sesión" provisional en algún lugar accesible (se moverá a `/perfil` en feature 04).

## Workflow

- **TDD**: sí, aplicar red-green-refactor en:
  - **Front**: componente Vue del login (form, validaciones, manejo de error 401).
  - **Back**: `passwordHasher` (hash + verify) y `passwordGenerator` (utilidad reutilizable en feature 10).
- **Implementación directa (sin TDD)**: controller `/auth/login`, JWT module config, guard global, seed admin, middleware Nuxt SSR, composable `useAuth`, composable `useApi`.
- **feature-dev**: phases 5-6-7. Recuerda: este skill no tiene contexto de lo hablado al momento de ejecutar esta feature, si hay contexto importante, resumelo y pasaselo.

> Recordatorio: TDD se ejecuta dentro de la fase 5 de feature-dev, concretamente en el GREEN pass de cada ciclo red-green-refactor. La fase 5 son ciclos TDD para lo marcado arriba + implementación directa para el resto, no dos procesos paralelos.

## Acceptance criteria

- [ ] `npm run seed` crea el admin la primera vez y no falla si ya existe.
- [ ] `POST /auth/login` con credenciales correctas devuelve 200 y setea cookie.
- [ ] `POST /auth/login` con credenciales inválidas devuelve 401 con `message: "Email o contraseña incorrectos"`.
- [ ] `GET /auth/me` con cookie válida devuelve datos del user; sin cookie devuelve 401.
- [ ] Cookie tiene flags `httpOnly`, `SameSite=Lax`, `Secure` (en prod) y expira en 24h.
- [ ] Frontend `/login` valida email y password requeridos con mensajes inline.
- [ ] Login válido redirige a `/` y mantiene sesión al recargar.
- [ ] Acceso a cualquier ruta protegida sin sesión redirige a `/login`.
- [ ] Acceso a `/login` con sesión activa redirige a `/`.
- [ ] Logout limpia cookie y vuelve a `/login`.
- [ ] E2E: login válido, login inválido, sesión persiste al recargar, logout funciona.

## Design reference

- Screenshot mobile: `designs/screens/01-Login.png`
- Componente JSX: `designs/code/screens/user-screens.jsx` → `ScreenLogin`
- Primitivas usadas: `Card`, `CardBody`, `Field`, `Button` (en `designs/code/components.jsx`)

> Referencia visual únicamente. El componente Vue (`pages/login.vue`) se construye desde cero con shadcn-vue + VeeValidate + Zod + `useAuth`.

## Blocked by

- 01 — Scaffolding e infraestructura base
