# Parallel AI-Assisted Development with Git Worktrees

This engineering guide documents a reusable, repository-agnostic workflow for running multiple AI coding agents in parallel using **Git worktrees**, safely integrating their outputs, and verifying everything before merging into `main`.

It builds directly on the learning objective of Dr. Jules White's course lesson **"Allowing Claude Code to Work in Parallel with Git Worktrees"**—demonstrating disciplined parallel AI-assisted engineering rather than merely implementing application features—and extends it into a portable, safety-gated workflow powered by standard `SKILL.md` skills.

> For repository-wide engineering governance (`AGENTS.md`), standard vs. optional Spec-Driven Development (SDD) lifecycles, and the full skills catalog, see [Engineering Governance, Agent Skills, and SDD](./engineering-workflow-and-sdd.md). For a concrete end-to-end walkthrough with real commits, merge conflict resolutions, and test results, see the [LedgerFlow Parallel Development Case Study](../exercises/01-expense-tracker/docs/dev/parallel-development-case-study.md).

---

## 1. Git Worktree Fundamentals

A **Git worktree** attaches an additional working directory and branch checkout to an existing Git repository. Instead of stashing changes, switching branches in a single directory, or maintaining separate clones, each worktree provides an independent filesystem checkout backed by the same local Git object database.

```mermaid
flowchart TB
    Repo[".git/ (Shared Object Database, Refs & History)"]
    Main["Main Worktree<br/>./&lt;repo&gt; [main]"]
    WT1["Feature Worktree A<br/>../&lt;repo&gt;-&lt;feature-a&gt; [feature/&lt;feature-a&gt;]"]
    WT2["Feature Worktree B<br/>../&lt;repo&gt;-&lt;feature-b&gt; [feature/&lt;feature-b&gt;]"]
    WTInt["Integration Worktree<br/>../&lt;repo&gt;-integration [integration/&lt;scope&gt;]"]

    Repo --- Main
    Repo --- WT1
    Repo --- WT2
    Repo --- WTInt
```

### Working Directory Isolation vs. Shared Repository Metadata

Understanding what Git worktrees isolate—and what they share—prevents subtle failures during parallel agent execution:

| Dimension | Isolated per Worktree? | Practical Implication |
| :--- | :---: | :--- |
| **Checked-out files & working tree** | Yes | Two agents can edit, build, and test different features concurrently without overwriting each other's uncommitted files. |
| **Index (staging area) & `HEAD`** | Yes | Staging and committing in one worktree never affects another worktree's `git status`. |
| **Dependencies (`node_modules`, `.venv`, build caches)** | Yes (per directory) | Each worktree requires its own dependency installation and build artifacts. |
| **Git object database, commits, branches, tags, remotes** | **No (Shared)** | Commits created in one worktree are immediately visible to all other worktrees; a branch checked out in one worktree cannot be checked out simultaneously in another. |
| **Worktree administrative metadata (`.git/worktrees/`)** | **Shared in main `.git`** | Deleting a worktree folder manually leaves stale metadata marked `prunable` until cleaned with `git worktree prune`. |

### What Worktree Isolation Does *Not* Guarantee

> [!IMPORTANT]
> **Git worktree isolation is filesystem isolation, not merge or runtime isolation.**

1. **No guarantee of conflict-free integration**: Two agents working in separate worktrees can still modify the same files (for example, `package.json`, shared routing/layout shells, or navigation headers) or introduce incompatible behavioral assumptions (semantic conflicts) even when Git auto-merges cleanly.
2. **No guarantee of independent runtime resources**: Processes launched from sibling worktrees share the same host machine and browser environment:
   - **Network ports**: Two `npm run dev` servers default to the same port (e.g., `localhost:3000`) unless explicitly assigned distinct ports.
   - **Browser storage**: Applications served on the same origin (`http://localhost:3000`) share `localStorage`, `sessionStorage`, cookies, and IndexedDB.
   - **Databases, caches, and temp files**: Shared local databases (PostgreSQL, Redis, SQLite paths), lockfiles, or fixed `/tmp` paths can collide unless configured per worktree.

---

## 2. End-to-End Parallel Engineering Workflow

```mermaid
flowchart LR
    S1["1. Inspect &<br/>Decompose"] --> S2["2. Create Sibling<br/>Worktrees"]
    S2 --> S3["3. Configure &<br/>Verify Baselines"]
    S3 --> S4["4. Run Parallel<br/>Coding Agents"]
    S4 --> S5["5. Integrate in<br/>Dedicated Worktree"]
    S5 --> S6["6. Resolve Conflicts<br/>& Run Gates"]
    S6 --> S7["7. Approve & Merge<br/>to main"]
    S7 --> S8["8. Explicit<br/>Cleanup"]
```

### 2.1 Feature Decomposition & Dependency Analysis

Before creating any worktree, inspect repository state (`git status`, `git branch`, `git worktree list`) and decompose requirements into independent workstreams:

- **Good candidates for parallelization**: Self-contained modules, distinct UI views or APIs, independent calculation/export pipelines, or separate test suites with narrow, predictable integration seams.
- **Poor candidates for parallelization**: Tightly coupled features rewriting the same core data model, auth layer, or shared state hook simultaneously. Serialize tightly coupled work instead of paying compounding merge costs.
- **Map overlapping file ownership upfront**: Identify shared entry points (`package.json`, root layouts, headers, routers, barrel exports) and establish an intended **integration order** before implementation begins.

### 2.2 Worktree Creation & Environment Configuration

Create one branch and sibling directory per independent feature from a verified baseline commit:

```bash
# Inspect current repository state and baseline commit
git status
git rev-parse --short HEAD

# Create sibling worktrees on dedicated feature branches
git worktree add -b feature/<feature-a> ../<repo-name>-<feature-a> main
git worktree add -b feature/<feature-b> ../<repo-name>-<feature-b> main

# Verify worktree layout
git worktree list
```

Then configure each worktree independently:

- Install dependencies from the project's lockfile (for example, `npm ci` or `npm install` inside the relevant project directory of each worktree).
- Assign isolated runtime resources when running services concurrently (e.g., `PORT=3001` vs. `PORT=3002`, distinct `.env.local` or database names).
- Run baseline checks (`typecheck`, `lint`, existing tests) in each worktree before starting agent implementation so pre-existing failures are never confused with feature regressions.
- Never modify `main`, overwrite existing branches/directories, or commit secrets.

### 2.3 Parallel Agent Execution

Open one coding agent session per feature worktree—typically invoking [`implement-feature`](../.agents/skills/implement-feature/SKILL.md) inside each worktree—so each agent operates in an isolated working directory while following [`AGENTS.md`](../AGENTS.md):

- Give each agent a **scoped brief**: feature boundaries, acceptance criteria, files it owns, shared touchpoints to keep minimal, and required verification commands.
- Instruct each agent to commit its completed, verified work to its feature branch (`feature/<name>`) rather than touching `main`, and never modify other feature worktrees.
- Keep the main working tree clean while feature agents run.

#### Using Parallel Worktrees in SDD Projects

When a target project has enabled optional **Spec-Driven Development (SDD)**, parallel worktrees follow the same filesystem and merge isolation rules with three additional governance constraints (detailed in [Engineering Governance, Agent Skills, and SDD](./engineering-workflow-and-sdd.md#5-parallel-development-integration-standard-and-sdd)):

1. **Approved specifications in the baseline**: [`setup-parallel-worktrees`](../.agents/skills/setup-parallel-worktrees/SKILL.md) detects SDD projects, verifies that approved feature specifications (from [`specify-feature`](../.agents/skills/specify-feature/SKILL.md)) and applicable shared contracts exist in the verified baseline commit before preparing worktrees, and stops affected workstream preparation if required specifications are missing or unapproved.
2. **Contract-bound implementation**: Each parallel agent running [`implement-feature`](../.agents/skills/implement-feature/SKILL.md) treats its approved feature spec and `specs/contracts.md` as authoritative and stops if a spec defect is found rather than silently deviating.
3. **SDD integration readiness**: [`integrate-parallel-features`](../.agents/skills/integrate-parallel-features/SKILL.md) detects SDD projects and verifies both standard test/build gates and the SDD **Integration Readiness** gate (specification conformance and shared contract compatibility across participating features), reporting deviations without modifying authoritative specifications.

### 2.4 Integration Branches & Dedicated Integration Worktrees

Never merge multiple parallel feature branches directly into `main` one by one without first verifying them together. Instead, create a dedicated **integration branch** and **integration worktree** from the verified target base commit:

```bash
# Create an isolated integration worktree from main
git worktree add -b integration/<scope> ../<repo-name>-integration main
```

In the integration worktree:

1. Install dependencies and run baseline checks.
2. Merge feature branches **in planned dependency order** using standard merge commits (preserving feature history rather than rewriting or squashing away context):
   ```bash
   git merge --no-ff feature/<feature-a>
   git merge --no-ff feature/<feature-b>
   ```
3. Inspect both **conflicted files** and **auto-merged overlapping files**.

### 2.5 Conflict Resolution & Regression Testing

When a merge conflict occurs:

- **Never blindly accept "ours" or "theirs."** Reconstruct the merged file to satisfy the acceptance criteria and public contracts of *both* features.
- Escalate to the user if resolving a conflict requires an ambiguous product or architectural decision.
- After merging all features, add or run **cross-module integration tests** that verify the features share consistent data contracts, filtering semantics, and non-mutating behavior when used together.
- Run the **full verification gate suite** before proposing a merge to `main`:
  - Unit tests for every feature
  - Cross-module integration tests
  - Full regression suite
  - Type checking, linting, and production build
- Produce an explicit **GO / NO-GO** readiness report listing integrated commits, resolved conflicts, exact check results, and any remaining risks or skipped checks.

### 2.6 Safe Merging & Separate Cleanup

Merging into `main` and deleting temporary worktrees/branches are intentionally **separate stages**:

1. **Explicit approval gate**: Only merge `integration/<scope>` into `main` after all verification gates pass and the user gives explicit approval.
2. **Recheck target branch**: If `main` advanced during integration, merge `main` into the integration branch and re-run verification gates before finalizing.
3. **Post-merge verification**: Re-run regression checks on `main` after the merge.
4. **Separate, non-destructive cleanup handoff**: Never auto-delete worktrees or branches during integration. Verify that all intended commits are preserved in `main` and that no uncommitted/untracked work remains, then run explicit cleanup commands after confirmation:
   ```bash
   # Remove sibling worktrees safely (fails if uncommitted changes exist)
   git worktree remove ../<repo-name>-<feature-a>
   git worktree remove ../<repo-name>-<feature-b>
   git worktree remove ../<repo-name>-integration

   # Prune stale worktree metadata if any directories were removed manually
   git worktree prune

   # Delete merged branches safely (-d refuses to delete unmerged branches)
   git branch -d feature/<feature-a> feature/<feature-b> integration/<scope>
   ```

> [!TIP]
> Preserve experimental or Best-of-N comparison branches (such as `feature-data-export-v1`, `v2`, `v3`) whenever you want to keep independent design explorations inspectable in Git history.

---

## 3. Reusable Skills & Usage Examples

This repository packages the parallel workflow—and per-worktree implementation—as repository-agnostic skills under `.agents/skills/`:

- **Setup**: [`setup-parallel-worktrees`](../.agents/skills/setup-parallel-worktrees/SKILL.md) — Inspect, Plan, Create, Configure, Verify, Report.
- **Per-Worktree Implementation**: [`implement-feature`](../.agents/skills/implement-feature/SKILL.md) — Inspect, Detect Workflow (Standard or SDD), Prepare, Plan, Implement, Verify, Document, Review, Finalize, Report (GO/NO-GO).
- **Integration**: [`integrate-parallel-features`](../.agents/skills/integrate-parallel-features/SKILL.md) — Inspect, Plan, Prepare, Integrate, Verify, Review (GO/NO-GO), Merge (approval-gated), Cleanup Handoff.

> [!NOTE]
> `integrate-parallel-features` Step 8 references handing off cleanup to a dedicated worktree cleanup skill *"if available."* The `cleanup-worktrees` skill is **planned** rather than currently implemented in this repository; cleanup is performed via explicit manual Git commands after user confirmation.

### Example 1: Setting Up Parallel Feature Worktrees

**Natural-language prompt (Antigravity or Codex):**

> Set up parallel Git worktrees from `main` for two independent features in `exercises/01-expense-tracker`: (1) a modular CSV/JSON/PDF data export system and (2) a comprehensive analytics dashboard. Decompose overlapping files, install dependencies, run baseline checks, and recommend an integration order without implementing the features yet.

**Slash-command invocation (where supported):**

```text
/setup-parallel-worktrees Build two parallel features from main: modular CSV/JSON/PDF data export and a comprehensive analytics dashboard.
```

**Expected behavior**:
- Verifies `git status`, branches, worktrees, and baseline commit.
- Creates `feature/data-export` in `../<repo>-data-export` and `feature/analytics-dashboard` in `../<repo>-analytics-dashboard` (reusing only if configuration matches; never overwriting).
- Installs dependencies, runs baseline checks, flags overlapping files (`package.json`, `src/app/page.tsx`, `src/components/Header.tsx`), and outputs a readiness report with recommended integration order.

### Example 2: Integrating Parallel Feature Branches

**Natural-language prompt (Antigravity or Codex):**

> Integrate `feature/data-export` and `feature/analytics-dashboard` into an `integration/export-analytics` branch in a dedicated integration worktree, resolve any conflicts carefully, run all unit/integration tests, typecheck, lint, and build, and give me a GO/NO-GO report before merging into `main`.

**Slash-command invocation (where supported):**

```text
/integrate-parallel-features feature/data-export feature/analytics-dashboard into main (scope: export-analytics)
```

**Expected behavior**:
- Inspects both branches for uncommitted changes, overlapping files, and dependency order.
- Creates `integration/export-analytics` in a dedicated sibling worktree from `main`.
- Merges each branch in order, preserves history, resolves conflicts deliberately, runs full verification gates, and stops at a **GO / NO-GO** report until you explicitly approve merging into `main`.
- Lists safe cleanup candidates and manual cleanup commands without deleting branches or worktrees automatically.

---

## 4. Improvements Over the Original Course Workflow

The original course lesson demonstrates parallel development using Claude Code custom slash commands tailored to a specific repository. Our implementation extends that foundation into a portable, hardened engineering workflow:

| Capability | Original Course Pattern | Our Enhanced Implementation |
| :--- | :--- | :--- |
| **Portability** | Repository-specific command files tied to one project layout. | **Repository-agnostic reusable skills** that inspect the current repository root, lockfiles, scripts, and conventions dynamically. |
| **Skill Format** | Claude Code-specific command files (`.claude/commands/`). | **Standard `SKILL.md` files** under `.agents/skills/<skill-name>/SKILL.md` with YAML frontmatter (`name`, `description`). |
| **Input Handling** | Positional `$ARGUMENTS` string substitution. | **Natural-language inputs** extracted from the user prompt and conversation context, with explicit clarification prompts when requirements are missing or ambiguous. |
| **Idempotency & Safety** | Assumes a clean initial state. | **Preflight checks and safe repeated execution**: inspects `git status`, branches, and worktrees first; preserves local changes; reuses matching worktrees only after verification; never overwrites existing branches or directories. |
| **Planning Rigor** | Direct worktree creation per feature prompt. | **Feature dependency & overlap analysis**: maps shared files before parallelization, warns against parallelizing tightly coupled work, and establishes integration order upfront. |
| **Integration Isolation** | Merging directly into the primary branch or ad-hoc merge steps. | **Dedicated integration environments**: merges into `integration/<scope>` inside an isolated integration worktree so `main` stays untouched until verified. |
| **Quality Assurance** | Manual ad-hoc checks before merge. | **Explicit verification & approval gates**: requires full regression tests, lint, typecheck, and build, followed by a structured **GO / NO-GO** report and explicit user approval before merging into `main`. |
| **Cleanup Safety** | Combined or manual ad-hoc cleanup. | **Separation of integration and destructive cleanup**: integration skills never delete branches or worktrees; they audit unmerged/untracked work and hand off verified cleanup candidates for explicit confirmation. |

---

## 5. Compatibility Verification: Static vs. Runtime

We explicitly distinguish between **static format compatibility** and **actual runtime verification** for the workspace skills in `.agents/skills/`:

| Agent / Runtime | Verification Level | Evidence |
| :--- | :--- | :--- |
| **Antigravity** | **Runtime-verified** | Root [`AGENTS.md`](../AGENTS.md) is loaded as workspace rules, and all six skills (`document`, `implement-feature`, `initialize-sdd`, `integrate-parallel-features`, `setup-parallel-worktrees`, and `specify-feature`) are actively discovered, listed, and readable in Antigravity's workspace skill loader during live sessions in this repository. |
| **Codex** | **Statically verified (not runtime-executed here)** | Root `AGENTS.md` and all six `.agents/skills/<skill-name>/SKILL.md` files follow Codex's standard directory and YAML frontmatter (`name`, `description`) conventions starting on line 1 with `---`, with natural-language instructions and no Claude-specific `$ARGUMENTS` macros or proprietary tool hooks. Because the `codex` CLI is not installed in this environment, Codex end-to-end runtime invocation has **not** been verified here. |

---

## Related Documentation

- [`AGENTS.md`](../AGENTS.md) — Authoritative repository-wide engineering guidelines.
- [Engineering Governance, Agent Skills, and SDD](./engineering-workflow-and-sdd.md) — Full governance model, SDD lifecycle, ownership boundaries, and complete skills reference.
- [Repository README](../README.md) — Repository overview, conventions, and workspace skills index.
- [LedgerFlow Parallel Development Case Study](../exercises/01-expense-tracker/docs/dev/parallel-development-case-study.md) — Practical case study of the parallel export and analytics implementation in `01-expense-tracker`.
- [`setup-parallel-worktrees` Skill](../.agents/skills/setup-parallel-worktrees/SKILL.md) — Full specification for parallel worktree setup.
- [`implement-feature` Skill](../.agents/skills/implement-feature/SKILL.md) — Full specification for standard, SDD, and parallel feature implementation.
- [`integrate-parallel-features` Skill](../.agents/skills/integrate-parallel-features/SKILL.md) — Full specification for safe parallel feature integration.
