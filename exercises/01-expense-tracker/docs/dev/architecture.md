# Architecture Overview

**LedgerFlow** (`exercises/01-expense-tracker`) is a client-side personal expense tracking application built with **Next.js 14 (App Router)**, **React 18**, **TypeScript 5**, and **Tailwind CSS 3**. It runs entirely in the browser with no backend API or external database—all expense records are stored locally in `localStorage`.

---

## Technology Stack

| Layer | Technology | Version (`package.json`) | Role |
| :--- | :--- | :--- | :--- |
| Framework | Next.js (App Router) | `14.2.18` | Static page shell, bundling, dev server |
| UI Library | React / React DOM | `18.3.1` | Client components, hooks, memoized derived state |
| Language | TypeScript | `5.6.3` | Strict static typing (`strict: true`) |
| Styling | Tailwind CSS + PostCSS + Autoprefixer | `3.4.15` | Utility-first styling and responsive layout |
| Icons | `lucide-react` | `^0.460.0` | UI, category, chart, analytics, and export icons |
| Linting | ESLint + `eslint-config-next` | `8.57.1` / `14.2.18` | `next/core-web-vitals` lint rules |
| Persistence | Browser `localStorage` | Web API | Client-side storage for expenses (`expense-tracker:v1:expenses`) |
| Visualization & Export | Custom SVG + Web APIs (`Blob`, `TextEncoder`, `Uint8Array`) | Zero extra deps | Interactive bar/area/donut charts and modular CSV/JSON/PDF 1.4 export |
| Automated Testing | Node.js native test runner (`node:test`, `node:assert/strict`) + TypeScript | Node `24.14.0` (verified) | Unit and integration tests for core utilities, storage, export, and analytics engines (zero test-framework deps) |

---

## High-Level System Architecture

```mermaid
flowchart TB
    Layout["src/app/layout.tsx<br/>Root HTML & Metadata"] --> Page["src/app/page.tsx (HomePage)<br/>Top-level UI Orchestrator"]

    subgraph State["Client State & Storage"]
        UseExp["src/hooks/useExpenses.ts<br/>CRUD, View Filters, Sort, Overview Summaries"]
        UseCat["src/hooks/useCategorizer.ts<br/>Lazy 2-Tier Model & On/Off Preference"]
        ExpStore["src/lib/storage.ts<br/>localStorage (expense-tracker:v1:expenses)"]
    end

    subgraph CoreUI["Overview & CRUD Components (src/components/)"]
        Header["Header.tsx<br/>3-Tab Nav, Export & Add CTAs"]
        Cards["SummaryCards.tsx<br/>4 Overview KPI Cards"]
        Charts["SpendingCharts.tsx<br/>6-Month Bar + Category Donut SVG"]
        Filters["ExpenseFiltersBar.tsx<br/>Search, Category, Dates, Sort"]
        List["ExpenseList.tsx<br/>Desktop Table + Mobile Cards"]
        Form["ExpenseFormModal.tsx<br/>Add / Edit + Validation + CategorySuggestionChip"]
        Confirm["DeleteConfirmModal.tsx<br/>Single Delete & Clear All"]
        Toast["Toast.tsx<br/>Transient Notifications"]
    end

    subgraph AnalyticsSystem["Comprehensive Analytics Dashboard"]
        AnalyticsUI["src/components/analytics/<br/>AnalyticsDashboard + 7 Subcomponents"]
        AnalyticsLib["src/lib/analytics/<br/>dateUtils, calculations, insights"]
    end

    subgraph ExportSystem["Modular Data Export System"]
        ExportUI["src/components/export/ExportModal.tsx<br/>Format, Scope, Options & Live Preview"]
        ExportLib["src/lib/export/<br/>filters, filename, csv, json, pdf"]
    end

    subgraph CategorizationSystem["Smart Categorization Engine"]
        CatLib["src/lib/categorization/<br/>tokenizer, priors, model (2-Tier NB)"]
    end

    Page --> UseExp
    Page --> UseCat
    UseExp <--> ExpStore
    UseCat --> CatLib

    Page --> Header
    Page --> Cards
    Page --> Charts
    Page --> Filters
    Page --> List
    Page --> Form
    Page --> Confirm
    Page --> Toast
    Page --> AnalyticsUI
    Page --> ExportUI

    AnalyticsUI --> AnalyticsLib
    ExportUI --> ExportLib
```

---

## Rendering Model & Entry Points

- **Root Layout** ([`src/app/layout.tsx`](../../src/app/layout.tsx)): Server Component that defines HTML metadata (`LedgerFlow — Personal Expense Tracker`) and imports [`src/app/globals.css`](../../src/app/globals.css).
- **Single Page Application Shell** ([`src/app/page.tsx`](../../src/app/page.tsx)): Marked `"use client"`, statically prerendered by `next build` (`/`), and hydrated in the browser.
- **SSR-Safe Hydration**:
  - `useExpenses` starts with `isLoading = true` and `expenses = []`, rendering `DashboardSkeleton` until `useEffect` reads `localStorage` on the client, preventing React hydration mismatches.
- **Navigation**: Client-side three-tab switcher (`ActiveTab = "overview" | "analytics" | "expenses"`) managed by `activeTab` state in `HomePage` and rendered in [`Header.tsx`](../../src/components/Header.tsx) (top pill switcher on desktop, 3-column bar on mobile):
  - **`overview` (Dashboard)**: Renders `SummaryCards`, `SpendingCharts`, and the filterable Transactions section (`ExpenseFiltersBar` + `ExpenseList`).
  - **`analytics` (Analytics)**: Renders [`AnalyticsDashboard`](../../src/components/analytics/AnalyticsDashboard.tsx) in full-width focus (hiding the overview cards and transaction table) with dedicated period/category filters, KPIs, adaptive trend chart, category distribution, period comparison, ranked category leaders, and automated spending insights.
  - **`expenses` (Expenses)**: Displays the live total expense badge and renders only the filterable Transactions section (`All Expenses`).

---

## State Management & Data Flow

LedgerFlow avoids external state libraries by keeping shared expense persistence in a single custom hook (`useExpenses`) and scoping feature-specific filter and UI state locally to `HomePage`, `AnalyticsDashboard`, and `ExportModal`:

| State Owner | Managed State | Derived / Computed Values |
| :--- | :--- | :--- |
| [`useExpenses`](../../src/hooks/useExpenses.ts) | `expenses`, `filters`, `isLoading`, `storageError` | `filteredExpenses`, `hasActiveFilters`, `analytics` (overview summaries: `totalSpending`, `totalCount`, `filteredTotal`, `filteredCount`, `currentMonthTotal`, `currentMonthCount`, `prevMonthTotal`, `monthOverMonthChange`, `averageExpense`, `categoryBreakdown`, `topCategory`, `monthlyTrend`) |
| [`useCategorizer`](../../src/hooks/useCategorizer.ts) | `enabled` (persisted via optional boolean preference key), `referenceDate` (refreshed on modal open) | Lazy memoized `CategorizerModel` rebuilt only while `isFormOpen && enabled` is true; exposes `predict(description)` |
| [`HomePage`](../../src/app/page.tsx) | `activeTab`, `isFormOpen`, `isExportOpen`, `editingExpense`, `expenseToDelete`, `confirmClearAll` (plus `toasts` via [`useToasts`](../../src/hooks/useToasts.ts)) | Coordinates callbacks between header, overview charts, analytics tab, expense list (`useDeferredValue`), modals, and toasts (up to 4 visible toasts, auto-dismissed after `3800 ms` with timer cleanup) |
| [`AnalyticsDashboard`](../../src/components/analytics/AnalyticsDashboard.tsx) | `filters` (`AnalyticsFilters`: `preset`, `startDate`, `endDate`, `categories`, `granularity`) | Memoized `dashboard` (`AnalyticsDashboardData`) computed by `computeAnalyticsDashboard(expenses, filters)` in [`src/lib/analytics/index.ts`](../../src/lib/analytics/index.ts), plus `hasActiveFilters` and `isBoundedPeriod` |
| [`ExportModal`](../../src/components/export/ExportModal.tsx) | `format`, `filters` (`ExportFilterCriteria`), `includeSummary`, `customFilename`, `syncedFromView`, `exportError`, `isExporting` | Memoized `validationErrors`, `matchingExpenses`, `previewSummary`, and `previewFilename` computed via [`src/lib/export/index.ts`](../../src/lib/export/index.ts) |

### Key Interactions

- **Overview Chart-to-List Cross-Filtering**: Clicking a donut slice or category legend item in [`SpendingCharts.tsx`](../../src/components/SpendingCharts.tsx) invokes `handleSelectCategoryFromChart`, toggling `filters.category` between that category and `"All"`.
- **Analytics Multi-Category Cross-Filtering**: Inside [`AnalyticsDashboard.tsx`](../../src/components/analytics/AnalyticsDashboard.tsx), clicking a category chip in `AnalyticsFiltersBar`, a slice/row in `CategoryDistributionPanel`, or a ranked card in `TopCategoriesCard` toggles that category in `filters.categories`, updating KPIs, trend series, period comparisons, and insights symmetrically.
- **View-to-Export Filter Auto-Sync**: Whenever [`ExportModal.tsx`](../../src/components/export/ExportModal.tsx) opens, `buildInitialExportFilters(activeViewFilters)` checks whether the overview/expenses view has an active category or date bound (`category !== "All" || startDate !== "" || endDate !== ""`). If so, it pre-fills `scope: "filtered"` with those bounds and sort order and displays a **Pre-filled from active filters** badge; otherwise it defaults to `scope: "all"` while carrying over `sortBy`. (Free-text `search` is a list-only filter and is not mirrored into `ExportFilterCriteria`.)
- **Modal Accessibility**: `ExpenseFormModal`, `DeleteConfirmModal`, and `ExportModal` share [`useModalAccessibility`](../../src/hooks/useModalAccessibility.ts) along with `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and backdrop-click dismissal—providing `Escape`-to-close, `Tab`/`Shift+Tab` focus trapping, initial focus placement, and focus restoration on close.
- **Security Headers**: [`next.config.mjs`](../../next.config.mjs) configures baseline HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Content-Security-Policy` frame/base/object directives) for all routes.

---

## Directory Structure (`exercises/01-expense-tracker/`)

```text
exercises/01-expense-tracker/
├── README.md                              # Project overview, scripts, and doc index
├── code-analysis.md                       # Historical Best-of-N comparative export branch evaluation
├── docs/
│   ├── assets/                            # UI screenshots
│   ├── dev/                               # Developer guides & technical references
│   └── user/                              # End-user guides
├── scripts/
│   └── run-tests.mjs                      # Runs strict tsc typecheck and executes analytics tests via register-paths.mjs
├── tests/
│   ├── register-paths.mjs                 # Node module.registerHooks loader for @/* alias & TS transpilation
│   ├── core.test.ts                       # Unit tests for dates, validation, format, and constants (13 tests)
│   ├── storage-reliability.test.ts        # Unit tests for storage integrity & validation helpers (13 tests)
│   ├── export.test.ts                     # Unit tests for modular export system (24 tests)
│   ├── categorization.test.ts             # Smart categorization unit, security, unlearning & ablation tests (18 tests)
│   ├── bench-categorization.ts            # Non-gating prequential ablation & latency benchmark script
│   ├── fixtures/                          # Strictly disjoint dev & frozen holdout evaluation corpora
│   └── integration.test.ts                # Cross-module analytics, export & categorization integration tests (9 tests)
├── next.config.mjs                        # Next.js config (reactStrictMode: true, baseline security headers)
├── package.json                           # Dependencies and npm scripts
├── postcss.config.mjs                     # PostCSS with Tailwind CSS and Autoprefixer
├── tailwind.config.ts                     # Custom Inter font stack and soft/card shadows
├── tsconfig.json                          # Strict TS config with @/* -> ./src/* path alias
├── .eslintrc.json                         # Extends next/core-web-vitals
└── src/
    ├── app/
    │   ├── globals.css                    # Tailwind directives & light-scheme base styles
    │   ├── layout.tsx                     # RootLayout and page metadata
    │   └── page.tsx                       # HomePage 3-tab shell & modal orchestration
    ├── components/
    │   ├── CategoryIcon.tsx               # Maps ExpenseCategory -> Lucide icon
    │   ├── CategorySuggestionChip.tsx     # Zero-shift suggest-only inline chip + polite aria-live announcer
    │   ├── DeleteConfirmModal.tsx         # Single delete & clear-all confirmation dialog
    │   ├── ExpenseFiltersBar.tsx          # Search, category, date range, presets, and sort bar
    │   ├── ExpenseFormModal.tsx           # Add / edit expense modal with inline validation
    │   ├── ExpenseList.tsx                # Responsive desktop table + mobile card list
    │   ├── Header.tsx                     # Sticky header, 3-tab nav, Export & Add CTAs
    │   ├── SpendingCharts.tsx             # Overview 6-month bar chart & interactive SVG donut
    │   ├── SummaryCards.tsx               # Overview 4 KPI summary cards
    │   ├── Toast.tsx                      # Accessible aria-live toast stack
    │   ├── analytics/                     # Comprehensive Analytics Dashboard UI
    │   │   ├── AnalyticsDashboard.tsx     # Main orchestrator, empty/invalid/filtered states
    │   │   ├── AnalyticsFiltersBar.tsx    # Date presets, custom range inputs, category chips
    │   │   ├── AnalyticsKpiGrid.tsx       # 4 KPI cards with bounded-period delta pills
    │   │   ├── CategoryDistributionPanel.tsx # Interactive SVG donut + ranked breakdown legend
    │   │   ├── PeriodComparisonCard.tsx   # Side-by-side windows, metric deltas, category shifts
    │   │   ├── SpendingInsightsPanel.tsx  # Rule-based actionable insight cards with tips
    │   │   ├── SpendingTrendChart.tsx     # Adaptive bar / area-line SVG chart + granularity toggle
    │   │   └── TopCategoriesCard.tsx      # Ranked highest-spending category leaderboard
    │   └── export/
    │       ├── ExportModal.tsx            # Multi-format CSV/JSON/PDF export dialog
    │       └── ExportPreviewPanel.tsx     # Live filename badge, summary tiles & empty-match recovery UI
    ├── hooks/
    │   ├── useCategorizer.ts              # Lazy memoized 2-tier classifier hook + optional boolean toggle
    │   ├── useExpenses.ts                 # Expense CRUD, atomic storage, cross-tab sync, overview stats
    │   ├── useModalAccessibility.ts       # Shared modal Escape, focus trap, and focus restoration hook
    │   └── useToasts.ts                   # Bounded toast notification queue with timer cleanup
    ├── lib/
    │   ├── constants.ts                   # CATEGORY_STYLES, STORAGE_KEY, createSampleExpenses
    │   ├── dates.ts                       # Shared UTC/DST-safe ISO date validation & quick-range presets
    │   ├── format.ts                      # Cached Intl currency/date formatters & CSV delegation
    │   ├── storage.ts                     # Expense localStorage read/write + schema normalization
    │   ├── validation.ts                  # Expense form & programmatic input validation rules
    │   ├── analytics/                     # Pure analytics engine (zero React dependencies)
    │   │   ├── __tests__/analytics.test.ts # Analytics unit tests (24 tests)
    │   │   ├── calculations.ts            # Cent math, KPIs, category breakdown, comparisons, trends
    │   │   ├── dateUtils.ts               # UTC/DST-safe ISO date arithmetic & window resolution
    │   │   ├── index.ts                   # computeAnalyticsDashboard orchestrator & barrel exports
    │   │   └── insights.ts                # Deterministic rule-based spending insights engine
    │   ├── categorization/                # Pure 2-tier smart categorization engine (zero React/DOM deps)
    │   │   ├── index.ts                   # Production-only barrel exports
    │   │   ├── model.ts                   # Tier 1 exact memory + Tier 2 unified Dirichlet-smoothed NB
    │   │   ├── priors.ts                  # Compile-checked 6-category cold-start lexical priors
    │   │   └── tokenizer.ts               # NFKD/apostrophe/plural normalization, phraseKey & curated phrases
    │   └── export/                        # Modular CSV, JSON, and PDF 1.4 export engine
    │       ├── csv.ts                     # RFC 4180 CSV builder + CWE-1236 formula guard
    │       ├── filename.ts                # Meaningful filename builder + sanitization
    │       ├── filters.ts                 # Filter validation, sorting, cent-accurate summaries
    │       ├── index.ts                   # generateExport, triggerBrowserDownload, barrel exports
    │       ├── json.ts                    # Structured schemaVersion 1.0 JSON builder
    │       ├── pdf.ts                     # Dependency-free multi-page PDF 1.4 binary writer
    │       └── types.ts                   # Export contracts, defaults, MIME types, error codes
    └── types/
        ├── analytics.ts                   # Analytics filter, KPI, trend, comparison & insight types
        ├── categorization.ts              # Smart categorization model, input, suggestion & score contracts
        └── expense.ts                     # Core Expense, filter, sort, overview & toast types
```

---

## Architectural Decisions & Trade-Offs

1. **Client-Only Persistence**: Using `localStorage` avoids server setup and keeps financial data completely private on the user's device, at the cost of no multi-device sync, authentication, or server-side backup.
2. **Zero-Dependency Charts, PDF, Categorization & Testing**: Custom SVG charts (`SpendingCharts.tsx`, `SpendingTrendChart.tsx`, `CategoryDistributionPanel.tsx`), a raw PDF 1.4 writer (`src/lib/export/pdf.ts`), a pure TypeScript 2-tier categorization engine (`src/lib/categorization/`), and Node's native `node:test` runner keep production dependencies minimal (`45.9 kB` route size, `133 kB` First Load JS for `/` — `+6.0 kB` over the `127 kB` pre-categorization baseline). The trade-off for raw PDF generation is that output uses built-in Type1 Helvetica (`/WinAnsiEncoding`, printable ASCII after NFKD transliteration with `[Non-Latin text]` fallback) and uncompressed content streams.
3. **Pure, Decoupled Domain Engines**: Both `src/lib/analytics/` and `src/lib/export/` are pure TypeScript modules with no React or DOM dependencies (except `triggerBrowserDownload`, which guards browser globals). Both use integer cent arithmetic to avoid IEEE-754 floating-point drift, enabling deterministic unit testing and verified cross-module parity in [`tests/integration.test.ts`](../../tests/integration.test.ts).
4. **Overview vs. Dedicated Analytics Separation**: The default **Dashboard** tab preserves fast at-a-glance overview metrics and immediate access to the Transactions table, while the **Analytics** tab provides deep multi-period, multi-category, and granularity controls without cluttering daily expense entry.

---

## Related Documentation

- [Developer Getting Started & Testing](./getting-started.md)
- [Data Model, Validation, and Storage](./data-model-and-storage.md)
- [Analytics Dashboard Reference](./analytics-dashboard.md)
- [Modular Data Export System Reference](./export-system.md)
- [Smart Expense Categorization Reference](./smart-categorization.md)
- [Comparative Export Branch Analysis (Historical)](../../code-analysis.md)
