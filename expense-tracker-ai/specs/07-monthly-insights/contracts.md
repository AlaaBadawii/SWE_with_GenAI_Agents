# Feature Contracts: `07-monthly-insights`

- **Feature ID**: `07-monthly-insights`
- **Revision**: `1.1`
- **Status**: `Verified` (2026-12-29, explicit human Gate 3 acceptance)
- **Project Shared Contracts**: [`../contracts.md`](../contracts.md) (100% preserved)

---

## CTR-01 — Domain Types (`src/types/monthlyInsights.ts`)

```ts
import { ExpenseCategory } from "@/types/expense";

export type BudgetStreakStatus = "no-budget" | "active" | "broken";

export interface MonthlyInsightCategoryItem {
  category: ExpenseCategory;
  total: number;      // USD rounded to 2 decimals
  count: number;      // transaction count in month
  percentage: number; // share of monthly totalSpending in [0, 100]
}

export interface MonthlyBudgetStreak {
  status: BudgetStreakStatus;
  /** Consecutive days in current month up to referenceDate with daily spend <= prorated daily budget. */
  streakDays: number;
  /** Calendar day of month for referenceDate (1..daysInMonth, or 0 when referenceDate is invalid). */
  elapsedDaysInMonth: number;
  /** Total calendar days in the month (28..31, UTC leap-year safe; 0 when referenceDate is invalid). */
  daysInMonth: number;
  /** Progress ratio (streakDays / daysInMonth) * 100 clamped to [0, 100]. */
  progressPercentage: number;
  /** Sum of valid configured monthly category budgets (0 when none configured or when referenceDate is invalid). */
  totalMonthlyBudget: number;
  /** Exact prorated daily budget (totalMonthlyBudget / daysInMonth), or null when no budget configured. */
  dailyBudget: number | null;
  /** Floor-rounded cent target (Math.floor(totalBudgetCents / daysInMonth) / 100) matching exact pass/fail cutoff, or null when no budget configured. */
  safeDailyTarget: number | null;
  /** Total spending recorded on validated referenceDate (USD; 0 when referenceDate is invalid). */
  todaySpent: number;
  /** Whether todaySpent stayed within the prorated daily budget, or null when no budget configured. */
  todayWithinBudget: boolean | null;
  /** Most recent ISO date (<= referenceDate) in the current month that exceeded dailyBudget, or null if none. */
  lastExceededDate: string | null;
}

export interface MonthlyInsightsData {
  monthKey: string;                                  // YYYY-MM (or "" when referenceDate is invalid)
  referenceDate: string;                             // validated YYYY-MM-DD (or "" when referenceDate is invalid)
  totalSpending: number;                             // current month total USD
  transactionCount: number;                          // current month valid expense count
  categoryBreakdown: MonthlyInsightCategoryItem[];   // all active categories (total > 0), sorted deterministically
  topCategories: MonthlyInsightCategoryItem[];       // categoryBreakdown.slice(0, 3)
  otherCategoriesCount: number;                      // Math.max(0, categoryBreakdown.length - 3)
  budgetStreak: MonthlyBudgetStreak;
}
```

---

## CTR-02 — Pure Monthly Insights Engine (`src/lib/monthlyInsights.ts`)

```ts
import { CategoryBudgetMap } from "@/types/budget";
import { Expense } from "@/types/expense";
import { MonthlyInsightsData } from "@/types/monthlyInsights";

export function getDaysInMonthUTC(year: number, month: number): number;

export function computeMonthlyInsights(
  expenses: readonly Expense[],
  budgets: CategoryBudgetMap,
  referenceDate: string
): MonthlyInsightsData;
```

Contract guarantees:
- **Zero React/DOM coupling**: Pure TypeScript module importable directly under `node:test`.
- **Clock-free purity & determinism**: Never calls `new Date()`, `getTodayLocalISO()`, or `getTodayISO()`. If `referenceDate` fails `isValidIsoCalendarDate(referenceDate)`, returns the canonical empty `MonthlyInsightsData` sentinel (`monthKey: ""`, `referenceDate: ""`, `totalSpending: 0`, `transactionCount: 0`, `categoryBreakdown: []`, `topCategories: []`, `otherCategoriesCount: 0`, and `budgetStreak` with `status: "no-budget"`, `streakDays: 0`, `elapsedDaysInMonth: 0`, `daysInMonth: 0`, `progressPercentage: 0`, `totalMonthlyBudget: 0`, `dailyBudget: null`, `safeDailyTarget: null`, `todaySpent: 0`, `todayWithinBudget: null`, `lastExceededDate: null`) without throwing or producing `NaN`.
- **Immutability**: Never mutates `expenses` or `budgets`.
- **Cent-exact, integer-safe, & UTC/DST-safe**: Uses `Math.round((amount + Number.EPSILON) * 100)` (matching `src/lib/budgets.ts`, `src/lib/storage.ts`, and `src/hooks/useExpenses.ts`) and `Date.UTC` calendar math; produces identical output regardless of host timezone or `expenses` array ordering. Under existing `(0, 1_000_000]` monetary bounds, `daySpentCents * daysInMonth` remains orders of magnitude below `Number.MAX_SAFE_INTEGER`.
- **Cross-module & budget validation parity**: Applies the same finite `(0, BUDGET_MAX_AMOUNT]` cent-rounded rule as `src/lib/budgets.ts` and excludes expenses with invalid dates or `toCents(amount) <= 0`, guaranteeing `totalSpending === computeMonthlyBudgetSummary(expenses, budgets, monthKey).totalSpentAllCategories` for all valid domain `Expense` records.
- **Exact pass/fail inequality**: A calendar day `d` passes iff `daySpentCents * daysInMonth <= totalBudgetCents`.

---

## CTR-03 — `MonthlyInsights` Component Contract (`src/components/insights/MonthlyInsights.tsx`)

```ts
import { CategoryBudgetMap } from "@/types/budget";
import { Expense, ExpenseCategory } from "@/types/expense";

export interface MonthlyInsightsProps {
  expenses: readonly Expense[];
  budgets: CategoryBudgetMap;
  referenceDate: string;       // YYYY-MM-DD (local calendar date)
  monthLabel: string;          // e.g., "December 2026"
  onManageBudgets?: () => void;
  onAddExpense?: () => void;
  onLoadSample?: () => void;
  onSelectCategory?: (category: ExpenseCategory) => void;
}

export function MonthlyInsights(props: MonthlyInsightsProps): JSX.Element;
```

Contract guarantees:
- Named export **`MonthlyInsights`** (`"use client"`).
- Resolves the effective local calendar date at the UI boundary (`effectiveReferenceDate = isValidIsoCalendarDate(referenceDate) ? referenceDate : getTodayLocalISO()`) before memoizing `computeMonthlyInsights(expenses, budgets, effectiveReferenceDate)` via `useMemo`.
- Preserves the mockup's vertical flow inside LedgerFlow's Tailwind/Lucide design system:
  1. `"Monthly Insights"` header + `monthLabel` + dotted/dashed horizontal divider.
  2. Accessible SVG **Donut chart** with `"Spending"` center readout (`aria-hidden="true"` overlay) and shared hover/focus state:
     - Empty state (`categoryBreakdown.length === 0`): non-interactive `<svg role="img" aria-label="...">` with zero interactive descendants.
     - Active state (`categoryBreakdown.length > 0`): `<svg role="group" aria-label="...">` (never `role="img"`) containing independently keyboard-focusable segments (`role="button"`, `tabIndex={0}`) for **all** active categories in `categoryBreakdown` (including categories outside the Top 3), each with a descriptive `aria-label` announcing category name, formatted USD amount, and percentage share, visible keyboard focus styling, and `Enter`/`Space` activation (invoking `onSelectCategory` when provided).
  3. **Top 3** categories list with vertical colored accent bars, `CategoryIcon`, category name, and formatted USD total.
  4. Dashed-border **Budget Streak** card with green numeric day counter, rounded hatched progress pill (`role="progressbar"`), and budget setup/adjust action invoking `onManageBudgets`.
- All callback props (`onManageBudgets`, `onAddExpense`, `onLoadSample`, `onSelectCategory`) are optional so the component can render standalone without coupling to `HomePage`.

---

## CTR-04 — Navigation & `HomePage` Wiring (`src/components/Header.tsx`, `src/app/page.tsx`)

### `src/components/Header.tsx`
- Extend exported union:
  ```ts
  export type ActiveTab =
    | "overview"
    | "analytics"
    | "insights"
    | "expenses"
    | "recurring";
  ```
- Existing `HeaderProps` interface remains 100% backward-compatible (no required props added or removed).
- Add `"Insights"` tab button to both desktop `<nav aria-label="Primary">` and the mobile tab bar (`grid-cols-5`, responsive text sizing to avoid overflow at `375 px`).

### `src/app/page.tsx`
- Render `<MonthlyInsights />` when `activeTab === "insights"`.
- Pass:
  - `expenses={expenses}`
  - `budgets={budgets}`
  - `referenceDate={todayISO}`
  - `monthLabel={currentMonthLabel}`
  - `onManageBudgets={handleOpenBudgetModal}`
  - `onAddExpense={handleOpenAdd}`
  - `onLoadSample={handleLoadSample}`
  - `onSelectCategory` callback that sets `filters.category` to the clicked category and switches `activeTab` to `"expenses"`.

---

## CTR-05 — Untouched Modules & Scripts Contract

- **100% Untouched Existing Modules**:
  - `src/types/expense.ts`, `src/types/budget.ts`, `src/types/analytics.ts`, `src/types/recurring.ts`, `src/types/categorization.ts`
  - `src/lib/storage.ts`, `src/lib/validation.ts`, `src/lib/constants.ts`, `src/lib/dates.ts`, `src/lib/format.ts`, `src/lib/budgets.ts`, `src/lib/recurring.ts`, `src/lib/analytics/*`, `src/lib/export/*`, `src/lib/categorization/*`
  - `src/hooks/*` (`useExpenses.ts`, `useBudgets.ts`, `useRecurringExpenses.ts`, `useCategorizer.ts`, `useModalAccessibility.ts`, `useToasts.ts`)
  - All existing components outside `Header.tsx` and `page.tsx`
- **`package.json` Scripts**:
  - Add `"test:insights": "node --import ./tests/register-paths.mjs --test tests/monthly-insights.test.ts"` and include `npm run test:insights` inside `"test"`.
  - Zero additions to `package.json` runtime `dependencies`.
