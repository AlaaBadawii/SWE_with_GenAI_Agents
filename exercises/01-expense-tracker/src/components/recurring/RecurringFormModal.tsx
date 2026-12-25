"use client";

import { useEffect, useState } from "react";
import { Calendar, DollarSign, FileText, Repeat, X } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useModalAccessibility } from "@/hooks/useModalAccessibility";
import { CATEGORY_STYLES } from "@/lib/constants";
import { getTodayISO } from "@/lib/format";
import {
  hasRecurringFormErrors,
  RECURRING_FREQUENCY_LABELS,
  validateRecurringForm,
} from "@/lib/recurring";
import { EXPENSE_CATEGORIES } from "@/types/expense";
import {
  RECURRING_FREQUENCIES,
  RecurringExpense,
  RecurringExpenseFormErrors,
  RecurringExpenseFormValues,
  RecurringExpenseInput,
} from "@/types/recurring";

interface RecurringFormModalProps {
  isOpen: boolean;
  editingItem: RecurringExpense | null;
  initialValues?: Partial<RecurringExpenseFormValues> | null;
  onClose: () => void;
  onSubmit: (input: RecurringExpenseInput) => boolean;
}

function buildFormState(
  editingItem: RecurringExpense | null,
  initialValues?: Partial<RecurringExpenseFormValues> | null
): RecurringExpenseFormValues {
  if (editingItem) {
    return {
      description: editingItem.description,
      amount: editingItem.amount.toFixed(2),
      category: editingItem.category,
      frequency: editingItem.frequency,
      startDate: editingItem.startDate,
      endDate: editingItem.endDate ?? "",
      isActive: editingItem.isActive,
    };
  }

  return {
    description: initialValues?.description ?? "",
    amount: initialValues?.amount ?? "",
    category: initialValues?.category ?? "Bills",
    frequency: initialValues?.frequency ?? "monthly",
    startDate: initialValues?.startDate ?? getTodayISO(),
    endDate: initialValues?.endDate ?? "",
    isActive: initialValues?.isActive ?? true,
  };
}

export function RecurringFormModal({
  isOpen,
  editingItem,
  initialValues,
  onClose,
  onSubmit,
}: RecurringFormModalProps) {
  const [values, setValues] = useState<RecurringExpenseFormValues>(() =>
    buildFormState(editingItem, initialValues)
  );
  const [errors, setErrors] = useState<RecurringExpenseFormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setValues(buildFormState(editingItem, initialValues));
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [isOpen, editingItem, initialValues]);

  const dialogRef = useModalAccessibility({ isOpen, onClose });

  if (!isOpen) return null;

  const updateField = <K extends keyof RecurringExpenseFormValues>(
    field: K,
    value: RecurringExpenseFormValues[K]
  ) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field] || (field === "startDate" && touched.endDate)) {
      setErrors(validateRecurringForm(next));
    }
  };

  const markTouched = (field: keyof RecurringExpenseFormValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateRecurringForm(values));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateRecurringForm(values);
    setTouched({
      description: true,
      amount: true,
      category: true,
      frequency: true,
      startDate: true,
      endDate: true,
    });
    setErrors(validationErrors);
    if (hasRecurringFormErrors(validationErrors)) return;

    setIsSubmitting(true);
    const trimmedEndDate = values.endDate.trim();
    const ok = onSubmit({
      description: values.description.trim(),
      amount: Number(values.amount.trim()),
      category: values.category,
      frequency: values.frequency,
      startDate: values.startDate,
      endDate: trimmedEndDate.length > 0 ? trimmedEndDate : null,
      isActive: values.isActive,
    });
    setIsSubmitting(false);
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recurring-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl focus:outline-none"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Repeat className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="recurring-form-title"
                className="text-lg font-semibold text-slate-900"
              >
                {editingItem ? "Edit Recurring Rule" : "Add Recurring Expense"}
              </h2>
              <p className="text-xs text-slate-500">
                {editingItem
                  ? "Update schedule, amount, or status for this recurring rule."
                  : "Schedule a repeating expense to track upcoming due dates."}
              </p>
            </div>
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
          {/* Description */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="recurring-description"
                className="block text-sm font-medium text-slate-700"
              >
                Description <span className="text-rose-500">*</span>
              </label>
              <span className="text-xs text-slate-400">
                {values.description.length}/140
              </span>
            </div>
            <div className="relative mt-1.5">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <FileText className="h-4 w-4" />
              </div>
              <input
                id="recurring-description"
                type="text"
                maxLength={140}
                placeholder="e.g., High-speed fiber internet"
                value={values.description}
                onChange={(e) => updateField("description", e.target.value)}
                onBlur={() => markTouched("description")}
                aria-invalid={Boolean(errors.description)}
                className={`block w-full rounded-xl border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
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

          {/* Amount */}
          <div>
            <label
              htmlFor="recurring-amount"
              className="block text-sm font-medium text-slate-700"
            >
              Amount (USD) <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <DollarSign className="h-4 w-4" />
              </div>
              <input
                id="recurring-amount"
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

          {/* Frequency Pills */}
          <div>
            <span className="block text-sm font-medium text-slate-700">
              Frequency <span className="text-rose-500">*</span>
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {RECURRING_FREQUENCIES.map((freq) => {
                const isSelected = values.frequency === freq;
                return (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => updateField("frequency", freq)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      isSelected
                        ? "border-indigo-300 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {RECURRING_FREQUENCY_LABELS[freq]}
                  </button>
                );
              })}
            </div>
            {errors.frequency && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.frequency}
              </p>
            )}
          </div>

          {/* Category Grid */}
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
                    type="button"
                    onClick={() => updateField("category", category)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      isSelected
                        ? `${style.borderClass} ${style.bgClass} ${style.textClass} ring-2 ${style.ringClass}`
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <CategoryIcon
                      category={category}
                      className="h-4 w-4 shrink-0"
                    />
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
          </div>

          {/* Start Date & End Date row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="recurring-start-date"
                className="block text-sm font-medium text-slate-700"
              >
                Start Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Calendar className="h-4 w-4" />
                </div>
                <input
                  id="recurring-start-date"
                  type="date"
                  value={values.startDate}
                  onChange={(e) => updateField("startDate", e.target.value)}
                  onBlur={() => markTouched("startDate")}
                  aria-invalid={Boolean(errors.startDate)}
                  className={`block w-full rounded-xl border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.startDate
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
              </div>
              {errors.startDate && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.startDate}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="recurring-end-date"
                className="block text-sm font-medium text-slate-700"
              >
                End Date{" "}
                <span className="text-xs font-normal text-slate-400">
                  (Optional)
                </span>
              </label>
              <div className="relative mt-1.5">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Calendar className="h-4 w-4" />
                </div>
                <input
                  id="recurring-end-date"
                  type="date"
                  value={values.endDate}
                  onChange={(e) => updateField("endDate", e.target.value)}
                  onBlur={() => markTouched("endDate")}
                  aria-invalid={Boolean(errors.endDate)}
                  className={`block w-full rounded-xl border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.endDate
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
              </div>
              {errors.endDate && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.endDate}
                </p>
              )}
            </div>
          </div>

          {/* Active Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
            <div>
              <label
                htmlFor="recurring-active-toggle"
                className="text-sm font-medium text-slate-800"
              >
                Rule Active
              </label>
              <p className="text-xs text-slate-500">
                Active rules count toward forecasts and appear as due.
              </p>
            </div>
            <input
              id="recurring-active-toggle"
              type="checkbox"
              checked={values.isActive}
              onChange={(e) => updateField("isActive", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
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
              {editingItem ? "Save Changes" : "Save Rule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
