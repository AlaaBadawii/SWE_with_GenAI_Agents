# LedgerFlow — Personal Expense Tracker (`01-expense-tracker`)

**LedgerFlow** is a client-side personal expense tracking web application built with **Next.js 14 (App Router)**, **React 18**, **TypeScript 5**, and **Tailwind CSS 3**. All data is stored locally in the browser via `localStorage`—no backend server or environment variables are required.

![LedgerFlow Dashboard Overview](./docs/assets/dashboard.png)

---

## Features

- **Expense CRUD with Validation**: Add, edit, and delete USD expenses across 6 categories (`Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, `Other`) with real-time validation.
- **Interactive Analytics Dashboard**: Four summary KPI cards (Total Spending, current-month spending with month-over-month delta, Average Expense, Top Category), a 6-month trend bar chart, and an interactive click-to-filter category donut chart.
- **Search, Filter, and Sort**: Filter by text (description, category, or formatted amount), category, custom date range, or quick range presets (`All time`, `This month`, `Last 30 days`, `Last 90 days`), and sort by date or amount.
- **Hybrid Multi-Format Export System**:
  - **Quick CSV** split-button menu for instant download of all expenses or currently filtered expenses.
  - **Advanced Export Drawer** supporting 4 report templates (`Detailed Ledger`, `Tax Report`, `Monthly Summary`, `Category Analysis`), 3 formats (`CSV` with UTF-8 BOM & formula-injection protection, `JSON`, and dependency-free multi-page `PDF 1.4`), independent date/category filtering, live Table/Raw/PDF preview, and a 40-entry local **Export History** log.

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

---

## Documentation

- **Developer Guides**:
  - [Developer Getting Started](./docs/dev/getting-started.md)
  - [Architecture Overview](./docs/dev/architecture.md)
  - [Data Model, Validation, and Storage](./docs/dev/data-model-and-storage.md)
  - [Hybrid Export System Reference](./docs/dev/export-system.md)
  - [Comparative Export Branch Analysis](./code-analysis.md)
- **End-User Guides**:
  - [Getting Started with LedgerFlow](./docs/user/getting-started.md)
  - [Managing Expenses](./docs/user/managing-expenses.md)
  - [Exporting Data & Reports](./docs/user/exporting-data.md)
