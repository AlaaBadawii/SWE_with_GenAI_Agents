# Feature Contracts: `04-ml-expense-categorization`

- **Feature ID**: `04-ml-expense-categorization`
- **Revision**: `1.0`
- **Status**: `Approved` (2026-12-27)
- **Project Shared Contracts**: [`../contracts.md`](../contracts.md) (100% preserved)

---

## CTR-01 — Domain Types (`src/types/categorization.ts`)

```ts
import { ExpenseCategory } from "./expense";

export type SuggestionSource = "memory" | "prior" | "learned" | "hybrid";

export interface CategorizationInput {
  description: string;
}

export interface CategorySuggestion {
  category: ExpenseCategory;
  source: SuggestionSource;
  /** Plain-language explanation without raw "%" numbers (e.g. `Based on "internet", "bill"`). */
  reason: string;
  /** Up to 2 clean matched terms (Tier 2) or empty/phrase snippet (Tier 1). */
  matchedTokens: readonly string[];
}

/** Canonical training options type (VN-3: unified name across all modules). */
export interface TrainCategorizerOptions {
  /** Local ISO calendar date YYYY-MM-DD used for deterministic recency decay. */
  referenceDate: string;
  /** Maximum most-recent eligible expenses retained (default: 2000). */
  maxTrainingExpenses?: number;
}

/** Optional diagnostic score breakdown for offline tests/evaluation ONLY (never rendered as "%" in UI). */
export interface CategoryScoreBreakdown {
  /** Log-scores S(c | x) per category (Tier 2), or null when Tier 1 short-circuits or no known tokens exist. */
  logScores: ReadonlyMap<ExpenseCategory, number> | null;
  /** Softmax probability distribution derived from logScores for Brier/log-loss evaluation only. */
  probabilities: ReadonlyMap<ExpenseCategory, number> | null;
  /** Margin S(c1 | x) - S(c2 | x) in nats when logScores is present; otherwise null. */
  margin: number | null;
  /** Final suggestion returned by predictCategory (or null on abstention). */
  suggestion: CategorySuggestion | null;
}

export interface PriorTerm {
  term: string;
  weight: number; // strictly in [1.0, 2.5]
}

export interface CategorizerModel {
  readonly referenceDate: string;
  readonly eligibleExpenseCount: number;
  readonly userVocabSize: number;
  // Internal ES6 Map/Set tables (never plain objects keyed by untrusted strings)
  readonly phraseMemory: ReadonlyMap<string, PhraseMemoryEntry>;
  readonly priorWeights: ReadonlyMap<string, ReadonlyMap<ExpenseCategory, number>>;
  readonly userWeights: ReadonlyMap<string, ReadonlyMap<ExpenseCategory, number>>;
  readonly effectiveTotals: ReadonlyMap<ExpenseCategory, number>;
  readonly globalEffectiveTotal: number;
  readonly backgroundProbabilities: ReadonlyMap<string, number>;
  readonly logPriors: ReadonlyMap<ExpenseCategory, number>;
}
```

> Note: `PhraseMemoryEntry` encapsulates per-category weighted totals (`ReadonlyMap<ExpenseCategory, number>`), per-category counts (`ReadonlyMap<ExpenseCategory, number>`), `totalCount`, and deterministic `latestSnippet` (`<= 32` chars, control characters stripped).

---

## CTR-02 — Pure Categorization Engine (`src/lib/categorization/`)

### `tokenizer.ts`
- `MAX_NORMALIZE_LENGTH = 500`
- `normalizeDescription(raw: string): NormalizedDescription`
  - Returns `{ phraseKey: string; tokens: ReadonlySet<string>; displayByToken: ReadonlyMap<string, string> }`.
  - Pure, deterministic, prototype-pollution safe (`Map`/`Set` only), supports curated 2-word phrase lookup against normalized `priors.ts` phrase set (`VN-3`).
- `normalizePriorTerm(rawTerm: string): string`
  - Applies the exact same per-word normalization to single-word or 2-word prior entries so `priors.ts` keys and runtime tokens are guaranteed identical (`VN-3`).

### `priors.ts`
- `COLD_START_PRIORS: Record<ExpenseCategory, readonly PriorTerm[]>`
  - Compile-checked exhaustiveness across all 6 `EXPENSE_CATEGORIES`.
  - Every category has `totalPrior(c) > 0`; every weight is finite and within `[1.0, 2.5]`.
- `CURATED_PHRASES: ReadonlySet<string>`
  - Compiled set of normalized 2-word phrases derived from `COLD_START_PRIORS`.

### `model.ts`
- `isUneditedSampleExpense(expense: Expense): boolean`
  - Returns `expense.id.startsWith("sample-") && expense.createdAt === expense.updatedAt`.
- `trainCategorizer(expenses: readonly Expense[], options: TrainCategorizerOptions): CategorizerModel`
  - Pure, deterministic, input-order-invariant, never mutates `expenses`.
- `predictCategory(model: CategorizerModel, input: CategorizationInput): CategorySuggestion | null`
  - Pure, deterministic, implements Tier 1 short-circuit + conflict guard and Tier 2 unified NB + margin gate + lexical-support guard (`VN-1`).
- `scoreCategories(model: CategorizerModel, input: CategorizationInput): CategoryScoreBreakdown`
  - Pure scoring helper exported for offline evaluation (`tests/categorization.test.ts`: Brier score & negative log-loss) (`VN-3`). UI components MUST consume `predictCategory` only and MUST NEVER render numeric probabilities or `%`.

### `index.ts`
- Production-only barrel exports (`trainCategorizer`, `predictCategory`, `scoreCategories`, `isUneditedSampleExpense`, `normalizeDescription`, `COLD_START_PRIORS`, and types from `@/types/categorization`).
- MUST NOT export or import any fixture, benchmark, or test harness code.

---

## CTR-03 — Lazy React Hook & Preference Storage (`src/hooks/useCategorizer.ts`)

```ts
export const SMART_CATEGORIZATION_STORAGE_KEY =
  "expense-tracker:v1:smart-categorization-enabled";

export interface UseCategorizerResult {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  toggleEnabled: () => void;
  predict: (description: string) => CategorySuggestion | null;
}

export function useCategorizer(
  expenses: readonly Expense[],
  isActive: boolean
): UseCategorizerResult;
```

Contract guarantees:
- **Lazy execution**: `trainCategorizer` runs ONLY when `isActive && enabled` is `true`, memoized on `(expenses, isActive, enabled, referenceDate)`.
- **Midnight refresh (`VN-4`)**: `referenceDate` is refreshed via `getTodayLocalISO()` when `isActive` transitions to `true`.
- **Preference persistence**: Reads/writes literal `"true"` or `"false"` at `SMART_CATEGORIZATION_STORAGE_KEY` (`< 10` bytes) using SSR checks (`typeof window === "undefined"`) and best-effort `try/catch`. Defaults to `true` when absent or unreadable. Never blocks Expense CRUD on `QuotaExceededError`.
- **Cross-tab synchronization**: Listens for `window` `"storage"` events matching `event.key === SMART_CATEGORIZATION_STORAGE_KEY || event.key === null`, updating `enabled` cleanly (`event.newValue === "false" ? false : true`).

---

## CTR-04 — UI Component Contracts (`ExpenseFormModal.tsx`, `CategorySuggestionChip.tsx`)

### `ExpenseFormModal.tsx` (Backward-Compatible Optional Props)
```ts
interface ExpenseFormModalProps {
  isOpen: boolean;
  editingExpense: Expense | null;
  onClose: () => void;
  onSubmit: (values: {
    date: string;
    amount: number;
    category: ExpenseCategory;
    description: string;
  }) => void;
  /** Optional smart categorization callback (no-op when omitted). */
  suggestCategory?: (description: string) => CategorySuggestion | null;
  /** Optional enable flag (defaults to false when suggestCategory omitted). */
  categorizationEnabled?: boolean;
}
```
- Existing callers omitting `suggestCategory` and `categorizationEnabled` continue to function identically without TypeScript or runtime errors.
- Field order: `[Amount & Date] -> [Description] -> [Category]` with reserved fixed-height suggestion slot **directly below the Category button grid** (`VN-4`).

### `CategorySuggestionChip.tsx`
```ts
interface CategorySuggestionChipProps {
  suggestion: CategorySuggestion | null;
  onApply: (category: ExpenseCategory) => void;
  onDismiss: () => void;
}
```
- Always occupies a reserved fixed-height container (`min-h-[...]`) so mounting/unmounting the suggestion content produces zero vertical layout shift (`AC-8`).
- Renders qualitative suggestion only (never raw `%` numbers), native `<button type="button">` Apply and Dismiss actions with `aria-label`s and focus rings, and a deduplicated `aria-live="polite"` `sr-only` announcer firing only when `suggestion?.category` changes to a new non-null category.

---

## CTR-05 — HomePage Wiring & Footer Control (`src/app/page.tsx`)

- Calls `useCategorizer(expenses, isFormOpen)` lazily.
- Passes `suggestCategory={categorizer.predict}` and `categorizationEnabled={categorizer.enabled}` to `ExpenseFormModal`.
- Adds a compact toggle button (`Smart suggestions: On` / `Smart suggestions: Off`, `aria-pressed={categorizer.enabled}`) inside the footer action bar alongside `Load sample data` and `Clear all data`, with `flex-wrap justify-center` for mobile responsiveness (`VN-4`).

---

## CTR-06 — Untouched Modules & Scripts Contract

- **100% Untouched Existing Files**:
  - `src/types/expense.ts`
  - `src/lib/storage.ts`
  - `src/lib/validation.ts`
  - `src/lib/analytics/*`
  - `src/lib/export/*`
  - `src/hooks/useExpenses.ts`
  - `src/hooks/useModalAccessibility.ts`
  - `src/components/Header.tsx`
- **`package.json` Scripts**:
  - Add `"test:categorization": "node --import ./tests/register-paths.mjs --test tests/categorization.test.ts"` and append `&& npm run test:categorization` to `"test"`.
  - Add optional non-gating `"bench:categorization"` script for latency/quality reporting (`§8.2`).
