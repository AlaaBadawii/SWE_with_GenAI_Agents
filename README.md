# Software Engineering with Generative AI Agents

A multi-project learning lab for Dr. Jules White's *Claude Code: Software Engineering with Generative AI Agents*, practicing agentic engineering workflows and recording implementations, architecture evaluations, and documentation.

---

## Repository Organization

The repository contains a single progressively extended application in [`expense-tracker-ai/`](./expense-tracker-ai/), keeping application code, dependencies, tests, specifications, documentation, and assets self-contained alongside repository-wide governance and skills:

```text
.
├── .agents/
│   └── skills/
│       ├── document/                     # Generate, update, and audit documentation
│       ├── implement-feature/            # Implement, test, and verify features (standard, SDD, parallel)
│       ├── initialize-sdd/               # Establish optional project-level SDD infrastructure
│       ├── integrate-parallel-features/  # Safely integrate parallel feature branches
│       ├── setup-parallel-worktrees/     # Set up isolated Git worktrees for parallel features
│       └── specify-feature/              # Create or revise SDD feature specifications
├── AGENTS.md                             # Authoritative repository-wide engineering guidelines
├── docs/
│   ├── engineering-workflow-and-sdd.md             # Governance, skills reference & SDD workflow guide
│   └── parallel-development-with-git-worktrees.md  # Reusable parallel engineering guide
├── expense-tracker-ai/                   # LedgerFlow (Next.js 14 personal expense tracker)
│   ├── AGENTS.md                         # Project-level SDD governance declaration
│   ├── README.md                         # Project overview, scripts & doc index
│   ├── code-analysis.md                  # Historical Best-of-N export branch evaluation
│   ├── docs/
│   │   ├── assets/                       # UI screenshots
│   │   ├── dev/                          # Developer guides, references & parallel case study
│   │   └── user/                         # End-user guides
│   ├── scripts/                          # Automated test runner helpers
│   ├── specs/                            # Project and feature SDD specifications
│   ├── src/                              # Application source code
│   └── tests/                            # Unit & cross-module integration tests
└── README.md                             # Repository overview, governance, workflows & project index
```

### Conventions

- **Engineering governance**: Root [`AGENTS.md`](./AGENTS.md) defines authoritative repository-wide engineering principles, branching/worktree safety, verification gates, and authorization rules for all agents.
- **Project-scoped SDD**: Projects default to standard feature development. Spec-Driven Development (SDD) is opt-in per project via [`initialize-sdd`](./.agents/skills/initialize-sdd/SKILL.md) and a project-level `AGENTS.md` (enabled for [`expense-tracker-ai/`](./expense-tracker-ai/)).
- **Project isolation**: Application code, `package.json`/dependencies, tests, specifications (`specs/`), project documentation (`docs/dev/`, `docs/user/`), and assets (`docs/assets/`) stay inside [`expense-tracker-ai/`](./expense-tracker-ai/).
- **Root documentation**: Reserved for repository-wide overview, conventions, shared engineering workflows (`docs/`), workspace skills, and cross-project navigation.
- **Workspace skills**: Reusable agent skills live under [`.agents/skills/`](./.agents/skills/) using standard `SKILL.md` files with YAML frontmatter (all 6 skills runtime-verified in Antigravity; statically formatted for Codex compatibility).
- **Preserved independent branches**: Independent Best-of-N export implementations (`feature-data-export-v1`, `feature-data-export-v2`, `feature-data-export-v3`) and the hybrid exploration (`feature-data-export-hybrid`) are preserved as standalone Git branches alongside `main`.

---

## Engineering Governance & Development Workflows

All agent-assisted work in this repository is governed by [`AGENTS.md`](./AGENTS.md) and supported by reusable skills for three composable workflows:

1. **Standard Feature Development (Default)**: Understand requirements, define acceptance criteria, branch off `main`, implement incrementally with [`implement-feature`](./.agents/skills/implement-feature/SKILL.md), run full verification gates, and report readiness without unauthorized merges or pushes.
2. **Optional Spec-Driven Development (SDD)**: For projects that opt into SDD, establish project specifications and review gates with [`initialize-sdd`](./.agents/skills/initialize-sdd/SKILL.md), author per-feature specifications with [`specify-feature`](./.agents/skills/specify-feature/SKILL.md), require explicit human approval before coding, and verify strict specification conformance in [`implement-feature`](./.agents/skills/implement-feature/SKILL.md).
3. **Parallel AI-Assisted Development with Git Worktrees**: Decompose independent workstreams into sibling worktrees (`feature/<name>`) with [`setup-parallel-worktrees`](./.agents/skills/setup-parallel-worktrees/SKILL.md), implement concurrently with [`implement-feature`](./.agents/skills/implement-feature/SKILL.md), integrate in dependency order inside an isolated `integration/<scope>` worktree with [`integrate-parallel-features`](./.agents/skills/integrate-parallel-features/SKILL.md), and require a **GO / NO-GO** report plus explicit approval before merging into `main`.

- **Engineering Governance & SDD Guide**: [Engineering Governance, Agent Skills, and SDD](./docs/engineering-workflow-and-sdd.md) — `AGENTS.md` responsibilities, standard vs. SDD comparison, complete SDD lifecycle, specification ownership/approval boundaries, parallel integration, full skills reference, and runtime compatibility.
- **Parallel Development Guide**: [Parallel AI-Assisted Development with Git Worktrees](./docs/parallel-development-with-git-worktrees.md) — Worktree fundamentals, runtime/conflict caveats, skill usage examples, compatibility verification, and enhancements over the original course workflow.
- **Practical Case Study**: [LedgerFlow Parallel Development Case Study](./expense-tracker-ai/docs/dev/parallel-development-case-study.md) — Actual branches, worktrees, conflict resolutions, preserved `v1`/`v2`/`v3` experiments, and 46-test verification results from the initial parallel export/analytics exercise.

---

## Workspace Skills

Six reusable skills are currently implemented under `.agents/skills/<skill-name>/SKILL.md` using standard YAML frontmatter (`name`, `description`) starting on line 1 and natural-language instructions (no Claude-specific `$ARGUMENTS` macros). Antigravity auto-discovery of root `AGENTS.md` and all 6 skills is **runtime-verified** in this workspace; Codex compatibility is **statically verified** only (`codex` CLI is not installed in this environment, so Codex runtime compatibility has not been verified; see [Compatibility Notes](./docs/engineering-workflow-and-sdd.md#8-antigravity-and-codex-compatibility-runtime-verified-vs-static)):

| Skill | File | Purpose & Scope |
| :--- | :--- | :--- |
| **`initialize-sdd`** | [`.agents/skills/initialize-sdd/SKILL.md`](./.agents/skills/initialize-sdd/SKILL.md) | Establish project-level SDD `specs/` infrastructure, roadmap, contracts, review gates, and project `AGENTS.md` declaration without modifying code or generating feature specs. |
| **`specify-feature`** | [`.agents/skills/specify-feature/SKILL.md`](./.agents/skills/specify-feature/SKILL.md) | Create or revise a verifiable feature specification within an SDD project and stop for human review before any implementation begins. |
| **`implement-feature`** | [`.agents/skills/implement-feature/SKILL.md`](./.agents/skills/implement-feature/SKILL.md) | Implement, test, verify, and document a feature on a dedicated branch or worktree across standard, SDD, and parallel workflows, reporting a `GO` / `NO-GO` readiness verdict. |
| **`setup-parallel-worktrees`** | [`.agents/skills/setup-parallel-worktrees/SKILL.md`](./.agents/skills/setup-parallel-worktrees/SKILL.md) | Decompose requirements into independent workstreams and set up isolated sibling Git worktrees (`feature/<name>` in `../<repo>-<name>`) with installed dependencies and baseline checks, without implementing features or modifying `main`. |
| **`integrate-parallel-features`** | [`.agents/skills/integrate-parallel-features/SKILL.md`](./.agents/skills/integrate-parallel-features/SKILL.md) | Merge parallel feature branches in dependency order into a dedicated integration worktree (`integration/<scope>`), resolve conflicts deliberately, run full regression/lint/typecheck/build gates, produce a `GO` / `NO-GO` report, and merge to the target branch only after explicit approval. |
| **`document`** | [`.agents/skills/document/SKILL.md`](./.agents/skills/document/SKILL.md) | Generate, update, or audit software documentation grounded in the codebase (`project`, `feature <name>`, `update [name]`, or read-only `audit`). |

> **Safety & scope notes**: All skills enforce [`AGENTS.md`](./AGENTS.md) safety constraints—preserving local changes, never working directly on `main`, never rewriting history or auto-deleting branches/worktrees, and requiring explicit user approval for specification sign-off, merges, and pushes. The `cleanup-worktrees` skill referenced conditionally in `integrate-parallel-features` is **planned** rather than currently implemented; manual cleanup commands are provided instead. See [Engineering Governance, Agent Skills, and SDD](./docs/engineering-workflow-and-sdd.md#7-available-workspace-skills) for detailed inputs, outputs, constraints, and usage examples.

---

## Application

| Directory | Project | Stack | Entry Point & Docs |
| :--- | :--- | :--- | :--- |
| `expense-tracker-ai/` | **LedgerFlow** — Personal Expense Tracker | Next.js 14 (App Router), React 18, TypeScript 5, Tailwind CSS 3, `localStorage`, Node `node:test` | [README](./expense-tracker-ai/README.md) · [Developer Docs](./expense-tracker-ai/docs/dev/getting-started.md) · [Parallel Case Study](./expense-tracker-ai/docs/dev/parallel-development-case-study.md) · [User Guide](./expense-tracker-ai/docs/user/getting-started.md) · [Export Analysis](./expense-tracker-ai/code-analysis.md) |

---

## Running the Application

Navigate into `expense-tracker-ai/` and follow its local `README.md`:

```bash
cd expense-tracker-ai
npm install
npm run dev
```

To run the full automated verification suite (unit/integration tests, typecheck, lint, and production build):

```bash
cd expense-tracker-ai
npm test && npm run typecheck && npm run lint && npm run build
```

See [`expense-tracker-ai/README.md`](./expense-tracker-ai/README.md) and [`expense-tracker-ai/docs/dev/getting-started.md`](./expense-tracker-ai/docs/dev/getting-started.md) for full scripts, testing architecture, and troubleshooting.
