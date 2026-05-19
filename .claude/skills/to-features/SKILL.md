---
name: to-features
description: Break a plan, spec, or PRD into independently-grabbable feature files written to /features/ as numbered .md files using tracer-bullet vertical slices. Each file includes a `## Workflow` section that assigns TDD usage and feature-dev plugin phases per feature. Use when the user wants to convert a plan into local feature files without using any external issue tracker. Variant of `to-issues` without GitHub/Linear integration.
---

# To Features (local file variant)

Break a plan into independently-grabbable feature files using vertical slices (tracer bullets). Output is one `.md` file per feature in a `/features/` folder at the repository root, with zero-padded numbered naming.

## Process

### 1. Gather context

Work from whatever is already in the conversation context (typically a `PRD.md` produced by `to-prd-local`, a DESIGN.md, or the prior conversation). If the user passes a path to a spec document, read it.

### 2. Explore the codebase (optional)

If you have not already explored the codebase, do so to understand the current state. Feature titles and descriptions should use the project's domain vocabulary, and respect any ADRs in the area you're touching.

### 3. Draft vertical slices

Break the plan into **tracer bullet** features. Each feature is a thin vertical slice that cuts through ALL integration layers end-to-end, NOT a horizontal slice of one layer.

Slices may be 'HITL' (requires human interaction, e.g. design review) or 'AFK' (can be implemented without further human input). Prefer AFK over HITL where possible.

<vertical-slice-rules>
- Each slice delivers a narrow but COMPLETE path through every layer (schema, API, UI, tests)
- A completed slice is demoable or verifiable on its own
- Prefer many thin slices over few thick ones
</vertical-slice-rules>

### 4. Quiz the user

Present the proposed breakdown as a numbered table or list. For each slice, show:

- **Number + Title**: short descriptive name (will become the filename)
- **Type**: HITL / AFK
- **Blocked by**: which other feature numbers must complete first
- **User stories covered**: which user stories this addresses (if the source material has them)

Ask the user:

- Does the granularity feel right? (too coarse / too fine)
- Are the dependency relationships correct?
- Should any slices be merged or split further?
- Are the correct slices marked as HITL and AFK?

Iterate until the user approves the breakdown.

### 5. Propose workflow per feature

Once the breakdown is approved, propose a `## Workflow` block for each feature. The workflow defines two things:

1. **TDD**: whether the feature uses test-driven development, and on which specific modules/components.
2. **feature-dev phases**: which phases of the `feature-dev` Anthropic plugin to execute for this feature (not all features need all 7).

Apply the heuristics in the "Workflow assignment heuristics" section below to make an initial proposal. Present it as a table:

| # | Title | TDD | feature-dev phases |
|---|---|---|---|
| 01 | Title | no | 5-6-7 |
| 02 | Title | sí (X module, Y component) | 5-6-7 |
| 05 | Title | sí EXHAUSTIVO (Z module) | 2-4-5-6-7 |
| ... | | | |

Ask the user:
- Does the TDD assignment make sense for each feature? Too aggressive, too lenient?
- Are the feature-dev phases right? Any feature that should run all phases or skip more?
- Any features where TDD should be partial (some modules yes, others no)?

Iterate until approved.

**Note**: if the project does not use the `feature-dev` plugin, set the line to `feature-dev: n/a` for every feature and the Workflow section becomes effectively just a TDD declaration. The skill assumes both conventions but degrades gracefully.

### 6. Create the feature files

For each approved slice, create a file at `features/<NN>-<short-title>.md` where:

- `<NN>` is a zero-padded two-digit number reflecting the suggested implementation order.
- `<short-title>` is kebab-case (lowercase, hyphen-separated, ASCII only).

Examples: `features/01-scaffolding-infra.md`, `features/02-auth-core.md`, `features/13-admin-closures.md`.

If a `features/` folder does not exist, create it. If files with overlapping numbers already exist, ask the user before overwriting or renumbering.

Create files in dependency order (blockers first) so the "Blocked by" section can reference real existing filenames.

Use this body template:

<feature-template>

# Feature NN — Title

## What to build

A concise description of this vertical slice. Describe the end-to-end behavior, not layer-by-layer implementation.

Avoid specific file paths or code snippets — they go stale fast. Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it here and note briefly that it came from a prototype. Trim to the decision-rich parts — not a working demo, just the important bits.

## Workflow

- **TDD**: <no | sí, en X y Y módulos | parcial, en Z>
- **Implementación directa (sin TDD)**: <componentes/módulos que NO van con TDD>
- **feature-dev**: phases <list, e.g. "5-6-7" or "2-5-6-7" or "2-4-5-6-7">
- **Notas**: <opcional — observaciones de exploración o arquitectura específicas>

> Recordatorio: TDD se ejecuta dentro de la fase 5 de feature-dev, concretamente en el GREEN pass de cada ciclo red-green-refactor. La fase 5 son ciclos TDD para lo marcado arriba + implementación directa para el resto, no dos procesos paralelos.

(Omit the recordatorio block for features with `TDD: no` — otherwise it's noise.)

## Acceptance criteria

- [ ] Criterion 1
- [ ] Criterion 2
- [ ] Criterion 3

## Blocked by

- NN — Title of the blocking feature

Or "None — se puede empezar inmediatamente." (or English equivalent) if no blockers.

</feature-template>

After creating all files, give the user a brief summary: total feature count, the dependency graph (who blocks what), and the suggested implementation order.

## Workflow assignment heuristics

Use these rules to propose the `## Workflow` block in step 5. They are convention, not law — adapt to the project context.

### When to mark TDD = sí

- Features with **logic-dense pure modules** that can be tested without I/O: cooldown rules, slot generators, validators with multiple boundary cases.
- **Reusable utilities** that other features will consume: password hashing/generation, validation policies, deterministic resolvers.
- **Services testable via pure interface**: an `EmailService` with a `console` transport whose effect is a log line is TDD-friendly.

### When to mark TDD = no

- Clean CRUD endpoints (GET/POST/PATCH/DELETE) without special logic — tests would just exercise the controller plumbing.
- UI lists, tables, or forms whose validation is already covered by another feature's TDD.
- Pure configuration / wiring / scaffolding features.
- Database queries — better tested in E2E with real DB than in unit with mocks.

### When to mark TDD = parcial

- When the feature has a mix: a piece that can be extracted as a pure helper (TDD-able) plus integration work that must run against real infra (better with E2E or integration tests, not unit TDD).
- Example: a "cascade delete" feature where the rule of "which records to cascade" is pure (TDD) but the actual transactional delete is integration.

### When to include each feature-dev phase

| Phase | Include when |
|---|---|
| 1 Discovery | Skip always when the feature `.md` and source spec (PRD) already describe what to build clearly. |
| 2 Exploration | Skip on the first few features of a greenfield project (no codebase to explore yet). Include once there are 2-3 implemented features with patterns worth reusing. |
| 3 Clarification | Skip always when product decisions are already in the PRD and acceptance criteria. |
| 4 Architecture | Include only when there is a real architectural decision to design (multiple viable approaches with trade-offs). Skip when the architecture is already pinned in the spec. |
| 5 Implementation | Always — this is where the feature gets built. TDD lives inside this phase if marked. |
| 6 Quality review | Always — the 3 parallel code-reviewer agents catch issues before closing the feature. |
| 7 Summary | Always — closes the feature and updates CHANGELOG. |

Typical phase combinations:
- **5-6-7**: scaffolding, first few features in greenfield, simple CRUD.
- **2-5-6-7**: most CRUD/UI features once a codebase exists.
- **2-4-5-6-7**: complex features with architectural decisions (e.g. concurrency strategy, module separation).
- **All 7**: rarely needed if you have a PRD; useful for ambiguous greenfield features without a spec.

## What this skill does NOT do

- Does not publish anything to GitHub Issues, Linear, Jira, or any external issue tracker.
- Does not apply any labels.
- Does not require any tracker configuration or vocabulary.
- Does not modify any existing parent issue.

If the user explicitly wants tracker integration, use the original `to-issues` skill instead.

## Companion skills

- `to-prd-local` — produces the `PRD.md` that this skill typically consumes as input.
- `design-to-code` — adds visual references from a design system to each feature file produced by this skill.
