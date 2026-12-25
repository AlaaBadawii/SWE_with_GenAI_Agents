"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Hash,
  Layers,
  TrendingUp,
} from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import {
  AnalyticsKpis,
  CategoryAnalyticsItem,
  DateRangeWindow,
  PeriodComparison,
} from "@/types/analytics";
import { CategoryIcon } from "@/components/CategoryIcon";

interface AnalyticsKpiGridProps {
  kpis: AnalyticsKpis;
  topCategory: CategoryAnalyticsItem | null;
  effectiveRange: DateRangeWindow | null;
  comparison: PeriodComparison;
  isBoundedPeriod: boolean;
}

function DeltaPill({
  percent,
  invertColor = false,
}: {
  percent: number | null;
  invertColor?: boolean;
}) {
  if (percent === null || !Number.isFinite(percent)) return null;
  const isPositiveDelta = percent > 0;
  const isFavorable = invertColor ? isPositiveDelta : !isPositiveDelta;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
        Math.abs(percent) < 0.05
          ? "bg-slate-100 text-slate-600"
          : isFavorable
          ? "bg-emerald-50 text-emerald-700"
          : "bg-rose-50 text-rose-700"
      }`}
    >
      {isPositiveDelta ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : (
        <ArrowDownRight className="h-3 w-3" />
      )}
      {Math.abs(percent).toFixed(1)}%
    </span>
  );
}

export function AnalyticsKpiGrid({
  kpis,
  topCategory,
  effectiveRange,
  comparison,
  isBoundedPeriod,
}: AnalyticsKpiGridProps) {
  const showDirectDelta = isBoundedPeriod && comparison.status === "comparable";

  return (
    <section
      aria-label="Key Financial Metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Total Expenses */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Expenses
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <DollarSign className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
          {formatCurrency(kpis.totalSpending)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {showDirectDelta && (
            <DeltaPill percent={comparison.totalDeltaPercent} />
          )}
          <span className="truncate">
            {effectiveRange ? effectiveRange.label : "No active range"}
          </span>
        </div>
      </div>

      {/* Average Spending */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Average Spending
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
          {formatCurrency(kpis.averageTransaction)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span>
            <span className="font-semibold text-slate-700 tabular-nums">
              {formatCurrency(kpis.dailyAverage)}
            </span>
            /day
          </span>
          <span aria-hidden="true" className="text-slate-300">
            •
          </span>
          <span>
            Median{" "}
            <span className="font-semibold text-slate-700 tabular-nums">
              {formatCurrency(kpis.medianTransaction)}
            </span>
          </span>
        </div>
      </div>

      {/* Transaction Count */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Transactions
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Hash className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
          {kpis.transactionCount}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {showDirectDelta && (
            <DeltaPill percent={comparison.countDeltaPercent} />
          )}
          <span>
            {kpis.activeDays} active{" "}
            {kpis.activeDays === 1 ? "day" : "days"}
            {kpis.totalDaysInRange > 0 ? ` of ${kpis.totalDaysInRange}` : ""}
          </span>
        </div>
      </div>

      {/* Highest Spending Category */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Top Category
          </span>
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              topCategory
                ? `${CATEGORY_STYLES[topCategory.category].bgClass} ${
                    CATEGORY_STYLES[topCategory.category].textClass
                  }`
                : "bg-amber-50 text-amber-600"
            }`}
          >
            {topCategory ? (
              <CategoryIcon
                category={topCategory.category}
                className="h-4 w-4"
              />
            ) : (
              <Layers className="h-4 w-4" />
            )}
          </div>
        </div>

        {topCategory ? (
          <>
            <p className="mt-3 truncate text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {topCategory.category}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 font-semibold tabular-nums ${
                  CATEGORY_STYLES[topCategory.category].bgClass
                } ${CATEGORY_STYLES[topCategory.category].textClass}`}
              >
                {topCategory.percentage.toFixed(1)}%
              </span>
              <span className="tabular-nums">
                {formatCurrency(topCategory.total)} ({topCategory.count})
              </span>
            </div>
          </>
        ) : (
          <>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-400 sm:text-3xl">
              —
            </p>
            <p className="mt-2 text-xs text-slate-500">No spending in range</p>
          </>
        )}
      </div>
    </section>
  );
}
