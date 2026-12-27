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

- **ID Generation**: `useExpenses` (`addExpense` / `tryAddExpense`) uses `crypto.randomUUID()` when available and falls back to `` `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` ``.
- **Amount Rounding**: On create and update, amounts are rounded to 2 decimal places using integer cents (`Math.round((amount + Number.EPSILON) * 100) / 100`).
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

### Feature Domain Types

- **Category Budgets Types** ([`src/types/budget.ts`](../../src/types/budget.ts)): Defines `CategoryBudgetMap` (`Partial<Record<ExpenseCategory, number>>`), `BudgetStatus` (`"ok" | "warning" | "exceeded" | "unset"`), `CategoryBudgetProgress` (`category`, `limit`, `spent`, `remaining`, `percentage`, `status`, `transactionCount`), and `MonthlyBudgetSummary` (`monthKey`, `totalBudget`, `totalSpentInBudgetedCategories`, `totalSpentAllCategories`, `overallPercentage`, `budgetedCategoryCount`, `warningCount`, `exceededCount`, `items`).
- **Recurring Expenses Types** ([`src/types/recurring.ts`](../../src/types/recurring.ts)): Defines `RECURRING_FREQUENCIES` (`"weekly" | "biweekly" | "monthly" | "quarterly" | "yearly"`), `RecurringFrequency`, `RecurringExpense` (`id`, `description`, `amount`, `category`, `frequency`, `startDate`, `nextDueDate`, `endDate`, `isActive`, `lastGeneratedDate`, `createdAt`, `updatedAt`), `RecurringExpenseInput`, `RecurringExpenseFormValues`, `RecurringExpenseFormErrors`, `DetectedRecurringCandidate`, and `RecurringSummary` (`activeCount`, `pausedCount`, `dueCount`, `estimatedMonthlyTotal`, `estimatedAnnualTotal`).
- **Analytics Types** ([`src/types/analytics.ts`](../../src/types/analytics.ts)): Defines `DateRangePreset`, `TrendGranularity`, `ResolvedGranularity`, `AnalyticsFilters`, `DateRangeWindow`, `AnalyticsKpis`, `CategoryAnalyticsItem`, `TrendBucket`, `TrendSeries`, `ComparisonStatus`, `PeriodMetricsSnapshot`, `CategoryShift`, `PeriodComparison`, `InsightTone`, `InsightKind`, `SpendingInsight`, and `AnalyticsDashboardData`. See [Analytics Dashboard Reference](./analytics-dashboard.md).
- **Export Types** ([`src/lib/export/types.ts`](../../src/lib/export/types.ts)): Defines `ExportFormat`, `ExportScope`, `ExportFilterCriteria`, `ExportOptions`, `ExportValidationErrorCode`, `ExportValidationError`, `ExportSummary`, `ExportPayload`, and `ExportResult`. See [Modular Data Export System Reference](./export-system.md).
- **Categorization Types** ([`src/types/categorization.ts`](../../src/types/categorization.ts)): Defines `SuggestionSource`, `CategorizationInput`, `CategorySuggestion`, `TrainCategorizerOptions`, `CategoryScoreBreakdown`, `PriorTerm`, `PhraseMemoryEntry`, and `CategorizerModel`. See [Smart Expense Categorization Reference](./smart-categorization.md).

---

## Form Validation Rules

Validation is implemented as pure functions `isValidCalendarDate`, `isValidExpenseInput`, `validateExpenseForm`, and `hasFormErrors` in [`src/lib/validation.ts`](../../src/lib/validation.ts). `validateExpenseForm` is invoked on blur/change (for touched fields) and on submit inside [`ExpenseFormModal.tsx`](../../src/components/ExpenseFormModal.tsx), while `isValidExpenseInput` guards programmatic mutations inside `useExpenses`.

| Field | Constraints | Error Messages |
| :--- | :--- | :--- |
| `date` | Required; matches `/^\d{4}-\d{2}-\d{2}$/`; must represent a real UTC calendar date via `isValidCalendarDate` (e.g., rejects `2026-02-30` and non-leap `2025-02-29`); year must be in `2000..2100`. | `"Please choose a valid date."`, `"Please enter a valid calendar date."`, `"Date must be between 2000 and 2100."` |
| `amount` | Required; trimmed value matches `/^\d+(\.\d{1,2})?$/`; finite number strictly greater than `0` and at most `1,000,000`. | `"Amount is required."`, `"Enter a positive number with up to 2 decimal places."`, `"Amount must be greater than $0.00."`, `"Amount cannot exceed $1,000,000."` |
| `category` | Must be a member of `EXPENSE_CATEGORIES`. | `"Please select a valid category."` |
| `description` | Required; trimmed length between `2` and `140` characters inclusive (`maxLength={140}` on the `<textarea>`). | `"Description is required."`, `"Description must be at least 2 characters."`, `"Description must be 140 characters or fewer."` |

---

## Persistence (`localStorage`)

LedgerFlow has no backend server or database; all persisted application state lives in three primary versioned browser `localStorage` keys (`expenses`, `budgets`, `recurring`), accompanied by one optional `< 10` byte boolean UI preference for smart suggestions. Analytics filters, export selections, and the in-memory categorization model are ephemeral and never persisted (zero ML feedback logs or model weights are stored).

| Key | Constant & Module | Schema | Retention / Cap |
| :--- | :--- | :--- | :--- |
| `expense-tracker:v1:expenses` | `STORAGE_KEY` in [`src/lib/constants.ts`](../../src/lib/constants.ts); read/written in [`src/lib/storage.ts`](../../src/lib/storage.ts) | `Expense[]` JSON array | Uncapped (bounded by browser `localStorage` quota) |
| `expense-tracker:v1:budgets` | `BUDGETS_STORAGE_KEY` in [`src/lib/budgets.ts`](../../src/lib/budgets.ts) | `CategoryBudgetMap` JSON object (`{ [category]: number }`) | At most 6 keys (one per `ExpenseCategory`); unset categories omitted |
| `expense-tracker:v1:recurring` | `RECURRING_STORAGE_KEY` in [`src/lib/recurring.ts`](../../src/lib/recurring.ts) | `RecurringExpense[]` JSON array | Uncapped (bounded by browser `localStorage` quota) |
| `expense-tracker:v1:smart-categorization-enabled` | `SMART_CATEGORIZATION_STORAGE_KEY` in [`src/hooks/useCategorizer.ts`](../../src/hooks/useCategorizer.ts) | Literal `"true"` or `"false"` (defaults to `true` when absent/unreadable) | `< 10` bytes; best-effort `try/catch` (never blocks Expense CRUD on `QuotaExceededError`); synced across tabs via `StorageEvent` (including `key === null`) |

### Hydration & First-Visit Seeding

- **SSR Safety**: [`loadExpensesFromStorage`](../../src/lib/storage.ts) and [`saveExpensesToStorage`](../../src/lib/storage.ts) check `typeof window === "undefined"`, and loading runs inside a client `useEffect` in `useExpenses`, preventing React hydration mismatches.
- **First-Visit Sample Seeding**: When `localStorage.getItem("expense-tracker:v1:expenses")` returns `null` (first visit or deleted storage key), `useExpenses` generates 15 sample expenses spanning the last 98 days via `createSampleExpenses()` ([`src/lib/constants.ts`](../../src/lib/constants.ts)) and persists them immediately.
- **Empty vs. Uninitialized State**: Clicking **Clear all data** saves `[]` under `expense-tracker:v1:expenses`, so subsequent reloads stay empty rather than re-seeding sample records. Users can reload the 15-item sample dataset at any time via **Load sample data** in the footer (or from the Analytics empty state).

### Validation, Atomic Persistence, and Cross-Tab Sync

- **Schema Normalization (`parseStoredExpenses` / `normalizeStoredExpense`)**: On load, every parsed array item is validated for a non-empty trimmed string `id` (deduplicating duplicate IDs, keeping the first valid record), a real UTC calendar `date` in `1900..2100` (`isValidCalendarDate`), a finite numeric `amount` in `(0, 1_000_000]` normalized to 2 decimal places, a valid `ExpenseCategory`, and a trimmed `description` between `1` and `500` characters. Missing, empty, or non-string `createdAt`/`updatedAt` fields are backfilled to `${date}T00:00:00.000Z` for backwards compatibility.
- **Partial Corruption & Error Recovery**: If some array items are malformed or have duplicate IDs, valid entries are retained and `{ data: valid, error: "Some malformed stored expense records were skipped." }` is returned. Non-array payloads return `{ data: [], error: "Stored expense data was malformed and has been reset." }`, and JSON parse or storage access errors return `{ data: [], error: "Unable to read expenses from localStorage." }`.
- **Atomic Persistence**: Inside [`useExpenses`](../../src/hooks/useExpenses.ts), `persist(next)` writes to `localStorage` first and updates in-memory state (`expenses` / `expensesRef`) only when the write succeeds. `tryAddExpense`, `updateExpense`, `deleteExpense`, `clearAllExpenses`, and `loadSampleData` return explicit persistence outcomes (`{ expense, saved }` or `boolean`) so [`HomePage`](../../src/app/page.tsx) avoids showing misleading success toasts when storage writes fail.
- **Cross-Tab Synchronization**: `useExpenses` listens for `window` `"storage"` events targeting `STORAGE_KEY` (as well as `event.key === null` storage-clear events) and reloads normalized data via `parseStoredExpenses` so concurrent browser tabs stay in sync.
- **Visible Error Banners**: Storage read/write failures (such as disabled storage or exceeded browser quota) and partial-corruption warnings are surfaced via dismissible `role="alert"` banners at the top of the main view (`storageError`, `budgetError`, and `recurringError`).

### Category Budgets Validation & Storage (`expense-tracker:v1:budgets`)

- **Amount Validation (`validateBudgetAmount`)**: Blank/whitespace-only inputs clear a category's budget (`value: undefined`). Non-empty values must match `/^\d+(\.\d{1,2})?$/` and resolve to a finite number in `(0, 1_000_000]` (`BUDGET_MAX_AMOUNT`), rounded to 2 decimal places.
- **Schema Normalization (`parseStoredBudgets`)**: Rejects malformed JSON or non-object roots (returning `{ data: {}, error }`). Iterates object entries, retaining only valid `ExpenseCategory` keys with finite limits in `(0, 1_000_000]` (cent-rounded) and surfacing a warning if invalid entries were skipped.
- **Progress Classification (`computeMonthlyBudgetSummary`)**: Filters expenses by `getMonthKey(expense.date) === monthKey`, sums spending in integer cents, and classifies budgeted categories as `"ok"` (`< 80%`), `"warning"` (`>= 80%` and `<= 100%`, `BUDGET_WARNING_THRESHOLD = 80`), or `"exceeded"` (`> 100%`), sorting `exceeded` → `warning` → `ok` (highest usage % first) followed by `"unset"` categories by spent descending.
- **Atomic Persistence & Cross-Tab Sync**: [`useBudgets`](../../src/hooks/useBudgets.ts) writes via `saveBudgetsToStorage` before updating React state and listens to `window` `"storage"` events on `BUDGETS_STORAGE_KEY` (and `event.key === null`).

### Recurring Expenses Validation & Storage (`expense-tracker:v1:recurring`)

- **Form & Programmatic Validation (`validateRecurringForm`, `isValidRecurringInput`)**: Enforces trimmed description length `2..140` chars, positive amount `<= 1,000,000` with up to 2 decimal places, valid `ExpenseCategory`, valid `RecurringFrequency`, valid UTC calendar `startDate` in `2000..2100`, and optional `endDate` in `2000..2100` that is on or after `startDate`.
- **Schema Normalization (`parseStoredRecurring`)**: Validates each record's non-empty trimmed `id` (deduplicating duplicate IDs), trimmed `description` (`1..500` chars), cent-rounded `amount` in `(0, 1_000_000]`, valid `category` and `frequency`, valid ISO calendar `startDate` and `nextDueDate` (`1900..2100`), optional valid `endDate` (`>= startDate`) and `lastGeneratedDate`, boolean `isActive`, and backfills missing `createdAt`/`updatedAt` timestamps. Malformed entries are skipped with a warning while preserving valid rules.
- **Atomic Persistence & Cross-Tab Sync**: [`useRecurringExpenses`](../../src/hooks/useRecurringExpenses.ts) persists atomically via `saveRecurringToStorage`, syncs across tabs via `window` `"storage"` events on `RECURRING_STORAGE_KEY` (and `event.key === null`), and refreshes `todayISO` on window `focus` and `visibilitychange` events to handle midnight due-date rollovers.

---

## Formatting & Date Utilities

Shared UTC/DST-safe ISO date helpers live in [`src/lib/dates.ts`](../../src/lib/dates.ts) (`isValidIsoCalendarDate`, `getTodayLocalISO`, `offsetIsoDateUTC`, `getIsoMonthStart`, `getIsoMonthKey`, `resolveQuickDateRange`), and shared cached `Intl` formatting helpers live in [`src/lib/format.ts`](../../src/lib/format.ts):

| Function | Signature | Behavior |
| :--- | :--- | :--- |
| `formatCurrency` | `(amount: number) => string` | Formats USD currency with 2 decimal places via a module-cached `Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })`. |
| `formatCompactCurrency` | `(amount: number) => string` | Uses standard 2-decimal currency below `\$1,000` (by absolute value) and compact notation (e.g., `\$1.2K`) at or above `\$1,000`. |
| `getTodayISO` | `() => string` | Delegates to `getTodayLocalISO()` to return the user's **local** calendar date in `YYYY-MM-DD` format (avoiding UTC off-by-one discrepancies). |
| `formatDisplayDate` | `(isoDate: string) => string` | Validates `YYYY-MM-DD` via `isValidIsoCalendarDate` and formats in UTC (`timeZone: "UTC"`) as `Mon D, YYYY` (e.g., `Dec 25, 2026`); returns the raw string unchanged if invalid. |
| `getMonthKey` | `(isoDate: string) => string` | Delegates to `getIsoMonthKey(isoDate)` to slice `YYYY-MM` for monthly grouping and trend bucketing. |

> **Legacy Helpers Note**: [`src/lib/format.ts`](../../src/lib/format.ts) retains `buildExpensesCsv` and `downloadCsv` for backwards compatibility, delegating cell escaping to `escapeCsvCell` ([`src/lib/export/csv.ts`](../../src/lib/export/csv.ts)) and downloads to `triggerBrowserDownload` ([`src/lib/export/index.ts`](../../src/lib/export/index.ts)). Active UI exports flow directly through [`src/lib/export/`](./export-system.md).

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Analytics Dashboard Reference](./analytics-dashboard.md)
- [Modular Data Export System Reference](./export-system.md)
- [Developer Getting Started & Testing](./getting-started.md)
