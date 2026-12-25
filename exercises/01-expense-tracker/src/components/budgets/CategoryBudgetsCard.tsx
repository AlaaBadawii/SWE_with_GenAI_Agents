"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import {
  BUDGET_WARNING_THRESHOLD,
  computeMonthlyBudgetSummary,
} from "@/lib/budgets";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { BudgetStatus, CategoryBudgetMap } from "@/types/budget";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";

export interface CategoryBudgetsCardProps {
  expenses: Expense[];
  budgets: CategoryBudgetMap;
  monthKey: string;
  monthLabel: string;
  onManageBudgets: () => void;
  onSelectCategory?: (category: ExpenseCategory) => void;
}

function getBarColorClass(status: BudgetStatus): string {
  switch (status) {
    case "exceeded":
      return "bg-rose-500";
    case "warning":
      return "bg-amber-500";
    case "ok":
      return "bg-emerald-500";
    case "unset":
    default:
      return "bg-slate-300";
  }
}

function getStatusBadgeClass(status: BudgetStatus): string {
  switch (status) {
    case "exceeded":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "warning":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "ok":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "unset":
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

export function CategoryBudgetsCard({
  expenses,
  budgets,
  monthKey,
  monthLabel,
  onManageBudgets,
  onSelectCategory,
}: CategoryBudgetsCardProps) {
  const summary = useMemo(
    () => computeMonthlyBudgetSummary(expenses, budgets, monthKey),
    [expenses, budgets, monthKey]
  );

  const budgetedItems = summary.items.filter((item) => item.status !== "unset");
  const unsetItemsWithSpend = summary.items.filter(
    (item) => item.status === "unset" && item.spent > 0
  );

  const overallStatus: BudgetStatus =
    summary.overallPercentage === null
      ? "unset"
      : summary.overallPercentage > 100
        ? "exceeded"
        : summary.overallPercentage >= BUDGET_WARNING_THRESHOLD
          ? "warning"
          : "ok";

  const overallRemaining =
    summary.totalBudget - summary.totalSpentInBudgetedCategories;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Budgets
            </h2>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {monthLabel}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Track category spending limits and catch overruns early.
          </p>
        </div>

        <button
          type="button"
          onClick={onManageBudgets}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{summary.budgetedCategoryCount > 0 ? "Edit Budgets" : "Set Budgets"}</span>
        </button>
      </div>

      {/* Summary Badges */}
      {summary.budgetedCategoryCount > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            <Target className="h-3 w-3" />
            {summary.budgetedCategoryCount} of {EXPENSE_CATEGORIES.length} budgeted
          </span>

          {summary.exceededCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
              <AlertTriangle className="h-3 w-3" />
              {summary.exceededCount} over budget
            </span>
          )}

          {summary.warningCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
              <AlertTriangle className="h-3 w-3" />
              {summary.warningCount} near limit
            </span>
          )}

          {summary.exceededCount === 0 && summary.warningCount === 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              All on track
            </span>
          )}
        </div>
      )}

      {/* Empty State */}
      {summary.budgetedCategoryCount === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Target className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No monthly budgets set yet
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Set monthly spending limits for your categories to monitor progress
            and get visual alerts when you approach {BUDGET_WARNING_THRESHOLD}%
            usage.
          </p>
          <button
            type="button"
            onClick={onManageBudgets}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Set Monthly Budgets</span>
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* Overall Monthly Budget Progress */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Overall Budgeted Spending
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {formatCurrency(summary.totalSpentInBudgetedCategories)}{" "}
                  <span className="font-normal text-slate-500">
                    of {formatCurrency(summary.totalBudget)}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                    overallStatus
                  )}`}
                >
                  {summary.overallPercentage !== null
                    ? formatPercent(summary.overallPercentage)
                    : "0%"}
                </span>
                <p
                  className={`mt-1 text-xs font-medium ${
                    overallRemaining < 0 ? "text-rose-600" : "text-slate-600"
                  }`}
                >
                  {overallRemaining < 0
                    ? `${formatCurrency(Math.abs(overallRemaining))} over budget`
                    : `${formatCurrency(overallRemaining)} remaining`}
                </p>
              </div>
            </div>

            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80"
              role="progressbar"
              aria-label="Overall monthly budget usage"
              aria-valuenow={Math.round(summary.overallPercentage ?? 0)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${getBarColorClass(
                  overallStatus
                )}`}
                style={{
                  width: `${Math.min(100, Math.max(0, summary.overallPercentage ?? 0))}%`,
                }}
              />
            </div>
          </div>

          {/* Per-Category Progress List */}
          <div className="space-y-3">
            {budgetedItems.map((item) => {
              const style = CATEGORY_STYLES[item.category];
              const clampedWidth = Math.min(
                100,
                Math.max(0, item.percentage ?? 0)
              );
              const isOver = item.remaining !== null && item.remaining < 0;

              const content = (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${style.borderClass} ${style.bgClass} ${style.textClass}`}
                      >
                        <CategoryIcon
                          category={item.category}
                          className="h-4 w-4"
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {item.category}
                          </span>
                          <span
                            className={`rounded-full border px-1.5 py-0.5 text-[11px] font-semibold leading-none ${getStatusBadgeClass(
                              item.status
                            )}`}
                          >
                            {item.percentage !== null
                              ? formatPercent(item.percentage)
                              : "0%"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {item.transactionCount}{" "}
                          {item.transactionCount === 1
                            ? "transaction"
                            : "transactions"}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(item.spent)}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          / {formatCurrency(item.limit ?? 0)}
                        </span>
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          isOver
                            ? "text-rose-600"
                            : item.status === "warning"
                              ? "text-amber-700"
                              : "text-emerald-700"
                        }`}
                      >
                        {isOver
                          ? `${formatCurrency(Math.abs(item.remaining ?? 0))} over`
                          : `${formatCurrency(item.remaining ?? 0)} left`}
                      </p>
                    </div>
                  </div>

                  <div
                    className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label={`${item.category} budget usage`}
                    aria-valuenow={Math.round(item.percentage ?? 0)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getBarColorClass(
                        item.status
                      )}`}
                      style={{ width: `${clampedWidth}%` }}
                    />
                  </div>
                </>
              );

              if (onSelectCategory) {
                return (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() => onSelectCategory(item.category)}
                    className="block w-full rounded-xl border border-slate-200/70 bg-white p-3.5 text-left transition hover:border-indigo-200 hover:bg-slate-50/70 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {content}
                  </button>
                );
              }

              return (
                <div
                  key={item.category}
                  className="rounded-xl border border-slate-200/70 bg-white p-3.5"
                >
                  {content}
                </div>
              );
            })}
          </div>

          {/* Unbudgeted categories with spending this month */}
          {unsetItemsWithSpend.length > 0 && (
            <div className="border-t border-slate-100 pt-3.5">
              <p className="text-xs font-medium text-slate-500">
                Unbudgeted Spending ({monthLabel})
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {unsetItemsWithSpend.map((item) => {
                  const style = CATEGORY_STYLES[item.category];
                  const pillContent = (
                    <>
                      <span
                        className={`h-2 w-2 rounded-full ${style.dotClass}`}
                      />
                      <span className="font-medium text-slate-700">
                        {item.category}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(item.spent)}
                      </span>
                    </>
                  );

                  if (onSelectCategory) {
                    return (
                      <button
                        key={item.category}
                        type="button"
                        onClick={() => onSelectCategory(item.category)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs transition hover:border-indigo-200 hover:bg-indigo-50/50"
                      >
                        {pillContent}
                      </button>
                    );
                  }

                  return (
                    <span
                      key={item.category}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                    >
                      {pillContent}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
