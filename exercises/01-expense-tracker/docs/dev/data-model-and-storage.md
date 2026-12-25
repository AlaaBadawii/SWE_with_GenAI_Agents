# Data Model, Validation, and Storage

This document describes the TypeScript domain types, form validation rules, formatting helpers, and browser `localStorage` persistence contracts used by **LedgerFlow** (`exercises/01-expense-tracker`).

---

## Core Domain Types

All core expense domain types are defined in [`src/types/expense.ts`](../../src/types/expense.ts).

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

### Filtering, Sorting, and Analytics Types

| Interface / Type | Purpose |
| :--- | :--- |
| `ExpenseFormValues` | Controlled string-backed form inputs (`date`, `amount`, `category`, `description`). |
| `ExpenseFormErrors` | Optional per-field validation error messages. |
| `SortOption` | `"date-desc" \| "date-asc" \| "amount-desc" \| "amount-asc"`. |
| `ExpenseFilters` | Active dashboard/list filters (`search`, `category`, `startDate`, `endDate`, `sortBy`). Default values live in `DEFAULT_FILTERS` ([`src/hooks/useExpenses.ts`](../../src/hooks/useExpenses.ts)). |
| `CategorySummary` | Aggregated per-category metrics (`category`, `total`, `count`, `percentage`). |
| `MonthlyPoint` | Single bucket in the 6-month trend (`key` as `YYYY-MM`, `label`, `fullLabel`, `total`, `count`). |
| `ToastMessage` | Transient notification payload (`id`, `type: "success" \| "error" \| "info"`, `message`). |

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

LedgerFlow has no backend server or database; all application state is persisted locally in browser `localStorage` across two keys.

| Key | Constant & Module | Schema | Retention / Cap |
| :--- | :--- | :--- | :--- |
| `expense-tracker:v1:expenses` | `STORAGE_KEY` in [`src/lib/constants.ts`](../../src/lib/constants.ts); read/written in [`src/lib/storage.ts`](../../src/lib/storage.ts) | `Expense[]` JSON array | Uncapped (bounded by browser `localStorage` quota) |
| `expense-tracker:v2:export-history` | `EXPORT_HISTORY_STORAGE_KEY` in [`src/lib/export/historyStorage.ts`](../../src/lib/export/historyStorage.ts) | `ExportHistoryEntry[]` JSON array | Capped at `MAX_HISTORY_ENTRIES = 40` most recent entries |

### Hydration & First-Visit Seeding

- **SSR Safety**: Both [`loadExpensesFromStorage`](../../src/lib/storage.ts) and [`loadExportHistory`](../../src/lib/export/historyStorage.ts) check `typeof window === "undefined"` and are only called inside client `useEffect` hooks (`useExpenses` and `useExportHistory`), preventing React hydration mismatches.
- **First-Visit Sample Seeding**: When `localStorage.getItem("expense-tracker:v1:expenses")` returns `null` (first visit or cleared storage key), `useExpenses` generates 15 sample expenses spanning the last 98 days via `createSampleExpenses()` ([`src/lib/constants.ts`](../../src/lib/constants.ts)) and persists them immediately.
- **Empty vs. Uninitialized State**: Clicking **Clear all data** saves `[]` under `expense-tracker:v1:expenses`, so subsequent reloads stay empty rather than re-seeding sample records. Users can reload the 15-item sample dataset at any time via **Load sample data** in the footer.

### Validation and Error Recovery

- **Expense validation (`isValidExpense`)**: On load, every parsed array item is checked for string `id`, `YYYY-MM-DD` `date`, finite positive numeric `amount`, valid `ExpenseCategory`, and string `description`. Invalid entries are silently filtered out; non-array payloads or JSON parse errors return `{ data: [], error: ... }`.
- **History validation (`isValidHistoryEntry`)**: Validates every field of `ExportHistoryEntry`, including membership in `VALID_FORMATS` (`csv`, `json`, `pdf`), `VALID_TEMPLATES` (`detailed`, `tax-report`, `monthly-summary`, `category-analysis`), finite numeric fields, and `source` (`"quick" | "drawer"`).
- **Visible Error Banners**: Storage read/write failures (such as disabled storage or exceeded browser quota) are surfaced via dismissible `role="alert"` banners—in the main dashboard for expense storage errors (`storageError`) and inside the Export History tab for history errors (`historyError`).

---

## Formatting & Date Utilities

Shared formatting helpers live in [`src/lib/format.ts`](../../src/lib/format.ts):

| Function | Signature | Behavior |
| :--- | :--- | :--- |
| `formatCurrency` | `(amount: number) => string` | Formats USD currency with 2 decimal places via `Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })`. |
| `formatCompactCurrency` | `(amount: number) => string` | Uses standard 2-decimal currency below `$1,000` and compact notation (e.g., `$1.2K`) at or above `$1,000`. |
| `getTodayISO` | `() => string` | Returns the user's **local** calendar date in `YYYY-MM-DD` format (avoiding UTC off-by-one discrepancies). |
| `formatDisplayDate` | `(isoDate: string) => string` | Parses `YYYY-MM-DD` as a local date and formats as `Mon D, YYYY` (e.g., `Dec 23, 2026`); falls back to the raw string if malformed. |
| `getMonthKey` | `(isoDate: string) => string` | Slices `YYYY-MM` from an ISO date string for monthly grouping and trend bucketing. |

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Hybrid Export System Reference](./export-system.md)
- [Developer Getting Started](./getting-started.md)
