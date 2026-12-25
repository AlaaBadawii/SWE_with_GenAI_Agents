---
name: setup-parallel-worktrees
description: Set up isolated Git worktrees for parallel feature development. Use when the user wants to develop multiple features simultaneously, decompose requirements into independent workstreams, or prepare isolated development environments.
---

# Parallel Feature Development

## Objective

Set up isolated Git worktrees for parallel feature development.

## Input

Extract feature requirements from the user's invocation (for example, invoking `/setup-parallel-worktrees` with feature requirements or asking in plain language to set up parallel worktrees) and relevant conversation context.

If requirements are missing or insufficient, ask for clarification before proceeding.

## Instructions

### 1. Inspect

- Identify the repository root and current branch.
- Inspect Git status, existing branches and worktrees.
- Identify the appropriate base branch and commit.
- Preserve all existing local changes.
- Inspect project dependencies and development instructions.

### 2. Plan

- Decompose requirements into independent features unless already defined.
- Identify dependencies and overlapping file ownership.
- Avoid parallelizing tightly coupled features.
- Define the scope and acceptance criteria of each feature.
- Establish the intended integration order.

### 3. Create

For each independent feature:

- Branch: `feature/[feature-name]`
- Directory: `../[repository-name]-[feature-name]`, relative to the repository root.
- Create the worktree from the agreed baseline.
- Use consistent, lowercase, hyphen-separated feature names.
- Reuse an existing worktree only if its configuration matches the intended setup.
- Never overwrite existing branches or directories.

### 4. Configure

- Install dependencies using the project's lockfiles when available.
- Configure isolated runtime resources where necessary.
- Avoid port, database, and temporary-file conflicts.
- Follow existing environment configuration conventions.
- Never expose or commit secrets.

### 5. Verify

- List all worktrees using `git worktree list`.
- Verify branch names and baseline commits.
- Verify dependency installation.
- Run relevant baseline checks.
- Report any failures or incomplete setup.
- Confirm that existing working trees remain unchanged.

### 6. Report

For each worktree, provide:

- Feature name and scope.
- Branch and absolute directory path.
- Baseline commit.
- Environment readiness.
- Dependencies on other features.
- Potential integration conflicts.

Include the recommended integration order.

Clearly distinguish verified results from assumptions and incomplete operations.

## Constraints

- Do not implement features during setup.
- Do not modify the main working tree.
- Do not delete branches or worktrees.
- Do not discard uncommitted changes.
- Do not merge or push branches.
- Do not bypass sandbox restrictions or approval requirements.
- Stop and report unsafe or ambiguous conditions.
- Make repeated execution safe.
- Do not claim that worktree isolation guarantees conflict-free integration.
