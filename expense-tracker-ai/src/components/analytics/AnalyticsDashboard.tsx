"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  computeAnalyticsDashboard,
  DEFAULT_ANALYTICS_FILTERS,
} from "@/lib/analytics";
import { getTodayISO } from "@/lib/format";
import { Expense, ExpenseCategory } from "@/types/expense";
import { AnalyticsFilters, TrendGranularity } from "@/types/analytics";
import { AnalyticsFiltersBar } from "./AnalyticsFiltersBar";
import { AnalyticsKpiGrid } from "./AnalyticsKpiGrid";
import { CategoryDistributionPanel } from "./CategoryDistributionPanel";
import { PeriodComparisonCard } from "./PeriodComparisonCard";
import { SpendingInsightsPanel } from "./SpendingInsightsPanel";
import { SpendingTrendChart } from "./SpendingTrendChart";
import { TopCategoriesCard } from "./TopCategoriesCard";

interface AnalyticsDashboardProps {
  expenses: Expense[];
  onAddExpense: () => void;
  onLoadSample: () => void;
}

export function AnalyticsDashboard({
  expenses,
  onAddExpense,
  onLoadSample,
}: AnalyticsDashboardProps) {
  const [filters, setFilters] = useState<AnalyticsFilters>(
    DEFAULT_ANALYTICS_FILTERS
  );
  const [referenceDate, setReferenceDate] = useState<string>(() =>
    getTodayISO()
  );

  useEffect(() => {
    const syncReferenceDate = () => {
      if (document.visibilityState === "hidden") return;
      const today = getTodayISO();
      setReferenceDate((prev) => (prev === today ? prev : today));
    };

    window.addEventListener("focus", syncReferenceDate);
    document.addEventListener("visibilitychange", syncReferenceDate);
    return () => {
      window.removeEventListener("focus", syncReferenceDate);
      document.removeEventListener("visibilitychange", syncReferenceDate);
    };
  }, []);

  const dashboard = useMemo(
    () => computeAnalyticsDashboard(expenses, filters, referenceDate),
    [expenses, filters, referenceDate]
  );

  const hasActiveFilters =
    filters.preset !== DEFAULT_ANALYTICS_FILTERS.preset ||
    filters.startDate !== "" ||
    filters.endDate !== "" ||
    filters.categories.length > 0 ||
    filters.granularity !== "auto";

  const isBoundedPeriod =
    filters.preset !== "all" &&
    (filters.preset !== "custom" ||
      Boolean(filters.startDate && filters.endDate));

  const handleResetFilters = () => {
    setFilters(DEFAULT_ANALYTICS_FILTERS);
  };

  const handleToggleCategory = (category: ExpenseCategory) => {
    setFilters((prev) => {
      const exists = prev.categories.includes(category);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== category)
          : [...prev.categories, category],
      };
    });
  };

  const handleGranularityChange = (granularity: TrendGranularity) => {
    setFilters((prev) => ({ ...prev, granularity }));
  };

  // Empty dataset state (zero expenses recorded in app)
  if (!dashboard.hasAnyExpenses) {
    return (
      <section
        aria-label="Analytics Empty State"
        className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-card"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <BarChart2 className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">
          Your analytics dashboard is ready
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          Add your first expense or load sample data to explore spending trends,
          category distributions, period comparisons, and personalized insights.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add First Expense
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-soft transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Sparkles className="h-4 w-4 text-indigo-500" />
            Load Sample Data
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header strip */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Spending Analytics
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Explore spending trends, category leaders, period-over-period
            changes, and data-driven insights.
          </p>
        </div>
        {dashboard.effectiveRange && dashboard.hasFilteredExpenses && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-soft">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            <span>{dashboard.effectiveRange.label}</span>
            <span className="text-slate-300">|</span>
            <span className="font-semibold text-slate-800 tabular-nums">
              {dashboard.kpis.transactionCount}{" "}
              {dashboard.kpis.transactionCount === 1
                ? "transaction"
                : "transactions"}
            </span>
          </div>
        )}
      </div>

      {/* Interactive Date-Range & Category Filters */}
      <AnalyticsFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        isInvalidDateRange={dashboard.isInvalidDateRange}
      />

      {/* Invalid Date Range or No Matching Expenses State */}
      {dashboard.isInvalidDateRange ? (
        <section className="rounded-2xl border border-rose-200/80 bg-white px-6 py-12 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            Invalid custom date range
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Your start date is set after your end date. Choose a valid date
            range or reset filters to resume analysis.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Analytics Filters
          </button>
        </section>
      ) : !dashboard.hasFilteredExpenses ? (
        <section className="rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            No expenses match these analytics filters
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            You have {expenses.length} recorded{" "}
            {expenses.length === 1 ? "expense" : "expenses"} overall, but none
            fall within the selected period and category selection.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Analytics Filters
            </button>
            <button
              type="button"
              onClick={onAddExpense}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Expense
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Row 1: Key Financial Metrics */}
          <AnalyticsKpiGrid
            kpis={dashboard.kpis}
            topCategory={dashboard.topCategories[0] ?? null}
            effectiveRange={dashboard.effectiveRange}
            comparison={dashboard.comparison}
            isBoundedPeriod={isBoundedPeriod}
          />

          {/* Row 2: Spending Over Time + Category Distribution */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SpendingTrendChart
                trend={dashboard.trend}
                requestedGranularity={filters.granularity}
                onGranularityChange={handleGranularityChange}
              />
            </div>
            <div className="lg:col-span-5">
              <CategoryDistributionPanel
                topCategories={dashboard.topCategories}
                totalSpending={dashboard.kpis.totalSpending}
                selectedCategories={filters.categories}
                onToggleCategory={handleToggleCategory}
              />
            </div>
          </div>

          {/* Row 3: Period Comparison + Highest Spending Categories */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <PeriodComparisonCard comparison={dashboard.comparison} />
            </div>
            <div className="lg:col-span-6">
              <TopCategoriesCard
                topCategories={dashboard.topCategories}
                selectedCategories={filters.categories}
                onToggleCategory={handleToggleCategory}
              />
            </div>
          </div>

          {/* Row 4: Actionable Spending Insights */}
          <SpendingInsightsPanel insights={dashboard.insights} />
        </>
      )}
    </div>
  );
}
