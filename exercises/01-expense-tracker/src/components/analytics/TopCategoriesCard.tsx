"use client";

import { ArrowDownRight, ArrowUpRight, Trophy } from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { ExpenseCategory } from "@/types/expense";
import { CategoryAnalyticsItem } from "@/types/analytics";
import { CategoryIcon } from "@/components/CategoryIcon";

interface TopCategoriesCardProps {
  topCategories: CategoryAnalyticsItem[];
  selectedCategories: ExpenseCategory[];
  onToggleCategory: (category: ExpenseCategory) => void;
}

export function TopCategoriesCard({
  topCategories,
  selectedCategories,
  onToggleCategory,
}: TopCategoriesCardProps) {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Highest Spending Categories
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Ranked by total outflow • Click to isolate or compare
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <Trophy className="h-4 w-4" />
        </div>
      </div>

      {topCategories.length === 0 ? (
        <div className="flex h-52 flex-col items-center justify-center text-center">
          <p className="text-sm font-medium text-slate-500">
            No category leaders yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Recorded expenses will be ranked by highest spending here.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-2.5">
          {topCategories.map((item, idx) => {
            const style = CATEGORY_STYLES[item.category];
            const isSelected = selectedCategories.includes(item.category);
            const rank = idx + 1;

            return (
              <button
                key={item.category}
                type="button"
                onClick={() => onToggleCategory(item.category)}
                className={`group w-full rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? `${style.borderClass} ${style.bgClass}`
                    : "border-slate-100 bg-slate-50/50 hover:border-slate-200 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                        rank === 1
                          ? "bg-amber-100 text-amber-800"
                          : rank === 2
                          ? "bg-slate-200 text-slate-700"
                          : rank === 3
                          ? "bg-orange-100 text-orange-800"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {rank}
                    </span>

                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.bgClass} ${style.textClass}`}
                    >
                      <CategoryIcon
                        category={item.category}
                        className="h-4 w-4"
                      />
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.category}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {item.count} {item.count === 1 ? "entry" : "entries"} •
                        avg {formatCurrency(item.averageTransaction)} • max{" "}
                        {formatCurrency(item.largestAmount)}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatCurrency(item.total)}
                    </p>
                    <div className="mt-0.5 flex items-center justify-end gap-1.5">
                      <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                        {item.percentage.toFixed(1)}%
                      </span>
                      {item.changePercent !== null && (
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                            item.changePercent > 0
                              ? "bg-rose-50 text-rose-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {item.changePercent > 0 ? (
                            <ArrowUpRight className="h-2.5 w-2.5" />
                          ) : (
                            <ArrowDownRight className="h-2.5 w-2.5" />
                          )}
                          {Math.abs(item.changePercent).toFixed(0)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Share bar */}
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(item.percentage, 3)}%`,
                      backgroundColor: style.hex,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
