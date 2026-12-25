# Data Model, Validation, and Storage

This document describes the TypeScript domain types, form validation rules, formatting helpers, and browser `localStorage` persistence contracts used by **LedgerFlow** (`exercises/01-expense-tracker`).

---

## Core Domain Types

All core expense domain types are defined in [`src/types/expense.ts`](../../src/types/expense.ts). Feature-specific contracts for analytics and data export live in [`src/types/analytics.ts`](../../src/types/analytics.ts) and [`src/lib/export/types.ts`](../../src/lib/export/types.ts) respectively.

### Categories

```ts
export const EXPENSE_CATEGORIES = [
  "Food",
  "Transportation",
  "Entertainment",
  "Shopping",
  "Bills",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
```

Visual styling (hex colors and Tailwind utility classes) for each category is mapped in `CATEGORY_STYLES` inside [`src/lib/constants.ts`](../../src/lib/constants.ts), and corresponding `lucide-react` icons are rendered by [`CategoryIcon`](../../src/components/CategoryIcon.tsx):

| Category | Hex Color | Icon (`lucide-react`) |
| :--- | :--- | :--- |
| `Food` | `#f97316` | `Utensils` |
| `Transportation` | `#3b82f6` | `Car` |
| `Entertainment` | `#a855f7` | `Film` |
| `Shopping` | `#ec4899` | `ShoppingBag` |
| `Bills` | `#10b981` | `Receipt` |
| `Other` | `#64748b` | `MoreHorizontal` |

### `Expense`

```ts
export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD (local calendar date)
  amount: number; // positive USD amount rounded to 2 decimals
  category: ExpenseCategory;
  description: string;
  createdAt: string; // ISO-8601 timestamp
  updatedAt: string; // ISO-8601 timestamp
}
```

- **ID Generation**: `useExpenses().addExpense` uses `crypto.randomUUID()` when available and falls back to `` `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` ``.
- **Amount Rounding**: On create and update, amounts are rounded to 2 decimal places via `Math.round(input.amount * 100) / 100`.
- **Description Trimming**: Leading and trailing whitespace is trimmed before persisting.

### Filtering, Sorting, and Overview Types (`src/types/expense.ts`)

| Interface / Type | Purpose |
| :--- | :--- |
| `ExpenseFormValues` | Controlled string-backed form inputs (`date`, `amount`, `category`, `description`). |
| `ExpenseFormErrors` | Optional per-field validation error messages. |
| `SortOption` | `"date-desc" \| "date-asc" \| "amount-desc" \| "amount-asc"`. Shared by both the transaction list (`useExpenses`) and the export engine (`src/lib/export/filters.ts`). |
| `ExpenseFilters` | Active overview/list filters (`search`, `category`, `startDate`, `endDate`, `sortBy`). Default values live in `DEFAULT_FILTERS` ([`src/hooks/useExpenses.ts`](../../src/hooks/useExpenses.ts)). |
| `CategorySummary` | Aggregated per-category metrics (`category`, `total`, `count`, `percentage`). Reused by overview charts and `ExportSummary`. |
| `MonthlyPoint` | Single bucket in the overview 6-month trend (`key` as `YYYY-MM`, `label`, `fullLabel`, `total`, `count`). |
| `ToastMessage` | Transient notification payload (`id`, `type: "success" \| "error" \| "info"`, `message`). |

### Analytics & Export Domain Types

- **Analytics Types** ([`src/types/analytics.ts`](../../src/types/analytics.ts)): Defines `DateRangePreset`, `TrendGranularity`, `ResolvedGranularity`, `AnalyticsFilters`, `DateRangeWindow`, `AnalyticsKpis`, `CategoryAnalyticsItem`, `TrendBucket`, `TrendSeries`, `ComparisonStatus`, `PeriodMetricsSnapshot`, `CategoryShift`, `PeriodComparison`, `InsightTone`, `InsightKind`, `SpendingInsight`, and `AnalyticsDashboardData`. See [Analytics Dashboard Reference](./analytics-dashboard.md).
- **Export Types** ([`src/lib/export/types.ts`](../../src/lib/export/types.ts)): Defines `ExportFormat`, `ExportScope`, `ExportFilterCriteria`, `ExportOptions`, `ExportValidationErrorCode`, `ExportValidationError`, `ExportSummary`, `ExportPayload`, and `ExportResult`. See [Modular Data Export System Reference](./export-system.md).

---

## Form Validation Rules

Validation is implemented as pure functions `validateExpenseForm` and `hasFormErrors` in [`src/lib/validation.ts`](../../src/lib/validation.ts) and invoked on blur/change (for touched fields) and on submit inside [`ExpenseFormModal.tsx`](../../src/components/ExpenseFormModal.tsx).

| Field | Constraints | Error Messages |
| :--- | :--- | :--- |
| `date` | Required; matches `/^\d{4}-\d{2}-\d{2}$/`; must represent a real calendar date (e.g., rejects `2026-02-30`); year must be in `2000..2100`. | `"Please choose a valid date."`, `"Please enter a valid calendar date."`, `"Date must be between 2000 and 2100."` |
| `amount` | Required; trimmed value matches `/^\d+(\.\d{1,2})?$/`; finite number strictly greater than `0` and at most `1,000,000`. | `"Amount is required."`, `"Enter a positive number with up to 2 decimal places."`, `"Amount must be greater than $0.00."`, `"Amount cannot exceed $1,000,000."` |
| `category` | Must be a member of `EXPENSE_CATEGORIES`. | `"Please select a valid category."` |
| `description` | Required; trimmed length between `2` and `140` characters inclusive (`maxLength={140}` on the `<textarea>`). | `"Description is required."`, `"Description must be at least 2 characters."`, `"Description must be 140 characters or fewer."` |

---

## Persistence (`localStorage`)

LedgerFlow has no backend server or database; all persisted application state lives in a single browser `localStorage` key. Analytics and export filter selections are ephemeral UI state and are not persisted across reloads.

| Key | Constant & Module | Schema | Retention / Cap |
| :--- | :--- | :--- | :--- |
| `expense-tracker:v1:expenses` | `STORAGE_KEY` in [`src/lib/constants.ts`](../../src/lib/constants.ts); read/written in [`src/lib/storage.ts`](../../src/lib/storage.ts) | `Expense[]` JSON array | Uncapped (bounded by browser `localStorage` quota) |

### Hydration & First-Visit Seeding

- **SSR Safety**: [`loadExpensesFromStorage`](../../src/lib/storage.ts) and [`saveExpensesToStorage`](../../src/lib/storage.ts) check `typeof window === "undefined"`, and loading runs inside a client `useEffect` in `useExpenses`, preventing React hydration mismatches.
- **First-Visit Sample Seeding**: When `localStorage.getItem("expense-tracker:v1:expenses")` returns `null` (first visit or deleted storage key), `useExpenses` generates 15 sample expenses spanning the last 98 days via `createSampleExpenses()` ([`src/lib/constants.ts`](../../src/lib/constants.ts)) and persists them immediately.
- **Empty vs. Uninitialized State**: Clicking **Clear all data** saves `[]` under `expense-tracker:v1:expenses`, so subsequent reloads stay empty rather than re-seeding sample records. Users can reload the 15-item sample dataset at any time via **Load sample data** in the footer (or from the Analytics empty state).

### Validation and Error Recovery

- **Expense validation (`isValidExpense`)**: On load, every parsed array item is checked for string `id`, `YYYY-MM-DD` `date`, finite positive numeric `amount`, valid `ExpenseCategory`, and string `description`. Invalid entries are silently filtered out; non-array payloads return `{ data: [], error: "Stored expense data was malformed and has been reset." }`, and JSON parse or storage access errors return `{ data: [], error: "Unable to read expenses from localStorage." }`.
- **Visible Error Banner**: Storage read/write failures (such as disabled storage or exceeded browser quota) are surfaced via a dismissible `role="alert"` banner at the top of the main view (`storageError`).

---

## Formatting & Date Utilities

Shared formatting helpers live in [`src/lib/format.ts`](../../src/lib/format.ts):

| Function | Signature | Behavior |
| :--- | :--- | :--- |
| `formatCurrency` | `(amount: number) => string` | Formats USD currency with 2 decimal places via `Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })`. |
| `formatCompactCurrency` | `(amount: number) => string` | Uses standard 2-decimal currency below `\$1,000` (by absolute value) and compact notation (e.g., `\$1.2K`) at or above `\$1,000`. |
| `getTodayISO` | `() => string` | Returns the user's **local** calendar date in `YYYY-MM-DD` format (avoiding UTC off-by-one discrepancies). |
| `formatDisplayDate` | `(isoDate: string) => string` | Parses `YYYY-MM-DD` as a local date and formats as `Mon D, YYYY` (e.g., `Dec 25, 2026`); falls back to the raw string if malformed. |
| `getMonthKey` | `(isoDate: string) => string` | Slices `YYYY-MM` from an ISO date string for monthly grouping and trend bucketing. |

> **Legacy Helpers Note**: [`src/lib/format.ts`](../../src/lib/format.ts) also retains `buildExpensesCsv` and `downloadCsv` from the initial baseline commit. Active UI exports no longer call these helpers; all CSV, JSON, and PDF exports flow through [`src/lib/export/`](./export-system.md).

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Analytics Dashboard Reference](./analytics-dashboard.md)
- [Modular Data Export System Reference](./export-system.md)
- [Developer Getting Started & Testing](./getting-started.md)
