---
name: specify-feature
description: Create or revise a feature specification within an existing Spec-Driven Development (SDD) project. Use when preparing the next feature for review, translating requirements into verifiable specifications, or refining an existing feature specification before implementation.
---

# Feature Specification

## Objective

Produce a complete, consistent, and verifiable feature
specification for review before implementation.

## Input

Extract the requested feature, objectives, requirements,
and constraints from the user's invocation and relevant
conversation context.

If the user requests the next feature without naming it,
identify it from the project's roadmap and dependencies.

Ask for clarification when material ambiguity prevents
reliable specification.

## Instructions

### 1. Inspect

- Read all applicable AGENTS.md instructions.
- Identify the project root and its development workflow.
- Inspect Git status, branches, and worktrees.
- Inspect the existing architecture and implementation.
- Identify the project's specs directory.
- Read the SDD protocol, roadmap, shared contracts,
  and applicable existing specifications.

If the project does not follow SDD:

- Report that the SDD infrastructure is missing.
- Recommend using the initialize-sdd skill.
- Stop without creating specifications.

### 2. Identify Feature

- Identify the requested feature in the project roadmap.
- Determine its objectives, scope, and dependencies.
- Inspect existing feature specification directories.
- Follow established numbering and naming conventions.
- Identify affected components and public contracts.
- Check whether the feature has already been implemented
  or specified.

If a feature specification already exists:

- Report its location and current status.
- Do not overwrite it.
- Revise it only when explicitly requested.

### 3. Prepare

- Identify the appropriate baseline branch and commit.
- Follow the repository's branching policy.
- Reuse an assigned task branch when appropriate.
- Otherwise, create a dedicated specification branch
  (`spec/<name>`, unless existing repository conventions
  specify another name).
- Verify the active branch before modifying files.
- Preserve existing local changes.

### 4. Analyze Requirements

- Understand the problem and expected outcomes.
- Inspect relevant existing implementation.
- Identify functional and non-functional requirements.
- Identify constraints and dependencies.
- Identify edge cases and failure scenarios.
- Identify security, reliability, and compatibility concerns.
- Identify overlapping or conflicting requirements.
- Distinguish confirmed requirements from assumptions.
- Define explicit non-goals.

Do not invent product requirements or architectural
decisions unsupported by available evidence.

Resolve material ambiguities before finalizing the
specification.

### 5. Generate Specification

Create the feature specification directory within the
project's existing specs directory.

Follow the project's established specification structure,
templates, and naming conventions.

The specification must cover, where applicable:

- Feature objectives and problem statement.
- Scope and non-goals.
- Functional requirements.
- Non-functional requirements.
- Constraints and dependencies.
- Interfaces and data contracts.
- Expected behavior.
- Error handling and edge cases.
- Compatibility and migration requirements.
- Acceptance criteria.
- Implementation plan.
- Verification strategy.

Assign stable requirement and acceptance criterion
identifiers when required by the SDD protocol.

Scale specification detail according to the feature's
complexity and risk.

Do not introduce unnecessary files, abstractions,
or speculative requirements.

### 6. Validate

Review the generated specification for:

- Completeness.
- Internal consistency.
- Clarity and lack of ambiguity.
- Compatibility with project-level specifications.
- Compatibility with existing architecture.
- Dependency correctness.
- Feasibility.
- Testability.
- Requirements-to-acceptance-criteria traceability.
- Explicit boundaries and non-goals.

Verify that the acceptance criteria are measurable
and independently verifiable.

Identify unresolved decisions, assumptions, and risks.

Do not hide unresolved issues or silently resolve
material product decisions.

### 7. Prepare for Review

- Set the specification status to draft or pending review
  according to the project's SDD protocol.
- Update specification indexes or roadmap references
  only when required by the established workflow.
- Review the complete specification diff.
- Verify documentation links and references.
- Confirm that no application implementation was modified.

Present the specification for user review.

Do not approve the specification on behalf of the user.

Do not begin implementation.

### 8. Report

Provide:

- Feature name and objectives.
- Specification directory path.
- Specification files created or updated.
- Branch and baseline commit.
- Feature scope and non-goals.
- Dependencies and affected contracts.
- Important proposed engineering decisions.
- Acceptance criteria summary.
- Assumptions and unresolved questions.
- Risks and limitations.
- Specification validation results.
- Review readiness verdict: GO or NO-GO.

A GO verdict means the specification is ready for review,
not that it is approved for implementation.

After explicit approval, follow the project's SDD protocol
to record the approved specification status.

Recommend the implement-feature skill as the next step
only after the specification is approved.

## Constraints

- Follow all applicable AGENTS.md instructions.
- Do not initialize SDD infrastructure.
- Do not implement application functionality.
- Do not modify application source code or tests.
- Do not overwrite existing specifications.
- Do not silently modify approved requirements.
- Do not change shared contracts without authorization.
- Do not invent requirements or verification results.
- Do not approve your own specification.
- Do not bypass the specification review gate.
- Do not perform unauthorized destructive Git operations.
- Do not merge or push without authorization.
- Stop and report material blockers.
