# Feature 05 — Booking foundation (vista día + reservar + festivos)

## What to build

Núcleo del producto: el usuario ve la disponibilidad de la sala día a día y puede reservar un slot de 30 o 60 minutos. Esta feature deja el flujo "feliz" completo, sin cooldown (feature 07), sin race condition (feature 08) y sin cierres custom (feature 13). Los festivos oficiales de Tenerife ya se respetan aquí porque viven en `date-holidays` y no requieren UI.

Backend:

- Modelo `Booking` en Prisma: `id` (UUID v7), `userId` FK, `startsAt` y `endsAt` (TIMESTAMPTZ), `createdAt`. Índice por `userId` y por rango temporal.
- Módulo puro de **generación de slots**: dado `(fecha, reservasDelDíaGlobales, reservasDelUsuario, festivosDelDía, ahora)`, devuelve la lista de slots con estado (`libre` | `ocupado-mio` | `ocupado-otro` | `pasado` | `cerrado`). Sin dependencias de BD ni de `Date.now()` — todo se recibe por parámetro para que sea testeable en unit.
- Módulo puro de **validación de reserva**: dado `(reservaPropuesta, reservasDelUsuario, reservasGlobales, festivosDelDía, ahora)`, devuelve `Ok` o un error tipado (`SlotEnPasado`, `FueraDeHorario`, `DiaCerrado`, `SlotOcupado`, `MasDe30DiasEnFuturo`). Sin cooldown todavía. Sin BD.
- Integración `date-holidays` con `ES` + provincia Canarias. Cache en memoria por año.
- `GET /api/v1/bookings/day?date=YYYY-MM-DD`: devuelve los slots del día (8:00–19:00, granularidad 30 min, L-V) con su estado para el usuario autenticado. Si el día es festivo o fin de semana, devuelve respuesta con `closed: true` y razón ("festivo" | "fin-de-semana") y sin slots.
- `POST /api/v1/bookings`: body `{ startsAt, duration }` (duration en minutos, solo 30 o 60). Valida usando el módulo de validación. Si OK crea la reserva y devuelve el objeto. Si error, devuelve `400` (o `409` para slot ocupado) con mensaje claro.
- Horario operativo y duraciones permitidas hardcodeadas (L-V, 8:00-19:00, 30 y 60 min).

Frontend:

- Página `/reservar` (y `/` redirige aquí) siguiendo DESIGN sección 5.3.
  - Header sticky con nombre app + avatar (de feature 04).
  - Selector de fecha: chevron izq / "Lunes 18 mayo" (con `date-fns` locale `es`) / chevron der + botón "Hoy" si no estamos en hoy.
  - Si día cerrado: mensaje "El coworking está cerrado este día (festivo)" o "(fin de semana)" sin lista de slots.
  - Lista de slots con scroll vertical, componente `<TimeSlot>` (DESIGN sección 4) con estados libre / ocupado-mio / ocupado-otro / pasado / cerrado. **No incluir cooldown todavía** (feature 07).
  - Slots ocupados por otros muestran solo "Ocupado" — sin nombre.
- Tap en slot libre abre Sheet (móvil) o Dialog (desktop) con:
  - Título "Reservar slot" + fecha y hora.
  - Toggle "30 min" / "60 min".
  - "60 min" deshabilitado con tooltip si el siguiente slot no está libre o cae fuera de 19:00.
  - Botón "Confirmar reserva" + "Cancelar".
- Optimistic update: al confirmar, el slot pasa visualmente a "Tu reserva" inmediatamente; si el POST falla, revertir + toast destructive.
- Toast de éxito tras crear ("Reserva confirmada para el [fecha] a las [hora].").
- Toda hora se formatea con `date-fns-tz` y zona fija `Atlantic/Canary`, ignorando la zona del navegador.

## Workflow

- **TDD**: sí, EXHAUSTIVO, en:
  - **Back**: módulo puro `generateSlots(fecha, reservasGlobales, reservasUsuario, festivos, ahora)` — corazón del producto. Decenas de casos boundary (día normal, festivo, fin de semana, día pasado, slot ocupado por otro, slot ocupado propio, slot de 60 min que cabe / no cabe, primer slot del día, último slot del día).
  - **Back**: módulo puro `validateBooking(propuesta, contexto)` — un test por cada error tipado (`SlotEnPasado`, `FueraDeHorario`, `DiaCerrado`, `SlotOcupado`, `MasDe30DiasEnFuturo`) y el caso `Ok`.
- **Implementación directa (sin TDD)**: `POST /bookings`, `GET /bookings/day`, integración `date-holidays` (cache anual), componente Vue `TimeSlot.vue`, vista día completa, Sheet de reservar con toggle de duración, optimistic update.
- **feature-dev**: phases 2, 4, 5, 6, 7.
- **Notas**: TDD es CRÍTICO aquí — toda la lógica de negocio del MVP vive en estos dos módulos puros, cada bug impacta directamente la experiencia de reserva. Incluyo fase 4 (architecture design) porque hay decisión real sobre cómo separar módulos puros (sin dependencia de Prisma) de los servicios que los usan. La fase 2 explora la estructura del backend NestJS ya implementada en features 02-04.

> Recordatorio: TDD se ejecuta dentro de la fase 5 de feature-dev, concretamente en el GREEN pass de cada ciclo red-green-refactor. La fase 5 son ciclos TDD para lo marcado arriba + implementación directa para el resto, no dos procesos paralelos.

## Acceptance criteria

- [ ] `/reservar` muestra slots de 30 min entre 8:00 y 19:00 de L-V.
- [ ] Festivos de Canarias se muestran como "El coworking está cerrado este día (festivo)" sin slots.
- [ ] Fin de semana se muestra como "Cerrado (fin de semana)" sin slots.
- [ ] Día pasado se puede navegar pero todos los slots aparecen como "Pasado" no clickables.
- [ ] Slot libre clickable abre Sheet (móvil) / Dialog (desktop).
- [ ] Toggle 30/60 visible; opción 60 deshabilitada con tooltip cuando no cabe.
- [ ] Confirmar reserva crea registro en BD y slot pasa a "Tu reserva" optimistamente.
- [ ] Si POST falla, el slot vuelve al estado anterior y aparece toast destructive.
- [ ] Reservar slot ocupado falla con mensaje claro y refresca slots.
- [ ] Reservar en pasado falla (no debería ser alcanzable por UI).
- [ ] Reservar más de 30 días en el futuro falla con mensaje claro.
- [ ] Reserva inmediata (que empieza en los próximos minutos del slot actual) permitida.
- [ ] Hora visualizada siempre en `Atlantic/Canary` aunque navegador esté en otra zona.
- [ ] Módulo de generación de slots cubierto por tests unit con casos: día normal, festivo, fin de semana, pasado, todos los estados de slot, slots de 60 min que cruzan dos celdas.
- [ ] Módulo de validación cubierto por tests unit con cada caso de error tipado y el caso Ok.
- [ ] E2E: ver día, reservar slot libre, ver "Tu reserva", reservar ocupado falla, festivo no muestra slots.

## Design reference

Esta es la feature con más superficie visual. Cubre 4 screens y el componente central `TimeSlot`.

**Screenshots**:
- Mobile vista día: `designs/screens/03-Vista dia.png`
- Mobile día cerrado: `designs/screens/04-Dia cerrado.png`
- Mobile sheet reservar: `designs/screens/05-Sheet-reservar.png`
- Desktop vista día: `designs/screens/1- desktop Reservar.png`

**JSX**:
- `designs/code/screens/user-screens.jsx` → `ScreenDayView`, `ScreenDayClosed`, `ScreenReserveSheet`, helpers `DayHeader` + `DateSelector`.
- `designs/code/screens/desktop-screens.jsx` → `ScreenDesktopDayView`, helpers `DesktopFrame` + `DesktopHeader`.

**Componente central**:
- `TimeSlot` en `designs/code/components.jsx` — define los 6 estados visuales (`libre`, `mio`, `otro`, `cooldown`, `pasado`, `cerrado`). El estado `cooldown` se implementa visualmente aquí aunque la lógica viene en feature 07.

**Detalles de UX a respetar**:
- Día cerrado: empty state con `CalendarOff size-12`, título + razón + botón "Ver siguiente día disponible".
- Sheet móvil: toggle de duración (rz-toggle), botón "60 min" deshabilitado con tooltip si no cabe.
- Desktop: layout en grid 2 columnas (`grid-cols-2`), `max-w-2xl` centrado.

> Referencia visual únicamente. `components/TimeSlot.vue` se escribe desde cero con props (`time`, `state`, `action`, `sub`), emits, lógica reactiva y tests unitarios. El comportamiento (qué hace cada estado) viene de este `.md`, no del JSX.

## Blocked by

- 02 — Autenticación core
