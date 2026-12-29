"use client";

import { useMemo } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency, formatDisplayDate } from "@/lib/format";
import { isRecurringDue, RECURRING_FREQUENCY_LABELS } from "@/lib/recurring";
import {
  DetectedRecurringCandidate,
  RecurringExpense,
  RecurringSummary,
} from "@/types/recurring";

interface RecurringExpensesPanelProps {
  recurringExpenses: RecurringExpense[];
  summary: RecurringSummary;
  detectedCandidates: DetectedRecurringCandidate[];
  referenceDate: string;
  onAddClick: () => void;
  onEdit: (item: RecurringExpense) => void;
  onDelete: (item: RecurringExpense) => void;
  onToggleActive: (id: string) => void;
  onLogOccurrence: (item: RecurringExpense) => void;
  onTrackDetected: (candidate: DetectedRecurringCandidate) => void;
}

export function RecurringExpensesPanel({
  recurringExpenses,
  summary,
  detectedCandidates,
  referenceDate,
  onAddClick,
  onEdit,
  onDelete,
  onToggleActive,
  onLogOccurrence,
  onTrackDetected,
}: RecurringExpensesPanelProps) {
  const sortedRecurring = useMemo(() => {
    return [...recurringExpenses].sort((a, b) => {
      const aDue = isRecurringDue(a, referenceDate) ? 0 : a.isActive ? 1 : 2;
      const bDue = isRecurringDue(b, referenceDate) ? 0 : b.isActive ? 1 : 2;
      if (aDue !== bDue) {
        return aDue - bDue;
      }
      return (
        a.nextDueDate.localeCompare(b.nextDueDate) ||
        a.description.localeCompare(b.description)
      );
    });
  }, [recurringExpenses, referenceDate]);

  return (
    <section className="space-y-6" aria-label="Recurring Expenses">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Recurring Expenses
          </h2>
          <p className="text-sm text-slate-500">
            Track subscriptions, bills, and repeating payments with automatic
            due reminders.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Recurring Rule</span>
        </button>
      </div>

      {/* 3 Summary KPI Tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Est. Monthly
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Repeat className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {formatCurrency(summary.estimatedMonthlyTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Projected monthly recurring spend
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Est. Annual
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CalendarClock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {formatCurrency(summary.estimatedAnnualTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Annualized commitment across active rules
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Active &amp; Due
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                summary.dueCount > 0
                  ? "bg-amber-50 text-amber-600"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-2xl font-bold tracking-tight text-slate-900">
              {summary.activeCount}
            </p>
            <span className="text-sm font-medium text-slate-500">active</span>
            {summary.dueCount > 0 && (
              <span className="ml-auto inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                {summary.dueCount} due
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {summary.pausedCount === 0
              ? "No paused rules"
              : `${summary.pausedCount} paused ${
                  summary.pausedCount === 1 ? "rule" : "rules"
                }`}
          </p>
        </div>
      </div>

      {/* Detected Recurring Patterns Banner */}
      {detectedCandidates.length > 0 && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
          <div className="flex items-center gap-2 text-indigo-900">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-semibold">
              Detected Recurring Patterns ({detectedCandidates.length})
            </h3>
          </div>
          <p className="mt-1 text-xs text-indigo-700">
            We spotted repeating transactions in your expense history. Track
            them with one click.
          </p>
          <ul className="mt-4 space-y-2.5">
            {detectedCandidates.map((candidate) => {
              const style = CATEGORY_STYLES[candidate.category];
              return (
                <li
                  key={candidate.key}
                  className="flex flex-col gap-3 rounded-xl border border-indigo-200/80 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${style.bgClass} ${style.textClass} ${style.borderClass}`}
                    >
                      <CategoryIcon
                        category={candidate.category}
                        className="h-4 w-4"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {candidate.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatCurrency(candidate.averageAmount)} &middot;{" "}
                        {RECURRING_FREQUENCY_LABELS[candidate.suggestedFrequency]}{" "}
                        &middot; {candidate.occurrenceCount} matches &middot;
                        Next est. {formatDisplayDate(candidate.nextEstimatedDate)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTrackDetected(candidate)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Track as Recurring</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Managed Recurring Rules List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Managed Rules ({recurringExpenses.length})
          </h3>
          {summary.dueCount > 0 && (
            <span className="text-xs font-medium text-amber-700">
              {summary.dueCount} ready to log
            </span>
          )}
        </div>

        {sortedRecurring.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Repeat className="h-6 w-6" />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-slate-900">
              No recurring expenses yet
            </h4>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Add your subscriptions, rent, utilities, or other repeating
              payments to forecast monthly costs and log them in one click.
            </p>
            <button
              type="button"
              onClick={onAddClick}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>Create First Rule</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {sortedRecurring.map((item) => {
              const style = CATEGORY_STYLES[item.category];
              const isDue = isRecurringDue(item, referenceDate);

              return (
                <li
                  key={item.id}
                  className={`flex flex-col gap-4 px-5 py-4 transition sm:flex-row sm:items-center sm:justify-between ${
                    !item.isActive ? "bg-slate-50/60" : "hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${style.bgClass} ${style.textClass} ${style.borderClass} ${
                        !item.isActive ? "opacity-60" : ""
                      }`}
                    >
                      <CategoryIcon
                        category={item.category}
                        className="h-4 w-4"
                      />
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`truncate text-sm font-semibold ${
                            item.isActive ? "text-slate-900" : "text-slate-500"
                          }`}
                        >
                          {item.description}
                        </p>
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {RECURRING_FREQUENCY_LABELS[item.frequency]}
                        </span>
                        {isDue ? (
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Due
                          </span>
                        ) : item.isActive ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            Paused
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>{item.category}</span>
                        <span>&middot;</span>
                        <span>
                          Next due:{" "}
                          <strong className="font-medium text-slate-700">
                            {formatDisplayDate(item.nextDueDate)}
                          </strong>
                        </span>
                        {item.endDate && (
                          <>
                            <span>&middot;</span>
                            <span>Ends {formatDisplayDate(item.endDate)}</span>
                          </>
                        )}
                        {item.lastGeneratedDate && (
                          <>
                            <span>&middot;</span>
                            <span>
                              Last logged{" "}
                              {formatDisplayDate(item.lastGeneratedDate)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`text-base font-bold tabular-nums ${
                        item.isActive ? "text-slate-900" : "text-slate-500"
                      }`}
                    >
                      {formatCurrency(item.amount)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLogOccurrence(item)}
                        disabled={!item.isActive}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          isDue
                            ? "bg-amber-500 text-white hover:bg-amber-600"
                            : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                        title={
                          item.isActive
                            ? "Log this recurring expense"
                            : "Resume rule to log expense"
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Log Expense</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleActive(item.id)}
                        className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
                        aria-label={
                          item.isActive
                            ? `Pause ${item.description}`
                            : `Resume ${item.description}`
                        }
                        title={item.isActive ? "Pause rule" : "Resume rule"}
                      >
                        {item.isActive ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-indigo-600"
                        aria-label={`Edit ${item.description}`}
                        title="Edit rule"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Delete ${item.description}`}
                        title="Delete rule"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
