"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, DollarSign, FileText, X } from "lucide-react";
import { resolveVisibleSuggestion } from "@/hooks/useCategorizer";
import { useModalAccessibility } from "@/hooks/useModalAccessibility";
import { CATEGORY_STYLES } from "@/lib/constants";
import { getTodayISO } from "@/lib/format";
import { hasFormErrors, validateExpenseForm } from "@/lib/validation";
import { CategorySuggestion } from "@/types/categorization";
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseFormErrors,
  ExpenseFormValues,
} from "@/types/expense";
import { CategoryIcon } from "./CategoryIcon";
import { CategorySuggestionChip } from "./CategorySuggestionChip";

interface ExpenseFormModalProps {
  isOpen: boolean;
  editingExpense: Expense | null;
  onClose: () => void;
  onSubmit: (values: {
    date: string;
    amount: number;
    category: ExpenseCategory;
    description: string;
  }) => void;
  suggestCategory?: (description: string) => CategorySuggestion | null;
  categorizationEnabled?: boolean;
}

const SUGGESTION_DEBOUNCE_MS = 150;

export function ExpenseFormModal({
  isOpen,
  editingExpense,
  onClose,
  onSubmit,
  suggestCategory,
  categorizationEnabled = false,
}: ExpenseFormModalProps) {
  const [values, setValues] = useState<ExpenseFormValues>({
    date: getTodayISO(),
    amount: "",
    category: "Food",
    description: "",
  });
  const [errors, setErrors] = useState<ExpenseFormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userHasSelectedCategory, setUserHasSelectedCategory] = useState(false);
  const [suggestionState, setSuggestionState] = useState<{
    forDescription: string;
    suggestion: CategorySuggestion | null;
  } | null>(null);
  const [dismissedState, setDismissedState] = useState<{
    category: ExpenseCategory;
    normalizedDesc: string;
  } | null>(null);
  const categoryButtonRefs = useRef<
    Partial<Record<ExpenseCategory, HTMLButtonElement | null>>
  >({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setValues({
        date: editingExpense.date,
        amount: editingExpense.amount.toFixed(2),
        category: editingExpense.category,
        description: editingExpense.description,
      });
      setUserHasSelectedCategory(true);
    } else {
      setValues({
        date: getTodayISO(),
        amount: "",
        category: "Food",
        description: "",
      });
      setUserHasSelectedCategory(false);
    }
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
    setSuggestionState(null);
    setDismissedState(null);
  }, [isOpen, editingExpense]);

  useEffect(() => {
    if (!isOpen || !categorizationEnabled || !suggestCategory) {
      setSuggestionState(null);
      return;
    }

    const currentDescription = values.description;
    const trimmed = currentDescription.trim();
    if (trimmed.length < 2) {
      setSuggestionState(null);
      return;
    }

    const timerId = window.setTimeout(() => {
      setSuggestionState({
        forDescription: currentDescription,
        suggestion: suggestCategory(currentDescription),
      });
    }, SUGGESTION_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isOpen, categorizationEnabled, suggestCategory, values.description]);

  const normalizedCurrentDesc = values.description.trim().toLowerCase();

  const visibleSuggestion = useMemo(
    () =>
      resolveVisibleSuggestion({
        enabled: categorizationEnabled,
        currentDescription: values.description,
        selectedCategory: values.category,
        userHasSelectedCategory,
        suggestionState,
        dismissedState,
      }),
    [
      categorizationEnabled,
      values.description,
      values.category,
      userHasSelectedCategory,
      suggestionState,
      dismissedState,
    ]
  );

  const dialogRef = useModalAccessibility({ isOpen, onClose });

  if (!isOpen) return null;

  const updateField = <K extends keyof ExpenseFormValues>(
    field: K,
    value: ExpenseFormValues[K]
  ) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field]) {
      setErrors(validateExpenseForm(next));
    }
  };

  const markTouched = (field: keyof ExpenseFormValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateExpenseForm(values));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateExpenseForm(values);
    setTouched({
      date: true,
      amount: true,
      category: true,
      description: true,
    });
    setErrors(validationErrors);
    if (hasFormErrors(validationErrors)) return;

    setIsSubmitting(true);
    onSubmit({
      date: values.date,
      amount: Number(values.amount.trim()),
      category: values.category,
      description: values.description.trim(),
    });
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl focus:outline-none"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="expense-form-title"
              className="text-lg font-semibold text-slate-900"
            >
              {editingExpense ? "Edit Expense" : "Add New Expense"}
            </h2>
            <p className="text-xs text-slate-500">
              {editingExpense
                ? "Update the details of your recorded transaction."
                : "Record a new expense with category and date."}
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
        <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
          {/* Amount & Date row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Amount */}
            <div>
              <label
                htmlFor="expense-amount"
                className="block text-sm font-medium text-slate-700"
              >
                Amount (USD) <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <DollarSign className="h-4 w-4" />
                </div>
                <input
                  id="expense-amount"
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={values.amount}
                  onChange={(e) => updateField("amount", e.target.value)}
                  onBlur={() => markTouched("amount")}
                  aria-invalid={Boolean(errors.amount)}
                  className={`block w-full rounded-xl border bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.amount
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
              </div>
              {errors.amount && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.amount}
                </p>
              )}
            </div>

            {/* Date Picker */}
            <div>
              <label
                htmlFor="expense-date"
                className="block text-sm font-medium text-slate-700"
              >
                Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Calendar className="h-4 w-4" />
                </div>
                <input
                  id="expense-date"
                  type="date"
                  value={values.date}
                  onChange={(e) => updateField("date", e.target.value)}
                  onBlur={() => markTouched("date")}
                  aria-invalid={Boolean(errors.date)}
                  className={`block w-full rounded-xl border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.date
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
              </div>
              {errors.date && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.date}
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="expense-description"
                className="block text-sm font-medium text-slate-700"
              >
                Description <span className="text-rose-500">*</span>
              </label>
              <span className="text-xs text-slate-400">
                {values.description.length}/140
              </span>
            </div>
            <div className="relative mt-1.5">
              <div className="pointer-events-none absolute left-3 top-3 text-slate-400">
                <FileText className="h-4 w-4" />
              </div>
              <textarea
                id="expense-description"
                rows={3}
                maxLength={140}
                placeholder="e.g., Weekly groceries at Trader Joe's"
                value={values.description}
                onChange={(e) => updateField("description", e.target.value)}
                onBlur={() => markTouched("description")}
                aria-invalid={Boolean(errors.description)}
                className={`block w-full resize-none rounded-xl border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.description
                    ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
            </div>
            {errors.description && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.description}
              </p>
            )}
          </div>

          {/* Category Selector */}
          <div>
            <span className="block text-sm font-medium text-slate-700">
              Category <span className="text-rose-500">*</span>
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {EXPENSE_CATEGORIES.map((category) => {
                const style = CATEGORY_STYLES[category];
                const isSelected = values.category === category;
                return (
                  <button
                    key={category}
                    ref={(el) => {
                      categoryButtonRefs.current[category] = el;
                    }}
                    type="button"
                    onClick={() => {
                      updateField("category", category);
                      setUserHasSelectedCategory(true);
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      isSelected
                        ? `${style.borderClass} ${style.bgClass} ${style.textClass} ring-2 ${style.ringClass}`
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <CategoryIcon category={category} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{category}</span>
                  </button>
                );
              })}
            </div>
            {errors.category && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.category}
              </p>
            )}
            <CategorySuggestionChip
              suggestion={visibleSuggestion}
              onApply={(suggestedCategory) => {
                if (
                  !visibleSuggestion ||
                  suggestionState?.forDescription !== values.description
                ) {
                  return;
                }
                updateField("category", suggestedCategory);
                setUserHasSelectedCategory(true);
                setDismissedState(null);
                // Preserve keyboard focus inside the Category grid after chip unmounts (IR-05)
                categoryButtonRefs.current[suggestedCategory]?.focus();
              }}
              onDismiss={() => {
                if (
                  visibleSuggestion &&
                  suggestionState?.forDescription === values.description
                ) {
                  setDismissedState({
                    category: visibleSuggestion.category,
                    normalizedDesc: normalizedCurrentDesc,
                  });
                  // Keep focus on the currently selected Category button so Tab continues naturally (IR-05)
                  categoryButtonRefs.current[values.category]?.focus();
                }
              }}
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {editingExpense ? "Save Changes" : "Add Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
