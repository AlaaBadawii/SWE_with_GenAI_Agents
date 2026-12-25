"use client";

import { useMemo, useState } from "react";
import { PieChart } from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { ExpenseCategory } from "@/types/expense";
import { CategoryAnalyticsItem } from "@/types/analytics";
import { CategoryIcon } from "@/components/CategoryIcon";

interface CategoryDistributionPanelProps {
  topCategories: CategoryAnalyticsItem[];
  totalSpending: number;
  selectedCategories: ExpenseCategory[];
  onToggleCategory: (category: ExpenseCategory) => void;
}

export function CategoryDistributionPanel({
  topCategories,
  totalSpending,
  selectedCategories,
  onToggleCategory,
}: CategoryDistributionPanelProps) {
  const [hoveredCategory, setHoveredCategory] =
    useState<ExpenseCategory | null>(null);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let cumulativeOffset = 0;
    return topCategories.map((item) => {
      const fraction = totalSpending > 0 ? item.total / totalSpending : 0;
      const strokeLength = fraction * circumference;
      const gap = topCategories.length > 1 ? 2 : 0;
      const segment = {
        ...item,
        strokeDasharray: `${Math.max(strokeLength - gap, 0)} ${circumference}`,
        strokeDashoffset: -cumulativeOffset,
        color: CATEGORY_STYLES[item.category].hex,
      };
      cumulativeOffset += strokeLength;
      return segment;
    });
  }, [topCategories, totalSpending, circumference]);

  const focused =
    hoveredCategory !== null
      ? topCategories.find((c) => c.category === hoveredCategory) ?? null
      : null;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Category Distribution
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Share of total spending • Click a slice or row to filter
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
          <PieChart className="h-4 w-4" />
        </div>
      </div>

      {topCategories.length === 0 ? (
        <div className="flex h-56 flex-col items-center justify-center text-center">
          <p className="text-sm font-medium text-slate-500">
            No category spending in this view
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Adjust filters or add an expense to inspect category breakdown.
          </p>
        </div>
      ) : (
        <div className="mt-5 flex flex-1 flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
          {/* Interactive Donut Chart */}
          <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 150 150"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label="Category spending distribution donut chart"
            >
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="16"
              />
              {segments.map((seg) => {
                const isSelected = selectedCategories.includes(seg.category);
                const isDimmed =
                  (hoveredCategory && hoveredCategory !== seg.category) ||
                  (selectedCategories.length > 0 && !isSelected);
                return (
                  <circle
                    key={seg.category}
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hoveredCategory === seg.category ? "20" : "16"}
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                    strokeLinecap="butt"
                    className="cursor-pointer transition-all duration-200"
                    style={{ opacity: isDimmed ? 0.3 : 1 }}
                    onMouseEnter={() => setHoveredCategory(seg.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    onClick={() => onToggleCategory(seg.category)}
                  />
                );
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
              <span className="max-w-[96px] truncate text-[11px] font-medium text-slate-500">
                {focused ? focused.category : `${topCategories.length} Categories`}
              </span>
              <span className="mt-0.5 text-base font-bold text-slate-900 tabular-nums">
                {formatCompactCurrency(focused ? focused.total : totalSpending)}
              </span>
              {focused ? (
                <span className="text-[11px] font-semibold text-indigo-600 tabular-nums">
                  {focused.percentage.toFixed(1)}%
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">Total spend</span>
              )}
            </div>
          </div>

          {/* Interactive Legend */}
          <div className="w-full flex-1 space-y-1.5">
            {topCategories.map((item) => {
              const style = CATEGORY_STYLES[item.category];
              const isSelected = selectedCategories.includes(item.category);
              return (
                <button
                  key={item.category}
                  type="button"
                  onMouseEnter={() => setHoveredCategory(item.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  onClick={() => onToggleCategory(item.category)}
                  className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                    isSelected
                      ? `${style.borderClass} ${style.bgClass}`
                      : "border-transparent hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md ${style.bgClass} ${style.textClass}`}
                      >
                        <CategoryIcon
                          category={item.category}
                          className="h-3 w-3"
                        />
                      </span>
                      <span>{item.category}</span>
                      <span className="text-[11px] font-normal text-slate-400">
                        ({item.count})
                      </span>
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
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
                    <span className="w-10 text-right text-[11px] font-medium text-slate-500 tabular-nums">
                      {item.percentage.toFixed(1)}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
