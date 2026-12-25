# Analytics Dashboard Reference

This document describes the architecture, pure calculation engine, date-window logic, trend bucketing, period comparison semantics, rule-based insights generator, and React UI components of LedgerFlow's **Analytics Dashboard** (`exercises/01-expense-tracker/src/lib/analytics/`, `src/types/analytics.ts`, and `src/components/analytics/`).

---

## Design Overview

The Analytics Dashboard is accessible via the **Analytics** tab in [`Header.tsx`](../../src/components/Header.tsx) and renders inside [`HomePage`](../../src/app/page.tsx) as a dedicated analytical workspace. It separates all computation into a pure, React-free TypeScript library (`src/lib/analytics/`) that accepts `(expenses, filters, referenceDate)` and returns a single immutable-input snapshot (`AnalyticsDashboardData`).

Key design properties:

- **Cent-accurate financial math**: All summations use integer cents (`toCents` / `fromCents`) to eliminate IEEE-754 decimal drift.
- **UTC / DST-safe calendar arithmetic**: All date windowing, day counting, week alignment, and month-end clamping execute in UTC using `YYYY-MM-DD` strings (validated within `1900..2100` with cached `Intl.DateTimeFormat` formatters) so local timezone offsets and daylight saving transitions cannot shift boundaries.
- **Symmetric multi-category filtering**: Selecting one or more categories filters KPIs, trend series, category breakdowns, period comparisons, and insights consistently against the same category subset.
- **Graceful edge-case handling**: Empty datasets, invalid custom date ranges (`startDate > endDate`), filtered-empty slices, single-transaction histories, and zero prior baselines are modeled explicitly via discriminated flags and `ComparisonStatus` values.

### Analytics Computation Pipeline

```mermaid
flowchart LR
    Expenses["Expense[]"] --> Bounds["resolveActiveDateBounds()"]
    Filters["AnalyticsFilters"] --> Bounds
    Bounds -- "isInvalid" --> Invalid["AnalyticsDashboardData<br/>isInvalidDateRange: true"]
    Bounds -- "valid" --> CatFilter["filterByCategories()"]
    CatFilter --> DateFilter["filterByDateWindow()"]
    DateFilter --> Range["resolveEffectiveRange()"]
    DateFilter --> KPIs["computeKpis()"]
    Range --> KPIs
    Expenses --> Comp["computePeriodComparison()"]
    Range --> Comp
    DateFilter --> CatBreak["computeCategoryBreakdown()"]
    Comp --> CatBreak
    DateFilter --> Trend["computeTrendSeries()<br/>daily / weekly / monthly"]
    Range --> Trend
    KPIs --> Insights["generateSpendingInsights()<br/>up to 4 prioritized cards"]
    CatBreak --> Insights
    Comp --> Insights
    Trend --> Insights
    Insights --> Output["AnalyticsDashboardData"]
```

---

## Module Map

### Types & Pure Engine (`src/types/analytics.ts`, `src/lib/analytics/`)

| File | Responsibility | Key Exports |
| :--- | :--- | :--- |
| [`src/types/analytics.ts`](../../src/types/analytics.ts) | Complete analytics domain contracts | `DateRangePreset`, `TrendGranularity`, `ResolvedGranularity`, `AnalyticsFilters`, `DateRangeWindow`, `AnalyticsKpis`, `CategoryAnalyticsItem`, `TrendBucket`, `TrendSeries`, `ComparisonStatus`, `PeriodMetricsSnapshot`, `CategoryShift`, `PeriodComparison`, `InsightTone`, `InsightKind`, `SpendingInsight`, `AnalyticsDashboardData` |
| [`src/lib/analytics/dateUtils.ts`](../../src/lib/analytics/dateUtils.ts) | UTC ISO-date validation, arithmetic, presets, and prior-window resolution | `isValidISODate`, `parseISODateToUTC`, `formatUTCToISO`, `getLocalTodayISO`, `addDaysISO`, `diffDaysInclusive`, `getDayOfWeekUTC`, `getWeekStartMondayISO`, `getMonthStartISO`, `getMonthEndISO`, `getMonthKeyISO`, `formatShortDateUTC`, `formatMonthLabelUTC`, `formatDateRangeLabel`, `buildDateRangeWindow`, `resolvePresetDateRange`, `resolvePreviousComparisonWindow` |
| [`src/lib/analytics/calculations.ts`](../../src/lib/analytics/calculations.ts) | Cent math, median/percent helpers, filtering, KPIs, comparisons, category stats, trend bucketing | `toCents`, `fromCents`, `roundToCents`, `sumExpenseAmounts`, `calculatePercentChange`, `calculateMedian`, `filterByCategories`, `filterByDateWindow`, `resolveActiveDateBounds`, `resolveEffectiveRange`, `computeKpis`, `buildPeriodSnapshot`, `computePeriodComparison`, `computeCategoryBreakdown`, `resolveTrendGranularity`, `computeTrendSeries` |
| [`src/lib/analytics/insights.ts`](../../src/lib/analytics/insights.ts) | Deterministic rule-based spending observation & tip generator | `generateSpendingInsights` |
| [`src/lib/analytics/index.ts`](../../src/lib/analytics/index.ts) | Top-level orchestrator, default filter constant, barrel re-exports | `DEFAULT_ANALYTICS_FILTERS`, `computeAnalyticsDashboard` + re-exports from `dateUtils`, `calculations`, `insights` |

### UI Components (`src/components/analytics/`)

| Component | Responsibility |
| :--- | :--- |
| [`AnalyticsDashboard.tsx`](../../src/components/analytics/AnalyticsDashboard.tsx) | Holds local `AnalyticsFilters` state (defaulting to `DEFAULT_ANALYTICS_FILTERS`: `preset: "all"`, `categories: []`, `granularity: "auto"`) and a `referenceDate` state that automatically refreshes on window `focus` and `visibilitychange` (so long-lived tabs stay accurate across midnight), memoizes `computeAnalyticsDashboard(expenses, filters, referenceDate)`, and renders empty-dataset, invalid-range, filtered-empty, or full 4-row dashboard states. |
| [`AnalyticsFiltersBar.tsx`](../../src/components/analytics/AnalyticsFiltersBar.tsx) | Period preset segmented control (`All time`, `7D`, `30D`, `This month`, `Last month`, `90D`, `YTD`), custom start/end `<input type="date">` fields, multi-select category chips (`All Categories` + 6 categories), `Reset` button, and inline `role="alert"` invalid-range banner. |
| [`AnalyticsKpiGrid.tsx`](../../src/components/analytics/AnalyticsKpiGrid.tsx) | 4 KPI cards: **Total Expenses**, **Average Spending** (mean, daily average, and median), **Transactions** (count and active days of range), and **Top Category** (share badge, total, and count). Renders `DeltaPill` percentage badges on Total Expenses and Transactions only when `isBoundedPeriod && comparison.status === "comparable"`. |
| [`SpendingTrendChart.tsx`](../../src/components/analytics/SpendingTrendChart.tsx) | Interactive SVG chart with granularity switcher (`Auto`, `Daily`, `Weekly`, `Monthly`), horizontal average dashed line, hover/keyboard-focus bucket details (`tabIndex={0}` + `aria-label`), automatic **Bar mode** (`<= 20` buckets) vs. **Area + Line mode** (`> 20` buckets), peak highlighting, and single-bucket notice. |
| [`CategoryDistributionPanel.tsx`](../../src/components/analytics/CategoryDistributionPanel.tsx) | Interactive SVG donut chart with hover center callout and ranked clickable legend list; clicking any slice or legend row calls `onToggleCategory`. |
| [`PeriodComparisonCard.tsx`](../../src/components/analytics/PeriodComparisonCard.tsx) | Side-by-side Current vs. Previous period cards with proportional bars, 4-row metric delta table (`Total Spending`, `Daily Average`, `Avg. Transaction`, `Transactions`), top 3 **Biggest Category Shifts** (filtered to `abs(deltaAmount) >= 0.01`), and graceful unavailable-baseline state. |
| [`TopCategoriesCard.tsx`](../../src/components/analytics/TopCategoriesCard.tsx) | Ranked leaderboard (`1..N`) of categories with spending `> 0`, showing entry count, average transaction, max expense, total, share bar, optional bounded-period change pill, and click-to-toggle category filtering. |
| [`SpendingInsightsPanel.tsx`](../../src/components/analytics/SpendingInsightsPanel.tsx) | 2-column grid displaying up to 4 tone-coded (`positive`, `warning`, `alert`, `info`) insight cards with title, metric badge, explanation, and highlighted `Tip:` callout. |

---

## Core Calculation Details

### Date Presets & Effective Range (`dateUtils.ts`, `calculations.ts`)

`resolvePresetDateRange(preset, referenceDate)` computes inclusive `[startDate, endDate]` bounds relative to `referenceDate` (defaults to `getLocalTodayISO()`; malformed `referenceDate` values fall back safely to `getLocalTodayISO()`). Date validation (`isValidISODate`) enforces real calendar dates including leap years within the `1900..2100` year range.

| Preset | Window |
| :--- | :--- |
| `7d` | `referenceDate - 6 days` through `referenceDate` (7 calendar days) |
| `30d` | `referenceDate - 29 days` through `referenceDate` (30 calendar days) |
| `this-month` | `YYYY-MM-01` through `referenceDate` (month-to-date) |
| `last-month` | First through last calendar day of the previous month |
| `90d` | `referenceDate - 89 days` through `referenceDate` (90 calendar days) |
| `ytd` | `YYYY-01-01` through `referenceDate` (year-to-date) |
| `all` | Unbounded (`""`, `""`); `resolveEffectiveRange` spans earliest to latest matching expense |
| `custom` | User-specified `startDate` and/or `endDate`; if `startDate > endDate`, sets `isInvalidDateRange: true` |

### Period-over-Period Comparison (`computePeriodComparison`)

The comparison window adapts to the active preset so deltas always remain apples-to-apples:

| Active Filter | Previous Comparison Window | `basisLabel` |
| :--- | :--- | :--- |
| `this-month` | Same month-to-date span in the prior month, clamping the end day when the prior month is shorter (e.g., Mar 1–31 compares against Feb 1–28) | `"Month-to-date vs. same period last month"` |
| `last-month` | Full calendar month preceding `last-month` | `"vs. prior calendar month"` |
| `ytd` | Jan 1 through the same month/day (clamped for leap years) in the prior year | `"Year-to-date vs. same period last year"` |
| `7d`, `30d`, `90d`, or bounded `custom` | Immediately preceding window of identical `dayCount` (`startDate - dayCount` through `startDate - 1`) | `"vs. previous day"` (1 day) or `"vs. previous N days"` |
| `all` or open-ended `custom` | Rolling 30-day comparison: `[anchor - 29d, anchor]` vs. `[anchor - 59d, anchor - 30d]`, where `anchor` is `referenceDate` if recent activity exists, or the latest category-filtered expense date otherwise | `"Recent 30 days vs. prior 30 days"` |

**Comparison Statuses (`ComparisonStatus`)**:
- `"comparable"`: Both current and previous windows contain at least one matching expense.
- `"insufficient_previous_data"`: Current window has expenses, previous window has `0` (deltas are `null` to avoid division by zero).
- `"insufficient_current_data"`: Previous window has expenses, current window has `0` (total/count/daily-average percent deltas report `-100%`, average transaction delta is `null`).
- `"insufficient_history"`: Neither window contains matching expenses.

**Per-Category Delta Gating**: Inside `computeAnalyticsDashboard`, `isBoundedWindow` is `false` for `"all"` and open-ended `"custom"` ranges. Passing `isBoundedWindow` into `computeCategoryBreakdown` sets per-category `previousTotal` / `changeAmount` / `changePercent` to `null` in all-time mode, preventing a 30-day comparison delta from appearing next to an all-time category total.

### KPI Math (`computeKpis`)

- **`totalSpending`**: Integer-cent sum of `filteredExpenses`.
- **`averageTransaction`**: `roundToCents(totalSpending / transactionCount)` (or `0` when empty).
- **`medianTransaction`**: True statistical median via `calculateMedian` (middle value for odd counts, average of middle two for even counts, rounded to cents).
- **`dailyAverage`**: `roundToCents(totalSpending / totalDaysInRange)` where `totalDaysInRange = effectiveRange ? effectiveRange.dayCount : activeDays`.
- **`activeDays`**: Number of distinct calendar dates (`YYYY-MM-DD`) containing at least one filtered expense.
- **`largestExpense`**: Highest-amount expense, deterministically tie-broken by most recent `date` (`expense.date > largestExpense.date`).

### Adaptive Trend Bucketing (`computeTrendSeries`)

- **Auto Resolution (`resolveTrendGranularity`)**:
  - `effectiveRange.dayCount <= 31` -> `"daily"`
  - `32 <= effectiveRange.dayCount <= 120` -> `"weekly"`
  - `effectiveRange.dayCount > 120` (or `effectiveRange === null`) -> `"monthly"`
- **Bucket Construction & Caps (`isTruncated`)**:
  - **Daily**: Generates every calendar day in range (preserving zero-spend days), capped at `MAX_DAILY_BUCKETS = 366` trailing days if manually forced on multi-year spans.
  - **Weekly**: Aligns buckets to Monday (`getWeekStartMondayISO`), clips boundary bucket labels/dates to `[effectiveRange.startDate, effectiveRange.endDate]`, and caps at `MAX_WEEKLY_BUCKETS = 260` trailing weeks.
  - **Monthly**: Generates every calendar month from start month to end month (adding `'YY` year suffixes when the span crosses calendar years), capped at `MAX_MONTHLY_BUCKETS = 240` trailing months.
  - Whenever a span exceeds its granularity cap, `TrendSeries.isTruncated` is set to `true` (and `false` for normal ranges and empty datasets). Malformed expense dates are ignored defensively.
- **Visual Switching (`SpendingTrendChart.tsx`)**: Renders rounded vertical bars when `buckets.length <= 20` (with inline value labels when `buckets.length <= 10`) and smoothly switches to an indigo area + line chart when `buckets.length > 20`.

---

## Spending Insights Engine (`src/lib/analytics/insights.ts`)

`generateSpendingInsights` evaluates 6 deterministic rule families in priority order and returns at most **4** `SpendingInsight` cards (`insights.slice(0, 4)`):

| Priority | Rule / Kind | Trigger Condition | Tone |
| :--- | :--- | :--- | :--- |
| 1 | `period-change` or `insufficient-data` | If `comparison.status === "comparable"`: `>= +15%` (`alert`), `>= +5%` (`warning`), `<= -10%` (`positive`), otherwise steady (`info`). Names the largest category riser/saver when present. If `status === "insufficient_previous_data"`, emits an `"Early data"` card. | `alert` / `warning` / `positive` / `info` |
| 2 | `category-concentration` | With `>= 2` active categories and leader share `>= 45%` (`warning` if `>= 55%`, else `info`, with 15% savings estimate); otherwise with `>= 3` active categories and top-2 combined share `>= 70%` (`info`). | `warning` / `info` |
| 3 | `outlier-expense` | `transactionCount >= 3` and `largestExpense` represents `>= 25%` of total spend AND `>= 2.0×` `averageTransaction`. References `medianTransaction` in its tip. | `info` |
| 4 | `day-of-week` | `filteredExpenses.length >= 5` with `>= 2` weekend (Sat/Sun) and `>= 2` weekday (Mon–Fri) transactions, and one group's average is `>= 1.35×` the other. | `warning` (weekend) / `info` (weekday) |
| 5 | `spending-pace` | `trend.activeBucketCount >= 3` and `peakBucket.total >= 1.6× averagePerBucket`. | `info` |
| 6 | `insufficient-data` (`sparse-sample`) | `filteredExpenses.length < 3` (encourages adding more expenses or broadening filters). | `info` |

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Data Model, Validation, and Storage](./data-model-and-storage.md)
- [Modular Data Export System Reference](./export-system.md)
- [Developer Getting Started & Testing](./getting-started.md)
- [End-User Guide: Analytics Dashboard](../user/analytics-dashboard.md)
