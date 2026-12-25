import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Expense, ExpenseCategory } from "../../../types/expense";
import { AnalyticsFilters } from "../../../types/analytics";
import {
  addDaysISO,
  buildDateRangeWindow,
  calculateMedian,
  calculatePercentChange,
  computeAnalyticsDashboard,
  computeKpis,
  computePeriodComparison,
  computeTrendSeries,
  DEFAULT_ANALYTICS_FILTERS,
  diffDaysInclusive,
  filterByDateWindow,
  isValidISODate,
  resolveActiveDateBounds,
  resolveEffectiveRange,
  resolvePresetDateRange,
  resolvePreviousComparisonWindow,
  sumExpenseAmounts,
} from "../index";

function makeExpense(
  overrides: Partial<Expense> & {
    id: string;
    date: string;
    amount: number;
    category: ExpenseCategory;
  }
): Expense {
  return {
    description: `${overrides.category} expense ${overrides.id}`,
    createdAt: `${overrides.date}T12:00:00.000Z`,
    updatedAt: `${overrides.date}T12:00:00.000Z`,
    ...overrides,
  };
}

describe("Financial math utilities", () => {
  it("sums decimal currency amounts without floating-point drift", () => {
    const expenses = [
      makeExpense({ id: "1", date: "2026-12-01", amount: 0.1, category: "Food" }),
      makeExpense({ id: "2", date: "2026-12-02", amount: 0.2, category: "Food" }),
      makeExpense({ id: "3", date: "2026-12-03", amount: 18.55, category: "Bills" }),
      makeExpense({ id: "4", date: "2026-12-04", amount: 129.99, category: "Bills" }),
    ];
    assert.equal(sumExpenseAmounts(expenses), 148.84);
  });

  it("computes median accurately for empty, odd, and even datasets", () => {
    assert.equal(calculateMedian([]), 0);
    assert.equal(calculateMedian([42.5]), 42.5);
    assert.equal(calculateMedian([100, 10, 25]), 25);
    assert.equal(calculateMedian([10, 20, 30, 40]), 25);
  });

  it("handles percent change safely including zero baselines", () => {
    assert.equal(calculatePercentChange(150, 100), 50);
    assert.equal(calculatePercentChange(75, 100), -25);
    assert.equal(calculatePercentChange(0, 100), -100);
    assert.equal(calculatePercentChange(100, 0), null);
    assert.equal(calculatePercentChange(0, 0), null);
  });
});

describe("Date utilities and period window resolution", () => {
  it("validates ISO calendar dates including leap years", () => {
    assert.equal(isValidISODate("2024-02-29"), true);
    assert.equal(isValidISODate("2026-02-29"), false);
    assert.equal(isValidISODate("2026-13-01"), false);
    assert.equal(isValidISODate("2026-12-25"), true);
    assert.equal(isValidISODate("12/25/2026"), false);
  });

  it("performs DST-safe day addition and inclusive day counts", () => {
    assert.equal(addDaysISO("2026-03-01", 30), "2026-03-31");
    assert.equal(diffDaysInclusive("2026-03-01", "2026-03-31"), 31);
    assert.equal(diffDaysInclusive("2026-12-25", "2026-12-25"), 1);
    assert.equal(diffDaysInclusive("2026-12-25", "2026-12-20"), 0);
  });

  it("resolves all built-in date presets accurately", () => {
    const ref = "2026-12-25";
    assert.deepEqual(resolvePresetDateRange("7d", ref), {
      startDate: "2026-12-19",
      endDate: "2026-12-25",
    });
    assert.deepEqual(resolvePresetDateRange("30d", ref), {
      startDate: "2026-11-26",
      endDate: "2026-12-25",
    });
    assert.deepEqual(resolvePresetDateRange("this-month", ref), {
      startDate: "2026-12-01",
      endDate: "2026-12-25",
    });
    assert.deepEqual(resolvePresetDateRange("last-month", ref), {
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    });
    assert.deepEqual(resolvePresetDateRange("ytd", ref), {
      startDate: "2026-01-01",
      endDate: "2026-12-25",
    });
  });

  it("clamps month-to-date comparison on shorter prior months (Mar 31 -> Feb 28)", () => {
    const marchWindow = buildDateRangeWindow("2026-03-01", "2026-03-31");
    const prev = resolvePreviousComparisonWindow("this-month", marchWindow);
    assert.equal(prev.window.startDate, "2026-02-01");
    assert.equal(prev.window.endDate, "2026-02-28");
  });

  it("resolves exact prior rolling window for 30d and custom ranges", () => {
    const current = buildDateRangeWindow("2026-11-26", "2026-12-25");
    const prev = resolvePreviousComparisonWindow("30d", current);
    assert.equal(prev.window.startDate, "2026-10-27");
    assert.equal(prev.window.endDate, "2026-11-25");
    assert.equal(prev.window.dayCount, 30);
  });
});

describe("KPIs, category breakdown, and interactive filters", () => {
  const referenceDate = "2026-12-25";
  const sampleExpenses: Expense[] = [
    makeExpense({ id: "1", date: "2026-12-24", amount: 50, category: "Food" }),
    makeExpense({ id: "2", date: "2026-12-20", amount: 150, category: "Bills" }),
    makeExpense({ id: "3", date: "2026-12-10", amount: 100, category: "Food" }),
    makeExpense({ id: "4", date: "2026-11-15", amount: 80, category: "Food" }),
    makeExpense({ id: "5", date: "2026-11-10", amount: 120, category: "Bills" }),
    makeExpense({ id: "6", date: "2026-10-05", amount: 60, category: "Shopping" }),
  ];

  it("computes accurate KPIs and category shares for a bounded 30d window", () => {
    const filters: AnalyticsFilters = {
      ...DEFAULT_ANALYTICS_FILTERS,
      preset: "30d",
    };
    const result = computeAnalyticsDashboard(
      sampleExpenses,
      filters,
      referenceDate
    );

    assert.equal(result.hasAnyExpenses, true);
    assert.equal(result.hasFilteredExpenses, true);
    assert.equal(result.kpis.totalSpending, 300);
    assert.equal(result.kpis.transactionCount, 3);
    assert.equal(result.kpis.averageTransaction, 100);
    assert.equal(result.kpis.medianTransaction, 100);
    assert.equal(result.kpis.dailyAverage, 10);
    assert.equal(result.kpis.activeDays, 3);
    assert.equal(result.kpis.totalDaysInRange, 30);
    assert.equal(result.kpis.largestExpense?.id, "2");

    // Category distribution (Food = 150, Bills = 150 -> 50% each; Food has 2 txns vs Bills 1 txn)
    assert.equal(result.topCategories.length, 2);
    assert.equal(result.topCategories[0].category, "Food");
    assert.equal(result.topCategories[0].percentage, 50);
    assert.equal(result.topCategories[1].category, "Bills");
    assert.equal(result.topCategories[1].percentage, 50);
    assert.equal(result.categoryBreakdown.length, 6);

    // Period comparison: current 30d (Nov 26–Dec 25: $300) vs prior 30d (Oct 27–Nov 25: $200)
    assert.equal(result.comparison.status, "comparable");
    assert.equal(result.comparison.current?.totalSpending, 300);
    assert.equal(result.comparison.previous?.totalSpending, 200);
    assert.equal(result.comparison.totalDeltaAmount, 100);
    assert.equal(result.comparison.totalDeltaPercent, 50);

    // Category deltas align with bounded period comparison
    assert.equal(result.topCategories[0].previousTotal, 80);
    assert.equal(result.topCategories[0].changeAmount, 70);
    assert.ok(
      result.topCategories[0].changePercent !== null &&
        Math.abs(result.topCategories[0].changePercent - 87.5) < 0.01
    );
  });

  it("applies multi-category filters symmetrically to KPIs and period comparisons", () => {
    const filters: AnalyticsFilters = {
      ...DEFAULT_ANALYTICS_FILTERS,
      preset: "30d",
      categories: ["Food"],
    };
    const result = computeAnalyticsDashboard(
      sampleExpenses,
      filters,
      referenceDate
    );

    assert.equal(result.kpis.totalSpending, 150);
    assert.equal(result.kpis.transactionCount, 2);
    assert.equal(result.topCategories.length, 1);
    assert.equal(result.topCategories[0].category, "Food");
    assert.equal(result.topCategories[0].percentage, 100);

    // Prior 30d Food only = $80
    assert.equal(result.comparison.status, "comparable");
    assert.equal(result.comparison.previous?.totalSpending, 80);
    assert.equal(result.comparison.totalDeltaAmount, 70);
  });

  it("omits per-category deltas in 'all' preset to prevent all-time vs 30d mismatch", () => {
    const result = computeAnalyticsDashboard(
      sampleExpenses,
      DEFAULT_ANALYTICS_FILTERS,
      referenceDate
    );

    assert.equal(result.kpis.totalSpending, 560);
    assert.equal(result.topCategories[0].previousTotal, null);
    assert.equal(result.topCategories[0].changePercent, null);
    // Period comparison still compares recent 30d vs prior 30d
    assert.equal(result.comparison.status, "comparable");
    assert.equal(result.comparison.basisLabel, "Recent 30 days vs. prior 30 days");
  });

  it("detects inverted custom date ranges without throwing", () => {
    const filters: AnalyticsFilters = {
      preset: "custom",
      startDate: "2026-12-25",
      endDate: "2026-12-01",
      categories: [],
      granularity: "auto",
    };
    const result = computeAnalyticsDashboard(
      sampleExpenses,
      filters,
      referenceDate
    );

    assert.equal(result.isInvalidDateRange, true);
    assert.equal(result.hasFilteredExpenses, false);
    assert.equal(result.kpis.totalSpending, 0);
  });
});

describe("Trend series bucketing", () => {
  const expenses: Expense[] = [
    makeExpense({ id: "1", date: "2026-12-01", amount: 40, category: "Food" }),
    makeExpense({ id: "2", date: "2026-12-01", amount: 10, category: "Food" }),
    makeExpense({ id: "3", date: "2026-12-05", amount: 120, category: "Bills" }),
  ];

  it("selects daily granularity for <=31 days and preserves zero-spend days", () => {
    const window = buildDateRangeWindow("2026-12-01", "2026-12-07");
    const series = computeTrendSeries(expenses, window, "auto");

    assert.equal(series.granularity, "daily");
    assert.equal(series.buckets.length, 7);
    assert.equal(series.buckets[0].total, 50);
    assert.equal(series.buckets[0].count, 2);
    assert.equal(series.buckets[1].total, 0);
    assert.equal(series.buckets[4].total, 120);
    assert.equal(series.peakBucket?.key, "2026-12-05");
    assert.equal(series.activeBucketCount, 2);

    const bucketSum = series.buckets.reduce((s, b) => s + b.total, 0);
    assert.equal(bucketSum, 170);
  });

  it("selects weekly granularity for 32-120 day spans and monthly for >120 days", () => {
    const range90 = buildDateRangeWindow("2026-09-27", "2026-12-25");
    const weeklySeries = computeTrendSeries(expenses, range90, "auto");
    assert.equal(weeklySeries.granularity, "weekly");
    assert.ok(weeklySeries.buckets.length >= 13);

    const rangeYear = buildDateRangeWindow("2026-01-01", "2026-12-25");
    const monthlySeries = computeTrendSeries(expenses, rangeYear, "auto");
    assert.equal(monthlySeries.granularity, "monthly");
    assert.equal(monthlySeries.buckets.length, 12);
    assert.equal(monthlySeries.buckets[11].total, 170);
  });
});

describe("Insights and graceful edge-case handling", () => {
  const referenceDate = "2026-12-25";

  it("handles completely empty datasets gracefully", () => {
    const result = computeAnalyticsDashboard(
      [],
      DEFAULT_ANALYTICS_FILTERS,
      referenceDate
    );

    assert.equal(result.hasAnyExpenses, false);
    assert.equal(result.hasFilteredExpenses, false);
    assert.equal(result.kpis.totalSpending, 0);
    assert.equal(result.kpis.averageTransaction, 0);
    assert.equal(result.kpis.dailyAverage, 0);
    assert.equal(result.topCategories.length, 0);
    assert.equal(result.trend.buckets.length, 0);
    assert.equal(result.comparison.status, "insufficient_history");
    assert.equal(result.insights.length, 0);
  });

  it("handles single-transaction dataset and insufficient historical comparison gracefully", () => {
    const single = [
      makeExpense({ id: "only", date: "2026-12-24", amount: 75, category: "Food" }),
    ];
    const result = computeAnalyticsDashboard(
      single,
      { ...DEFAULT_ANALYTICS_FILTERS, preset: "30d" },
      referenceDate
    );

    assert.equal(result.hasFilteredExpenses, true);
    assert.equal(result.kpis.totalSpending, 75);
    assert.equal(result.kpis.transactionCount, 1);
    assert.equal(result.topCategories[0].percentage, 100);
    assert.equal(result.comparison.status, "insufficient_previous_data");
    assert.equal(result.comparison.totalDeltaPercent, null);
    assert.ok(result.comparison.unavailableReason);
    assert.ok(result.insights.some((i) => i.kind === "insufficient-data"));
  });

  it("generates alert insight for spending spike and concentration insight", () => {
    const expenses: Expense[] = [
      // Current 30d: $400 (Bills $300 = 75%, Food $100 = 25%)
      makeExpense({ id: "c1", date: "2026-12-20", amount: 300, category: "Bills" }),
      makeExpense({ id: "c2", date: "2026-12-15", amount: 50, category: "Food" }),
      makeExpense({ id: "c3", date: "2026-12-10", amount: 50, category: "Food" }),
      // Previous 30d: $200
      makeExpense({ id: "p1", date: "2026-11-20", amount: 100, category: "Bills" }),
      makeExpense({ id: "p2", date: "2026-11-10", amount: 100, category: "Food" }),
    ];

    const result = computeAnalyticsDashboard(
      expenses,
      { ...DEFAULT_ANALYTICS_FILTERS, preset: "30d" },
      referenceDate
    );

    const periodInsight = result.insights.find((i) => i.kind === "period-change");
    assert.ok(periodInsight);
    assert.equal(periodInsight.tone, "alert");
    assert.match(periodInsight.title, /100\.0%/);

    const concentrationInsight = result.insights.find(
      (i) => i.kind === "category-concentration"
    );
    assert.ok(concentrationInsight);
    assert.match(concentrationInsight.title, /Bills/);
    assert.match(concentrationInsight.title, /75%/);
  });

  it("generates positive insight when spending drops >= 10%", () => {
    const expenses: Expense[] = [
      makeExpense({ id: "c1", date: "2026-12-20", amount: 60, category: "Food" }),
      makeExpense({ id: "c2", date: "2026-12-18", amount: 40, category: "Shopping" }),
      makeExpense({ id: "p1", date: "2026-11-20", amount: 200, category: "Shopping" }),
    ];

    const result = computeAnalyticsDashboard(
      expenses,
      { ...DEFAULT_ANALYTICS_FILTERS, preset: "30d" },
      referenceDate
    );

    const periodInsight = result.insights.find((i) => i.kind === "period-change");
    assert.ok(periodInsight);
    assert.equal(periodInsight.tone, "positive");
    assert.match(periodInsight.title, /50\.0%/);
  });

  it("handles filtered-empty state cleanly when expenses exist outside selected filters", () => {
    const expenses = [
      makeExpense({ id: "1", date: "2026-12-24", amount: 50, category: "Food" }),
    ];
    const result = computeAnalyticsDashboard(
      expenses,
      { ...DEFAULT_ANALYTICS_FILTERS, categories: ["Entertainment"] },
      referenceDate
    );

    assert.equal(result.hasAnyExpenses, true);
    assert.equal(result.hasFilteredExpenses, false);
    assert.equal(result.kpis.totalSpending, 0);
    assert.equal(result.insights.length, 0);
  });

  it("computes largest expense tie-break deterministically by most recent date", () => {
    const expenses = [
      makeExpense({ id: "older", date: "2026-12-01", amount: 100, category: "Food" }),
      makeExpense({ id: "newer", date: "2026-12-15", amount: 100, category: "Bills" }),
    ];
    const kpis = computeKpis(
      expenses,
      buildDateRangeWindow("2026-12-01", "2026-12-15")
    );
    assert.equal(kpis.largestExpense?.id, "newer");
  });
});

describe("Date validation bounds, trend bucket caps, and defensive fallbacks", () => {
  it("enforces calendar year bounds (1900-2100) alongside leap-year validation", () => {
    assert.equal(isValidISODate("1850-01-01"), false);
    assert.equal(isValidISODate("1899-12-31"), false);
    assert.equal(isValidISODate("2101-01-01"), false);
    assert.equal(isValidISODate("2150-01-01"), false);
    assert.equal(isValidISODate("1900-01-01"), true);
    assert.equal(isValidISODate("2100-12-31"), true);
    assert.equal(isValidISODate("2000-02-29"), true);
    assert.equal(isValidISODate("2026-12-25"), true);
  });

  it("sets isTruncated to false for normal ranges and empty datasets", () => {
    const emptySeries = computeTrendSeries([], null, "auto");
    assert.equal(emptySeries.isTruncated, false);
    assert.equal(emptySeries.buckets.length, 0);

    const expenses = [
      makeExpense({ id: "1", date: "2026-12-01", amount: 40, category: "Food" }),
      makeExpense({ id: "2", date: "2026-12-05", amount: 60, category: "Bills" }),
    ];
    const dailySeries = computeTrendSeries(
      expenses,
      buildDateRangeWindow("2026-12-01", "2026-12-07"),
      "daily"
    );
    assert.equal(dailySeries.isTruncated, false);
    assert.equal(dailySeries.buckets.length, 7);

    const weeklySeries = computeTrendSeries(
      expenses,
      buildDateRangeWindow("2026-09-27", "2026-12-25"),
      "weekly"
    );
    assert.equal(weeklySeries.isTruncated, false);

    const monthlySeries = computeTrendSeries(
      expenses,
      buildDateRangeWindow("2026-01-01", "2026-12-25"),
      "monthly"
    );
    assert.equal(monthlySeries.isTruncated, false);
    assert.equal(monthlySeries.buckets.length, 12);
  });

  it("caps daily, weekly, and monthly trend series and flags isTruncated", () => {
    const dailyExpenses = [
      makeExpense({ id: "d1", date: "2026-12-31", amount: 50, category: "Food" }),
    ];
    const dailySeries = computeTrendSeries(
      dailyExpenses,
      buildDateRangeWindow("2025-01-01", "2026-12-31"),
      "daily"
    );
    assert.equal(dailySeries.isTruncated, true);
    assert.equal(dailySeries.buckets.length, 366);
    assert.equal(dailySeries.buckets[dailySeries.buckets.length - 1].key, "2026-12-31");

    const weeklyExpenses = [
      makeExpense({ id: "w1", date: "2010-12-31", amount: 80, category: "Bills" }),
    ];
    const weeklySeries = computeTrendSeries(
      weeklyExpenses,
      buildDateRangeWindow("2000-01-01", "2010-12-31"),
      "weekly"
    );
    assert.equal(weeklySeries.isTruncated, true);
    assert.equal(weeklySeries.buckets.length, 260);
    assert.equal(weeklySeries.buckets[weeklySeries.buckets.length - 1].endDate, "2010-12-31");

    const monthlyExpenses = [
      makeExpense({ id: "m1", date: "2100-12-15", amount: 120, category: "Shopping" }),
    ];
    const monthlySeries = computeTrendSeries(
      monthlyExpenses,
      buildDateRangeWindow("2000-01-01", "2100-12-31"),
      "monthly"
    );
    assert.equal(monthlySeries.isTruncated, true);
    assert.equal(monthlySeries.buckets.length, 240);
    assert.equal(monthlySeries.buckets[0].key, "2081-01");
    assert.equal(monthlySeries.buckets[monthlySeries.buckets.length - 1].key, "2100-12");
    assert.equal(monthlySeries.buckets[monthlySeries.buckets.length - 1].total, 120);
  });

  it("falls back safely on malformed referenceDate and ignores malformed expense dates", () => {
    const mixedExpenses: Expense[] = [
      makeExpense({ id: "valid", date: "2026-12-20", amount: 75, category: "Food" }),
      makeExpense({ id: "bad-fmt", date: "not-a-date", amount: 99, category: "Bills" }),
      makeExpense({ id: "out-of-range", date: "1850-01-01", amount: 45, category: "Shopping" }),
      makeExpense({ id: "bad-leap", date: "2026-02-29", amount: 30, category: "Food" }),
    ];

    // Malformed referenceDate in resolveActiveDateBounds, computePeriodComparison, and dashboard
    const bounds = resolveActiveDateBounds(
      { ...DEFAULT_ANALYTICS_FILTERS, preset: "30d" },
      "not-a-date"
    );
    assert.equal(bounds.isInvalid, false);
    assert.equal(isValidISODate(bounds.startDate), true);
    assert.equal(isValidISODate(bounds.endDate), true);

    const filtered = filterByDateWindow(mixedExpenses, "", "");
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, "valid");

    const effectiveRange = resolveEffectiveRange(
      { startDate: "", endDate: "" },
      mixedExpenses,
      "2026-02-30"
    );
    assert.ok(effectiveRange);
    assert.equal(effectiveRange.startDate, "2026-12-20");
    assert.equal(effectiveRange.endDate, "2026-12-20");

    const comparison = computePeriodComparison(
      mixedExpenses,
      DEFAULT_ANALYTICS_FILTERS,
      effectiveRange,
      "invalid-ref"
    );
    assert.equal(comparison.status, "insufficient_previous_data");

    const weeklyTrend = computeTrendSeries(
      mixedExpenses,
      buildDateRangeWindow("2026-12-01", "2026-12-25"),
      "weekly"
    );
    assert.equal(weeklyTrend.isTruncated, false);
    assert.equal(
      weeklyTrend.buckets.reduce((sum, b) => sum + b.total, 0),
      75
    );

    const dashboard = computeAnalyticsDashboard(
      mixedExpenses,
      DEFAULT_ANALYTICS_FILTERS,
      "not-a-date"
    );
    assert.equal(dashboard.filteredExpenses.length, 1);
    assert.equal(dashboard.kpis.totalSpending, 75);
  });
});
