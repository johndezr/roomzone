---
name: design-to-code
description: Integrate a Claude Design export (screenshots + JSX + tokens) into the repository — inventory the artifacts, report drift vs the current DESIGN.md, reconcile with the user, wire each design screen to its corresponding feature file in /features/, and persist the "design = visual reference, code = implementation" rule in memory. Use when the user has placed a Claude Design export under /designs/ and wants to connect it to their existing PRD/DESIGN/features workflow.
---

# Design to Code (Claude Design → repo)

This skill bridges the handoff from [Claude Design](https://claude.ai/design) to the implementation phase. It assumes the user already has:

- `PRD.md` at the repo root.
- `DESIGN.md` at the repo root (the system spec — single source of truth for visual decisions).
- `features/0X-*.md` files (produced by `to-features` or equivalent).
- A Claude Design export placed under `/designs/` with the conventional structure (see below).

The skill is **specific to Claude Design's export format**. For other design tools (Figma exports, ad-hoc screenshots) the workflow needs adaptation.

## Expected `/designs/` structure

```
designs/
  screens/                            ← PNG screenshots of each view + state
    01-Login.png
    02-Cambiar-password.png
    ...
  code/
    tokens.css                        ← CSS variables (light + dark mode)
    Roomzone Design System.html       ← standalone HTML render of the system
    components.jsx                    ← primitives (Button, Card, TimeSlot, etc.)
    icons.jsx                         ← inline SVG icon inventory
    screens/
      user-screens.jsx                ← user-facing screen components
      admin-screens.jsx               ← admin screen components
      desktop-screens.jsx             ← desktop variants
      foundations.jsx                 ← showcase (palette, typography, toasts)
    uploads/
      DESIGN.md                       ← copy of the DESIGN.md uploaded to Claude Design
```

Filenames may vary; be flexible. If the user uploaded the export without the `code/` sub-folder, point them to that convention and ask if you should reorganize.

## Process

### 1. Take inventory

Without reading file bodies yet, list everything under `/designs/`:

- Screenshots in `designs/screens/` (count + names).
- Code files in `designs/code/` (sizes, line counts).
- Note any duplicates (e.g. a `tokens.css` both at `/designs/` and `/designs/code/`).
- Flag files that are clearly tool-internal noise (e.g. `tweaks-panel.jsx`, parts of `design-canvas.jsx`) and exclude them.

Report this inventory back to the user before proceeding.

### 2. Read the design system in parallel

Read these files in a single batched call to keep token cost down:

- `designs/code/components.jsx` (primitives inventory).
- `designs/code/icons.jsx` (icon inventory — map to `lucide-vue-next` or equivalent).
- `designs/code/screens/user-screens.jsx`.
- `designs/code/screens/admin-screens.jsx`.
- `designs/code/screens/desktop-screens.jsx`.
- `designs/code/screens/foundations.jsx` (optional but useful for verifying toast/component variants).
- `designs/code/uploads/DESIGN.md` (the version uploaded to Claude Design — needed for drift comparison).

Do NOT read `tweaks-panel.jsx` or `design-canvas.jsx` unless explicitly needed — they are the Claude Design tool's own UI and add token cost without value.

### 3. Drift report

Run `diff designs/code/uploads/DESIGN.md DESIGN.md` (or equivalent comparison) to find what changed between what the user uploaded and the current state.

Also compare the JSX output against `DESIGN.md` for substantive divergences (new patterns, different copy, added/removed elements).

Categorize each difference:

- **Critical**: contradicts a decision in PRD or DESIGN.md — must reconcile.
- **Improvement**: design tool added something genuinely better (improved empty states, better hierarchy, etc.) — recommend adopting.
- **Cosmetic**: minor styling difference, no decision impact — ignore unless user asks.

Present the drift as a short list with a recommendation per item. Ask the user which to adopt.

### 4. Reconcile

For each drift item the user approves:

- Update `DESIGN.md` to reflect the new decision (single source of truth).
- If tokens changed (e.g. dark mode added), update accordingly.

Never edit the files inside `/designs/` — those are frozen reference artifacts from the design tool.

### 5. Map screens to features

For each JSX screen component in the export, identify which `features/0X-*.md` file it belongs to. Heuristics:

- Match by route (e.g. `ScreenLogin` → feature touching `/login`).
- Match by domain (e.g. `ScreenAdminUsuarios` → feature about admin user list).
- Some screens map to multiple features (e.g. a day view may host both reservation creation and cooldown visualization).

Produce a mapping table: screen → feature(s) → screenshot path → JSX path + component name.

Identify any **gaps**: features that have no design coverage. Note them — they don't block, but the user should know.

### 6. Wire references into each feature

For each feature file in `/features/0X-*.md`, insert a new section **`## Design reference`** just before `## Blocked by` (or at the end if no `Blocked by` exists). The section should contain:

- Screenshot path(s) under `designs/screens/`.
- JSX file path + exact component name (e.g. `designs/code/screens/user-screens.jsx` → `ScreenLogin`).
- Primitives used (reference to `components.jsx`, `icons.jsx`).
- Any UX details from the JSX worth preserving as text (specific empty state layout, icon sizes, copy that differs from DESIGN.md, etc.).
- An explicit reminder: **"Referencia visual únicamente"** (or English equivalent). The Vue code is written from scratch using the project's chosen stack (shadcn-vue, composables, etc.).

For features with no dedicated design screen (e.g. concurrency edge cases, internal infra), point to the closest indirect reference (an analogous toast in `foundations.jsx`, a similar form in another screen, etc.). Be honest if no reference exists.

### 7. Persist the design/code boundary rule

Save the following rule as a `feedback`-type memory in the project's memory directory, so future conversations respect it automatically:

> Claude Design output (JSX/HTML/CSS in `designs/code/*`) is **visual reference only**. It is never copied into Vue components. The Vue code is written from scratch using the project's architecture (shadcn-vue, composables, validation, tests). CSS variables from `tokens.css` are imported into Tailwind `@theme` — that is the only artifact that crosses the boundary.

If memory infrastructure is not available, surface this rule to the user in the final summary and recommend they capture it themselves.

### 8. Summary report

After all updates, give the user:

- Number of feature files updated.
- Changes applied to `DESIGN.md`.
- Mapping table (screen → feature).
- Gaps flagged (features without design coverage).
- The memory rule saved.

## What this skill does NOT do

- Does not modify files inside `/designs/` — those are immutable reference artifacts.
- Does not copy any JSX/HTML/CSS into the production codebase.
- Does not install dependencies or generate Vue components.
- Does not work with arbitrary design tools — it assumes the Claude Design export format. For Figma, Sketch, or generic exports, adapt manually.

## Companion skills

- `to-prd-local` — produces the `PRD.md` that informs reconciliation decisions.
- `to-features` — produces the `features/0X-*.md` files that this skill wires design references into.

## Source for this workflow

Documented end-to-end in `docs/flow.md` (when present in the repo where this skill was first applied).
