---
name: integrate-parallel-features
description: Safely integrate features developed in parallel Git worktrees. Use when the user wants to combine feature branches, resolve integration conflicts, verify feature compatibility, or prepare integrated changes for merging into the main branch.
---

# Parallel Feature Integration

## Objective

Safely integrate independently developed features into a
single integration branch before merging into the main branch.

## Input

Extract feature names, branches, and integration requirements
from the user's invocation (for example, invoking `/integrate-parallel-features` with the target feature branches or requesting parallel branch integration in plain language) and relevant conversation context.

If the target features or integration requirements are
ambiguous, ask for clarification before proceeding.

## Instructions

### 1. Inspect

- Identify the repository root and current branch.
- Inspect Git status, existing branches, and worktrees.
- Identify the target base branch and its current commit.
- Verify that all requested feature branches exist.
- Inspect each feature branch's commits, changes, and status.
- Detect uncommitted changes and unfinished implementations.
- Inspect existing development and testing instructions.
- Read applicable `AGENTS.md` instructions and determine whether the target project follows Spec-Driven Development (SDD) or standard feature development. Do not assume a project follows SDD solely because a directory named `specs` exists.
- Preserve all existing local changes.

### 2. Plan

- Identify dependencies between feature branches.
- Identify overlapping files and shared components.
- Assess potential merge conflicts and compatibility risks.
- Determine the safest integration order.
- Define integration acceptance criteria.
- Identify required feature and regression tests.

For SDD projects:

- Read the project's SDD protocol, shared contracts, review gates, and the approved feature specifications for all participating branches.
- Include applicable Integration Readiness gate criteria in the integration acceptance criteria.

For non-SDD projects, continue with the standard integration planning workflow.

### 3. Prepare

- Create an integration branch:
  `integration/<scope>` (or `integration/parallel-features`
  when no scope name is specified).
- Create a dedicated integration worktree outside the
  repository root.
- Use the verified target base commit as the starting point.
- Reuse an existing integration branch or worktree only
  after verifying its state and compatibility.
- Never overwrite existing branches or directories.
- Configure the integration development environment.
- Run baseline checks before merging any features.

### 4. Integrate

For each feature branch, following the integration order:

- Record the current integration commit.
- Merge the feature branch into the integration branch.
- Preserve feature commit history.
- Inspect the resulting changes.
- Resolve merge conflicts using the intended behavior
  and acceptance criteria of both features.
- Preserve existing functionality and public contracts.
- Run relevant feature and integration tests.
- Verify that the merged feature behaves as intended.
- Stop if unresolved conflicts or material failures remain.

Never blindly accept one side of a merge conflict.

If resolving a conflict requires an ambiguous architectural
or product decision, ask the user before proceeding.

### 5. Verify

After integrating all feature branches:

- Verify that every requested feature has been integrated.
- Inspect the complete diff against the target base branch.
- Check for accidentally omitted or overwritten changes.
- Verify that all features work together.
- Run the full regression test suite.
- Run applicable linting, type checking, and build checks.
- Verify shared interfaces and runtime compatibility.
- Report all failures, skipped checks, and limitations.

For SDD projects:

- Verify applicable Integration Readiness gates defined by the project's SDD protocol.
- Verify that the integrated implementation conforms to all participating approved feature specifications and shared contracts.
- Report specification deviations, contract incompatibilities, or unresolved gate failures without modifying authoritative specifications.

Do not declare integration successful unless all required
verification gates pass.

### 6. Review

Provide an integration report containing:

- Target base branch and baseline commit.
- Development workflow: standard or SDD.
- Integration branch and worktree path.
- Integrated feature branches and commit identifiers.
- Integration order.
- Merge conflicts and their resolutions.
- Feature verification results.
- Specification conformance and Integration Readiness gate results, if applicable.
- Regression test results.
- Build, linting, and type-checking results.
- Remaining risks and limitations.
- Final integration commit.
- Merge readiness verdict: GO or NO-GO.

### 7. Merge

Only after successful verification and explicit user approval:

- Recheck the target branch for new changes.
- If the target branch has advanced, integrate its changes
  and repeat the required verification checks.
- Follow the repository's established merge or pull request
  policy.
- Merge the verified integration branch into the target branch.
- Verify the resulting target branch commit.
- Run post-merge regression checks.
- Report the final merge status.

### 8. Cleanup Handoff

After successful integration and merging:

- Identify feature branches and worktrees eligible for cleanup.
- Verify that their intended changes are preserved in the
  target branch.
- Identify uncommitted, untracked, or unmerged work.
- Recommend cleanup only for verified safe candidates.
- Hand off cleanup to a dedicated worktree cleanup skill if
  available, or provide explicit manual cleanup commands for
  user confirmation.

Do not automatically delete branches or worktrees.

## Constraints

- Do not discard existing local changes.
- Do not modify the original feature worktrees.
- Do not rewrite existing commit history.
- Do not force-push or force-delete branches.
- Do not blindly resolve merge conflicts.
- Do not disable or weaken tests to obtain passing results.
- Do not modify authoritative SDD specifications; report specification defects or deviations instead.
- Do not bypass repository branch protection.
- Do not bypass sandbox restrictions or approval requirements.
- Do not merge into the target branch without explicit approval.
- Do not push remote changes without explicit authorization.
- Do not delete branches or worktrees.
- Stop and report unsafe or ambiguous conditions.
- Make repeated execution safe.
- Distinguish verified results from assumptions.
