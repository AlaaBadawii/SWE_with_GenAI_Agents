# LedgerFlow Project Architecture

- **Status**: `Approved` (2026-12-27)
- **Baseline Commit**: `767eda8`
- **Source of Truth Verified Against**: `src/`, `next.config.mjs`, `package.json`, `docs/dev/architecture.md`

---

## 1. System Boundaries

LedgerFlow runs strictly inside the user's browser as a statically prerendered Next.js 14 App Router client shell (`src/app/page.tsx`). It has:
- **Zero backend APIs** and **zero network persistence**.
- **Local persistence boundary**: browser `localStorage` across three primary versioned domain keys (`"expense-tracker:v1:expenses"`, `"expense-tracker:v1:budgets"`, `"expense-tracker:v1:recurring"`), plus one optional `< 10` byte boolean UI preference (`"expense-tracker:v1:smart-categorization-enabled"`).
- **Four runtime npm dependencies**: `next` (`14.2.18`), `react` (`18.3.1`), `react-dom` (`18.3.1`), and `lucide-react` (`^0.460.0`). New runtime dependencies are prohibited without explicit authorization.

---

## 2. Major Layers & Responsibilities

| Layer | Directory | Responsibility | Purity / Constraints |
| :--- | :--- | :--- | :--- |
| **Domain Types** | `src/types/` | Shared TypeScript interfaces (`expense.ts`, `analytics.ts`, `budget.ts`, `recurring.ts`, `categorization.ts`) | Pure types & `as const` arrays |
| **Pure Domain Engines** | `src/lib/` | Storage normalization (`storage.ts`), validation (`validation.ts`), UTC/DST-safe dates (`dates.ts`), formatting (`format.ts`), budgets (`budgets.ts`), recurring rules & detector (`recurring.ts`), analytics (`analytics/`), export (`export/`), and categorization (`categorization/`) | Zero React/DOM coupling (except explicitly guarded browser APIs in `storage.ts`, `budgets.ts`, `recurring.ts`, and `triggerBrowserDownload`); deterministic pure functions; no test/benchmark fixtures inside `src/` |
| **State & Lifecycle Hooks** | `src/hooks/` | `useExpenses.ts` (CRUD, atomic storage, cross-tab sync, overview stats), `useBudgets.ts` (monthly limits & cross-tab sync), `useRecurringExpenses.ts` (rules, due summary & pattern detection), `useCategorizer.ts` (lazy memoized model + toggle), `useModalAccessibility.ts` (global `Escape`/`Tab` focus trap & restoration), `useToasts.ts` (bounded toast queue) | `"use client"`, SSR-safe (`typeof window === "undefined"` guards) |
| **UI Components & Shell** | `src/app/`, `src/components/` | `HomePage` 4-tab orchestrator (`page.tsx`), core CRUD/chart UI, `budgets/`, `recurring/`, `analytics/`, `export/`, `CategorySuggestionChip.tsx` | Presentation only; no duplicated business math; no nested modals without stack support in `useModalAccessibility` |
| **Automated Tests & Evaluation** | `tests/`, `src/lib/analytics/__tests__/` | Node `node:test` suites via `tests/register-paths.mjs`; offline ML evaluation fixtures and harnesses live strictly under `tests/` | Must never leak into Next.js production bundle |

---

## 3. Architectural Constraints & Invariants

1. **Pure Domain Isolation**: Domain engines accept explicit inputs (including explicit `referenceDate: string` for date-dependent logic) and never mutate caller-provided `Expense[]` arrays.
2. **Single Source of Truth for Expense Data**: `useExpenses` owns `expenses` state and persists atomically to `expense-tracker:v1:expenses` before updating React state. Derived engines (Analytics, Export, Categorization) consume `Expense[]` read-only.
3. **Single-Layer Modal Constraint**: `src/hooks/useModalAccessibility.ts` attaches global `window` `"keydown"` listeners for `Escape` and `Tab` focus trapping without nested-modal stack management. Therefore, **nested modals are prohibited** unless `useModalAccessibility` is explicitly upgraded with stack management first.
4. **Security & Reliability**:
   - Baseline HTTP security headers configured in `next.config.mjs`.
   - CWE-1236 CSV formula neutralization and filename sanitization in `src/lib/export/`.
   - ES6 `Map`/`Set` required for any structure keyed by untrusted/user-supplied strings (eliminating prototype-pollution vectors such as `__proto__` and `constructor`).
   - Best-effort `try/catch` around any optional `localStorage` preference so `QuotaExceededError` or disabled storage never blocks core Expense CRUD.
5. **Performance Discipline**:
   - Expensive derived computations (such as training a client-side classifier) must be **lazy** (only executed when the consuming UI is active) and memoized on `expenses` reference changes.

---

## 4. Key Architectural Decisions & Trade-Offs

- **Client-Only `localStorage` Persistence**: Maximizes user privacy and zero-setup portability, trading off multi-device sync and server-side backup.
- **Zero-Dependency Pure TypeScript Engines**: Keeps bundle size compact (`57.6 kB` route size / `145 kB` First Load JS on `/` with all integrated features; `87.1 kB` shared chunks) and makes engines trivially testable under `node:test`.
- **Stateless-from-`Expense[]` Derived Intelligence**: Recomputing lightweight derived insights and categorization models directly from `Expense[]` eliminates persistence drift, storage bloat, and unlearning bugs at the cost of negligible in-memory rebuilds on modal open.
