# Verification Strategy & Traceability: `07-monthly-insights`

- **Feature ID**: `07-monthly-insights`
- **Revision**: `1.1`
- **Status**: `Verified` (2026-12-29, explicit human Gate 3 acceptance)
- **Governing Gates**: [`../review-gates.md`](../review-gates.md)

---

## 1. Measurable Acceptance Criteria (`AC-1` – `AC-9`)

### Domain Correctness & Math
- **AC-1 (Clock-Free Determinism, UTC Safety, & Immutability)**: `computeMonthlyInsights(expenses, budgets, referenceDate)` is pure, clock-free (zero `new Date()`, `getTodayLocalISO()`, or `getTodayISO()` calls), input-order-invariant, never mutates `expenses` or `budgets`, handles leap years (`2024-02` = 29 days, `2026-02` = 28 days), deterministically returns the canonical empty `MonthlyInsightsData` sentinel on invalid `referenceDate` without throwing or producing `NaN`, and defensively ignores malformed expense dates, sub-cent/non-finite/negative amounts, and invalid budget values.
- **AC-2 (Monthly Breakdown & Cross-Module Parity)**: `totalSpending` and per-category sums include strictly valid current-month expenses (`toCents(amount) > 0`), use cent-exact integer arithmetic (`Math.round((amount + Number.EPSILON) * 100)`) matching `src/lib/validation.ts`, `src/lib/storage.ts`, `src/hooks/useExpenses.ts`, and `src/lib/budgets.ts` so `totalSpending === computeMonthlyBudgetSummary.totalSpentAllCategories` for all valid domain `Expense` records, exclude prior/next months, and sort `categoryBreakdown` deterministically (`total DESC`, `count DESC`, `EXPENSE_CATEGORIES` index `ASC`).
- **AC-3 (Top 3 Selection & Boundary Cardinality)**: `topCategories` returns at most 3 categories matching the top 3 of `categoryBreakdown`, gracefully returning `0`, `1`, or `2` entries when fewer than 3 categories have spending, with accurate `otherCategoriesCount`.
- **AC-4 (Budget Streak Exactness)**:
  - Returns `status: "no-budget"`, `streakDays: 0`, `dailyBudget: null`, `safeDailyTarget: null`, and `progressPercentage: 0` when no valid monthly budgets exist.
  - When budgets exist, counts consecutive days backward from `referenceDate` down to day `1` where `daySpentCents * daysInMonth <= totalBudgetCents` (exact equivalence to `daySpentCents <= floor(totalBudgetCents / daysInMonth)`), counting `$0` days as within budget, ignoring future days `> referenceDate`, recording accurate `lastExceededDate`, and clamping `progressPercentage` to `[0, 100]`.
  - Returns `status: "broken"`, `streakDays: 0`, `todayWithinBudget: false` when spending on `referenceDate` exceeds the prorated daily budget.

### UI, Mockup Alignment, & Accessibility
- **AC-5 (Mockup Layout & Design-System Fidelity)**: `MonthlyInsights` (`src/components/insights/MonthlyInsights.tsx`) renders in LedgerFlow's Tailwind/Lucide design system with:
  1. `"Monthly Insights"` heading, month subtitle, and dotted/dashed header divider,
  2. Interactive SVG Spending Donut chart centered on `"Spending"` (clean full ring for 1 category; empty state for 0 expenses),
  3. `"Top 3"` categories list featuring vertical category-colored accent bars, `CategoryIcon`, canonical category labels, formatted USD totals, and bidirectional hover/focus sync with the Donut chart,
  4. Dashed-border `"Budget Streak"` card featuring the prominent green day counter (`1 day!` / `N days!`), rounded hatched progress pill (`role="progressbar"`), daily target context, and actionable `"Set Monthly Budgets"` / `"Adjust Budgets"` controls.
- **AC-6 (Navigation Integration & Multi-Viewport Responsiveness)**: `Header.tsx` exposes `"Insights"` as the 5th tab (`ActiveTab = "overview" | "analytics" | "insights" | "expenses" | "recurring"`) in both desktop and mobile navigation, rendering `MonthlyInsights` in `src/app/page.tsx` with zero horizontal overflow at desktop (`1280×800`), tablet (`768×1024`), and mobile (`375×812`).
- **AC-7 (Live Reactivity & Accessible Chart Interaction)**: Adding, editing, or deleting expenses, loading or clearing sample data, updating monthly budgets via `BudgetSettingsModal`, or receiving cross-tab `StorageEvent` updates immediately updates `MonthlyInsights` without reload. All Top 3 rows and CTAs use native `<button type="button">` with visible focus rings; the empty-state Donut SVG uses `role="img"` with zero interactive descendants; the active Donut SVG uses `role="group"` (never `role="img"`) with independently keyboard-focusable `role="button"` (`tabIndex={0}`) segments for **all** active categories (including categories outside the Top 3), each announcing category name, formatted USD amount, and percentage share via `aria-label` with visible focus styling and `Enter`/`Space` activation; the streak progress pill exposes valid `role="progressbar"` ARIA attributes; `useModalAccessibility.ts` remains untouched with zero nested modals.

### Compatibility, Regression, & Quality Gates
- **AC-8 (Zero Contract Breakage & Security)**: Zero new runtime npm dependencies, zero new `localStorage` keys, zero network calls, ES6 `Map` used for aggregations, and all untouched modules listed in `CTR-05` remain unmodified.
- **AC-9 (Full Test, Static, Build, & Documentation Parity)**: `npm test` (including `test:insights` and updated `test:integration`), `npm run typecheck`, `npm run lint`, and `npm run build` all pass with 0 errors; `README.md`, `docs/dev/architecture.md`, and `docs/user/getting-started.md` accurately reflect verified behavior.

---

## 2. Automated Verification Strategy

0. **Baseline Verification (Pre-Implementation Gate)**:
   - Prior to writing feature code, run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` on the verified `exercise/multimodal-prompting` baseline to confirm a clean starting state.
1. **Verified Monetary Validation & Rounding Parity**:
   - Inspected existing codebase rules confirming full compatibility with integer-cent arithmetic and cross-module parity:
     - `src/lib/validation.ts`: form inputs require `/^\d+(\.\d{1,2})?$/` and `(0, 1_000_000]`; `isValidExpenseInput` enforces finite `(0, 1_000_000]`.
     - `src/lib/storage.ts` & `src/hooks/useExpenses.ts`: normalize all stored/created/updated amounts via `Math.round((amount + Number.EPSILON) * 100) / 100` and reject values outside `(0, 1_000_000]`.
     - `src/lib/budgets.ts`: uses identical `toCents(amount) = Math.round((amount + Number.EPSILON) * 100)` and `(0, BUDGET_MAX_AMOUNT]` (`1_000_000`) bounds.
     - Integer overflow safety: max 6-category budget (`6 × 10^8` cents) and `daySpentCents * daysInMonth` remain orders of magnitude below `Number.MAX_SAFE_INTEGER` (`9.007 × 10^15`).
2. **Unit Suite (`tests/monthly-insights.test.ts` via `npm run test:insights`)**:
   - Leap-year & month-length checks (`getDaysInMonthUTC` for Feb 2024, Feb 2026, Apr, Dec).
   - Empty expenses + empty budgets (`no-budget`), empty expenses + configured budgets (full elapsed-day streak).
   - Single category (`100%`), 2 categories, and 5–6 categories (`topCategories.length === 3`, `otherCategoriesCount === 2..3`).
   - Deterministic tie-breaking (`total` -> `count` -> canonical category order) and input-order invariance.
   - Exact prorated daily budget cutoff (`$100.00 / 31` -> `$3.22` passes, `$3.23` breaks; `$300.00 / 30` -> `$10.00` passes, `$10.01` breaks).
   - Tiny monthly budget (`$0.10 / 31` -> `$0.00` passes, `$0.01` breaks).
   - Mid-month break (`lastExceededDate`), today-broken (`streakDays === 0`, `status === "broken"`), future-dated same-month expense exclusion from streak walk while included in monthly spending.
   - Clock-free invalid `referenceDate` handling: verifies deterministic empty `MonthlyInsightsData` sentinel (`monthKey: ""`, `referenceDate: ""`, `daysInMonth: 0`, `budgetStreak.status: "no-budget"`, zero `NaN`, zero throw) across repeated calls and invalid inputs (`""`, `"2026-02-31"`, `"not-a-date"`).
   - Prior/next-month exclusion, malformed expense dates, sub-cent positive amounts (`0.001` -> `toCents === 0`), invalid budget values, and immutability checks.
3. **Integration Suite (`tests/integration.test.ts`)**:
   - Cross-module parity: `computeMonthlyInsights(expenses, budgets, referenceDate).totalSpending` equals `computeMonthlyBudgetSummary(expenses, budgets, monthKey).totalSpentAllCategories` across valid domain sample & edge datasets.
   - Non-mutation guarantee across `computeMonthlyInsights`, `computeMonthlyBudgetSummary`, analytics, and export engines.
4. **Static & Build Checks**:
   - `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

---

## 3. Runtime Browser QA Checklist (To Be Executed During `implement-feature`)

- [ ] **Multi-Viewport Layout**: Clicking `"Insights"` tab renders `MonthlyInsights` with zero horizontal overflow and zero console errors across desktop (`1280×800`), tablet (`768×1024`), and mobile (`375×812`) viewports.
- [ ] **Empty State & Budget CTA**: With no expenses and no budgets, Donut renders non-interactive `role="img"` ring centered on `"Spending"` / `"$0.00"`, Top 3 shows clean empty state, and dashed Budget Streak card displays `"Set Monthly Budgets"` CTA opening `BudgetSettingsModal`.
- [ ] **Configured Budgets & Interactive Donut/Top 3**: Donut slices match all current-month active categories; hovering or focusing any Donut segment or Top 3 row highlights the matching slice and updates the center readout; clicking a Top 3 row or activating a Donut segment navigates to `Expenses` filtered by that category.
- [ ] **Expense CRUD Live Sync (Add, Edit, Delete)**: Verify `active` streak counter (green `N days!` + hatched progress pill proportional to `streakDays / daysInMonth`) updates immediately after:
  - **Adding** an expense that pushes today over the prorated daily budget (`0 days`, `broken` state),
  - **Editing** that expense's amount/category/date and verifying Donut, Top 3, and Budget Streak recalculate immediately,
  - **Deleting** that expense (or raising budgets) and verifying the streak and totals recover immediately.
- [ ] **Sample Data Load & Clear**: Triggering `"Load Sample Data"` and `"Clear All"` immediately updates Donut chart, Top 3 list, and Budget Streak without page reload.
- [ ] **Cross-Tab Storage Synchronization**: Mutating expenses or budgets in a second browser tab (or dispatching a `StorageEvent` for `expense-tracker:v1:expenses` / `expense-tracker:v1:budgets`) immediately updates `MonthlyInsights` in the active tab.
- [ ] **Keyboard & ARIA Accessibility (Including Non-Top-3 Chart Categories)**:
  - Keyboard `Tab` navigation reaches navigation tabs, **all** active Donut segments (including 4th–6th categories outside the Top 3), Top 3 `<button type="button">` rows, and Budget CTAs with visible focus indicators.
  - Active Donut `<svg>` uses `role="group"` (never `role="img"`); each segment exposes `role="button"`, `tabIndex={0}`, and a descriptive `aria-label` containing category name, formatted USD amount, and percentage share (`X.X%`); focusing updates the center readout and `Enter`/`Space` activates category filtering.
  - Empty Donut `<svg>` uses `role="img"` with zero interactive descendants; streak progress pill exposes valid `role="progressbar"` ARIA attributes; `BudgetSettingsModal` opens/closes cleanly via `Escape` with zero nested modals.
- [ ] **Visual Comparison Screenshots**: Capture desktop (`1280×800`) and mobile (`375×812`) screenshots of the rendered `Insights` tab and compare visually against [`../../docs/multimodal-prompting/napkin-insights-mockup.png`](../../docs/multimodal-prompting/napkin-insights-mockup.png) (SHA-256 `45664fd1fe0da0a5975a16df58838b54d5c0a76aa5efc885f4cb636d4d4ec9ab`).

> **Runtime Verification Limitation Policy**: If browser automation, multi-tab execution, or screenshot capture is unavailable in the implementation environment, every unexecuted runtime QA item MUST be explicitly recorded as unverified/blocked in the implementation verification report—never marked passed by assumption.

---

## 4. End-to-End Traceability Matrix

| Requirement / Contract | Acceptance Criterion | Verification Test / Check |
| :--- | :--- | :--- |
| `FR-01` (Month filtering, clock-free invalid date, cent math, parity) | `AC-1`, `AC-2` | `tests/monthly-insights.test.ts` (invalid `referenceDate` sentinel, sub-cent filtering) + `tests/integration.test.ts` (parity with `computeMonthlyBudgetSummary`) |
| `FR-02` (Spending Donut breakdown, accessible segments, empty state) | `AC-2`, `AC-5`, `AC-7` | `tests/monthly-insights.test.ts` (sorting, percentages, 0/1/N categories) + Runtime QA (hover/focus, `role="group"` segments for all active categories, `role="img"` empty state) |
| `FR-03` (Top 3 list, accent bars, hover/click sync) | `AC-3`, `AC-5`, `AC-7` | `tests/monthly-insights.test.ts` (0/1/2/3/6 categories, ties) + Runtime QA |
| `FR-04` (Prorated daily budget streak math) | `AC-1`, `AC-4` | `tests/monthly-insights.test.ts` (cutoffs, leap year, no-budget/active/broken, future-date guard, tiny budget) |
| `FR-05` (Dashed Budget Streak card & hatched pill) | `AC-5`, `AC-7` | Runtime QA (`no-budget`, `active`, `broken`, `role="progressbar"`, CTA -> `BudgetSettingsModal`, desktop/mobile mockup screenshots) |
| `FR-06` (`Header.tsx` 5th tab & `page.tsx` wiring) | `AC-6` | Runtime QA (`1280×800`, `768×1024`, `375×812` overflow check) + `npm run typecheck` / `npm run build` |
| `FR-07`, `FR-08` (Accessibility & live sync) | `AC-7` | Runtime QA (add/edit/delete expense, load/clear sample data, budget update, cross-tab `StorageEvent`, keyboard chart & ARIA checks) |
| `NFR-01`–`NFR-06`, `CTR-01`–`CTR-05` | `AC-8`, `AC-9` | Diff audit (untouched modules, 0 new deps, 0 new storage keys, clock-free domain engine), baseline & post-change `npm test`, `typecheck`, `lint`, `build`, docs check |
