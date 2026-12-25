# Software Engineering with Generative AI Agents

A multi-project learning lab for Dr. Jules White's *Claude Code: Software Engineering with Generative AI Agents*, practicing agentic engineering workflows and recording implementations, architecture evaluations, and documentation.

---

## Repository Organization

Each exercise is self-contained in its own project directory under [`exercises/`](./exercises/), keeping application code, dependencies, documentation, and assets scoped to that project:

```text
.
├── .agents/
│   └── skills/
│       └── document/              # Workspace documentation generator skill
├── exercises/
│   └── 01-expense-tracker/        # LedgerFlow (Next.js 14 personal expense tracker)
│       ├── README.md              # Project overview & quick start
│       ├── code-analysis.md       # Comparative export branch architecture evaluation
│       ├── docs/
│       │   ├── assets/            # UI screenshots
│       │   ├── dev/               # Developer guides & system references
│       │   └── user/              # End-user guides
│       └── src/                   # Application source code
└── README.md                      # Repository overview and project index
```

### Conventions

- **Project isolation**: Code, `package.json`/dependencies, project documentation (`docs/dev/`, `docs/user/`), and assets (`docs/assets/`) stay inside each exercise folder (`exercises/XX-short-name/`).
- **Root documentation**: Reserved for repository-wide overview, conventions, and cross-project navigation.
- **Workspace skills**: Reusable agent skills live under [`.agents/skills/`](./.agents/skills/) (see [`.agents/skills/document/SKILL.md`](./.agents/skills/document/SKILL.md)).

---

## Exercises & Projects

| Exercise | Project | Stack | Entry Point & Docs |
| :--- | :--- | :--- | :--- |
| `01` | **LedgerFlow** — Personal Expense Tracker | Next.js 14 (App Router), React 18, TypeScript 5, Tailwind CSS 3, `localStorage` | [README](./exercises/01-expense-tracker/README.md) · [Developer Docs](./exercises/01-expense-tracker/docs/dev/getting-started.md) · [User Guide](./exercises/01-expense-tracker/docs/user/getting-started.md) · [Export Analysis](./exercises/01-expense-tracker/code-analysis.md) |

---

## Running an Exercise

Navigate into the exercise directory and follow its local `README.md`. For example, to run `01-expense-tracker`:

```bash
cd exercises/01-expense-tracker
npm install
npm run dev
```

See [`exercises/01-expense-tracker/README.md`](./exercises/01-expense-tracker/README.md) and [`exercises/01-expense-tracker/docs/dev/getting-started.md`](./exercises/01-expense-tracker/docs/dev/getting-started.md) for verification commands, configuration details, and troubleshooting.
