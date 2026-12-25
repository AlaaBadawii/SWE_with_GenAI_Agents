# Software Engineering with Generative AI Agents

A multi-project learning lab for Dr. Jules White's *Claude Code: Software Engineering with Generative AI Agents*, practicing agentic engineering workflows and recording implementations, architecture evaluations, and documentation.

---

## Repository Organization

Each exercise is self-contained in its own project directory under [`exercises/`](./exercises/), keeping application code, dependencies, tests, documentation, and assets scoped to that project:

```text
.
├── .agents/
│   └── skills/
│       ├── document/                     # Generate, update, and audit documentation
│       ├── setup-parallel-worktrees/     # Set up isolated Git worktrees for parallel features
│       └── integrate-parallel-features/  # Safely integrate parallel feature branches
├── exercises/
│   └── 01-expense-tracker/               # LedgerFlow (Next.js 14 personal expense tracker)
│       ├── README.md                     # Project overview, scripts & doc index
│       ├── code-analysis.md              # Historical Best-of-N export branch evaluation
│       ├── docs/
│       │   ├── assets/                   # UI screenshots
│       │   ├── dev/                      # Developer guides & technical references
│       │   └── user/                     # End-user guides
│       ├── scripts/                      # Automated test runner helpers
│       ├── src/                          # Application source code
│       └── tests/                        # Export unit & cross-module integration tests
└── README.md                             # Repository overview, skills & project index
```

### Conventions

- **Project isolation**: Code, `package.json`/dependencies, tests, project documentation (`docs/dev/`, `docs/user/`), and assets (`docs/assets/`) stay inside each exercise folder (`exercises/XX-short-name/`).
- **Root documentation**: Reserved for repository-wide overview, conventions, shared workspace skills, and cross-project navigation.
- **Workspace skills**: Reusable agent skills live under [`.agents/skills/`](./.agents/skills/) using standard `SKILL.md` files with YAML frontmatter for cross-agent compatibility (Antigravity and Codex).
- **Preserved independent branches**: Independent Best-of-N export implementations (`feature-data-export-v1`, `feature-data-export-v2`, `feature-data-export-v3`) are preserved as standalone Git branches alongside `main`.

---

## Workspace Skills

All shared skills live under `.agents/skills/<skill-name>/SKILL.md` and can be triggered in Antigravity or Codex by describing the matching task in natural language or invoking the skill name directly (for example, `/document`, `/setup-parallel-worktrees`, or `/integrate-parallel-features` where slash invocation is supported):

| Skill | File | Purpose & Typical Usage |
| :--- | :--- | :--- |
| **`document`** | [`.agents/skills/document/SKILL.md`](./.agents/skills/document/SKILL.md) | Generate, update, or audit software documentation grounded in the codebase (`project`, `feature <name>`, `update [name]`, or read-only `audit`). |
| **`setup-parallel-worktrees`** | [`.agents/skills/setup-parallel-worktrees/SKILL.md`](./.agents/skills/setup-parallel-worktrees/SKILL.md) | Decompose requirements into independent workstreams and set up isolated sibling Git worktrees (`feature/<name>` in `../<repo>-<name>`) with installed dependencies and baseline checks, without implementing features or modifying `main`. |
| **`integrate-parallel-features`** | [`.agents/skills/integrate-parallel-features/SKILL.md`](./.agents/skills/integrate-parallel-features/SKILL.md) | Merge parallel feature branches in dependency order into a dedicated integration worktree (`integration/<scope>`), resolve conflicts deliberately, run full regression/lint/typecheck/build gates, produce a GO/NO-GO report, and merge to the target branch only after explicit approval. |

> **Safety guarantees**: Both parallel-workflow skills preserve local changes, never overwrite or automatically delete branches/worktrees, avoid history rewrites and force operations, and require explicit confirmation before merging or pushing.

---

## Exercises & Projects

| Exercise | Project | Stack | Entry Point & Docs |
| :--- | :--- | :--- | :--- |
| `01` | **LedgerFlow** — Personal Expense Tracker | Next.js 14 (App Router), React 18, TypeScript 5, Tailwind CSS 3, `localStorage`, Node `node:test` | [README](./exercises/01-expense-tracker/README.md) · [Developer Docs](./exercises/01-expense-tracker/docs/dev/getting-started.md) · [User Guide](./exercises/01-expense-tracker/docs/user/getting-started.md) · [Analytics Guide](./exercises/01-expense-tracker/docs/user/analytics-dashboard.md) · [Export Analysis](./exercises/01-expense-tracker/code-analysis.md) |

---

## Running an Exercise

Navigate into the exercise directory and follow its local `README.md`. For example, to run and verify `01-expense-tracker`:

```bash
cd exercises/01-expense-tracker
npm install
npm run dev
```

To run the full automated verification suite (46 tests, typecheck, lint, and production build):

```bash
cd exercises/01-expense-tracker
npm test && npm run typecheck && npm run lint && npm run build
```

See [`exercises/01-expense-tracker/README.md`](./exercises/01-expense-tracker/README.md) and [`exercises/01-expense-tracker/docs/dev/getting-started.md`](./exercises/01-expense-tracker/docs/dev/getting-started.md) for full scripts, testing architecture, and troubleshooting.
