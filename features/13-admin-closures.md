# Feature 13 — Admin: calendario de cierres custom

## What to build

Vista admin para marcar días adicionales como cerrados (vacaciones del coworking, puentes locales) que se suman a los festivos oficiales ya gestionados desde feature 05. Los festivos no son editables; solo los cierres custom.

Backend:

- Modelo `CustomClosure` en Prisma: `id` (UUID v7), `date` (date, **unique**), `createdAt`.
- `GET /api/v1/admin/closures?month=YYYY-MM`: devuelve para el mes:
  - Lista fusionada con `{ date, type }` donde `type` ∈ `weekend` | `holiday` | `custom`.
  - Los días `weekend` y `holiday` se calculan en vuelo (no se persisten).
  - Los `custom` vienen de la tabla `CustomClosure`.
- `POST /api/v1/admin/closures` (body: `date`):
  - Rechaza con `400` si la fecha es: fin de semana, festivo oficial, o ya existe como custom.
  - Rechaza con `400` si la fecha tiene reservas existentes (mensaje: "Este día tiene N reservas. Cancélalas antes de marcar el día como cerrado.") — el admin puede gestionarlas manualmente.
  - Si OK, crea el registro y devuelve `201`.
- `DELETE /api/v1/admin/closures/:date`: elimina el cierre custom de esa fecha. Rechaza con `400` si no existe (es decir, no se puede borrar un festivo).
- Slot generation (módulo de feature 05) extendido: además de festivos, considera también `CustomClosure` para marcar días como cerrados. El módulo recibe la lista de closures relevantes como parámetro (mantiene su pureza).
- `GET /api/v1/bookings/day?date=...` (feature 05) extendido para responder `closed: true, reason: 'custom-closure'` cuando aplique.

Frontend:

- Página `/admin/calendario-cierres` siguiendo DESIGN sección 5.8:
  - Componente `Calendar` de shadcn-vue, navegable por mes con chevrons.
  - Días renderizados según tipo:
    - Laborable libre: clickable.
    - Festivo oficial: indicador `●` o estilo distintivo, no clickable, no editable.
    - Cierre custom: indicador `◯` o estilo similar, clickable para quitarlo.
    - Fin de semana: estilo deshabilitado, indicador `*`, no editable.
    - Día pasado: visible pero no editable (no tiene sentido cerrar el pasado).
  - Leyenda debajo del calendario explicando los tres tipos.
  - Al seleccionar un día editable:
    - Si es laborable libre: botón "Marcar como cerrado".
    - Si es cierre custom: botón "Quitar cierre".
  - Confirmación inline (sin dialog separado) o con un dialog simple — a elección durante implementación.
- Tras acción, recarga el mes actual y muestra toast.
- Manejo de error "día con reservas": el toast muestra el mensaje del backend con el número.

## Workflow

- **TDD**: usa el skill TDD sí, en:
  - **Back**: módulo puro `resolveClosedDays(rangoFechas, festivos, customClosures)` — fusiona las tres fuentes de "cerrado" (fin de semana, festivo, custom). Idealmente extiende o sustituye limpiamente al resolver implícito de feature 05 (que solo conocía festivos).
  - **Back**: función pura `canCreateClosure(fecha, existingBookings)` — verifica que no haya reservas en esa fecha, que no sea festivo oficial, que no sea fin de semana, que no exista ya como custom.
- **Implementación directa**: modelo Prisma `CustomClosure`, `GET /admin/closures?month=`, `POST /admin/closures`, `DELETE /admin/closures/:date`, integración del nuevo resolver en `generateSlots` de feature 05, página Vue del calendario con shadcn-vue `Calendar`, componente `CalendarCell` con sus 5 estados.
- **feature-dev**: phases 2, 5, 6, 7.
- **Notas**: la fase 2 es especialmente importante aquí — el resolver de feature 05 se modifica, así que hay que entender exactamente sus tests existentes para no romperlos al integrar los CustomClosure.

> Recordatorio: TDD se ejecuta dentro de la fase 5 de feature-dev, concretamente en el GREEN pass de cada ciclo red-green-refactor. La fase 5 son ciclos TDD para lo marcado arriba + implementación directa para el resto, no dos procesos paralelos.

## Acceptance criteria

- [ ] Admin navega a `/admin/calendario-cierres` y ve el mes actual con festivos oficiales marcados.
- [ ] Admin selecciona un día laborable libre y lo marca como cerrado → en `/reservar` ese día aparece como "Cerrado" sin slots.
- [ ] Admin selecciona un día con cierre custom y lo quita → en `/reservar` el día vuelve a mostrar slots.
- [ ] Intentar marcar como cerrado un día con reservas existentes falla con mensaje claro indicando el número.
- [ ] Festivos oficiales aparecen marcados pero no son clickables/editables.
- [ ] Fines de semana visiblemente deshabilitados, no editables.
- [ ] Días pasados visibles pero no editables.
- [ ] Leyenda explica los tres tipos (festivo, custom, fin de semana).
- [ ] La generación de slots (feature 05) ahora considera también los CustomClosure en el cálculo.
- [ ] Cierre custom de un día festivo es rechazado por backend (no se puede duplicar el bloqueo).
- [ ] E2E: marcar día como cierre custom → ese día cerrado en `/reservar`, quitar cierre → vuelve a mostrar slots, festivo oficial no editable, día con reservas no se puede marcar.

## Design reference

- Screenshot mobile: `designs/screens/12-Admin-Calendario cierres.png`
- Componente JSX: `designs/code/screens/admin-screens.jsx` → `ScreenCalendarioCierres`, helper `CalendarCell`.

**Detalles de UX a respetar**:
- Subtítulo bajo "Cierres": "Festivos oficiales (Tenerife) y cierres extra del coworking."
- Calendario en `Card` con header de mes (chevron izq / "Mayo 2026" semibold / chevron der).
- Grid 7 columnas con headers L M X J V S D en `muted-foreground text-xs uppercase`.
- 5 estados de día (`CalendarCell`):
  - `normal` — clickable, sin estilo extra
  - `weekend` — color muted con opacidad 0.5 + punto pequeño superior derecho
  - `festivo` — color destructive bold + dot destructive 4×4 abajo centrado (no editable)
  - `custom` — color warning oscurecido bold + dot anillado warning 4×4 abajo (clickable para quitar)
  - `selected` — background primary, foreground inverso
- Separador `rz-sep` antes de la leyenda.
- Leyenda con 3 entradas (dot destructive · dot warning anillado · punto medio) explicando cada tipo.
- Card secundaria abajo con eyebrow "MARCADO" + fecha en text-lg + botón destructive `block` ("Marcar como cerrado" o "Quitar cierre" según estado).

> Referencia visual únicamente. El calendario real usa el componente `Calendar` de shadcn-vue, configurado/estilado para representar los mismos 5 estados.

## Blocked by

- 09 — Admin: listado de usuarios y role guard
