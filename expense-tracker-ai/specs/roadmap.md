# LedgerFlow Feature Roadmap

- **Status**: `Approved` (2026-12-27)
- **Baseline Commit**: `767eda8`

This roadmap records verified baseline features alongside confirmed planned features for `expense-tracker-ai`.

---

## Feature Sequence & Status

| Order | Feature ID | Feature Name | Scope / Expected Outcome | Dependencies | Parallelizable? | Current Status |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| 1 | `01-core-expense-tracker` | Core Expense Tracker & Reliable Storage | Expense CRUD, validation, atomic `localStorage`, cross-tab sync, overview KPIs/charts, filters, modal accessibility | None | Base layer | `Verified` (Legacy baseline `767eda8`) |
| 2 | `02-analytics-dashboard` | Comprehensive Analytics Dashboard | Dedicated Analytics tab, pure `src/lib/analytics/` engine, adaptive trends, period comparison, insights | `01-core-expense-tracker` | Yes (independent of Export/Categorization) | `Verified` (Legacy baseline `767eda8`) |
| 3 | `03-data-export` | Modular Data Export System | CSV (RFC 4180 + CWE-1236), JSON v1.0, PDF 1.4 export modal and pure `src/lib/export/` engine | `01-core-expense-tracker` | Yes (independent of Analytics/Categorization) | `Verified` (Legacy baseline `767eda8`) |
| 4 | `04-ml-expense-categorization` | Smart Expense Categorization (MVP) | Zero-dep client-side 2-tier classifier (Tier 1 Exact Phrase Memory + Tier 2 Unified NB with Dirichlet pseudo-counts), lazy hook, non-shifting suggest-only chip, footer toggle, disjoint dev/holdout evaluation | `01-core-expense-tracker` | Yes (touches only new modules + minimal seams in `ExpenseFormModal.tsx`, `page.tsx`, `package.json`, `tests/integration.test.ts`) | `Verified` (Rev 1.0 merged into `main`) |
| 5 | `05-category-budgets` | Monthly Category Budgets | Per-category monthly spending limits (`expense-tracker:v1:budgets`), `CategoryBudgetsCard` with `ok`/`warning`/`exceeded` progress bars, `BudgetSettingsModal`, click-to-filter category rows | `01-core-expense-tracker` | Yes (isolated `src/lib/budgets.ts`, `src/hooks/useBudgets.ts`, `src/components/budgets/`) | `Verified` (Integrated from `integration/budgets-and-recurring`) |
| 6 | `06-recurring-expenses` | Recurring Expenses & Pattern Detection | 5-cadence recurring payment rules (`expense-tracker:v1:recurring`), dedicated `Recurring` tab with due badge, one-click occurrence logging, automatic repeating-pattern detection | `01-core-expense-tracker` | Yes (isolated `src/lib/recurring.ts`, `src/hooks/useRecurringExpenses.ts`, `src/components/recurring/`) | `Verified` (Integrated from `integration/budgets-and-recurring`) |
| 7 | `07-monthly-insights` | Monthly Insights Dashboard (`MonthlyInsights`) | Dedicated `Insights` tab (`MonthlyInsights`) with current-month Spending donut chart, Top 3 categories with vertical accent bars, and dashed Budget Streak card (consecutive days within prorated daily budget) | `01-core-expense-tracker`, `05-category-budgets` | Yes (isolated `src/types/monthlyInsights.ts`, `src/lib/monthlyInsights.ts`, `src/components/insights/MonthlyInsights.tsx` + minimal seams in `Header.tsx`, `page.tsx`) | `Verified` (Rev 1.1, integrated on `main`) |

---

## Explicitly Deferred Post-MVP Candidates (Not Scheduled)

The following items from the approved categorization review are **out of scope** for `04-ml-expense-categorization` and are not scheduled unless their evidence gates are met in future work:
- Opt-in auto-selection + Undo + safety throttle (requires unselected `""` initial category state and proven suggest-only reliability).
- Persistent feedback analytics / telemetry storage (requires explicit user-facing analytics requirement and strict `expenseId` deletion cascades).
- Character 3-grams, USD amount buckets, and temporal features (requires `>= +2 pp` Macro-F1 gain on frozen holdout without false-positive regressions).
- Dedicated settings modal / Model Health Card (requires `useModalAccessibility` modal-stack support and `>= 3` real settings).
- Raw numeric `%` confidence badges (requires empirically verified probability calibration curves).
- CJK word segmentation or WASM neural embeddings.
