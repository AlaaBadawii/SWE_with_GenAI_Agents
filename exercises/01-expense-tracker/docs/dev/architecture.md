# Architecture Overview

**LedgerFlow** (`exercises/01-expense-tracker`) is a client-side personal expense tracking application built with **Next.js 14 (App Router)**, **React 18**, **TypeScript 5**, and **Tailwind CSS 3**. It runs entirely in the browser with no backend API or external database—all expense records and export history are stored locally in `localStorage`.

---

## Technology Stack

| Layer | Technology | Version (`package.json`) | Role |
| :--- | :--- | :--- | :--- |
| Framework | Next.js (App Router) | `14.2.18` | Static page shell, bundling, dev server |
| UI Library | React / React DOM | `18.3.1` | Client components, hooks, memoized derived state |
| Language | TypeScript | `5.6.3` | Strict static typing (`strict: true`) |
| Styling | Tailwind CSS + PostCSS + Autoprefixer | `3.4.15` | Utility-first styling and responsive layout |
| Icons | `lucide-react` | `^0.460.0` | UI, category, chart, and export icons |
| Linting | ESLint + `eslint-config-next` | `8.57.1` / `14.2.18` | `next/core-web-vitals` lint rules |
| Persistence | Browser `localStorage` | Web API | Client-side storage for expenses and export history |
| Visualization & Export | Custom SVG + Web APIs (`Blob`, `TextEncoder`, `Uint8Array`) | Zero extra deps | Interactive bar/donut charts and CSV/JSON/PDF 1.4 export |

---

## High-Level System Architecture

```mermaid
flowchart TB
    Layout["src/app/layout.tsx<br/>Root HTML & Metadata"] --> Page["src/app/page.tsx (HomePage)<br/>Top-level UI Orchestrator"]

    subgraph State["Client Hooks (src/hooks/)"]
        UseExp["useExpenses.ts<br/>CRUD, Filters, Sort, Analytics"]
        UseHist["useExportHistory.ts<br/>Export Audit Log (max 40)"]
    end

    subgraph Storage["Persistence (localStorage)"]
        ExpStore["src/lib/storage.ts<br/>expense-tracker:v1:expenses"]
        HistStore["src/lib/export/historyStorage.ts<br/>expense-tracker:v2:export-history"]
    end

    subgraph CoreUI["Dashboard & CRUD Components (src/components/)"]
        Header["Header.tsx<br/>Tabs, Split Export Button, Add CTA"]
        Cards["SummaryCards.tsx<br/>4 KPI Cards"]
        Charts["SpendingCharts.tsx<br/>6-Month Bar + Category Donut SVG"]
        Filters["ExpenseFiltersBar.tsx<br/>Search, Category, Dates, Sort"]
        List["ExpenseList.tsx<br/>Desktop Table + Mobile Cards"]
        Form["ExpenseFormModal.tsx<br/>Add / Edit + Validation"]
        Confirm["DeleteConfirmModal.tsx<br/>Single Delete & Clear All"]
        Toast["Toast.tsx<br/>Transient Notifications"]
    end

    subgraph ExportSystem["Hybrid Export System"]
        Drawer["src/components/export/ExportDrawer.tsx<br/>Config, Live Preview, History, Footer"]
        Engine["src/lib/export/<br/>filterExpenses, templates, csv/json/pdf"]
    end

    Page --> UseExp
    Page --> UseHist
    UseExp <--> ExpStore
    UseHist <--> HistStore

    Page --> Header
    Page --> Cards
    Page --> Charts
    Page --> Filters
    Page --> List
    Page --> Form
    Page --> Confirm
    Page --> Toast
    Page --> Drawer

    Header -- "Quick CSV" --> Engine
    Drawer --> Engine
    Engine -- "ExportResult" --> UseHist
```

---

## Rendering Model & Entry Points

- **Root Layout** ([`src/app/layout.tsx`](../../src/app/layout.tsx)): Server Component that defines HTML metadata (`LedgerFlow — Personal Expense Tracker`) and imports [`src/app/globals.css`](../../src/app/globals.css).
- **Single Page Application Shell** ([`src/app/page.tsx`](../../src/app/page.tsx)): Marked `"use client"`, prerendered statically by `next build` (`/`), and hydrated in the browser.
- **SSR-Safe Hydration**:
  - `useExpenses` starts with `isLoading = true` and `expenses = []`, rendering `DashboardSkeleton` until `useEffect` reads `localStorage` on the client.
  - `useExportHistory` initializes `history = []` and loads persisted records inside `useEffect`, preventing React hydration mismatches.
- **Navigation**: Client-side two-tab switcher (`overview` = **Dashboard**, `expenses` = **Expenses**) managed by `activeTab` state in `HomePage`. Both views render the filterable transaction section; `overview` additionally renders `SummaryCards` and `SpendingCharts`.

---

## State Management & Data Flow

LedgerFlow avoids external state libraries by keeping all state inside two focused custom hooks plus local UI state in `HomePage` and modal components:

| State Owner | Managed State | Derived / Computed Values |
| :--- | :--- | :--- |
| [`useExpenses`](../../src/hooks/useExpenses.ts) | `expenses`, `filters`, `isLoading`, `storageError` | `filteredExpenses`, `hasActiveFilters`, `analytics` (`totalSpending`, `totalCount`, `filteredTotal`, `filteredCount`, `currentMonthTotal`, `currentMonthCount`, `prevMonthTotal`, `monthOverMonthChange`, `averageExpense`, `categoryBreakdown`, `topCategory`, `monthlyTrend`) |
| [`useExportHistory`](../../src/hooks/useExportHistory.ts) | `history`, `historyError` | Persisted log of up to 40 exports across Quick CSV and Export Drawer |
| [`HomePage`](../../src/app/page.tsx) | `activeTab`, `isFormOpen`, `isExportOpen`, `editingExpense`, `expenseToDelete`, `confirmClearAll`, `toasts` | Coordinates callbacks between header, charts, list, modals, export drawer, and toasts (up to 4 visible toasts, auto-dismissed after `3800 ms`) |
| [`ExportDrawer`](../../src/components/export/ExportDrawer.tsx) | `drawerTab`, `config`, `isCustomFilename`, `previewMode`, `isExporting`, `lastExported` | `dateRangeInvalid`, `dateScopedCategoryCounts`, `filteredExpenses`, `summary`, `artifactState`, `resolvedFilename` |

### Key Interactions

- **Chart-to-List Cross-Filtering**: Clicking a donut slice or category legend item in [`SpendingCharts.tsx`](../../src/components/SpendingCharts.tsx) invokes `handleSelectCategoryFromChart`, toggling `filters.category` between that category and `"All"`.
- **Dashboard-to-Export Filter Sync**: When dashboard filters are active, `ExportConfigPanel` displays a **Use dashboard filters** action that copies `dashboardFilters.startDate`, `dashboardFilters.endDate`, and `dashboardFilters.category` into the export configuration. (Note: free-text `search` is a dashboard-only filter and is not mirrored into `ExportConfig`, though **Quick CSV (Filtered)** exports the exact `filteredExpenses` array including search matches.)
- **Modal Accessibility**: `ExpenseFormModal`, `DeleteConfirmModal`, and `ExportDrawer` use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and backdrop-click dismissal. `ExpenseFormModal` and `ExportDrawer` also bind `Escape` (disabled while `isExporting` in `ExportDrawer`).

---

## Directory Structure (`exercises/01-expense-tracker/`)

```text
exercises/01-expense-tracker/
├── README.md                    # Project overview and quick start
├── code-analysis.md             # Comparative evaluation of export v1/v2/v3 branches
├── docs/
│   ├── assets/                  # UI screenshots
│   ├── dev/                     # Developer guides & system references
│   └── user/                    # End-user guides
├── next.config.mjs              # Next.js config (reactStrictMode: true)
├── package.json                 # Dependencies and npm scripts
├── postcss.config.mjs           # PostCSS with Tailwind CSS and Autoprefixer
├── tailwind.config.ts           # Custom Inter font stack and soft/card shadows
├── tsconfig.json                # Strict TS config with @/* -> ./src/* path alias
├── .eslintrc.json               # Extends next/core-web-vitals
└── src/
    ├── app/
    │   ├── globals.css          # Tailwind directives & light-scheme base styles
    │   ├── layout.tsx           # RootLayout and page metadata
    │   └── page.tsx             # HomePage dashboard & modal orchestration
    ├── components/
    │   ├── CategoryIcon.tsx     # Maps ExpenseCategory -> Lucide icon
    │   ├── DeleteConfirmModal.tsx
    │   ├── ExpenseFiltersBar.tsx
    │   ├── ExpenseFormModal.tsx
    │   ├── ExpenseList.tsx
    │   ├── Header.tsx           # Sticky header, nav tabs, split Export button
    │   ├── SpendingCharts.tsx   # 6-month bar chart & interactive SVG donut
    │   ├── SummaryCards.tsx     # 4 KPI summary cards
    │   ├── Toast.tsx            # Accessible aria-live toast stack
    │   └── export/
    │       ├── ExportConfigPanel.tsx
    │       ├── ExportDrawer.tsx
    │       ├── ExportFooter.tsx
    │       ├── ExportHistoryPanel.tsx
    │       └── ExportPreviewPane.tsx
    ├── hooks/
    │   ├── useExpenses.ts
    │   └── useExportHistory.ts
    ├── lib/
    │   ├── constants.ts         # CATEGORY_STYLES, STORAGE_KEY, createSampleExpenses
    │   ├── format.ts            # Currency & local ISO date formatters
    │   ├── storage.ts           # Expense localStorage read/write + validation
    │   ├── validation.ts        # Expense form validation rules
    │   └── export/              # Hybrid export engine (CSV, JSON, PDF 1.4, templates)
    └── types/
        └── expense.ts           # Core Expense & analytics TypeScript interfaces
```

---

## Architectural Decisions & Trade-Offs

1. **Client-Only Persistence**: Using `localStorage` avoids server setup and keeps financial data completely private on the user's device, at the cost of no multi-device sync, authentication, or server-side backup.
2. **Zero-Dependency Charts & PDF**: Custom SVG charts (`SpendingCharts.tsx`) and a raw PDF 1.4 writer (`pdfExporter.ts`) keep the production bundle lean (`114 kB` First Load JS for `/`) with zero charting or PDF dependencies. The trade-off is that PDF output uses built-in ASCII-only Type1 Helvetica (non-Latin scripts fall back to `?`) and uncompressed streams.
3. **Hybrid Export Architecture**: Implemented from the blueprint in [`code-analysis.md`](../../code-analysis.md) Section 6—combining `v1` one-click Quick CSV speed, `v2` multi-format drawer & live preview, and `v3` analytical templates & local export history, while intentionally excluding simulated cloud integrations until a real backend exists.

---

## Related Documentation

- [Developer Getting Started](./getting-started.md)
- [Data Model, Validation, and Storage](./data-model-and-storage.md)
- [Hybrid Export System Reference](./export-system.md)
- [Comparative Export Branch Analysis](../../code-analysis.md)
