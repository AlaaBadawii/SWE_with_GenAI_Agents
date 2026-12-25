"use client";

import { useMemo, useState } from "react";
import { BarChart3, PieChart } from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { CategorySummary, ExpenseCategory, MonthlyPoint } from "@/types/expense";
import { CategoryIcon } from "./CategoryIcon";

interface SpendingChartsProps {
  monthlyTrend: MonthlyPoint[];
  categoryBreakdown: CategorySummary[];
  totalSpending: number;
  selectedCategory: ExpenseCategory | "All";
  onSelectCategory: (category: ExpenseCategory | "All") => void;
}

export function SpendingCharts({
  monthlyTrend,
  categoryBreakdown,
  totalSpending,
  selectedCategory,
  onSelectCategory,
}: SpendingChartsProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<ExpenseCategory | null>(
    null
  );

  const maxMonthly = useMemo(
    () => Math.max(...monthlyTrend.map((m) => m.total), 1),
    [monthlyTrend]
  );

  const activeCategories = useMemo(
    () => categoryBreakdown.filter((c) => c.total > 0),
    [categoryBreakdown]
  );

  // Build SVG donut segments
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = useMemo(() => {
    let cumulativeOffset = 0;
    return activeCategories.map((item) => {
      const fraction = totalSpending > 0 ? item.total / totalSpending : 0;
      const strokeLength = fraction * circumference;
      const segment = {
        ...item,
        strokeDasharray: `${Math.max(strokeLength - 2, 0)} ${circumference}`,
        strokeDashoffset: -cumulativeOffset,
        color: CATEGORY_STYLES[item.category].hex,
      };
      cumulativeOffset += strokeLength;
      return segment;
    });
  }, [activeCategories, totalSpending, circumference]);

  const focusedCategory =
    hoveredCategory !== null
      ? activeCategories.find((c) => c.category === hoveredCategory) ?? null
      : null;

  return (
    <section
      aria-label="Spending Analytics"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* 6-Month Spending Trend Bar Chart */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Spending Trend
            </h2>
            <p className="text-xs text-slate-500">
              Last 6 months of recorded expenses
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <BarChart3 className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-6">
          <div className="flex h-56 items-end justify-between gap-2 sm:gap-4">
            {monthlyTrend.map((month, index) => {
              const heightPct =
                month.total > 0
                  ? Math.max((month.total / maxMonthly) * 100, 8)
                  : 3;
              const isCurrent = index === monthlyTrend.length - 1;
              const isHovered = hoveredMonth === month.key;

              return (
                <div
                  key={month.key}
                  onMouseEnter={() => setHoveredMonth(month.key)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                >
                  {/* Hover Tooltip */}
                  <div
                    className={`pointer-events-none absolute -top-2 z-10 -translate-y-full whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-center text-xs text-white shadow-lg transition-opacity ${
                      isHovered ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <p className="font-semibold">{month.fullLabel}</p>
                    <p className="text-slate-300">
                      {formatCurrency(month.total)} ({month.count})
                    </p>
                  </div>

                  {/* Value label above bar */}
                  <span
                    className={`mb-1.5 text-[11px] font-medium transition ${
                      isHovered || isCurrent
                        ? "text-slate-800"
                        : "text-slate-400"
                    }`}
                  >
                    {month.total > 0 ? formatCompactCurrency(month.total) : "$0"}
                  </span>

                  {/* Bar track */}
                  <div className="flex h-40 w-full max-w-[52px] items-end rounded-xl bg-slate-100/80 p-1">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-lg transition-all duration-300 ${
                        month.total === 0
                          ? "bg-slate-200"
                          : isCurrent
                          ? "bg-indigo-600 group-hover:bg-indigo-500"
                          : "bg-indigo-300 group-hover:bg-indigo-500"
                      }`}
                    />
                  </div>

                  {/* Month label */}
                  <span
                    className={`mt-2 text-xs font-medium ${
                      isCurrent ? "text-indigo-700" : "text-slate-500"
                    }`}
                  >
                    {month.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Breakdown Donut + Bars */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Spending by Category
            </h2>
            <p className="text-xs text-slate-500">
              Click a category to filter expenses
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <PieChart className="h-4 w-4" />
          </div>
        </div>

        {activeCategories.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-slate-500">
              No category data yet
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Add an expense to see your category breakdown.
            </p>
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
            {/* Donut SVG */}
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 150 150"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label="Category spending distribution"
              >
                <circle
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="16"
                />
                {donutSegments.map((seg) => {
                  const isDimmed =
                    (hoveredCategory && hoveredCategory !== seg.category) ||
                    (selectedCategory !== "All" &&
                      selectedCategory !== seg.category);
                  return (
                    <circle
                      key={seg.category}
                      cx="75"
                      cy="75"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={
                        hoveredCategory === seg.category ? "19" : "16"
                      }
                      strokeDasharray={seg.strokeDasharray}
                      strokeDashoffset={seg.strokeDashoffset}
                      strokeLinecap="butt"
                      className="cursor-pointer transition-all duration-200"
                      style={{ opacity: isDimmed ? 0.35 : 1 }}
                      onMouseEnter={() => setHoveredCategory(seg.category)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={() =>
                        onSelectCategory(
                          selectedCategory === seg.category
                            ? "All"
                            : seg.category
                        )
                      }
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-medium text-slate-500">
                  {focusedCategory ? focusedCategory.category : "Total"}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {formatCompactCurrency(
                    focusedCategory ? focusedCategory.total : totalSpending
                  )}
                </span>
                {focusedCategory && (
                  <span className="text-[11px] font-semibold text-indigo-600">
                    {focusedCategory.percentage.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>

            {/* Category Legend List */}
            <div className="w-full flex-1 space-y-2">
              {activeCategories.map((item) => {
                const style = CATEGORY_STYLES[item.category];
                const isSelected = selectedCategory === item.category;
                return (
                  <button
                    key={item.category}
                    type="button"
                    onMouseEnter={() => setHoveredCategory(item.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    onClick={() =>
                      onSelectCategory(isSelected ? "All" : item.category)
                    }
                    className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                      isSelected
                        ? `${style.borderClass} ${style.bgClass}`
                        : "border-transparent hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md ${style.bgClass} ${style.textClass}`}
                        >
                          <CategoryIcon
                            category={item.category}
                            className="h-3 w-3"
                          />
                        </span>
                        {item.category}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(item.percentage, 3)}%`,
                            backgroundColor: style.hex,
                          }}
                        />
                      </div>
                      <span className="w-9 text-right text-[11px] font-medium text-slate-500">
                        {item.percentage.toFixed(0)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
