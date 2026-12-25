"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  Check,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Filter,
  Info,
  RotateCcw,
  X,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CATEGORY_STYLES } from "@/lib/constants";
import {
  buildExportFilename,
  computeExportSummary,
  DEFAULT_EXPORT_FILTERS,
  ExportFilterCriteria,
  ExportFormat,
  filterExpensesForExport,
  formatFileSize,
  generateExport,
  triggerBrowserDownload,
  validateExportFilters,
} from "@/lib/export";
import { formatCurrency, getTodayISO } from "@/lib/format";
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseFilters,
  SortOption,
} from "@/types/expense";

interface ExportModalProps {
  isOpen: boolean;
  expenses: Expense[];
  activeViewFilters: ExpenseFilters;
  onClose: () => void;
  onExportSuccess: (message: string) => void;
  onExportError: (message: string) => void;
}

const FORMAT_OPTIONS: Array<{
  id: ExportFormat;
  label: string;
  badge: string;
  description: string;
  icon: typeof FileSpreadsheet;
}> = [
  {
    id: "csv",
    label: "CSV",
    badge: "Spreadsheet",
    description: "Compatible with Excel, Numbers, and Google Sheets",
    icon: FileSpreadsheet,
  },
  {
    id: "json",
    label: "JSON",
    badge: "Structured",
    description: "Machine-readable dataset with full metadata & summaries",
    icon: FileJson,
  },
  {
    id: "pdf",
    label: "PDF",
    badge: "Report",
    description: "Formatted financial report ready for sharing or printing",
    icon: FileText,
  },
];

function getDateOffsetISO(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthStartISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
}

function buildInitialExportFilters(
  viewFilters: ExpenseFilters
): { filters: ExportFilterCriteria; syncedFromView: boolean } {
  const hasRelevantViewFilter =
    viewFilters.category !== "All" ||
    viewFilters.startDate !== "" ||
    viewFilters.endDate !== "";

  if (!hasRelevantViewFilter) {
    return {
      filters: {
        ...DEFAULT_EXPORT_FILTERS,
        sortBy: viewFilters.sortBy,
      },
      syncedFromView: false,
    };
  }

  return {
    filters: {
      scope: "filtered",
      startDate: viewFilters.startDate,
      endDate: viewFilters.endDate,
      categories: viewFilters.category === "All" ? [] : [viewFilters.category],
      sortBy: viewFilters.sortBy,
    },
    syncedFromView: true,
  };
}

export function ExportModal({
  isOpen,
  expenses,
  activeViewFilters,
  onClose,
  onExportSuccess,
  onExportError,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [filters, setFilters] = useState<ExportFilterCriteria>(DEFAULT_EXPORT_FILTERS);
  const [includeSummary, setIncludeSummary] = useState(true);
  const [customFilename, setCustomFilename] = useState("");
  const [syncedFromView, setSyncedFromView] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Sync initial export filters whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    const initial = buildInitialExportFilters(activeViewFilters);
    setFilters(initial.filters);
    setSyncedFromView(initial.syncedFromView);
    setCustomFilename("");
    setExportError(null);
    setIsExporting(false);
  }, [isOpen, activeViewFilters]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const validationErrors = useMemo(
    () => validateExportFilters(filters),
    [filters]
  );

  const hasValidationErrors = validationErrors.length > 0;

  const matchingExpenses = useMemo(() => {
    if (hasValidationErrors) return [];
    return filterExpensesForExport(expenses, filters);
  }, [expenses, filters, hasValidationErrors]);

  const previewSummary = useMemo(
    () => computeExportSummary(matchingExpenses),
    [matchingExpenses]
  );

  const previewFilename = useMemo(
    () =>
      buildExportFilename({
        format,
        filters,
        customFilename,
      }),
    [format, filters, customFilename]
  );

  if (!isOpen) return null;

  const isEmptySource = expenses.length === 0;
  const isEmptyMatch = !isEmptySource && !hasValidationErrors && matchingExpenses.length === 0;
  const canSubmit = !isEmptySource && !hasValidationErrors && !isEmptyMatch && !isExporting;

  const startDateError = validationErrors.find((e) => e.field === "startDate")?.message;
  const endDateError = validationErrors.find((e) => e.field === "endDate")?.message;

  const handleToggleCategory = (category: ExpenseCategory) => {
    setExportError(null);
    setFilters((prev) => {
      const exists = prev.categories.includes(category);
      const nextCategories = exists
        ? prev.categories.filter((c) => c !== category)
        : [...prev.categories, category];
      return { ...prev, categories: nextCategories };
    });
  };

  const applyDatePreset = (preset: "all" | "this-month" | "30d" | "90d") => {
    setExportError(null);
    const today = getTodayISO();
    if (preset === "all") {
      setFilters((prev) => ({ ...prev, startDate: "", endDate: "" }));
    } else if (preset === "this-month") {
      setFilters((prev) => ({
        ...prev,
        startDate: getMonthStartISO(),
        endDate: today,
      }));
    } else if (preset === "30d") {
      setFilters((prev) => ({
        ...prev,
        startDate: getDateOffsetISO(30),
        endDate: today,
      }));
    } else {
      setFilters((prev) => ({
        ...prev,
        startDate: getDateOffsetISO(90),
        endDate: today,
      }));
    }
  };

  const handleResetFilters = () => {
    setExportError(null);
    setSyncedFromView(false);
    setFilters((prev) => ({
      ...prev,
      startDate: "",
      endDate: "",
      categories: [],
    }));
  };

  const handleExport = () => {
    setExportError(null);
    setIsExporting(true);

    try {
      const result = generateExport(expenses, {
        format,
        filters,
        includeSummary,
        customFilename,
      });

      if (!result.ok) {
        setExportError(result.error);
        onExportError(result.error);
        return;
      }

      const downloadResult = triggerBrowserDownload(result.payload);
      if (!downloadResult.ok) {
        setExportError(downloadResult.error);
        onExportError(downloadResult.error);
        return;
      }

      onExportSuccess(
        `Exported ${result.payload.expenseCount} ${
          result.payload.expenseCount === 1 ? "expense" : "expenses"
        } to ${result.payload.filename} (${formatFileSize(result.payload.sizeBytes)}).`
      );
      onClose();
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? `Export failed: ${err.message}`
          : "An unexpected error occurred during export.";
      setExportError(message);
      onExportError(message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="export-modal-title"
                className="text-lg font-semibold text-slate-900"
              >
                Export Expenses
              </h2>
              <p className="text-xs text-slate-500">
                Download your transactions and financial summaries as CSV, JSON,
                or PDF.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close export modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Runtime Error Banner */}
          {exportError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p className="flex-1">{exportError}</p>
            </div>
          )}

          {/* Empty Dataset Banner (when no expenses exist at all) */}
          {isEmptySource && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">No expenses available to export</p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Add at least one expense or load sample data from the footer
                  before generating an export file.
                </p>
              </div>
            </div>
          )}

          {/* Step 1: Format Selector */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              1. Export Format
            </span>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {FORMAT_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = format === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setFormat(option.id);
                      setExportError(null);
                    }}
                    aria-pressed={isSelected}
                    className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`h-4 w-4 ${
                            isSelected ? "text-indigo-600" : "text-slate-500"
                          }`}
                        />
                        <span className="text-sm font-semibold text-slate-900">
                          {option.label}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isSelected
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {option.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Scope & Filters */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                2. Data Scope
              </span>
              {syncedFromView && filters.scope === "filtered" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                  <Filter className="h-3 w-3" />
                  Pre-filled from active filters
                </span>
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setExportError(null);
                  setFilters((prev) => ({ ...prev, scope: "all" }));
                }}
                aria-pressed={filters.scope === "all"}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  filters.scope === "all"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Expenses ({expenses.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportError(null);
                  setFilters((prev) => ({ ...prev, scope: "filtered" }));
                }}
                aria-pressed={filters.scope === "filtered"}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  filters.scope === "filtered"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Filter by Date &amp; Category
              </button>
            </div>

            {filters.scope === "filtered" && (
              <div className="mt-3 space-y-4 rounded-xl border border-slate-200/90 bg-slate-50/50 p-4">
                {/* Date Range */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Date Range
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { id: "all", label: "All dates" },
                          { id: "this-month", label: "This month" },
                          { id: "30d", label: "Last 30d" },
                          { id: "90d", label: "Last 90d" },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyDatePreset(preset.id)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="export-start-date"
                        className="block text-xs text-slate-500"
                      >
                        From date
                      </label>
                      <div className="relative mt-1">
                        <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          id="export-start-date"
                          type="date"
                          value={filters.startDate}
                          onChange={(e) => {
                            setExportError(null);
                            setFilters((prev) => ({
                              ...prev,
                              startDate: e.target.value,
                            }));
                          }}
                          aria-invalid={Boolean(startDateError)}
                          className={`w-full rounded-xl border bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:ring-2 ${
                            startDateError
                              ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                              : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                          }`}
                        />
                      </div>
                      {startDateError && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {startDateError}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="export-end-date"
                        className="block text-xs text-slate-500"
                      >
                        To date
                      </label>
                      <div className="relative mt-1">
                        <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          id="export-end-date"
                          type="date"
                          value={filters.endDate}
                          onChange={(e) => {
                            setExportError(null);
                            setFilters((prev) => ({
                              ...prev,
                              endDate: e.target.value,
                            }));
                          }}
                          aria-invalid={Boolean(endDateError)}
                          className={`w-full rounded-xl border bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:ring-2 ${
                            endDateError
                              ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                              : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                          }`}
                        />
                      </div>
                      {endDateError && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {endDateError}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Categories */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Categories{" "}
                      <span className="font-normal text-slate-500">
                        (
                        {filters.categories.length === 0
                          ? "All included"
                          : `${filters.categories.length} selected`}
                        )
                      </span>
                    </span>
                    {(filters.categories.length > 0 ||
                      filters.startDate ||
                      filters.endDate) && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset filters
                      </button>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, categories: [] }))
                      }
                      aria-pressed={filters.categories.length === 0}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                        filters.categories.length === 0
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {filters.categories.length === 0 && (
                        <Check className="h-3 w-3" />
                      )}
                      All Categories
                    </button>
                    {EXPENSE_CATEGORIES.map((category) => {
                      const style = CATEGORY_STYLES[category];
                      const isSelected = filters.categories.includes(category);
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => handleToggleCategory(category)}
                          aria-pressed={isSelected}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                            isSelected
                              ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/20"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: style.hex }}
                            aria-hidden="true"
                          />
                          <CategoryIcon
                            category={category}
                            className="h-3.5 w-3.5"
                          />
                          <span>{category}</span>
                          {isSelected && <Check className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Options & Filename */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="export-sort-order"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Sort Order
              </label>
              <div className="relative mt-2">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  id="export-sort-order"
                  value={filters.sortBy}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      sortBy: e.target.value as SortOption,
                    }))
                  }
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="date-desc">Newest first</option>
                  <option value="date-asc">Oldest first</option>
                  <option value="amount-desc">Highest amount</option>
                  <option value="amount-asc">Lowest amount</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="export-custom-filename"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Custom Filename <span className="font-normal normal-case text-slate-400">(optional)</span>
              </label>
              <input
                id="export-custom-filename"
                type="text"
                value={customFilename}
                onChange={(e) => setCustomFilename(e.target.value)}
                placeholder="Auto-generated if left blank"
                maxLength={80}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Summary toggle */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 transition hover:bg-slate-50/70">
            <input
              type="checkbox"
              checked={includeSummary}
              onChange={(e) => setIncludeSummary(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <span className="block text-sm font-medium text-slate-900">
                Include financial summary &amp; category breakdown
              </span>
              <span className="block text-xs text-slate-500">
                Adds totals, average/min/max amounts, date coverage, and
                per-category spending totals to your exported file.
              </span>
            </div>
          </label>

          {/* Live Export Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Export Preview
              </span>
              <span
                className="max-w-full truncate rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200"
                title={previewFilename}
              >
                {previewFilename}
              </span>
            </div>

            {isEmptyMatch ? (
              <div className="mt-3 flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50/80 p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-amber-900">
                  No expenses match the selected date range and category filters.
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                  >
                    Reset filters
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, scope: "all" }))
                    }
                    className="rounded-lg bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-amber-800"
                  >
                    Export all
                  </button>
                </div>
              </div>
            ) : hasValidationErrors ? (
              <p className="mt-2.5 text-xs font-medium text-rose-600">
                Fix the highlighted filter error above to preview and export your
                data.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                  <span className="block text-[11px] text-slate-500">
                    Records
                  </span>
                  <span className="mt-0.5 block text-sm font-bold text-slate-900">
                    {previewSummary.totalExpenses}
                  </span>
                </div>
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                  <span className="block text-[11px] text-slate-500">
                    Total Spending
                  </span>
                  <span className="mt-0.5 block text-sm font-bold text-slate-900">
                    {formatCurrency(previewSummary.totalAmount)}
                  </span>
                </div>
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                  <span className="block text-[11px] text-slate-500">
                    Average
                  </span>
                  <span className="mt-0.5 block text-sm font-bold text-slate-900">
                    {formatCurrency(previewSummary.averageAmount)}
                  </span>
                </div>
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                  <span className="block text-[11px] text-slate-500">
                    Top Category
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-bold text-slate-900">
                    {previewSummary.topCategory?.category ?? "—"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/40 px-6 py-4">
          <p className="text-xs text-slate-500">
            {canSubmit
              ? `Ready to export ${previewSummary.totalExpenses} ${
                  previewSummary.totalExpenses === 1 ? "expense" : "expenses"
                } as ${format.toUpperCase()}.`
              : "Adjust your selection to enable export."}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={!canSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>
                {isExporting
                  ? "Exporting..."
                  : `Download ${format.toUpperCase()}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
