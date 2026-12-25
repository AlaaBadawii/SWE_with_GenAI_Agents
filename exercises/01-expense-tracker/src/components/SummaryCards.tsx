"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  DollarSign,
  Layers,
  TrendingUp,
} from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { CategorySummary } from "@/types/expense";
import { CategoryIcon } from "./CategoryIcon";

const LONG_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "long",
});

interface SummaryCardsProps {
  totalSpending: number;
  totalCount: number;
  currentMonthTotal: number;
  currentMonthCount: number;
  monthOverMonthChange: number | null;
  averageExpense: number;
  topCategory: CategorySummary | null;
}

export function SummaryCards({
  totalSpending,
  totalCount,
  currentMonthTotal,
  currentMonthCount,
  monthOverMonthChange,
  averageExpense,
  topCategory,
}: SummaryCardsProps) {
  const currentMonthName = LONG_MONTH_FORMATTER.format(new Date());

  return (
    <section
      aria-label="Spending Summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Total Spending */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Spending
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <DollarSign className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {formatCurrency(totalSpending)}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Across{" "}
          <span className="font-semibold text-slate-700">{totalCount}</span>{" "}
          {totalCount === 1 ? "recorded expense" : "recorded expenses"}
        </p>
      </div>

      {/* Monthly Spending */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {currentMonthName} Spending
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Calendar className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {formatCurrency(currentMonthTotal)}
        </p>
        <div className="mt-2 flex items-center gap-2 text-xs">
          {monthOverMonthChange !== null ? (
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold ${
                monthOverMonthChange <= 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {monthOverMonthChange <= 0 ? (
                <ArrowDownRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowUpRight className="h-3.5 w-3.5" />
              )}
              {Math.abs(monthOverMonthChange).toFixed(1)}%
            </span>
          ) : null}
          <span className="text-slate-500">
            {currentMonthCount}{" "}
            {currentMonthCount === 1 ? "entry" : "entries"} this month
          </span>
        </div>
      </div>

      {/* Average Expense */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Average Expense
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {formatCurrency(averageExpense)}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Average per transaction overall
        </p>
      </div>

      {/* Top Category */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Top Category
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            {topCategory ? (
              <CategoryIcon category={topCategory.category} className="h-4 w-4" />
            ) : (
              <Layers className="h-4 w-4" />
            )}
          </div>
        </div>
        {topCategory ? (
          <>
            <div className="mt-3 flex items-baseline gap-2">
              <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {topCategory.category}
              </p>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 font-semibold ${
                  CATEGORY_STYLES[topCategory.category].bgClass
                } ${CATEGORY_STYLES[topCategory.category].textClass}`}
              >
                {topCategory.percentage.toFixed(0)}%
              </span>
              <span>{formatCurrency(topCategory.total)} total</span>
            </div>
          </>
        ) : (
          <>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-400 sm:text-3xl">
              —
            </p>
            <p className="mt-2 text-xs text-slate-500">No expenses yet</p>
          </>
        )}
      </div>
    </section>
  );
}
