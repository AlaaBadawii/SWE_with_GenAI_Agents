# Engineering Governance, Agent Skills, and Spec-Driven Development (SDD)

This guide documents the repository-wide engineering governance model defined in [`AGENTS.md`](../AGENTS.md), the reusable agent skills under [`.agents/skills/`](../.agents/skills/), and how **standard feature development**, **optional Spec-Driven Development (SDD)**, and **parallel Git worktree development** fit together.

> **Authoritative sources**: This guide explains how repository policies and skills compose. It does **not** replace [`AGENTS.md`](../AGENTS.md) (authoritative for engineering governance), individual `SKILL.md` files (authoritative for skill procedures), or project-level `specs/` files (authoritative for SDD project and feature requirements).

---

## 1. Engineering Governance (`AGENTS.md`)

[`AGENTS.md`](../AGENTS.md) is the root governance contract for all coding agents working in this repository. Its role is to keep behavior predictable, safe, and consistent across exercises and agent runtimes.

### Responsibilities of Root `AGENTS.md`

- **Development methodology selection (Section 0)**: Directs agents to follow each target project's established workflow (standard or SDD), never bypass an active SDD workflow, and never introduce SDD unless explicitly requested.
- **Understand-before-implementing discipline (Section 1)**: Requires reading applicable instructions, inspecting architecture, checking Git branches/worktrees, resolving material ambiguities, and establishing a test baseline before editing code.
- **Engineering principles and code quality (Sections 2–3)**: Enforces pragmatic SOLID, DRY, KISS, YAGNI, separation of concerns, explicit dependencies, boundary validation, and contract preservation without unrelated refactoring.
- **Feature development lifecycle (Section 4)**: Defines the 10-step feature workflow (requirements, acceptance criteria, inspection, planning, incremental implementation, tests, verification, documentation, diff review, and reporting), plus SDD-specific gates when SDD is enabled.
- **Testing, security, and documentation standards (Sections 5, 7–8)**: Prohibits weakening tests, fabricating results, hardcoding secrets, or documenting unimplemented functionality as available.
- **Git branching, worktree safety, and authorization boundaries (Section 6)**: Prohibits working directly on `main`, defines branch naming conventions, requires preserving local changes, and blocks unauthorized merges, pushes, history rewrites, or branch/worktree deletions.
- **Scope, definition of done, and final reporting (Sections 9–11)**: Establishes autonomous execution boundaries, completion criteria, and structured final reports distinguishing completed work from unverified or incomplete items.

### Root vs. Project-Scoped Governance

Because this repository separates repository-wide governance from application directories (such as [`expense-tracker-ai/`](../expense-tracker-ai/)):

- **Root [`AGENTS.md`](../AGENTS.md)** applies repository-wide to every project and skill.
- **Project-level `AGENTS.md`** (created or updated by [`initialize-sdd`](../.agents/skills/initialize-sdd/SKILL.md) when a specific project adopts SDD) scopes SDD adoption to that target project only. It declares the project's `specs/` location, references the authoritative SDD protocol without duplicating it, and leaves unrelated exercises on the standard workflow.

---

## 2. Standard Feature Development vs. Spec-Driven Development (SDD)

Both workflows obey [`AGENTS.md`](../AGENTS.md) engineering, branching, testing, and verification rules. They differ in **where authoritative requirements live** and **whether formal specification review gates precede implementation**.

| Dimension | Standard Feature Development | Spec-Driven Development (SDD) |
| :--- | :--- | :--- |
| **When to use** | Default for projects without SDD. Best for rapid iteration, exploratory prototypes, or smaller scoped tasks. | Optional, project-scoped methodology for projects that explicitly adopt SDD via [`initialize-sdd`](../.agents/skills/initialize-sdd/SKILL.md) (such as [`expense-tracker-ai`](../expense-tracker-ai/)). Best for multi-feature systems requiring strict contract governance and traceability. |
| **Source of truth** | User prompt, conversation context, existing codebase, and acceptance criteria established before coding. | Approved project specifications (`specs/vision.md`, `architecture.md`, `contracts.md`, `roadmap.md`) and the approved feature specification directory. |
| **Pre-implementation gate** | Understand requirements, define acceptance criteria, prepare a concise plan, and proceed when clear. | A reviewed and **human-approved** feature specification must exist before [`implement-feature`](../.agents/skills/implement-feature/SKILL.md) may modify code. |
| **Specification artifacts** | None required beyond standard project docs (`docs/dev/`, `docs/user/`). | Structured `specs/` directory with project-level governance files and per-feature specification directories. |
| **Handling requirement gaps** | Clarify material ambiguities with the user and continue. | Stop affected implementation, report the specification defect, and revise/re-approve the spec through [`specify-feature`](../.agents/skills/specify-feature/SKILL.md) before continuing. |
| **Verification scope** | Acceptance criteria, feature/regression tests, lint, typecheck, build, and runtime checks where practical. | All standard checks **plus** requirements-to-test traceability and specification/contract conformance verification. |

### Workflow Detection

[`implement-feature`](../.agents/skills/implement-feature/SKILL.md) determines whether SDD is active by inspecting repository and project instructions, the project's `specs/` directory, existing specification conventions, and documented workflows. It explicitly does **not** assume a project uses SDD merely because a folder named `specs/` exists.

> [!NOTE]
> **Current repository state**: SDD is optional and project-scoped. LedgerFlow in [`expense-tracker-ai`](../expense-tracker-ai/) adopts SDD via [`expense-tracker-ai/AGENTS.md`](../expense-tracker-ai/AGENTS.md) and [`expense-tracker-ai/specs/`](../expense-tracker-ai/specs/README.md).

---

## 3. Complete SDD Lifecycle

When a project adopts SDD, work progresses through a strict sequence of skill-driven stages separated by **human review and approval gates**:

```mermaid
flowchart TB
    Init["1. Project Initialization<br/>(initialize-sdd)"]
    Gate1{{"Human Review & Approval<br/>Project Specs Baseline"}}
    Spec["2. Feature Specification<br/>(specify-feature)"]
    Gate2{{"Human Review & Approval<br/>Feature Spec Revision"}}
    Impl["3. Implementation & Verification<br/>(implement-feature)"]
    Par{"Parallel<br/>Workstreams?"}
    Int["4. Parallel Integration<br/>(integrate-parallel-features)"]
    Gate3{{"Human Merge Approval<br/>(GO / NO-GO Report)"}}
    Merge["5. Merge to Target Branch<br/>& Optional Cleanup Handoff"]

    Init --> Gate1
    Gate1 -- "Approved" --> Spec
    Spec --> Gate2
    Gate2 -- "Approved" --> Impl
    Impl --> Par
    Par -- "Single feature" --> Gate3
    Par -- "Multiple features" --> Int
    Int --> Gate3
    Gate3 -- "Approved" --> Merge
```

### Phase 1: Project Initialization (`initialize-sdd`)

Establishes project-level specification governance on a dedicated initialization branch (`chore/initialize-sdd`) without writing application code or individual feature specs:

1. Inspects repository instructions, Git state, existing architecture, and whether SDD infrastructure already exists (never overwrites existing SDD setup).
2. Creates the target project's `specs/` directory (combining files when appropriate for smaller projects):
   - `specs/README.md` — Specification index, navigation, and usage instructions.
   - `specs/vision.md` — Purpose, stakeholders, scope, non-goals, objectives, constraints, and success criteria.
   - `specs/architecture.md` — System boundaries, major components, constraints, and architectural trade-offs.
   - `specs/roadmap.md` — Feature identifiers, scope, dependencies, recommended order, and parallelization candidates.
   - `specs/contracts.md` — Shared interfaces, data contracts, and compatibility rules.
   - `specs/sdd-protocol.md` — Directory layout, naming/numbering, IDs, status lifecycle, and change-control rules.
   - `specs/review-gates.md` — Measurable criteria for all four review gates.
3. Updates or creates the **target project's** `AGENTS.md` to declare SDD adoption and point to the authoritative `specs/` files.
4. Marks newly generated project specifications as `Draft` or `Pending review` and outputs a review-readiness report (`GO` means ready for human review, **not** approved for use).

### Phase 2: Feature Specification (`specify-feature`)

Translates a roadmap item or requested feature into a verifiable specification on a dedicated specification branch (`spec/<name>`):

1. Verifies that the project follows SDD (stops and recommends `initialize-sdd` if SDD infrastructure is missing).
2. Identifies the target feature from the user prompt or `specs/roadmap.md`, checks dependencies, and refuses to overwrite an existing feature spec unless revision is explicitly requested.
3. Creates the feature specification directory following the project's `specs/sdd-protocol.md` conventions, covering objectives, scope/non-goals, functional and non-functional requirements, contracts, expected behavior, error handling, edge cases, acceptance criteria, implementation plan, and verification strategy.
4. Validates completeness, internal consistency, testability, and traceability, sets status to `Draft` or `Pending review`, and presents the spec for human review without modifying application code.

### Phase 3: Review Gates & Specification Status Lifecycle

[`initialize-sdd`](../.agents/skills/initialize-sdd/SKILL.md) establishes four explicit review gates and a recommended status progression:

- **Recommended statuses**: `Not specified` → `Draft` → `Pending review` → `Approved` → `In implementation` → `Implemented` → `Verified`.
- **Approval rules**:
  - A specification directory's existence does **not** imply approval.
  - Approval must be explicitly granted by the user and bound to an identifiable specification revision.
  - Any material change to an approved specification invalidates prior approval until reviewed again.
  - `Implemented` and `Verified` statuses require actual implementation and test evidence.

| Review Gate | Required Criteria |
| :--- | :--- |
| **Specification Readiness** | Complete and consistent requirements, explicit scope/non-goals, identified dependencies and contracts, measurable acceptance criteria, resolved material ambiguities, and recorded human approval. |
| **Implementation Readiness** | Feature specification directory exists and is approved, required dependencies are satisfied, and the implementation baseline contains the approved spec and applicable shared contracts. |
| **Feature Completion** | Acceptance criteria satisfied, required tests and quality checks pass, implementation conforms to the approved spec, material deviations resolved, and documentation matches actual behavior. |
| **Integration Readiness** | Participating features satisfy their specs, shared contracts remain compatible, cross-feature integration tests and regression checks pass, and remaining risks are explicitly reported. |

### Phase 4: Implementation & Conformance Verification (`implement-feature`)

Implements an approved feature on its dedicated feature branch or assigned worktree:

1. Confirms the feature spec directory exists and is approved; stops immediately if missing, incomplete, unapproved, or materially inconsistent (recommending `specify-feature`).
2. Derives the implementation plan strictly from the approved specification and project contracts.
3. Implements incrementally, adds unit/integration tests, and updates affected usage/developer documentation without modifying authoritative specifications.
4. If a specification defect or required spec change is discovered during coding, **stops affected implementation work** and reports the defect rather than silently deviating.
5. Verifies all acceptance criteria, maps requirements to implementation and test evidence, runs tests/lint/typecheck/build/runtime checks, inspects the full diff, and issues a structured report with a **GO / NO-GO** readiness verdict.

---

## 4. Specification Ownership & Approval Boundaries

Clear separation of duties prevents agents from weakening requirements to match code or approving their own work:

| Artifact / Action | `initialize-sdd` | `specify-feature` | `implement-feature` | Human Reviewer / User |
| :--- | :---: | :---: | :---: | :---: |
| **Project specs (`specs/*.md`) & project `AGENTS.md`** | Creates / updates (when requested) | Read-only (may update index/roadmap only if protocol requires) | Read-only | **Approves** baseline & changes |
| **Shared contracts (`specs/contracts.md`)** | Defines initial contracts | Read-only (no unauthorized changes) | Read-only (must comply) | **Authorizes** contract changes |
| **Feature specs (`specs/<feature>/`)** | Prohibited | Creates / revises (when requested) | **Strictly prohibited** | **Approves** each revision |
| **Application source code & tests** | Prohibited | Prohibited | Creates / updates on feature branch | Reviews diff & tests |
| **Developer & user documentation** | Project spec docs only | Spec docs only | Updates affected docs (never specs) | Reviews |
| **Merging, pushing, deleting branches/worktrees** | Prohibited without authorization | Prohibited without authorization | Prohibited without authorization | **Explicitly authorizes** |

> [!NOTE]
> The [`document`](../.agents/skills/document/SKILL.md), [`setup-parallel-worktrees`](../.agents/skills/setup-parallel-worktrees/SKILL.md), and [`integrate-parallel-features`](../.agents/skills/integrate-parallel-features/SKILL.md) skills are likewise prohibited from modifying authoritative SDD specifications; `document` may revise specifications only if the user separately authorizes specification revision under the project's SDD protocol.

---

## 5. Parallel Development Integration (Standard and SDD)

Parallel development uses isolated Git worktrees so multiple agents can implement independent features concurrently without contaminating `main` or each other's working trees. For full Git worktree mechanics, runtime isolation caveats, and conflict resolution guidance, see [`docs/parallel-development-with-git-worktrees.md`](./parallel-development-with-git-worktrees.md).

### How Parallel Development Composes with Both Workflows

| Stage | Standard Workflow + Parallel Worktrees | SDD Workflow + Parallel Worktrees |
| :--- | :--- | :--- |
| **1. Decomposition** | [`setup-parallel-worktrees`](../.agents/skills/setup-parallel-worktrees/SKILL.md) decomposes user requirements into low-coupling workstreams, maps overlapping files, and defines integration order. | `specs/roadmap.md` identifies independently developable and parallelizable features, while `specs/contracts.md` defines shared interface seams before parallelization. |
| **2. Pre-worktree gate** | Verified baseline commit on target branch (normally `main`). | Each parallelized feature should have an **approved** specification merged into (or present in) the verified implementation baseline before worktrees are created, so every worktree starts from the approved specs and contracts. |
| **3. Environment setup** | [`setup-parallel-worktrees`](../.agents/skills/setup-parallel-worktrees/SKILL.md) creates sibling worktrees (`../<repo>-<feature>` on `feature/<name>`), installs dependencies, isolates runtime resources, and runs baseline checks. | Same worktree setup; each agent is scoped to its assigned worktree, file ownership, and approved feature spec. |
| **4. Concurrent implementation** | Run [`implement-feature`](../.agents/skills/implement-feature/SKILL.md) in each worktree against scoped acceptance criteria. | Run [`implement-feature`](../.agents/skills/implement-feature/SKILL.md) in each worktree against its approved feature spec and `specs/contracts.md`. |
| **5. Integration & verification** | [`integrate-parallel-features`](../.agents/skills/integrate-parallel-features/SKILL.md) merges branches in dependency order into `integration/<scope>`, resolves conflicts deliberately, runs full regression/lint/typecheck/build gates, and issues a GO/NO-GO report. | Same integration flow, additionally verifying the SDD **Integration Readiness** gate: participating features satisfy their approved specs, shared contracts remain compatible, and cross-feature integration tests pass. |

> [!NOTE]
> Both [`setup-parallel-worktrees`](../.agents/skills/setup-parallel-worktrees/SKILL.md) and [`integrate-parallel-features`](../.agents/skills/integrate-parallel-features/SKILL.md) detect whether the target project follows SDD or standard feature development, preserving standard workflows for non-SDD projects while enforcing SDD baseline specification checks, Integration Readiness gates, and specification/contract conformance checks for SDD projects.

---

## 6. Mandatory Branching, Worktree Isolation, Integration, and Verification Policies

The following policies are mandated by [`AGENTS.md`](../AGENTS.md) (Sections 5, 6, and 10) and enforced across skills:

- **Branching policy**:
  - Never implement new features or documentation changes directly on `main`.
  - Branch from a verified baseline (normally `main`) using repository conventions: `feature/<name>`, `fix/<name>`, `refactor/<name>`, `docs/<name>`, `test/<name>`, `chore/<name>` (including `chore/initialize-sdd` for project-level SDD initialization), `spec/<name>` (for feature specification creation and revision), or `integration/<name>` (lowercase, hyphen-separated).
  - Reuse an existing branch or worktree only when it belongs to the requested task; always preserve unrelated local/uncommitted changes.
- **Worktree isolation**:
  - Use sibling worktrees (`../<repository-name>-<feature-name>`) for parallel tasks.
  - Work only inside the assigned worktree, respect established file ownership, and never modify other feature worktrees.
  - Remember that worktrees isolate filesystems and Git indexes—not merge seams, ports, databases, or browser storage.
- **Integration & merge safety**:
  - Integrate parallel feature branches into a dedicated `integration/<scope>` branch and worktree before touching `main`.
  - Preserve commit history (no history rewrites or force operations) and never blindly resolve merge conflicts with "ours" or "theirs."
  - Never merge into `main`, push to remotes, or delete branches/worktrees without explicit user authorization.
- **Verification gates**:
  - Run feature tests, relevant regression tests, linting, type checking, production build checks, and runtime checks where practical.
  - Never disable, weaken, or bypass tests to achieve passing results, and never fabricate verification output.
  - Report pre-existing failures separately from changes introduced by the current task.

---

## 7. Available Workspace Skills

All currently implemented skills live under [`.agents/skills/<skill-name>/SKILL.md`](../.agents/skills/).

### Currently Implemented Skills (6)

| Skill | Primary Role | Workflow Scope |
| :--- | :--- | :--- |
| [`initialize-sdd`](../.agents/skills/initialize-sdd/SKILL.md) | Establish project-level SDD `specs/` infrastructure and governance. | SDD setup |
| [`specify-feature`](../.agents/skills/specify-feature/SKILL.md) | Create or revise a verifiable feature specification before coding. | SDD specification |
| [`implement-feature`](../.agents/skills/implement-feature/SKILL.md) | Implement, test, verify, and report a feature on a dedicated branch/worktree. | Standard, SDD, & Parallel |
| [`setup-parallel-worktrees`](../.agents/skills/setup-parallel-worktrees/SKILL.md) | Decompose workstreams and create configured sibling Git worktrees. | Parallel setup |
| [`integrate-parallel-features`](../.agents/skills/integrate-parallel-features/SKILL.md) | Merge parallel branches in an integration worktree with verification gates. | Parallel integration |
| [`document`](../.agents/skills/document/SKILL.md) | Generate, update, or audit repository and feature documentation. | Documentation |

#### 1. `initialize-sdd`
- **File**: [`.agents/skills/initialize-sdd/SKILL.md`](../.agents/skills/initialize-sdd/SKILL.md)
- **Inputs**: Project vision, objectives, requirements, constraints, target project (new or existing), and development expectations from the prompt/context.
- **Outputs**: Project-level `specs/` infrastructure (`README.md`, `vision.md`, `architecture.md`, `roadmap.md`, `contracts.md`, `sdd-protocol.md`, `review-gates.md`), target project `AGENTS.md` SDD declaration, and a review-readiness report (`GO` / `NO-GO` for review).
- **Key constraints**: Never modifies application source code or tests; never generates individual feature specs; never overwrites existing SDD infrastructure without explicit request; never approves its own specs; never merges or pushes without authorization.
- **Usage example**:
  > Initialize Spec-Driven Development for `task-manager`: define the vision, architecture, shared contracts, feature roadmap, SDD protocol, and review gates, and connect the project's `AGENTS.md` on a dedicated branch without modifying code.

#### 2. `specify-feature`
- **File**: [`.agents/skills/specify-feature/SKILL.md`](../.agents/skills/specify-feature/SKILL.md)
- **Inputs**: Requested feature name, objectives, requirements, and constraints (or request for the next unimplemented roadmap feature).
- **Outputs**: Feature specification directory inside the project's `specs/` directory (marked `Draft` or `Pending review`) plus a structured review-readiness report (`GO` / `NO-GO` for review).
- **Key constraints**: Requires existing SDD infrastructure (stops and recommends `initialize-sdd` otherwise); never modifies source code or tests; never overwrites existing specs without explicit revision request; never modifies shared contracts without authorization; never self-approves or starts implementation.
- **Usage example**:
  > Use `specify-feature` to create the feature specification for the next feature on `task-manager`'s roadmap, including requirements, contracts, edge cases, measurable acceptance criteria, and verification strategy, and stop for my review.

#### 3. `implement-feature`
- **File**: [`.agents/skills/implement-feature/SKILL.md`](../.agents/skills/implement-feature/SKILL.md)
- **Inputs**: Requested feature, requirements/constraints, and assigned branch or worktree (for SDD projects, consumes the approved feature specification).
- **Outputs**: Incremental implementation, unit/integration tests, affected usage/developer documentation updates, verified check results, and a structured completion report with a `GO` / `NO-GO` readiness verdict.
- **Key constraints**: Never implements directly on `main`; never bypasses an active SDD workflow; stops if an SDD feature spec is missing, incomplete, unapproved, or defective; never creates or modifies feature specifications; never modifies other worktrees; never weakens tests or fabricates verification results; never merges or pushes without authorization.
- **Usage example**:
  > Implement the approved `01-auth-session` feature in `task-manager` following its specification, add unit and integration tests, run all verification checks, and report specification conformance and readiness without merging to `main`.

#### 4. `setup-parallel-worktrees`
- **File**: [`.agents/skills/setup-parallel-worktrees/SKILL.md`](../.agents/skills/setup-parallel-worktrees/SKILL.md)
- **Inputs**: Multi-feature requirements or pre-defined workstreams (plain language or `/setup-parallel-worktrees <requirements>` where supported).
- **Outputs**: Sibling Git worktrees (`../<repository-name>-<feature-name>` on `feature/<feature-name>`), installed dependencies, baseline verification results, overlap/dependency analysis, and recommended integration order.
- **Key constraints**: Detects SDD vs. standard workflow and stops affected workstream preparation if required SDD specifications or contracts are missing or unapproved in the selected baseline; does not implement features during setup; never modifies authoritative specifications or the main working tree; never overwrites or deletes branches/worktrees; never discards uncommitted changes; never merges or pushes; does not claim worktree isolation guarantees conflict-free merges.
- **Usage example**:
  > Set up parallel Git worktrees from `main` for two independent features: `data-export` and `analytics-dashboard`. Map overlapping files, install dependencies, run baseline checks, and recommend an integration order without implementing either feature.

#### 5. `integrate-parallel-features`
- **File**: [`.agents/skills/integrate-parallel-features/SKILL.md`](../.agents/skills/integrate-parallel-features/SKILL.md)
- **Inputs**: Target feature branches/names and integration requirements (plain language or `/integrate-parallel-features <branches>` where supported).
- **Outputs**: Dedicated `integration/<scope>` branch and sibling worktree, ordered history-preserving merges, deliberate conflict resolutions, full regression/lint/typecheck/build verification results, a `GO` / `NO-GO` integration report, approval-gated merge to the target branch, and a safe cleanup handoff listing manual commands.
- **Key constraints**: Detects SDD vs. standard workflow and, for SDD projects, verifies Integration Readiness gates and conformance to approved feature specifications and shared contracts; reports specification deviations without modifying authoritative specifications; never modifies original feature worktrees; never rewrites commit history or force-pushes; never blindly resolves conflicts; never weakens tests; never merges into the target branch or pushes without explicit approval; never automatically deletes branches or worktrees.
- **Usage example**:
  > Integrate `feature/data-export` and `feature/analytics-dashboard` into `integration/export-analytics` in a dedicated worktree, resolve conflicts carefully, run all test/lint/typecheck/build gates, and stop at a GO/NO-GO report before merging into `main`.

#### 6. `document`
- **File**: [`.agents/skills/document/SKILL.md`](../.agents/skills/document/SKILL.md)
- **Inputs**: Structured operation contract `document <operation> [feature_name]`, where `<operation>` is `project`, `feature` (requires `feature_name`), `update` (optional `feature_name`), or read-only `audit`.
- **Outputs**: Grounded project docs, paired developer (`docs/dev/`) and user (`docs/user/`) feature guides, targeted documentation updates, or a read-only audit report categorized by severity.
- **Key constraints**: Grounded strictly in verified code, schemas, tests, and specs; never invents features or guarantees; never modifies application source code or configuration; never modifies authoritative SDD specifications unless the user separately authorizes specification revision under the project's SDD protocol; in `audit` mode makes zero file modifications; in `update` mode reports missing documents without creating them unless instructed otherwise.
- **Usage example**:
  > Run `document audit` on `expense-tracker-ai` to verify accuracy, link integrity, and consistency across `docs/dev/` and `docs/user/` without modifying any files.

### Implemented vs. Planned / Unimplemented Skills

Only the **6 skills listed above** currently exist in [`.agents/skills/`](../.agents/skills/).

- **Planned skill — `cleanup-worktrees`**: [`integrate-parallel-features`](../.agents/skills/integrate-parallel-features/SKILL.md) (Step 8, *Cleanup Handoff*) mentions handing off post-merge cleanup *"to a dedicated worktree cleanup skill if available, or provide explicit manual cleanup commands for user confirmation."* The `cleanup-worktrees` skill is **planned** rather than currently implemented; agents must provide manual cleanup commands for explicit user confirmation.
- **No separate spec-review skill exists**: Specification review and approval remain human-gated steps rather than an automated skill.

---

## 8. Antigravity and Codex Compatibility (Runtime-Verified vs. Static)

This repository explicitly distinguishes **runtime-verified compatibility** from **static format compatibility**:

| Runtime | Verification Level | Evidence & Caveats |
| :--- | :--- | :--- |
| **Antigravity** | **Runtime-verified** | Root [`AGENTS.md`](../AGENTS.md) is loaded directly into workspace rules, and all **6 skills** (`document`, `implement-feature`, `initialize-sdd`, `integrate-parallel-features`, `setup-parallel-worktrees`, `specify-feature`) are actively discovered and listed by Antigravity's workspace skill loader in live sessions. |
| **Codex** | **Statically verified (not runtime-executed here)** | Root `AGENTS.md` and all six `.agents/skills/<skill-name>/SKILL.md` files follow Codex's standard instruction and skill directory conventions, beginning on line 1 with the opening `---` YAML frontmatter delimiter (`name`, `description`) and using natural-language instructions with no Claude-specific `$ARGUMENTS` macros or proprietary tool hooks. Because the `codex` CLI is not installed in this environment, end-to-end Codex runtime execution has **not** been verified here. |

---

## Related Documentation

- [`AGENTS.md`](../AGENTS.md) — Authoritative repository-wide engineering guidelines.
- [Repository README](../README.md) — Repository layout, conventions, skills overview, and project index.
- [Parallel AI-Assisted Development with Git Worktrees](./parallel-development-with-git-worktrees.md) — Worktree fundamentals, runtime/conflict caveats, and parallel workflow guide.
- [LedgerFlow Parallel Development Case Study](../expense-tracker-ai/docs/dev/parallel-development-case-study.md) — Historical end-to-end case study from Exercise 01.
