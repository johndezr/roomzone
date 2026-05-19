---
name: to-prd-local
description: Turn the current conversation context into a PRD and write it as PRD.md at the repository root. Use when the user wants to create a PRD from the current context without publishing to any external issue tracker. Variant of `to-prd` without GitHub/Linear integration.
---

This skill takes the current conversation context and codebase understanding and produces a `PRD.md` file at the repository root. Do NOT interview the user — just synthesize what you already know from the conversation (typically from a prior `grill-me` session or equivalent decision-gathering work).

## Process

1. **Explore the repo** to understand the current state of the codebase, if you haven't already. Use the project's domain vocabulary throughout the PRD. Respect any ADRs in the area you're touching.

2. **Sketch out the major modules** you will need to build or modify to complete the implementation. Actively look for opportunities to extract deep modules that can be tested in isolation.

A deep module (as opposed to a shallow module) is one which encapsulates a lot of functionality in a simple, testable interface which rarely changes.

Check with the user that these modules match their expectations. Check with the user which modules they want tests written for.

3. **Write the PRD** using the template below into a file at `PRD.md` (repository root). If a `PRD.md` already exists, ask the user before overwriting — propose an alternative name (`PRD-v2.md`, etc.) if appropriate.

After writing, give the user a one-paragraph summary of what was produced and confirm the file path.

<prd-template>

# PRD — {{project name}}

## Problem Statement

The problem that the user is facing, from the user's perspective.

## Solution

The solution to the problem, from the user's perspective.

## User Stories

A LONG, numbered list of user stories. Each user story should be in the format of:

1. As an <actor>, I want a <feature>, so that <benefit>

<user-story-example>
1. As a mobile bank customer, I want to see balance on my accounts, so that I can make better informed decisions about my spending
</user-story-example>

This list of user stories should be extremely extensive and cover all aspects of the feature.

## Implementation Decisions

A list of implementation decisions that were made. This can include:

- The modules that will be built/modified
- The interfaces of those modules that will be modified
- Technical clarifications from the developer
- Architectural decisions
- Schema changes
- API contracts
- Specific interactions

Do NOT include specific file paths or code snippets. They may end up being outdated very quickly.

Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it within the relevant decision and note briefly that it came from a prototype. Trim to the decision-rich parts — not a working demo, just the important bits.

## Testing Decisions

A list of testing decisions that were made. Include:

- A description of what makes a good test (only test external behavior, not implementation details)
- Which modules will be tested
- Prior art for the tests (i.e. similar types of tests in the codebase)

## Out of Scope

A description of the things that are out of scope for this PRD.

## Further Notes

Any further notes about the feature.

</prd-template>

## What this skill does NOT do

- Does not publish to any external issue tracker (Linear, GitHub Issues, Jira, etc.).
- Does not apply any triage labels.
- Does not require any tracker vocabulary or labels configuration.
- Does not interview the user — assumes context already exists. If you need to gather decisions first, invoke `grill-me` or equivalent before this skill.

If the user explicitly wants tracker integration, use the original `to-prd` skill instead.
