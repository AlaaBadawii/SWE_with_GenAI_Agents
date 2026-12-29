# Feature Specification: Monthly Insights Dashboard (`MonthlyInsights`)

- **Feature ID**: `07-monthly-insights`
- **Revision**: `1.1`
- **Status**: `Verified` (2026-12-29, explicit human Gate 3 acceptance)
- **Governing Contracts**: [`../contracts.md`](../contracts.md), [`./contracts.md`](./contracts.md)
- **Visual Design Reference**: [`../../docs/multimodal-prompting/napkin-insights-mockup.png`](../../docs/multimodal-prompting/napkin-insights-mockup.png) (SHA-256: `45664fd1fe0da0a5975a16df58838b54d5c0a76aa5efc885f4cb636d4d4ec9ab`)

---

## 1. Objectives & Problem Statement

LedgerFlow provides an overview `Dashboard` (`SummaryCards`, `CategoryBudgetsCard`, `SpendingCharts`, transactions) and a full-featured `Analytics` dashboard with multi-period filters and trend comparisons, but lacks a focused, at-a-glance **Monthly Insights** screen modeled on the user's napkin sketch (`docs/multimodal-prompting/napkin-insights-mockup.png`).

This feature introduces a dedicated **Insights** tab hosting the `MonthlyInsights` React component. It mirrors the sketch's three-part vertical hierarchy—a **Spending** donut chart, a **Top 3** spending categories list with vertical colored accent bars, and a dashed-border **Budget Streak** card with a rounded hatched progress pill—styled cleanly in LedgerFlow's Tailwind/Lucide design system and backed by deterministic, 100% client-side calculations derived from existing `Expense[]` and `CategoryBudgetMap` data.

---

## 2. Scope & Explicit Non-Goals

### In Scope
1. **Pure Monthly Insights Engine (`src/lib/monthlyInsights.ts` + `src/types/monthlyInsights.ts`)**:
   - Deterministic, cent-exact computation for the active calendar month (`YYYY-MM` derived from an explicit `referenceDate: string`).
   - Current-month category breakdown (all active categories for the donut chart) and **Top 3** ranked categories.
   - **Budget Streak** calculation: consecutive days in the current month (counting backward from `referenceDate` down to day `1`) where daily spending stayed at or below the prorated daily budget (`totalMonthlyBudget / daysInMonth`), plus progress ratio (`streakDays / daysInMonth`) and no-budget / broken-streak states.
2. **React Component `MonthlyInsights` (`src/components/insights/MonthlyInsights.tsx`)**:
   - Matches LedgerFlow's clean Tailwind/Lucide design system while faithfully preserving the mockup's structure:
     - `"Monthly Insights"` title with current month subtitle and dotted/dashed header divider.
     - Interactive SVG **Donut chart** centered around `"Spending"` and the current-month total.
     - **Top 3** categories list with vertical category-colored accent bars, `CategoryIcon` badges, canonical category labels, and formatted USD amounts.
     - Dashed-border **Budget Streak** card showing the prominent green day counter (`N days!` / `1 day!`), rounded hatched progress pill, prorated daily budget context, and an actionable `"Set Monthly Budgets"` prompt when no budgets are configured.
3. **5th Primary Navigation Tab (`src/components/Header.tsx`, `src/app/page.tsx`)**:
   - Extend `ActiveTab` with `"insights"` and render an `"Insights"` tab button in both desktop and mobile navigation bars.
   - Wire `MonthlyInsights` in `src/app/page.tsx` using existing `expenses`, `budgets`, `todayISO`, `handleOpenBudgetModal`, `handleOpenAdd`, `handleLoadSample`, and category drill-down into `Expenses`.
4. **Automated Tests & Documentation**:
   - Dedicated unit test suite (`tests/monthly-insights.test.ts`), cross-module parity checks in `tests/integration.test.ts`, and updates to affected project documentation (`README.md`, `docs/dev/architecture.md`, `docs/user/getting-started.md`).

### Explicit Non-Goals (Out of Scope)
- **No new `localStorage` keys or schema changes**: All metrics are computed statelessly from existing `expense-tracker:v1:expenses` and `expense-tracker:v1:budgets`.
- **No new runtime npm dependencies**: Charting and icons use native SVG and existing `lucide-react` (`package.json` runtime dependencies unchanged).
- **No dedicated Next.js App Router route (`/insights`)**: Integrated as the 5th tab within the single-shell `HomePage` per `specs/architecture.md` and confirmed user decision.
- **No multi-month history picker or custom date-range filters**: `MonthlyInsights` focuses strictly on the current calendar month; multi-period exploration remains in the `Analytics` tab.
- **No per-category daily streak tracking or streak freeze/gamification persistence**: Budget Streak evaluates total daily spending against the prorated total monthly budget only.
- **No hand-drawn napkin font/paper-texture skeuomorphism or emoji-only icons**: Uses LedgerFlow's Tailwind/Lucide design system while preserving the mockup's layout, colored accent bars, dashed card border, and hatched progress pill.
- **No nested modals or changes to `useModalAccessibility`**: Clicking `"Set Monthly Budgets"` opens the existing top-level `BudgetSettingsModal`.

---

## 3. Functional Requirements (`FR-01` – `FR-08`)

### FR-01 — Current-Month Filtering, Clock-Free Date Handling, & Numeric Parity
- `computeMonthlyInsights(expenses, budgets, referenceDate)` MUST accept `expenses: readonly Expense[]`, `budgets: CategoryBudgetMap`, and `referenceDate: string` (`YYYY-MM-DD`) and MUST NEVER mutate caller-provided inputs or read the system clock (`new Date()`, `getTodayLocalISO()`, or `getTodayISO()` are strictly forbidden inside `src/lib/monthlyInsights.ts`).
- Validate `referenceDate` using `isValidIsoCalendarDate(referenceDate)` (`src/lib/dates.ts`, year range `1900..2100`). If `referenceDate` is invalid, `computeMonthlyInsights` MUST deterministically return the canonical empty `MonthlyInsightsData` sentinel without throwing or producing `NaN`:
  - `monthKey: ""`, `referenceDate: ""`, `totalSpending: 0`, `transactionCount: 0`, `categoryBreakdown: []`, `topCategories: []`, `otherCategoriesCount: 0`,
  - `budgetStreak`: `{ status: "no-budget", streakDays: 0, elapsedDaysInMonth: 0, daysInMonth: 0, progressPercentage: 0, totalMonthlyBudget: 0, dailyBudget: null, safeDailyTarget: null, todaySpent: 0, todayWithinBudget: null, lastExceededDate: null }`.
- Resolve the effective local calendar date at the application/UI boundary rather than in the domain engine: `src/app/page.tsx` passes `todayISO`, and `MonthlyInsights` guards standalone invalid `referenceDate` props via `isValidIsoCalendarDate(referenceDate) ? referenceDate : getTodayLocalISO()` before invoking `computeMonthlyInsights`.
- For a valid `referenceDate`, derive `monthKey = getIsoMonthKey(referenceDate)` (`YYYY-MM`), `daysInMonth` via UTC calendar arithmetic (leap-year-safe: e.g., Feb 2024 = `29`, Feb 2026 = `28`, Dec = `31`), and `elapsedDaysInMonth = dayOfMonth` (`1..daysInMonth`).
- Filter `expenses` to records where `isValidIsoCalendarDate(expense.date)`, `getIsoMonthKey(expense.date) === monthKey`, `EXPENSE_CATEGORIES.includes(expense.category)`, `Number.isFinite(expense.amount) && expense.amount > 0`, and cent-rounded `toCents(expense.amount) > 0`.
- Accumulate all currency math in integer cents (`toCents(amount) = Math.round((amount + Number.EPSILON) * 100)`, `fromCents(cents) = cents / 100`), matching the verified rounding and `(0, 1_000_000]` bounds enforced by `src/lib/validation.ts`, `src/lib/storage.ts`, `src/hooks/useExpenses.ts`, and `src/lib/budgets.ts`. For all valid domain `Expense` records, `totalSpending` matches `computeMonthlyBudgetSummary(expenses, budgets, monthKey).totalSpentAllCategories` exactly.

### FR-02 — Monthly Spending Donut Breakdown
- Aggregate filtered current-month expenses by `ExpenseCategory` using an ES6 `Map<ExpenseCategory, { cents: number; count: number }>`.
- Produce `categoryBreakdown`: all categories with `total > 0`, sorted deterministically by:
  1. `total` descending,
  2. `count` descending,
  3. canonical `EXPENSE_CATEGORIES` index ascending.
- Compute each item's `percentage = totalCents > 0 ? (itemCents / totalCents) * 100 : 0`.
- In `MonthlyInsights`, render a responsive SVG Donut chart covering all active categories in `categoryBreakdown` using `CATEGORY_STYLES[category].hex`.
- Default center readout displays `"Spending"` above the formatted monthly total (`formatCurrency` / `formatCompactCurrency`). Hovering or keyboard-focusing any donut segment (including categories outside the Top 3) or any Top 3 category row temporarily updates the center readout to the focused category name, formatted amount, and share (`X.X%`), reverting cleanly on mouse leave / blur.
- When `categoryBreakdown.length > 0`, expose the interactive SVG with `role="group"` (never `role="img"`) and a descriptive `aria-label` summarizing the month total; render every active category segment in `categoryBreakdown` as an independently keyboard-focusable control (`role="button"`, `tabIndex={0}`) with an `aria-label` announcing category name, formatted USD amount, and percentage share (`X.X%`), supporting `Enter`/`Space` activation (when `onSelectCategory` is provided) and `Escape` to clear focus highlight. Mark the visual center readout overlay `aria-hidden="true"` to avoid duplicate screen-reader announcements while preserving the visual hover/focus readout.
- When `categoryBreakdown.length === 0` (`totalSpending === 0`), render a non-interactive empty neutral donut ring (`role="img"` with descriptive `aria-label` and zero interactive descendants) centered on `"Spending"` and `"$0.00"` alongside a clear empty-state prompt with actions to add an expense (and load sample data when `expenses.length === 0`).

### FR-03 — Top 3 Spending Categories List
- Derive `topCategories = categoryBreakdown.slice(0, 3)` and `otherCategoriesCount = Math.max(0, categoryBreakdown.length - 3)`.
- Render a `"Top 3"` section header/badge (mirroring the mockup's `"Top 3!"` callout).
- For each entry in `topCategories`, render an accessible interactive row (`<button type="button">` when `onSelectCategory` is provided) containing:
  - A prominent left **vertical colored accent bar** styled with `CATEGORY_STYLES[item.category].hex` (mirroring the mockup's colored vertical bars),
  - A tinted `CategoryIcon` badge (`CATEGORY_STYLES[item.category]`),
  - The canonical `ExpenseCategory` name (`Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, `Other`) with subtle transaction count and percentage share metadata,
  - The formatted USD total (`formatCurrency(item.total)`).
- Hovering or keyboard-focusing a Top 3 row MUST highlight the corresponding segment in the Donut chart (and dim non-focused segments), mirroring the bidirectional interaction pattern of `SpendingCharts`.
- When fewer than 3 categories have spending in the current month (1 or 2), render only the existing active categories without fabricated placeholder rows. When `otherCategoriesCount > 0`, show a subtle footer note (e.g., `"+N more categories in chart"`).

### FR-04 — Budget Streak Calculation (Prorated Daily Budget)
- Validate configured monthly category budgets identically to `src/lib/budgets.ts`: include each `category ∈ EXPENSE_CATEGORIES` whose `budgets[category]` is a finite number in `(0, BUDGET_MAX_AMOUNT]` (cent-rounded via `toCents`).
- Sum valid limits into `totalBudgetCents` (`totalMonthlyBudget = fromCents(totalBudgetCents)`), and set `hasBudgetConfigured = totalBudgetCents > 0`.
- **No-Budget State (`!hasBudgetConfigured`)**:
  - `status = "no-budget"`, `streakDays = 0`, `dailyBudget = null`, `safeDailyTarget = null`, `progressPercentage = 0`, `todayWithinBudget = null`, `lastExceededDate = null`.
  - Still compute `todaySpent` for the validated `referenceDate`.
- **Configured-Budget State (`hasBudgetConfigured`)**:
  - Build a per-day spending map `Map<string, number>` (ISO date `YYYY-MM-DD` -> spent cents) for all filtered current-month expenses across all categories.
  - Prorated daily budget:
    - Exact value: `dailyBudget = totalMonthlyBudget / daysInMonth`.
    - Exact integer-cent within-budget rule (zero floating-point rounding drift):
      `isDayWithinBudget(daySpentCents) = daySpentCents * daysInMonth <= totalBudgetCents`.
    - Equivalent safe displayed cent target: `safeDailyTarget = fromCents(Math.floor(totalBudgetCents / daysInMonth))` (guaranteed by number theory that `daySpentCents <= Math.floor(totalBudgetCents / daysInMonth)` iff `daySpentCents * daysInMonth <= totalBudgetCents`, so displayed daily budget and streak pass/fail cutoffs always agree).
  - Walk backward day by day from `day = elapsedDaysInMonth` (`referenceDate`) down to `day = 1`:
    - Construct `isoDate = ${monthKey}-${String(day).padStart(2, "0")}`.
    - Days with no recorded expenses have `daySpentCents = 0`, which satisfies `0 * daysInMonth <= totalBudgetCents` (counts as within budget).
    - Future days (`day > elapsedDaysInMonth`) MUST NOT be counted in the streak.
    - While `isDayWithinBudget(daySpentCents)` is `true`, increment `streakDays` and step to `day - 1`.
    - Stop on the first day where `isDayWithinBudget(daySpentCents)` is `false` and record `lastExceededDate = isoDate`.
  - Compute:
    - `todaySpent = fromCents(dailySpentCents.get(referenceDate) ?? 0)`
    - `todayWithinBudget = isDayWithinBudget(dailySpentCents.get(referenceDate) ?? 0)`
    - `status: BudgetStreakStatus = streakDays > 0 ? "active" : "broken"`
    - `progressPercentage = Math.min(100, Math.max(0, (streakDays / daysInMonth) * 100))`

### FR-05 — Budget Streak Card UI & Hatched Progress Pill
- Render the Budget Streak section inside a distinct rounded container with a **dashed border** (`border-2 border-dashed`), mirroring the mockup's bottom panel.
- Display:
  - Heading: `"Budget Streak"`.
  - Prominent emerald/green numeric counter (`streakDays`) paired with grammar-correct unit label (`"day!"` when `streakDays === 1`, `"days!"` otherwise).
  - A **rounded hatched/striped progress pill** positioned beside the streak readout (matching the mockup's hatched pill next to `12 days!`) displaying streak progress relative to `daysInMonth` with accessible `role="progressbar"`, `aria-valuenow={streakDays}`, `aria-valuemin={0}`, `aria-valuemax={daysInMonth}`, and descriptive `aria-label`.
- **State-specific messaging & CTA**:
  - `status === "no-budget"`: Show a clear setup prompt explaining that monthly budgets enable daily streak tracking, plus a `"Set Monthly Budgets"` button invoking `onManageBudgets` (when provided).
  - `status === "active"`: Show prorated daily target (`safeDailyTarget` / day), today's spend, and either `"All month so far!"` (when `streakDays === elapsedDaysInMonth`) or `"Reset after <formatted lastExceededDate>"`.
  - `status === "broken"`: Show `0 days` in muted/amber styling, explain that today's spend exceeded the daily target (`todaySpent` vs. `safeDailyTarget`), and provide a subtle `"Adjust Budgets"` action invoking `onManageBudgets`.

### FR-06 — Navigation Integration (`Header.tsx` & `page.tsx`)
- Extend `ActiveTab` in `src/components/Header.tsx` to `"overview" | "analytics" | "insights" | "expenses" | "recurring"`.
- Add an `"Insights"` tab button to:
  - Desktop primary `<nav aria-label="Primary">` (preserving existing active/inactive styling and keyboard accessibility).
  - Mobile tab switcher (`grid-cols-5`), with compact responsive text sizing so all 5 tabs fit cleanly on `375 px` mobile viewports with zero horizontal overflow.
- In `src/app/page.tsx`, render `<MonthlyInsights />` when `activeTab === "insights"`, passing `expenses`, `budgets`, `referenceDate={todayISO}`, `monthLabel={currentMonthLabel}`, `onManageBudgets={handleOpenBudgetModal}`, `onAddExpense={handleOpenAdd}`, `onLoadSample={handleLoadSample}`, and a category click handler that sets the category filter and switches to `"expenses"`.

### FR-07 — Accessibility & Responsive Design
- Use semantic landmarks (`<section aria-label="Monthly Insights">`), logical heading hierarchy (`<h2>`, `<h3>`), native `<button type="button">` elements with visible focus rings for Top 3 rows and CTAs, and descriptive `aria-label` attributes on the streak progress pill (`role="progressbar"`).
- Avoid ARIA `role="img"` / interactive-descendant conflicts on the Donut chart: use `role="img"` ONLY on the non-interactive empty-state SVG (`categoryBreakdown.length === 0`); when active categories exist, expose the Donut SVG as `role="group"` with independently keyboard-focusable `role="button"` (`tabIndex={0}`) segments for all active categories (including categories outside the Top 3), each announcing its category name, formatted USD amount, and percentage share via `aria-label` with visible focus styling and `Enter`/`Space` activation.
- Layout MUST remain readable, balanced, and free of horizontal overflow across desktop (`1280 px`), tablet (`768 px`), and mobile (`375 px`) viewports.

### FR-08 — Live Synchronization Across Existing Mutations
- Because `MonthlyInsights` derives directly from `expenses` and `budgets` props provided by `useExpenses` and `useBudgets`, adding/editing/deleting an expense, clearing/loading sample data, editing monthly budgets in `BudgetSettingsModal`, or receiving cross-tab `StorageEvent` updates MUST immediately update the Donut chart, Top 3 list, and Budget Streak without manual page reload.

---

## 4. Non-Functional Requirements (`NFR-01` – `NFR-06`)

- **NFR-01 (Zero New Dependencies & Zero Network Calls)**: 100% client-side execution; zero `fetch`/XHR calls; zero additions to `package.json` runtime `dependencies`.
- **NFR-02 (Purity & Determinism)**: `computeMonthlyInsights` MUST be pure, clock-free (zero `new Date()`, `getTodayLocalISO()`, or `getTodayISO()` calls), deterministic for any `(expenses, budgets, referenceDate)` including invalid dates, input-order-invariant, UTC/DST-safe (no local timezone date shifting on `YYYY-MM-DD` strings), and free of React/DOM imports.
- **NFR-03 (Performance)**: Computation runs in `O(N + D)` time (`N` = expenses, `D <= 31` days in month), memoized in `MonthlyInsights` via `useMemo` keyed on `(expenses, budgets, referenceDate)`, and only mounted while `activeTab === "insights"`.
- **NFR-04 (Contract & Storage Compatibility)**: Zero changes to `Expense`, `EXPENSE_CATEGORIES`, `CategoryBudgetMap`, `localStorage` keys/schemas, `src/lib/storage.ts`, `src/lib/budgets.ts`, `src/lib/analytics/*`, `src/lib/export/*`, `src/lib/categorization/*`, `src/hooks/*`, or `tests/core.test.ts` / `tests/budgets.test.ts` / `tests/recurring.test.ts` / `tests/export.test.ts` / `tests/categorization.test.ts`.
- **NFR-05 (Security & Prototype Safety)**: Use ES6 `Map` for all dynamic/date-keyed aggregations; render all strings via React text nodes (no `dangerouslySetInnerHTML`); guard invalid dates and non-finite/negative amounts defensively without throwing.
- **NFR-06 (Code Quality & Build Health)**: Zero TypeScript errors (`npm run typecheck`), zero ESLint warnings/errors (`npm run lint`), clean production build (`npm run build`), and minimal bundle size impact.

---

## 5. Error Handling & Edge Cases

| Scenario | Required Behavior |
| :--- | :--- |
| Empty `expenses` (`[]`) and no `budgets` (`{}`) | `totalSpending = 0`, `categoryBreakdown = []`, `topCategories = []`, `streak.status = "no-budget"`, `streak.streakDays = 0`; UI renders empty Donut state + dashed Budget Streak setup card with `"Set Monthly Budgets"` CTA. |
| Empty `expenses` (`[]`) WITH configured `budgets` (e.g., `$600` on day `12`) | `totalSpending = 0`, `topCategories = []`, `streak.status = "active"`, `streak.streakDays = 12` (all 12 elapsed days spent `$0 <= dailyBudget`), `progressPercentage = 12 / daysInMonth * 100`. |
| Only 1 or 2 active categories in current month | Donut shows 1–2 slices (`100%` for single category rendered as full ring without seam gap clipping); Top 3 renders 1–2 rows cleanly without placeholder rows. |
| 4–6 active categories in current month | Donut shows all active categories; Top 3 shows strictly top 3; subtle indicator notes remaining categories (`+N more`). |
| Tie in category spending totals | Deterministic tie-breaking: higher transaction `count` first, then canonical `EXPENSE_CATEGORIES` index. |
| Exact prorated daily budget boundary (`daySpent === floor(totalBudget / daysInMonth)`) | Counts as **within budget** (`daySpentCents * daysInMonth <= totalBudgetCents`). Spending `$0.01` above breaks the streak on that day. |
| Tiny monthly budget (`totalMonthlyBudget < $0.31`, e.g., `$0.10` in 31-day month) | `safeDailyTarget = $0.00`; days with `$0.00` spend pass (`0 * 31 <= 10`), any `>= $0.01` spend breaks streak (`1 * 31 = 31 > 10`). |
| Today exceeds prorated daily budget | `streakDays = 0`, `status = "broken"`, `todayWithinBudget = false`, `lastExceededDate = referenceDate`. |
| Expense on day 5 exceeded daily budget; days 6–12 stayed within budget (reference date day 12) | `streakDays = 7`, `status = "active"`, `lastExceededDate = YYYY-MM-05`. |
| Leap-year February (`2024-02-29`) vs. non-leap February (`2026-02-28`) | `daysInMonth` equals `29` for `2024-02` and `28` for `2026-02` (UTC-safe). |
| Future-dated expense in same month (e.g., `2026-12-31` when `referenceDate = 2026-12-15`) | Included in current-month `totalSpending`/`categoryBreakdown` (matching `computeMonthlyBudgetSummary` parity), excluded from the streak walk (`day 15..1`). |
| Expenses from previous/next months | Excluded from current-month Donut, Top 3, and Budget Streak. |
| Malformed/invalid `referenceDate` | `computeMonthlyInsights` deterministically returns the canonical empty `MonthlyInsightsData` sentinel (`monthKey: ""`, `referenceDate: ""`, `daysInMonth: 0`, `budgetStreak.status: "no-budget"`, etc.) without throwing, producing `NaN`, or reading the system clock. At the UI boundary, `MonthlyInsights` resolves invalid `referenceDate` props via `getTodayLocalISO()` before calling the engine. |
| Invalid expense date, sub-cent (`toCents <= 0`) / non-finite / negative expense amount, or non-finite / negative / out-of-range budget value | Ignored defensively without throwing or producing `NaN`. |

---

## 6. Assumptions, Risks, & Known Limitations

- **Confirmed Decisions (2026-12-29)**:
  - SDD specification reviewed and approved prior to implementation.
  - Budget Streak measures consecutive days in the current month where total daily spending stayed at or below `totalMonthlyBudget / daysInMonth`, with a budget setup prompt when no budgets are configured.
  - Integrated as a 5th `"Insights"` tab in `Header.tsx` / `HomePage`.
  - Styled in LedgerFlow's Tailwind/Lucide design system while preserving the mockup's layout, colored accent bars, dashed Budget Streak card, and hatched progress pill.
- **Assumptions**:
  - Total daily spending across all categories (including unbudgeted categories) is compared against the sum of configured monthly category budgets prorated across `daysInMonth`.
  - Clicking a Top 3 category row navigates to the `Expenses` tab filtered to that category (consistent with `CategoryBudgetsCard` and `SpendingCharts`).
- **Risks & Mitigations**:
  - **Mobile 5-tab crowding (`375 px`)**: Adding a 5th tab to the mobile tab bar (`grid-cols-5`) could wrap or clip labels (`Expenses (15)`). *Mitigation*: Use compact mobile labels (`Home` or `Dashboard`, `Analytics`, `Insights`, `Expenses`, `Recurring`) with tight horizontal padding (`px-1 text-[11px]`) and verify zero overflow at `375×812` in runtime QA.
  - **Single-category SVG Donut dash seam**: Subtracting a gap (`strokeLength - 2`) on a 100% single-category circle leaves an awkward notch. *Mitigation*: Omit inter-segment gap when `activeCategories.length === 1`.
- **Known Limitations**:
  - Budget Streak resets at month boundaries (counts days within the current calendar month only, up to `elapsedDaysInMonth`).
  - Does not track historical streaks across prior months or distinguish budgeted vs. unbudgeted categories inside the daily total.
  - Cross-module `totalSpending` parity with `computeMonthlyBudgetSummary` holds for all valid domain `Expense` records (validated by `src/lib/validation.ts`, `src/lib/storage.ts`, and `src/hooks/useExpenses.ts`); unlike `computeMonthlyBudgetSummary`, `computeMonthlyInsights` also defensively excludes malformed calendar dates (e.g., `2026-02-31`) and sub-cent amounts (`toCents(amount) <= 0`) if passed synthetic unvalidated inputs.
  - Runtime browser verification (multi-viewport checks, cross-tab `StorageEvent` sync, keyboard navigation, and desktop/mobile mockup comparison screenshots) requires an interactive/headless browser environment; any runtime QA items that cannot be executed in a constrained environment MUST be explicitly recorded as unverified/blocked rather than assumed passed.
