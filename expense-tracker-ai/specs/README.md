# LedgerFlow Specification Index (`specs/`)

- **Project**: LedgerFlow Personal Expense Tracker (`expense-tracker-ai`)
- **Project Spec Baseline Status**: `Approved` (2026-12-27, explicit human approval)
- **Baseline Commit**: `767eda8` (`main`); updated on final repository integration (`integration/final-budgets-recurring-ml`)
- **Working Branch**: `main` (integrated)

This directory is the authoritative Spec-Driven Development (SDD) specification home for LedgerFlow, governed by [`AGENTS.md`](../AGENTS.md) and root [`AGENTS.md`](../../AGENTS.md).

---

## Project-Level Specifications

| Document | Responsibility | Status |
| :--- | :--- | :---: |
| [`vision.md`](./vision.md) | Purpose, users, scope, non-goals, objectives, constraints, and success criteria | `Approved` |
| [`architecture.md`](./architecture.md) | System boundaries, module responsibilities, constraints, and architectural trade-offs | `Approved` |
| [`contracts.md`](./contracts.md) | Authoritative shared TypeScript interfaces, storage schemas, and compatibility rules | `Approved` |
| [`roadmap.md`](./roadmap.md) | Feature sequence, identifiers, dependencies, parallelization, and verified status | `Approved` |
| [`sdd-protocol.md`](./sdd-protocol.md) | Directory conventions, IDs, status lifecycle, approval rules, and change control | `Approved` |
| [`review-gates.md`](./review-gates.md) | Measurable Specification, Implementation, Completion, and Integration gates | `Approved` |

---

## Feature Specifications

Feature specifications live in numbered subdirectories under `specs/NN-<feature-slug>/`.

| Feature ID | Directory | Status | Notes |
| :--- | :--- | :---: | :--- |
| `01-core-expense-tracker` | Implemented prior to SDD adoption (documented in `docs/`) | `Verified` (Legacy baseline) | Core CRUD, validation, `localStorage`, overview dashboard |
| `02-analytics-dashboard` | Implemented prior to SDD adoption (documented in `docs/`) | `Verified` (Legacy baseline) | Dedicated Analytics tab and pure `src/lib/analytics/` engine |
| `03-data-export` | Implemented prior to SDD adoption (documented in `docs/`) | `Verified` (Legacy baseline) | Modular CSV, JSON v1.0, and PDF 1.4 export system |
| `04-ml-expense-categorization` | [`04-ml-expense-categorization/`](./04-ml-expense-categorization/README.md) | `Verified` (Rev 1.0, integrated on `main`) | Client-side 2-tier smart categorization MVP |
| `05-category-budgets` | Integrated from parallel feature branch (`feature/category-budgets`, documented in `docs/`) | `Verified` (Integrated) | Monthly per-category spending limits (`expense-tracker:v1:budgets`), progress card, settings modal |
| `06-recurring-expenses` | Integrated from parallel feature branch (`feature/recurring-expenses`, documented in `docs/`) | `Verified` (Integrated) | Recurring payment rules (`expense-tracker:v1:recurring`), one-click logging, repeating-pattern detection |
| `07-monthly-insights` | [`07-monthly-insights/`](./07-monthly-insights/README.md) | `Verified` (Rev 1.1, integrated on `main`) | Dedicated `Insights` tab (`MonthlyInsights`): Spending donut chart, Top 3 accent-bar list, dashed Budget Streak card |

---

## Usage Workflow

1. **Review & Approve Project Baseline**: Human reviewer inspects `specs/*.md` and records explicit approval before treating the SDD baseline as approved.
2. **Specify Features (`specify-feature`)**: Author or revise feature specifications under `specs/NN-<feature-slug>/` and mark `Pending review`.
3. **Human Approval Gate**: Human reviewer explicitly approves the feature specification revision (existence of files never implies approval).
4. **Implement & Verify (`implement-feature`)**: Implement strictly against the approved specification on a dedicated branch/worktree, verify all acceptance criteria and conformance checks, and stop for merge authorization.
