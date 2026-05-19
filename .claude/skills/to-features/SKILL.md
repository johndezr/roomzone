---
name: to-features
description: Break a plan, spec, or PRD into independently-grabbable feature files written to /features/ as numbered .md files using tracer-bullet vertical slices. Use when the user wants to convert a plan into feature files locally without using any external issue tracker. Variant of `to-issues` without GitHub/Linear integration.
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

### 5. Create the feature files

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

## Acceptance criteria

- [ ] Criterion 1
- [ ] Criterion 2
- [ ] Criterion 3

## Blocked by

- NN — Title of the blocking feature

Or "None — se puede empezar inmediatamente." (or English equivalent) if no blockers.

</feature-template>

After creating all files, give the user a brief summary: total feature count, the dependency graph (who blocks what), and the suggested implementation order.

## What this skill does NOT do

- Does not publish anything to GitHub Issues, Linear, Jira, or any external issue tracker.
- Does not apply any labels.
- Does not require any tracker configuration or vocabulary.
- Does not modify any existing parent issue.

If the user explicitly wants tracker integration, use the original `to-issues` skill instead.

## Companion skills

- `to-prd-local` — produces the `PRD.md` that this skill typically consumes as input.
- `design-to-code` — adds visual references from a design system to each feature file produced by this skill.
