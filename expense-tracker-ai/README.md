# LedgerFlow — Personal Expense Tracker (`expense-tracker-ai`)

**LedgerFlow** is a client-side personal expense tracking web application built with **Next.js 14 (App Router)**, **React 18**, **TypeScript 5**, and **Tailwind CSS 3**. All data is stored locally in the browser via `localStorage`—no backend server or environment variables are required.

![LedgerFlow Dashboard Overview](./docs/assets/dashboard.png)

---

## Features

- **Expense CRUD with Validation & Reliable Storage**: Add, edit, and delete USD expenses across 6 categories (`Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, `Other`) with real-time UTC calendar/bounds validation, atomic `localStorage` persistence, malformed-record recovery warnings, and cross-tab `storage` synchronization.
- **Overview Dashboard & Monthly Category Budgets**: Four summary KPI cards (Total Spending, current-month spending with month-over-month delta, Average Expense, Top Category), a **Monthly Budgets** card (`CategoryBudgetsCard`) with per-category limits, `ok`/`warning` (≥80%)/`exceeded` (>100%) progress bars, and click-to-filter category rows, a 6-month trend bar chart, and an interactive click-to-filter category donut chart.
- **Recurring Expenses & Pattern Detection** (**Recurring** tab): Track subscriptions, bills, and repeating payments across 5 cadences (`Weekly`, `Biweekly`, `Monthly`, `Quarterly`, `Yearly`) with estimated monthly/annual commitments, due-count header badges, one-click **Log Expense** occurrence recording (automatically advancing `nextDueDate` with UTC month-end/leap-day clamping), pause/resume controls, and automatic detection of repeating patterns from existing expense history.
- **Comprehensive Analytics Dashboard** (**Analytics** tab): Dedicated analytical workspace featuring date-range presets (`All time`, `7D`, `30D`, `This month`, `Last month`, `90D`, `YTD`) and custom date inputs, multi-category filtering, 4 KPI cards (including daily average, median transaction, and active days), an adaptive **Spending Over Time** chart (`Auto`, `Daily`, `Weekly`, `Monthly` in bar or area-line mode), interactive **Category Distribution**, **Period Comparison** with category shifts, **Highest Spending Categories**, and deterministic **Actionable Spending Insights**.
- **Monthly Insights Dashboard** (**Insights** tab): Focused current-month summary featuring an accessible interactive **Spending** SVG donut chart (with keyboard-focusable segments for all active categories), a **Top 3** spending categories list with vertical colored accent bars and click-to-filter navigation, and a dashed-border **Budget Streak** card tracking consecutive days within your prorated daily budget (`totalMonthlyBudget / daysInMonth`) with a rounded hatched progress pill.
- **Search, Filter, and Sort**: Filter transactions by text (description, category, or formatted amount), category, custom date range, or quick range presets (`All time`, `This month`, `Last 30 days`, `Last 90 days`), and sort by date or amount.
- **Modular CSV, JSON, and PDF Data Export System**: Export all expenses or a date/category-filtered subset (automatically pre-filled from active view filters) via the **Export Expenses** modal with 4 sort orders, meaningful auto-generated or sanitized custom filenames (with Windows reserved-name neutralization), live preview tiles, and optional embedded financial summaries & category breakdowns across **CSV** (RFC 4180 + hardened CWE-1236 formula-injection protection), **JSON** (`schemaVersion: "1.0"`), and dependency-free multi-page **PDF 1.4** (with non-Latin fallback and dynamic card fitting).
- **Smart Expense Categorization (Client-Side Suggest-Only MVP)**: Zero-dependency, 100% client-side 2-tier categorization assistant (Tier 1 exact normalized phrase memory + Tier 2 unified Multinomial Naive Bayes with Dirichlet cold-start pseudo-counts) derived lazily from current eligible `Expense[]` records with zero persisted ML feedback, exact instant unlearning on delete/edit/clear/sample reload, a zero-shift inline suggestion chip with plain-language reasons, and a footer **Smart suggestions: On/Off** toggle.

---

## Quick Start

```bash
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start local development server (`next dev`) |
| `npm run build` | Typecheck, lint, and create production build (`next build`) |
| `npm run start` | Serve production build (`next start`) |
| `npm run lint` | Run ESLint (`next lint`) |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm test` | Run all automated test suites (core, budgets, recurring, export, analytics, categorization, insights, and integration — 147 tests) |
| `npm run test:core` | Run core utility, validation, and storage reliability tests (`tests/core.test.ts`, `tests/storage-reliability.test.ts` — 26 tests) |
| `npm run test:budgets` | Run monthly category budgets unit tests (`tests/budgets.test.ts` — 14 tests) |
| `npm run test:recurring` | Run recurring expenses & pattern detection unit tests (`tests/recurring.test.ts` — 13 tests) |
| `npm run test:export` | Run modular export unit tests (`tests/export.test.ts` — 24 tests) |
| `npm run test:analytics` | Run analytics engine unit tests (`src/lib/analytics/__tests__/analytics.test.ts` — 24 tests) |
| `npm run test:categorization` | Run smart categorization unit, security, unlearning, disjointness, and ablation tests (`tests/categorization.test.ts` — 20 tests) |
| `npm run test:insights` | Run monthly insights & budget streak unit tests (`tests/monthly-insights.test.ts` — 14 tests) |
| `npm run test:integration` | Run cross-feature analytics, export, categorization, budgets, recurring, and insights integration tests (`tests/integration.test.ts` — 12 tests) |
| `npm run bench:categorization` | Run non-gating prequential dev/holdout ablation and latency benchmark (`tests/bench-categorization.ts`) |

---

## Documentation

- **Developer Guides**:
  - [Developer Getting Started & Testing](./docs/dev/getting-started.md)
  - [Architecture Overview](./docs/dev/architecture.md)
  - [Data Model, Validation, and Storage](./docs/dev/data-model-and-storage.md)
  - [Analytics Dashboard Reference](./docs/dev/analytics-dashboard.md)
  - [Modular Data Export System Reference](./docs/dev/export-system.md)
  - [Smart Expense Categorization Reference](./docs/dev/smart-categorization.md)
  - [Parallel Development Case Study](./docs/dev/parallel-development-case-study.md)
  - [Multimodal Prompting Experiment (`07-monthly-insights`)](./docs/multimodal-prompting/README.md)
  - [Comparative Export Branch Analysis (Historical)](./code-analysis.md)
- **End-User Guides**:
  - [Getting Started with LedgerFlow](./docs/user/getting-started.md)
  - [Managing Expenses](./docs/user/managing-expenses.md)
  - [Using the Analytics Dashboard](./docs/user/analytics-dashboard.md)
  - [Category Budgets & Recurring Expenses](./docs/user/budgets-and-recurring.md)
  - [Exporting Data & Reports](./docs/user/exporting-data.md)
