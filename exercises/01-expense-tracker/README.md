# LedgerFlow — Personal Expense Tracker (`01-expense-tracker`)

**LedgerFlow** is a client-side personal expense tracking web application built with **Next.js 14 (App Router)**, **React 18**, **TypeScript 5**, and **Tailwind CSS 3**. All data is stored locally in the browser via `localStorage`—no backend server or environment variables are required.

![LedgerFlow Dashboard Overview](./docs/assets/dashboard.png)

---

## Features

- **Expense CRUD with Validation**: Add, edit, and delete USD expenses across 6 categories (`Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, `Other`) with real-time validation and local persistence.
- **Overview Dashboard**: Four summary KPI cards (Total Spending, current-month spending with month-over-month delta, Average Expense, Top Category), a 6-month trend bar chart, and an interactive click-to-filter category donut chart.
- **Comprehensive Analytics Dashboard** (**Analytics** tab): Dedicated analytical workspace featuring date-range presets (`All time`, `7D`, `30D`, `This month`, `Last month`, `90D`, `YTD`) and custom date inputs, multi-category filtering, 4 KPI cards (including daily average, median transaction, and active days), an adaptive **Spending Over Time** chart (`Auto`, `Daily`, `Weekly`, `Monthly` in bar or area-line mode), interactive **Category Distribution**, **Period Comparison** with category shifts, **Highest Spending Categories**, and deterministic **Actionable Spending Insights**.
- **Search, Filter, and Sort**: Filter transactions by text (description, category, or formatted amount), category, custom date range, or quick range presets (`All time`, `This month`, `Last 30 days`, `Last 90 days`), and sort by date or amount.
- **Modular CSV, JSON, and PDF Data Export System**: Export all expenses or a date/category-filtered subset (automatically pre-filled from active view filters) via the **Export Expenses** modal with 4 sort orders, meaningful auto-generated or sanitized custom filenames, live preview tiles, and optional embedded financial summaries & category breakdowns across **CSV** (RFC 4180 + CWE-1236 formula-injection protection), **JSON** (`schemaVersion: "1.0"`), and dependency-free multi-page **PDF 1.4**.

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
| `npm test` | Run all automated test suites (export, analytics, and integration — 46 tests) |
| `npm run test:export` | Run modular export unit tests (`tests/export.test.ts` — 21 tests) |
| `npm run test:analytics` | Run analytics engine unit tests (`src/lib/analytics/__tests__/analytics.test.ts` — 20 tests) |
| `npm run test:integration` | Run analytics + export integration tests (`tests/integration.test.ts` — 5 tests) |

---

## Documentation

- **Developer Guides**:
  - [Developer Getting Started & Testing](./docs/dev/getting-started.md)
  - [Architecture Overview](./docs/dev/architecture.md)
  - [Data Model, Validation, and Storage](./docs/dev/data-model-and-storage.md)
  - [Analytics Dashboard Reference](./docs/dev/analytics-dashboard.md)
  - [Modular Data Export System Reference](./docs/dev/export-system.md)
  - [Parallel Development Case Study](./docs/dev/parallel-development-case-study.md)
  - [Comparative Export Branch Analysis (Historical)](./code-analysis.md)
- **End-User Guides**:
  - [Getting Started with LedgerFlow](./docs/user/getting-started.md)
  - [Managing Expenses](./docs/user/managing-expenses.md)
  - [Using the Analytics Dashboard](./docs/user/analytics-dashboard.md)
  - [Exporting Data & Reports](./docs/user/exporting-data.md)
