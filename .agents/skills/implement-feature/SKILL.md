---
name: implement-feature
description: Implement, test, and verify a software feature using existing project requirements and specifications. Supports both standard and spec-driven development workflows, including features assigned to parallel Git worktrees.
---

# Feature Implementation

## Objective

Implement a complete, tested, and documented feature
while preserving existing functionality and repository
integrity.

## Input

Extract the requested feature, requirements, constraints,
and assigned branch or worktree from the user's invocation
and relevant conversation context.

## Instructions

### 1. Inspect

- Read all applicable AGENTS.md instructions.
- Inspect the project structure and existing architecture.
- Identify relevant components, tests, and documentation.
- Inspect Git status, branches, and worktrees.
- Identify existing functionality that can be reused.

### 2. Detect Development Workflow

Determine whether the project follows Spec-Driven
Development (SDD).

Inspect:

- Repository and project instructions.
- The project's specs directory.
- Existing specification conventions.
- Documented development workflows.

Do not assume that a project follows SDD solely because
a directory named specs exists.

#### If SDD is not enabled

- Use the user's requirements as the feature input.
- Establish clear acceptance criteria.
- Continue with the standard implementation workflow.

#### If SDD is enabled

- Locate the requested feature's specification directory
  within the project's specs directory.
- Follow the project's existing naming and discovery
  conventions.

If the feature specification directory does not exist:

- Report the missing specification directory.
- Recommend using the specify-feature skill.
- Stop before creating implementation changes.

If the feature specification directory exists:

- Read all applicable feature specification files.
- Read relevant project-level specifications and contracts.
- Verify that the specification is ready for implementation
  according to the project's review policy.
- Treat the specification as the authoritative source
  of truth.

If the specification is incomplete, unapproved where
approval is required, or materially inconsistent:

- Report the blocking issues.
- Stop before implementation.

Do not create or modify feature specifications as part
of this skill.

### 3. Prepare

- Identify the appropriate baseline branch and commit.
- Reuse an assigned feature branch or worktree if available.
- Otherwise, create a dedicated feature branch according
  to the repository's branching policy.
- Verify the active branch before modifying files.
- Preserve unrelated and uncommitted changes.
- Establish the relevant verification baseline.

### 4. Plan

- Identify the feature scope and acceptance criteria.
- Identify affected components and public contracts.
- Identify dependencies, edge cases, and failure scenarios.
- Determine required tests and documentation updates.
- Prepare a concise implementation plan.

For SDD projects:

- Derive the implementation plan from the existing
  feature specification.
- Preserve specified requirements, constraints,
  and contracts.

Proceed autonomously when requirements are clear.

### 5. Implement

- Follow all applicable AGENTS.md engineering guidelines.
- Implement the feature incrementally.
- Reuse existing components and abstractions.
- Preserve established architecture and public contracts.
- Add or update relevant tests.
- Handle expected errors and edge cases.
- Keep changes focused on the requested feature.

For SDD projects:

- Implement according to the feature specification.
- Do not silently deviate from specified requirements.
- Report specification defects or necessary changes.
- Stop affected implementation work when a specification
  change is required.

For parallel development:

- Work only within the assigned worktree.
- Respect established file ownership.
- Preserve shared interface contracts.
- Do not modify other worktrees.

### 6. Verify

- Verify every applicable acceptance criterion.
- Run feature-specific tests.
- Run relevant regression tests.
- Run applicable linting, type checking, and build checks.
- Verify user-facing behavior at runtime when practical.
- Resolve failures introduced by the feature.
- Report pre-existing failures separately.

For SDD projects:

- Verify implementation conformance against the
  feature specification.
- Map requirements to implementation and test evidence.
- Report missing requirements and specification deviations.
- Verify compliance with specified contracts.

Do not declare completion while material verification
failures or specification deviations remain unresolved.

### 7. Document

- Update affected implementation and usage documentation.
- Document significant engineering decisions and trade-offs.
- Keep documentation consistent with actual behavior.
- Do not modify authoritative specifications.

### 8. Review

- Inspect the complete diff against the feature baseline.
- Check for unintended changes and unnecessary complexity.
- Verify that existing functionality remains intact.
- Check for secrets, temporary artifacts, and debug code.
- Confirm that required verification gates pass.

### 9. Finalize

- Create focused commits when authorized.
- Follow established commit message conventions.
- Leave the feature on its dedicated branch.
- Do not merge or push without authorization.

For parallel development, report readiness for the
integrate-parallel-features skill.

### 10. Report

Provide:

- Feature name and implemented scope.
- Development workflow: standard or SDD.
- Specification directory, if applicable.
- Branch and worktree path.
- Baseline commit.
- Acceptance criteria and verification results.
- Important engineering decisions.
- Tests added or updated.
- Documentation changes.
- Commit identifiers, if applicable.
- Specification conformance, if applicable.
- Remaining risks, limitations, or blockers.
- Feature readiness verdict: GO or NO-GO.

## Constraints

- Follow all applicable AGENTS.md instructions.
- Never implement directly on main.
- Never create or modify feature specifications.
- Never bypass an existing SDD workflow.
- Do not implement an SDD feature without its
  required specification.
- Do not silently deviate from approved specifications.
- Do not modify unrelated functionality.
- Do not modify other feature worktrees.
- Do not introduce speculative requirements.
- Do not weaken tests to obtain passing results.
- Do not fabricate verification results.
- Do not perform unauthorized destructive Git operations.
- Do not merge or push without authorization.
- Stop and report material blockers.
