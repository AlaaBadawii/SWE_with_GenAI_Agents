"use client";

import { useEffect, useMemo, useState } from "react";
import { DollarSign, RotateCcw, X } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useModalAccessibility } from "@/hooks/useModalAccessibility";
import { validateBudgetAmount } from "@/lib/budgets";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { CategoryBudgetMap } from "@/types/budget";
import { EXPENSE_CATEGORIES, ExpenseCategory } from "@/types/expense";

export interface BudgetSettingsModalProps {
  isOpen: boolean;
  budgets: CategoryBudgetMap;
  onClose: () => void;
  onSave: (next: CategoryBudgetMap) => boolean;
}

type DraftBudgetStrings = Record<ExpenseCategory, string>;
type DraftBudgetErrors = Partial<Record<ExpenseCategory, string>>;

function buildDraftFromBudgets(budgets: CategoryBudgetMap): DraftBudgetStrings {
  const draft = {} as DraftBudgetStrings;
  for (const category of EXPENSE_CATEGORIES) {
    const value = budgets[category];
    draft[category] =
      typeof value === "number" && Number.isFinite(value) && value > 0
        ? value.toFixed(2)
        : "";
  }
  return draft;
}

export function BudgetSettingsModal({
  isOpen,
  budgets,
  onClose,
  onSave,
}: BudgetSettingsModalProps) {
  const [draft, setDraft] = useState<DraftBudgetStrings>(() =>
    buildDraftFromBudgets(budgets)
  );
  const [errors, setErrors] = useState<DraftBudgetErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    setDraft(buildDraftFromBudgets(budgets));
    setErrors({});
  }, [isOpen, budgets]);

  const dialogRef = useModalAccessibility({ isOpen, onClose });

  const plannedSummary = useMemo(() => {
    let totalCents = 0;
    let count = 0;
    for (const category of EXPENSE_CATEGORIES) {
      const result = validateBudgetAmount(draft[category]);
      if (result.valid && result.value !== undefined) {
        totalCents += Math.round((result.value + Number.EPSILON) * 100);
        count += 1;
      }
    }
    return {
      total: totalCents / 100,
      count,
    };
  }, [draft]);

  if (!isOpen) return null;

  const handleFieldChange = (category: ExpenseCategory, rawValue: string) => {
    setDraft((prev) => ({ ...prev, [category]: rawValue }));
    const validation = validateBudgetAmount(rawValue);
    setErrors((prev) => {
      const next = { ...prev };
      if (validation.valid) {
        delete next[category];
      } else {
        next[category] = validation.error;
      }
      return next;
    });
  };

  const handleFieldBlur = (category: ExpenseCategory) => {
    const validation = validateBudgetAmount(draft[category]);
    setErrors((prev) => {
      const next = { ...prev };
      if (validation.valid) {
        delete next[category];
      } else {
        next[category] = validation.error;
      }
      return next;
    });
  };

  const handleClearAll = () => {
    const empty = {} as DraftBudgetStrings;
    for (const category of EXPENSE_CATEGORIES) {
      empty[category] = "";
    }
    setDraft(empty);
    setErrors({});
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const nextErrors: DraftBudgetErrors = {};
    const nextBudgets: CategoryBudgetMap = {};

    for (const category of EXPENSE_CATEGORIES) {
      const validation = validateBudgetAmount(draft[category]);
      if (!validation.valid) {
        nextErrors[category] = validation.error;
      } else if (validation.value !== undefined) {
        nextBudgets[category] = validation.value;
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const saved = onSave(nextBudgets);
    if (saved) {
      onClose();
    }
  };

  const hasAnyDraftValue = EXPENSE_CATEGORIES.some(
    (category) => draft[category].trim() !== ""
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="budget-settings-title"
              className="text-lg font-semibold text-slate-900"
            >
              Monthly Category Budgets
            </h2>
            <p className="text-xs text-slate-500">
              Set monthly USD limits per category. Leave blank to remove a limit.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="max-h-[60vh] space-y-3.5 overflow-y-auto px-6 py-5">
            {EXPENSE_CATEGORIES.map((category) => {
              const style = CATEGORY_STYLES[category];
              const inputId = `budget-limit-${category.toLowerCase()}`;
              const fieldError = errors[category];

              return (
                <div
                  key={category}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <label
                      htmlFor={inputId}
                      className="flex items-center gap-2.5 text-sm font-medium text-slate-800"
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${style.borderClass} ${style.bgClass} ${style.textClass}`}
                      >
                        <CategoryIcon category={category} className="h-4 w-4" />
                      </span>
                      <span>{category}</span>
                    </label>

                    <div className="relative w-full sm:w-44">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                        <DollarSign className="h-4 w-4" />
                      </div>
                      <input
                        id={inputId}
                        type="text"
                        inputMode="decimal"
                        placeholder="No limit"
                        value={draft[category]}
                        onChange={(e) =>
                          handleFieldChange(category, e.target.value)
                        }
                        onBlur={() => handleFieldBlur(category)}
                        aria-invalid={Boolean(fieldError)}
                        aria-describedby={
                          fieldError ? `${inputId}-error` : undefined
                        }
                        className={`block w-full rounded-xl border bg-white py-2 pl-9 pr-3 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          fieldError
                            ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                            : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                        }`}
                      />
                    </div>
                  </div>

                  {fieldError && (
                    <p
                      id={`${inputId}-error`}
                      className="mt-1.5 text-xs font-medium text-rose-600"
                    >
                      {fieldError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 text-xs text-slate-600">
              <span>
                Planned monthly total ({plannedSummary.count}{" "}
                {plannedSummary.count === 1 ? "category" : "categories"}):
              </span>
              <span className="text-sm font-semibold text-slate-900">
                {formatCurrency(plannedSummary.total)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleClearAll}
                disabled={!hasAnyDraftValue}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear all</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Save Budgets
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
