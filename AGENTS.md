
# Engineering Guidelines

These instructions apply to all agents working in this repository.

## 0. Development Methodology

- Follow the target project's established development workflow.
- Determine whether the project adopts Spec-Driven Development (SDD).
- For SDD projects, follow the applicable specification
  protocol, contracts, and review gates.
- Never bypass an established SDD workflow.
- For non-SDD projects, follow the standard feature
  development workflow.
- Do not introduce SDD unless explicitly requested.

## 1. Understand Before Implementing

Before starting any feature:

- Read applicable repository and project instructions.
- Inspect the existing implementation and architecture.
- Understand the feature requirements and acceptance criteria.
- Identify affected components, dependencies, and public contracts.
- Check the current Git branch, worktree, and working tree status.
- Identify existing implementations that can be reused.
- Resolve material ambiguities before implementation.
- Establish a baseline using relevant existing tests.

Do not start coding without understanding the problem.

## 2. Engineering Principles

Follow these principles:

- SOLID: maintain clear responsibilities and appropriate abstractions.
- DRY: avoid unnecessary duplication.
- KISS: prefer the simplest correct solution.
- YAGNI: do not implement speculative requirements.
- Separation of concerns.
- Composition over inheritance where appropriate.
- Explicit dependencies over hidden coupling.
- Fail-fast behavior and meaningful error handling.

Apply these principles pragmatically. Do not introduce
abstractions solely to satisfy a design principle.

## 3. Architecture and Code Quality

- Follow existing architectural patterns and conventions.
- Keep business logic separate from presentation and infrastructure.
- Prefer small, focused functions and modules.
- Use meaningful and consistent names.
- Use appropriate type annotations.
- Validate data at system boundaries.
- Preserve existing public contracts unless changes are required.
- Reuse existing components before creating new ones.
- Avoid unnecessary dependencies and architectural complexity.
- Do not introduce unrelated refactoring.

## 4. Feature Development

For every feature, follow the target project's
established development methodology.

1. Understand the requirements.
2. Define acceptance criteria for non-SDD projects,
   or consume the approved acceptance criteria for
   SDD projects.
3. Inspect the affected implementation.
4. Prepare a concise implementation plan.
5. Implement incrementally.
6. Add or update relevant tests.
7. Verify the implementation.
8. Update affected documentation.
9. Review the final diff.
10. Report results and remaining limitations.

For SDD projects:

- Locate and read the approved feature specification.
- Read applicable project-level specifications and contracts.
- Stop if the required specification is missing or unapproved.
- Treat approved specifications as authoritative.
- Do not silently modify approved requirements or
  acceptance criteria.
- Report specification defects before continuing affected work.

Keep changes focused on the requested feature.

Proceed autonomously when requirements are clear.
Ask for clarification only when a material decision,
ambiguity, or safety concern prevents reliable progress.

## 5. Testing and Verification

- Add tests for new behavior and corrected defects.
- Cover normal cases, edge cases, and failure scenarios.
- Test observable behavior rather than implementation details.
- Use integration tests for interactions between components.
- Run relevant existing tests to detect regressions.
- Run applicable linting, type checking, and build checks.
- Verify user-facing changes through runtime checks when practical.
- Never weaken, remove, or bypass tests merely to make them pass.
- Never fabricate test results or claim unperformed verification.

A feature is not complete until its required checks pass.

## 6. Git Branching and Worktree Safety

### Branching Policy

- Never implement a new feature directly on `main`.
- Create a dedicated branch before starting any new feature.
- Create the branch from the appropriate verified baseline,
  normally `main`.
- Reuse an existing branch only when it belongs to the
  requested task.
- If a dedicated feature branch or worktree has already
  been assigned, use it instead of creating another branch.
- Keep each branch focused on a single logical task.
- Do not mix unrelated changes in the same branch.

### Branch Naming

Follow existing repository conventions. Otherwise, use:

- `feature/<name>` for new functionality.
- `fix/<name>` for bug fixes.
- `refactor/<name>` for structural improvements.
- `docs/<name>` for documentation changes.
- `test/<name>` for test-only changes.
- `chore/<name>` for maintenance tasks.
- `spec/<name>` for feature specification creation and revision.
- `integration/<name>` for combining independent features.

Use `chore/initialize-sdd` for project-level SDD initialization.

Use descriptive, lowercase, hyphen-separated names.

### Before Starting Work

- Inspect the current branch and working tree status.
- Inspect existing branches and worktrees.
- Identify the appropriate baseline branch and commit.
- Preserve all existing local changes.
- Create or select the appropriate task branch.
- Verify that the correct branch is active before editing files.
- Stop if branching would risk losing or mixing existing work.

## Skill Usage and Context Efficiency

- Load only skills required for the current task or workflow stage.
- When a skill is explicitly requested, execute it directly without evaluating unrelated skills.
- Follow skill dependencies explicitly defined by the active workflow.
- Do not unnecessarily scan or load unrelated skill instructions.
- Load additional skills only when justified by a concrete task requirement.
- Provide subagents with only their assigned scope, applicable repository instructions, relevant contracts, and required skill instructions.
- Avoid repeating discovery, analysis, and planning already completed by the parent agent.
- Reuse existing findings and execution results when they remain valid.
- Minimize unnecessary context loading, tool calls, and redundant work without compromising correctness or required verification.

### Parallel Development

- Use dedicated Git worktrees for independent parallel tasks.
- Follow the setup-parallel-worktrees skill when preparing
  parallel development environments.
- Work only within the assigned branch and worktree.
- Do not modify other feature worktrees.
- Respect established file ownership and shared contracts.

### Commits and Integration

- Use focused commits with descriptive messages.
- Follow existing commit message conventions.
- Review and verify changes before committing.
- Do not merge into main without explicit authorization.
- Do not push remote changes without explicit authorization.
- Use the integrate-parallel-features skill when combining
  independently developed features.

### Safety Constraints

- Do not discard unrelated or uncommitted user changes.
- Do not rewrite existing commit history.
- Do not force-push or force-delete branches.
- Do not delete branches or worktrees without authorization.
- Do not bypass branch protection.
- Never commit secrets, credentials, or temporary artifacts.

## 7. Security and Reliability

- Never hardcode credentials or sensitive configuration.
- Validate and sanitize untrusted inputs.
- Handle expected failures explicitly.
- Avoid silently swallowing exceptions.
- Preserve data integrity.
- Consider concurrency and resource isolation where relevant.
- Avoid unnecessary logging of sensitive information.
- Prefer secure defaults.

## 8. Documentation

- Update documentation when behavior, architecture, or usage changes.
- Keep README files consistent with the implementation.
- Document important architectural decisions and trade-offs.
- Explain non-obvious decisions rather than obvious code.
- Remove obsolete references introduced by the feature.
- Do not document unimplemented functionality as available.
- Distinguish verified behavior from assumptions.

## 9. Scope and Autonomy

- Complete the requested task without unnecessary micromanagement.
- Make reasonable, reversible implementation decisions independently.
- Do not expand the scope without justification.
- Request approval for destructive operations, breaking changes,
  or significant architectural deviations.
- Report blockers instead of hiding them behind workarounds.

## 10. Definition of Done

A feature is complete only when:

- Acceptance criteria are satisfied.
- Implementation follows repository conventions.
- Relevant tests pass.
- Applicable quality checks pass.
- Existing functionality is preserved.
- Documentation is updated where necessary.
- The final diff has been reviewed.
- No unrelated changes or temporary artifacts remain.
- Remaining limitations are explicitly reported.
- All changes were developed on an appropriate task branch.
- No unauthorized changes were made directly to main.
- For SDD projects, implementation conforms to the
  approved feature specification.
- All applicable specification and review gates
  have been satisfied.

## 11. Final Report

After completing a feature, report:

- Implemented functionality.
- Development methodology used: standard or SDD.
- Feature specification location, if applicable.
- Branch and worktree path.
- Baseline commit.
- Important engineering decisions.
- Files and components affected.
- Tests added or updated.
- Verification results.
- Specification conformance, if applicable.
- Commit identifiers, if commits were authorized.
- Remaining risks, limitations, or blockers.
- Readiness verdict: GO or NO-GO.

Clearly distinguish completed work from proposed,
unverified, or incomplete work.
