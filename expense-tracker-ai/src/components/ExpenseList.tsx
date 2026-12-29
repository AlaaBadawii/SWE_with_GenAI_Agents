"use client";

import { memo } from "react";
import { Pencil, Plus, Receipt, SearchX, Trash2 } from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency, formatDisplayDate } from "@/lib/format";
import { Expense } from "@/types/expense";
import { CategoryIcon } from "./CategoryIcon";

interface ExpenseListProps {
  expenses: Expense[];
  totalExpenseCount: number;
  filteredTotal: number;
  hasActiveFilters: boolean;
  onEdit: (expense: Expense) => void;
  onDeleteRequest: (expense: Expense) => void;
  onAddClick: () => void;
  onResetFilters: () => void;
}

export const ExpenseList = memo(function ExpenseList({
  expenses,
  totalExpenseCount,
  filteredTotal,
  hasActiveFilters,
  onEdit,
  onDeleteRequest,
  onAddClick,
  onResetFilters,
}: ExpenseListProps) {
  if (totalExpenseCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-soft">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Receipt className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900">
          No expenses recorded yet
        </h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Start tracking your personal spending by adding your first expense.
        </p>
        <button
          type="button"
          onClick={onAddClick}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add your first expense
        </button>
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <SearchX className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900">
          No matching expenses
        </h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Try adjusting your search query, category, or date range.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
        >
          Clear all filters
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
      {/* Summary Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
        <p className="text-xs font-medium text-slate-600">
          Showing{" "}
          <span className="font-semibold text-slate-900">{expenses.length}</span>{" "}
          of{" "}
          <span className="font-semibold text-slate-900">
            {totalExpenseCount}
          </span>{" "}
          {totalExpenseCount === 1 ? "expense" : "expenses"}
          {hasActiveFilters ? " (filtered)" : ""}
        </p>
        <p className="text-xs font-medium text-slate-600">
          Subtotal:{" "}
          <span className="text-sm font-bold text-slate-900">
            {formatCurrency(filteredTotal)}
          </span>
        </p>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Description</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3 text-right">Amount</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {expenses.map((expense) => {
              const style = CATEGORY_STYLES[expense.category];
              return (
                <tr
                  key={expense.id}
                  className="group transition hover:bg-slate-50/80"
                >
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-600">
                    {formatDisplayDate(expense.date)}
                  </td>
                  <td className="max-w-md px-5 py-3.5 font-medium text-slate-900">
                    <p className="truncate" title={expense.description}>
                      {expense.description}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.borderClass} ${style.bgClass} ${style.textClass}`}
                    >
                      <CategoryIcon
                        category={expense.category}
                        className="h-3.5 w-3.5"
                      />
                      {expense.category}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                    {formatCurrency(expense.amount)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(expense)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                        aria-label={`Edit ${expense.description}`}
                        title="Edit expense"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRequest(expense)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Delete ${expense.description}`}
                        title="Delete expense"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="divide-y divide-slate-100 md:hidden">
        {expenses.map((expense) => {
          const style = CATEGORY_STYLES[expense.category];
          return (
            <div key={expense.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {expense.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.borderClass} ${style.bgClass} ${style.textClass}`}
                    >
                      <CategoryIcon
                        category={expense.category}
                        className="h-3 w-3"
                      />
                      {expense.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatDisplayDate(expense.date)}
                    </span>
                  </div>
                </div>
                <p className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                  {formatCurrency(expense.amount)}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-50 pt-2.5">
                <button
                  type="button"
                  onClick={() => onEdit(expense)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRequest(expense)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
