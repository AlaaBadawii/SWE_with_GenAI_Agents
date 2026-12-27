# LedgerFlow Shared Contracts & Compatibility Rules

- **Status**: `Approved` (2026-12-27)
- **Baseline Commit**: `767eda8`
- **Authoritative Code Locations**: `src/types/expense.ts`, `src/lib/constants.ts`, `src/lib/storage.ts`, `src/lib/dates.ts`, `src/lib/validation.ts`, `src/hooks/useExpenses.ts`, `src/hooks/useModalAccessibility.ts`

Changes to any shared contract below require explicit user authorization before implementation.

---

## 1. Core Expense Domain Contract (`src/types/expense.ts`)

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

export interface Expense {
  id: string;
  date: string;        // YYYY-MM-DD (local calendar date)
  amount: number;      // positive USD amount rounded to 2 decimal places
  category: ExpenseCategory;
  description: string; // trimmed text (2..140 in form; 1..500 in storage)
  createdAt: string;   // ISO-8601 timestamp
  updatedAt: string;   // ISO-8601 timestamp
}
```

### Sample Data Identification Contract (`src/lib/constants.ts`, `src/hooks/useExpenses.ts`)
- `createSampleExpenses()` generates 15 demo records with `id: "sample-<idx>-<timestamp>"` and `createdAt === updatedAt`.
- `updateExpense(id, input)` preserves `id` and `createdAt`, and assigns a new ISO timestamp to `updatedAt` (`src/hooks/useExpenses.ts:210-222`).
- Consequently, an **unedited sample record** is unambiguously identified by `expense.id.startsWith("sample-") && expense.createdAt === expense.updatedAt`.

---

## 2. Storage Contracts (`src/lib/storage.ts`, `src/lib/constants.ts`)

| Storage Key | Owner | Schema | Compatibility Rule |
| :--- | :--- | :--- | :--- |
| `expense-tracker:v1:expenses` (`STORAGE_KEY`) | `src/lib/storage.ts` | JSON array of `Expense` | **Immutable schema** for MVP features. No ML metadata, extra fields, or breaking changes permitted. |
| `expense-tracker:v1:budgets` (`BUDGETS_STORAGE_KEY`) | `src/lib/budgets.ts` | JSON object `CategoryBudgetMap` | Atomic persistence, SSR-safe, cross-tab `StorageEvent`-aware (including `event.key === null`), isolated from `Expense[]`. |
| `expense-tracker:v1:recurring` (`RECURRING_STORAGE_KEY`) | `src/lib/recurring.ts` | JSON array of `RecurringExpense` | Atomic persistence, SSR-safe, cross-tab `StorageEvent`-aware (including `event.key === null`), logs into `Expense[]` via `buildExpenseInputFromRecurring`. |
| `expense-tracker:v1:smart-categorization-enabled` (`SMART_CATEGORIZATION_STORAGE_KEY`) | `src/hooks/useCategorizer.ts` | Literal `"true"` or `"false"` (`< 10` bytes) | Best-effort (`try/catch`), SSR-safe, cross-tab `StorageEvent`-aware (including `event.key === null`), and MUST NEVER block Expense CRUD on `QuotaExceededError` or disabled storage. |

---

## 3. Shared Utility & Validation Contracts

- **Date Validation (`src/lib/dates.ts`)**:
  - `isValidIsoCalendarDate(value: string, minYear = 1900, maxYear = 2100): boolean`
  - `getTodayLocalISO(now?: Date): string`
- **Form & Input Validation (`src/lib/validation.ts`)**:
  - Form dates: valid UTC calendar date in `2000..2100`.
  - Stored dates: valid UTC calendar date in `1900..2100`.
  - Amounts: finite number in `(0, 1_000_000]`, up to 2 decimal places.
  - Descriptions: trimmed `2..140` chars on form submission (`maxLength={140}`).
  - Existing validation error messages and `validateExpenseForm` / `isValidExpenseInput` contracts MUST remain unchanged.

---

## 4. Hook & UI Integration Contracts

- **`useExpenses` (`src/hooks/useExpenses.ts`)**:
  - Public return shape and persistence semantics (`tryAddExpense`, `addExpense`, `updateExpense`, `deleteExpense`, `clearAllExpenses`, `loadSampleData`, `expenses`, `filteredExpenses`, `analytics`, `storageError`, etc.) MUST remain unchanged.
  - Every successful state mutation or cross-tab sync replaces `expenses` with a new array reference, which downstream memoized hooks rely on for cache invalidation.
- **`useModalAccessibility` (`src/hooks/useModalAccessibility.ts`)**:
  - Single-modal dialog accessibility contract (`isOpen`, `onClose` -> `dialogRef`). Must NOT be mounted concurrently in nested modals.
- **`ExpenseFormModal` (`src/components/ExpenseFormModal.tsx`)**:
  - Existing required props (`isOpen`, `editingExpense`, `onClose`, `onSubmit`), form field IDs (`expense-amount`, `expense-date`, `expense-description`), initial default category (`"Food"` in Add mode), validation rules, and submit payload MUST remain backward-compatible. Any new props MUST be optional.
- **Analytics & Export Parity (`src/lib/analytics/`, `src/lib/export/`)**:
  - CSV, JSON (`schemaVersion: "1.0"`), and PDF 1.4 outputs MUST remain unchanged and free of categorization metadata.
  - Cross-module parity verified in `tests/integration.test.ts` MUST be preserved.
