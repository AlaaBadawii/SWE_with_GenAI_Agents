import { Expense } from "../../types/expense";
import {
  AnalyticsDashboardData,
  AnalyticsFilters,
} from "../../types/analytics";
import { getLocalTodayISO } from "./dateUtils";
import {
  computeCategoryBreakdown,
  computeKpis,
  computePeriodComparison,
  computeTrendSeries,
  filterByCategories,
  filterByDateWindow,
  resolveActiveDateBounds,
  resolveEffectiveRange,
} from "./calculations";
import { generateSpendingInsights } from "./insights";

export const DEFAULT_ANALYTICS_FILTERS: AnalyticsFilters = {
  preset: "all",
  startDate: "",
  endDate: "",
  categories: [],
  granularity: "auto",
};

export function computeAnalyticsDashboard(
  expenses: Expense[],
  filters: AnalyticsFilters,
  referenceDate: string = getLocalTodayISO()
): AnalyticsDashboardData {
  const hasAnyExpenses = expenses.length > 0;
  const bounds = resolveActiveDateBounds(filters, referenceDate);

  if (bounds.isInvalid) {
    const emptyComparison = computePeriodComparison(
      [],
      filters,
      null,
      referenceDate
    );
    return {
      hasAnyExpenses,
      hasFilteredExpenses: false,
      isInvalidDateRange: true,
      effectiveRange: null,
      filteredExpenses: [],
      kpis: computeKpis([], null),
      categoryBreakdown: computeCategoryBreakdown([], emptyComparison, false),
      topCategories: [],
      trend: computeTrendSeries([], null, filters.granularity),
      comparison: emptyComparison,
      insights: [],
    };
  }

  const categoryFiltered = filterByCategories(expenses, filters.categories);
  const filteredExpenses = filterByDateWindow(
    categoryFiltered,
    bounds.startDate,
    bounds.endDate
  );

  const effectiveRange = resolveEffectiveRange(
    bounds,
    filteredExpenses,
    referenceDate
  );

  const kpis = computeKpis(filteredExpenses, effectiveRange);
  const comparison = computePeriodComparison(
    expenses,
    filters,
    effectiveRange,
    referenceDate
  );

  // Category deltas match the exact filtered window when using bounded periods
  // (when preset is "all", comparison uses recent 30d vs prior 30d, so category totals
  // across all time shouldn't show a 30d-only delta against an all-time total).
  const isBoundedWindow =
    filters.preset !== "all" &&
    (filters.preset !== "custom" ||
      Boolean(bounds.startDate && bounds.endDate));

  const categoryBreakdown = computeCategoryBreakdown(
    filteredExpenses,
    comparison,
    isBoundedWindow
  );
  const topCategories = categoryBreakdown.filter((item) => item.total > 0);
  const trend = computeTrendSeries(
    filteredExpenses,
    effectiveRange,
    filters.granularity
  );
  const insights = generateSpendingInsights({
    filteredExpenses,
    kpis,
    topCategories,
    comparison,
    trend,
  });

  return {
    hasAnyExpenses,
    hasFilteredExpenses: filteredExpenses.length > 0,
    isInvalidDateRange: false,
    effectiveRange,
    filteredExpenses,
    kpis,
    categoryBreakdown,
    topCategories,
    trend,
    comparison,
    insights,
  };
}

export * from "./dateUtils";
export * from "./calculations";
export * from "./insights";
