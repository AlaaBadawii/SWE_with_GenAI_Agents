---
name: orchestrate-subagents
description: Orchestrate complex tasks using specialized native subagents, parallel worktrees, and existing engineering skills while controlling resource consumption.
---

# Orchestrate Subagents

## Objective

Coordinate independent tasks through native subagent delegation, maximizing engineering value while minimizing unnecessary context, duplication, and resource consumption.

## 1. Understand the Request

- Read applicable AGENTS.md instructions.
- Identify the target repository and project.
- Determine the applicable development methodology.
- Identify deliverables, constraints, dependencies, and acceptance criteria.
- Use direct execution for simple tasks that do not benefit from delegation.

## 2. Decompose and Assign

- Divide complex work into focused, independently executable tasks.
- Dynamically assign specialized subagent roles.
- Define each task's scope, inputs, expected outputs, and file ownership.
- Identify shared dependencies and potential conflicts.
- Execute dependent tasks sequentially.

## 3. Prepare Execution

For analysis and review:

- Use read-only subagents.
- Use a common repository baseline.
- Avoid unnecessary worktrees.

For parallel implementation:

- Invoke the setup-parallel-worktrees skill.
- Assign each independent implementation task its own worktree.
- Invoke the implement-feature skill within each assigned worktree.
- Follow the project's established development methodology:
  - SDD projects: Respect approved specifications, contracts,
    and review gates.
  - Non-SDD projects: Follow the standard engineering workflow
    and user-defined requirements.
- Do not introduce SDD unless explicitly requested.
Do not duplicate procedures defined by existing skills.

## 4. Delegate and Manage Resources

- Use actual native subagents rather than simulated roles.
- Determine the appropriate number of subagents and concurrency level based on task requirements, dependencies, and available resources.
- Respect the user's selected model and reasoning level.
- Do not intentionally escalate models without explicit approval.
- Provide only the context necessary for each task.
- Avoid redundant analysis, reviews, and repeated work.
- Launch pending tasks as execution slots become available.
- Do not introduce nested delegation unless necessary and authorized.

If native subagents are unavailable, report the limitation and proceed sequentially when appropriate.

## 5. Monitor and Recover

- Track pending, running, completed, failed, and blocked tasks.
- Collect results as tasks complete.
- Resolve blockers without restarting successful tasks.
- Preserve completed changes and existing worktrees.
- If interrupted, inspect existing progress and resume unfinished tasks.
- Do not repeatedly retry failures without addressing their cause.

## 6. Consolidate Results

- Verify task completion against acceptance criteria.
- Reconcile contradictory findings and remove duplicates.
- Verify material claims using available evidence.
- For implementation tasks, invoke integrate-parallel-features.
- Invoke the document skill when documentation updates are required.
- Respect all applicable verification and approval gates.

The orchestrator remains responsible for the final result.

## 7. Safety Boundaries

- Follow repository instructions and project contracts.
- Preserve unrelated changes and protected branches.
- Prevent concurrent writes to shared files.
- Do not bypass tests or approval gates.
- Do not merge into the target branch, push, or perform destructive cleanup without explicit authorization.

## 8. Final Report

Provide a concise report covering:

- Completed and incomplete tasks.
- Subagent assignments and execution strategy.
- Branches and worktrees, when applicable.
- Integration and verification results.
- Remaining blockers and limitations.
- GO or NO-GO verdict.

Report model changes and resource consumption only when observable.
