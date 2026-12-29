"use client";

import { useMemo, useState } from "react";
import {
  Database,
  Flame,
  Plus,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CATEGORY_STYLES } from "@/lib/constants";
import { getTodayLocalISO, isValidIsoCalendarDate } from "@/lib/dates";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDisplayDate,
} from "@/lib/format";
import { computeMonthlyInsights } from "@/lib/monthlyInsights";
import { CategoryBudgetMap } from "@/types/budget";
import { Expense, ExpenseCategory } from "@/types/expense";

export interface MonthlyInsightsProps {
  expenses: readonly Expense[];
  budgets: CategoryBudgetMap;
  referenceDate: string;
  monthLabel: string;
  onManageBudgets?: () => void;
  onAddExpense?: () => void;
  onLoadSample?: () => void;
  onSelectCategory?: (category: ExpenseCategory) => void;
}

const DONUT_RADIUS = 72;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const DONUT_STROKE_WIDTH = 28;
const DONUT_FOCUSED_STROKE_WIDTH = 33;

export function MonthlyInsights({
  expenses,
  budgets,
  referenceDate,
  monthLabel,
  onManageBudgets,
  onAddExpense,
  onLoadSample,
  onSelectCategory,
}: MonthlyInsightsProps) {
  const [focusedCategory, setFocusedCategory] =
    useState<ExpenseCategory | null>(null);
  const [keyboardFocusedCategory, setKeyboardFocusedCategory] =
    useState<ExpenseCategory | null>(null);

  // Resolve effective local calendar date at the UI boundary before invoking the pure engine
  const effectiveReferenceDate = isValidIsoCalendarDate(referenceDate)
    ? referenceDate
    : getTodayLocalISO();

  const insights = useMemo(
    () => computeMonthlyInsights(expenses, budgets, effectiveReferenceDate),
    [expenses, budgets, effectiveReferenceDate]
  );

  const donutSegments = useMemo(() => {
    const activeCount = insights.categoryBreakdown.length;
    let cumulativeOffset = 0;
    return insights.categoryBreakdown.map((item) => {
      const fraction =
        insights.totalSpending > 0 ? item.total / insights.totalSpending : 0;
      const strokeLength = fraction * DONUT_CIRCUMFERENCE;
      // Omit inter-segment gap for a single 100% category to avoid an awkward notch
      const visibleLength =
        activeCount === 1
          ? DONUT_CIRCUMFERENCE
          : Math.max(strokeLength - 2.5, 1);
      const segment = {
        ...item,
        strokeDasharray: `${visibleLength} ${DONUT_CIRCUMFERENCE}`,
        strokeDashoffset: -cumulativeOffset,
        color: CATEGORY_STYLES[item.category].hex,
      };
      cumulativeOffset += strokeLength;
      return segment;
    });
  }, [insights.categoryBreakdown, insights.totalSpending]);

  const focusedItem = useMemo(
    () =>
      focusedCategory !== null
        ? insights.categoryBreakdown.find(
            (item) => item.category === focusedCategory
          ) ?? null
        : null,
    [focusedCategory, insights.categoryBreakdown]
  );

  const { budgetStreak } = insights;
  const streakUnitLabel =
    budgetStreak.status === "active"
      ? budgetStreak.streakDays === 1
        ? "day!"
        : "days!"
      : budgetStreak.streakDays === 1
        ? "day"
        : "days";

  const progressAriaLabel =
    budgetStreak.status === "no-budget"
      ? `Budget streak inactive: 0 of ${budgetStreak.daysInMonth} days in ${monthLabel}. Set monthly budgets to track daily streak.`
      : `Budget streak: ${budgetStreak.streakDays} of ${budgetStreak.daysInMonth} days in ${monthLabel} (${Math.round(budgetStreak.progressPercentage)}%)`;

  const streakCardBorderClass =
    budgetStreak.status === "active"
      ? "border-emerald-300/90 bg-emerald-50/35"
      : budgetStreak.status === "broken"
        ? "border-amber-300/90 bg-amber-50/35"
        : "border-slate-300 bg-slate-50/60";

  const hatchedFillStyle =
    budgetStreak.status === "active"
      ? {
          width: `${budgetStreak.progressPercentage}%`,
          backgroundImage:
            "repeating-linear-gradient(-45deg, #10b981 0px, #10b981 5px, #34d399 5px, #34d399 10px)",
        }
      : {
          width: `${budgetStreak.progressPercentage}%`,
          backgroundImage:
            "repeating-linear-gradient(-45deg, #cbd5e1 0px, #cbd5e1 5px, #e2e8f0 5px, #e2e8f0 10px)",
        };

  const hatchedTrackStyle = {
    backgroundImage:
      "repeating-linear-gradient(-45deg, rgba(148, 163, 184, 0.22) 0px, rgba(148, 163, 184, 0.22) 4px, transparent 4px, transparent 9px)",
  };

  const hasActiveCategories = insights.categoryBreakdown.length > 0;

  return (
    <section
      aria-label="Monthly Insights"
      className="mx-auto w-full max-w-2xl"
    >
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-8">
        {/* Header + Dotted Divider */}
        <header className="border-b-2 border-dotted border-slate-300/90 pb-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{monthLabel}</span>
          </div>
          <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Monthly Insights
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            At-a-glance spending breakdown, Top 3 categories, and daily budget
            streak
          </p>
        </header>

        {/* Spending Donut Chart */}
        <div className="mt-7 flex flex-col items-center">
          <div className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
            {!hasActiveCategories ? (
              <svg
                viewBox="0 0 200 200"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label={`Monthly spending donut chart for ${monthLabel}: ${formatCurrency(0)} total spending across 0 categories`}
              >
                <circle
                  cx="100"
                  cy="100"
                  r={DONUT_RADIUS}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth={DONUT_STROKE_WIDTH}
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 200 200"
                className="h-full w-full -rotate-90 overflow-visible"
                role="group"
                aria-label={`Monthly spending breakdown by category for ${monthLabel}, total ${formatCurrency(insights.totalSpending)} across ${insights.categoryBreakdown.length} ${insights.categoryBreakdown.length === 1 ? "category" : "categories"}`}
              >
                {/* Neutral background track */}
                <circle
                  cx="100"
                  cy="100"
                  r={DONUT_RADIUS}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth={DONUT_STROKE_WIDTH}
                />

                {/* Active category segments (all active categories, including non-Top-3) */}
                {donutSegments.map((seg) => {
                  const isFocused = focusedCategory === seg.category;
                  const isKeyboardFocused =
                    keyboardFocusedCategory === seg.category;
                  const isDimmed =
                    focusedCategory !== null && focusedCategory !== seg.category;

                  return (
                    <circle
                      key={seg.category}
                      cx="100"
                      cy="100"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={
                        isFocused
                          ? DONUT_FOCUSED_STROKE_WIDTH
                          : DONUT_STROKE_WIDTH
                      }
                      strokeDasharray={seg.strokeDasharray}
                      strokeDashoffset={seg.strokeDashoffset}
                      strokeLinecap="butt"
                      role="button"
                      tabIndex={0}
                      aria-label={`${seg.category}: ${formatCurrency(seg.total)} (${seg.percentage.toFixed(1)}% of monthly spending)${onSelectCategory ? ". Activate to filter expenses." : ""}`}
                      className="cursor-pointer transition-all duration-200 focus:outline-none"
                      style={{
                        opacity: isDimmed ? 0.3 : 1,
                        filter: isKeyboardFocused
                          ? "drop-shadow(0 0 4px rgba(79, 70, 229, 0.75))"
                          : undefined,
                      }}
                      onMouseEnter={() => setFocusedCategory(seg.category)}
                      onMouseLeave={() => setFocusedCategory(null)}
                      onFocus={() => {
                        setFocusedCategory(seg.category);
                        setKeyboardFocusedCategory(seg.category);
                      }}
                      onBlur={() => {
                        setFocusedCategory(null);
                        setKeyboardFocusedCategory(null);
                      }}
                      onClick={() => onSelectCategory?.(seg.category)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectCategory?.(seg.category);
                        } else if (e.key === "Escape") {
                          setFocusedCategory(null);
                          setKeyboardFocusedCategory(null);
                        }
                      }}
                    />
                  );
                })}

                {/* Crisp outer keyboard focus ring indicator */}
                {keyboardFocusedCategory !== null && (
                  <circle
                    cx="100"
                    cy="100"
                    r={DONUT_RADIUS + 20}
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    className="pointer-events-none"
                  />
                )}
              </svg>
            )}

            {/* Center Readout Overlay (visual only; segments carry full accessible labels) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
            >
              <div className="flex flex-col items-center justify-center rounded-2xl bg-white/95 px-3 py-2 shadow-sm ring-1 ring-slate-200/70">
                <span className="text-xs font-semibold tracking-wide text-slate-500">
                  {focusedItem ? focusedItem.category : "Spending"}
                </span>
                <span className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 sm:text-xl">
                  {formatCompactCurrency(
                    focusedItem ? focusedItem.total : insights.totalSpending
                  )}
                </span>
                {focusedItem && (
                  <span
                    className={`mt-0.5 text-xs font-semibold tabular-nums ${CATEGORY_STYLES[focusedItem.category].textClass}`}
                  >
                    {focusedItem.percentage.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>
          </div>

          {!hasActiveCategories && (
            <div className="mt-5 flex flex-col items-center text-center">
              <p className="text-sm font-medium text-slate-700">
                No expenses recorded for {monthLabel} yet.
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Add your first expense this month to populate the spending donut
                and Top 3 breakdown.
              </p>
              {(onAddExpense || (expenses.length === 0 && onLoadSample)) && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  {onAddExpense && (
                    <button
                      type="button"
                      onClick={onAddExpense}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Expense</span>
                    </button>
                  )}
                  {expenses.length === 0 && onLoadSample && (
                    <button
                      type="button"
                      onClick={onLoadSample}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-soft transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                    >
                      <Database className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Load Sample Data</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top 3 Spending Categories */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                Top 3
              </h3>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                Top 3!
              </span>
            </div>
            {hasActiveCategories && (
              <span className="text-xs text-slate-500">
                {insights.transactionCount}{" "}
                {insights.transactionCount === 1
                  ? "transaction"
                  : "transactions"}
              </span>
            )}
          </div>

          {insights.topCategories.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-500">
              Top spending categories for {monthLabel} will appear here once
              expenses are logged.
            </div>
          ) : (
            <ul className="mt-3 space-y-2.5" aria-label="Top 3 spending categories">
              {insights.topCategories.map((item) => {
                const style = CATEGORY_STYLES[item.category];
                const isFocused = focusedCategory === item.category;

                return (
                  <li key={item.category}>
                    <button
                      type="button"
                      onMouseEnter={() => setFocusedCategory(item.category)}
                      onMouseLeave={() => setFocusedCategory(null)}
                      onFocus={() => setFocusedCategory(item.category)}
                      onBlur={() => setFocusedCategory(null)}
                      onClick={() => onSelectCategory?.(item.category)}
                      className={`group flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                        isFocused
                          ? `${style.borderClass} ${style.bgClass} shadow-sm`
                          : "border-slate-200/70 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {/* Vertical Colored Accent Bar (mockup signature) */}
                        <span
                          aria-hidden="true"
                          className="h-10 w-1.5 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-y-105"
                          style={{ backgroundColor: style.hex }}
                        />

                        {/* Tinted Category Icon Badge */}
                        <span
                          aria-hidden="true"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.bgClass} ${style.textClass}`}
                        >
                          <CategoryIcon
                            category={item.category}
                            className="h-4 w-4"
                          />
                        </span>

                        {/* Category Name & Share Metadata */}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {item.category}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.count}{" "}
                            {item.count === 1 ? "expense" : "expenses"} ·{" "}
                            {item.percentage.toFixed(1)}%
                          </p>
                        </div>
                      </div>

                      {/* Formatted USD Amount */}
                      <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900 sm:text-base">
                        {formatCurrency(item.total)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {insights.otherCategoriesCount > 0 && (
            <p className="mt-2.5 text-center text-xs text-slate-500">
              +{insights.otherCategoriesCount} more{" "}
              {insights.otherCategoriesCount === 1 ? "category" : "categories"}{" "}
              in chart — hover or focus chart segments to inspect
            </p>
          )}
        </div>

        {/* Dashed-Border Budget Streak Card */}
        <div
          className={`mt-8 rounded-2xl border-2 border-dashed p-5 sm:p-6 ${streakCardBorderClass}`}
        >
          <div className="flex items-center justify-center gap-2">
            <Flame
              className={`h-4 w-4 ${
                budgetStreak.status === "active"
                  ? "text-emerald-600"
                  : budgetStreak.status === "broken"
                    ? "text-amber-600"
                    : "text-slate-400"
              }`}
              aria-hidden="true"
            />
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Budget Streak
            </h3>
          </div>

          {/* Streak Counter + Hatched Progress Pill */}
          <div className="mt-4 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
            <div className="flex flex-col items-center text-center">
              <span
                className={`text-4xl font-extrabold leading-none tabular-nums ${
                  budgetStreak.status === "active"
                    ? "text-emerald-600"
                    : budgetStreak.status === "broken"
                      ? "text-amber-600"
                      : "text-slate-400"
                }`}
              >
                {budgetStreak.streakDays}
              </span>
              <span className="mt-1 text-sm font-semibold text-slate-700">
                {streakUnitLabel}
              </span>
            </div>

            {/* Rounded Hatched Progress Pill */}
            <div
              role="progressbar"
              aria-valuenow={budgetStreak.streakDays}
              aria-valuemin={0}
              aria-valuemax={budgetStreak.daysInMonth}
              aria-label={progressAriaLabel}
              className="relative h-9 w-44 overflow-hidden rounded-full border-2 border-slate-300/90 bg-white p-1 shadow-inner"
            >
              <div
                className="relative h-full w-full overflow-hidden rounded-full"
                style={hatchedTrackStyle}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={hatchedFillStyle}
                />
              </div>
            </div>
          </div>

          {/* State-Specific Context & CTA */}
          <div className="mt-4 text-center">
            {budgetStreak.status === "no-budget" && (
              <>
                <p className="text-xs text-slate-600 sm:text-sm">
                  Set monthly category budgets to track consecutive days within
                  your prorated daily budget.
                </p>
                {onManageBudgets && (
                  <button
                    type="button"
                    onClick={onManageBudgets}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                  >
                    <SlidersHorizontal
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    <span>Set Monthly Budgets</span>
                  </button>
                )}
              </>
            )}

            {budgetStreak.status === "active" && (
              <div className="space-y-1 text-xs text-slate-600 sm:text-sm">
                <p>
                  Daily target:{" "}
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(budgetStreak.safeDailyTarget ?? 0)}/day
                  </span>{" "}
                  · Today:{" "}
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(budgetStreak.todaySpent)}
                  </span>
                </p>
                <p className="font-medium text-emerald-700">
                  {budgetStreak.streakDays === budgetStreak.elapsedDaysInMonth
                    ? "All month so far!"
                    : budgetStreak.lastExceededDate
                      ? `Reset after ${formatDisplayDate(budgetStreak.lastExceededDate)}`
                      : "On track!"}
                </p>
              </div>
            )}

            {budgetStreak.status === "broken" && (
              <>
                <p className="text-xs text-slate-700 sm:text-sm">
                  Today&apos;s spend (
                  <span className="font-semibold text-amber-800">
                    {formatCurrency(budgetStreak.todaySpent)}
                  </span>
                  ) exceeded your daily target (
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(budgetStreak.safeDailyTarget ?? 0)}/day
                  </span>
                  ).
                </p>
                {onManageBudgets && (
                  <button
                    type="button"
                    onClick={onManageBudgets}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-800 shadow-soft transition hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
                  >
                    <SlidersHorizontal
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    <span>Adjust Budgets</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
