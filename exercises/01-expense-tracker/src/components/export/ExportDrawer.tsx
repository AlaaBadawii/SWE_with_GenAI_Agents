"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Code2,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  RotateCcw,
  Table2,
  X,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CATEGORY_STYLES } from "@/lib/constants";
import {
  EXPORT_FORMATS,
  ExportConfig,
  ExportFormat,
  ExportResult,
  buildExportArtifact,
  computeExportSummary,
  executeExport,
  filterExpensesForExport,
  formatBytes,
  sanitizeFilename,
} from "@/lib/export";
import { formatCurrency, formatDisplayDate, getTodayISO } from "@/lib/format";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";

interface ExportDrawerProps {
  isOpen: boolean;
  expenses: Expense[];
  onClose: () => void;
  onExportComplete: (result: ExportResult) => void;
  onExportError: (message: string) => void;
}

const PREVIEW_ROW_LIMIT = 50;

function getDateOffsetISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function getMonthStartISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function getYearStartISO(): string {
  return `${new Date().getFullYear()}-01-01`;
}

function createDefaultConfig(): ExportConfig {
  return {
    format: "csv",
    startDate: "",
    endDate: "",
    categories: [...EXPENSE_CATEGORIES],
    filename: `ledgerflow-expenses-${getTodayISO()}`,
    includeSummaryRow: true,
  };
}

export function ExportDrawer({
  isOpen,
  expenses,
  onClose,
  onExportComplete,
  onExportError,
}: ExportDrawerProps) {
  const [config, setConfig] = useState<ExportConfig>(createDefaultConfig);
  const [previewMode, setPreviewMode] = useState<"table" | "raw">("table");
  const [isExporting, setIsExporting] = useState(false);
  const [lastExported, setLastExported] = useState<ExportResult | null>(null);

  // Reset transient status when opening
  useEffect(() => {
    if (!isOpen) return;
    setIsExporting(false);
    setLastExported(null);
  }, [isOpen]);

  // Escape key closes drawer unless actively exporting
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isExporting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isExporting, onClose]);

  const dateRangeInvalid =
    Boolean(config.startDate) &&
    Boolean(config.endDate) &&
    config.startDate > config.endDate;

  // Count per category under current date range (helps power users see where data lives)
  const dateScopedCategoryCounts = useMemo(() => {
    const dateScoped = filterExpensesForExport(expenses, {
      startDate: dateRangeInvalid ? "" : config.startDate,
      endDate: dateRangeInvalid ? "" : config.endDate,
      categories: [...EXPENSE_CATEGORIES],
    });
    return computeExportSummary(dateScoped).categoryCounts;
  }, [expenses, config.startDate, config.endDate, dateRangeInvalid]);

  const filteredExpenses = useMemo(() => {
    if (dateRangeInvalid) return [];
    return filterExpensesForExport(expenses, config);
  }, [expenses, config, dateRangeInvalid]);

  const summary = useMemo(
    () => computeExportSummary(filteredExpenses),
    [filteredExpenses]
  );

  // Compute live artifact preview & exact file size
  const artifactPreview = useMemo(() => {
    if (!isOpen || dateRangeInvalid || filteredExpenses.length === 0) {
      return null;
    }
    return buildExportArtifact(expenses, config);
  }, [isOpen, dateRangeInvalid, filteredExpenses.length, expenses, config]);

  if (!isOpen) return null;

  const activeFormatMeta =
    EXPORT_FORMATS.find((f) => f.id === config.format) ?? EXPORT_FORMATS[0];
  const resolvedFilename = `${sanitizeFilename(config.filename)}${
    activeFormatMeta.extension
  }`;

  const toggleCategory = (category: ExpenseCategory) => {
    setLastExported(null);
    setConfig((prev) => {
      const exists = prev.categories.includes(category);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== category)
          : [...prev.categories, category],
      };
    });
  };

  const applyDatePreset = (
    preset: "all" | "this-month" | "30d" | "90d" | "ytd"
  ) => {
    setLastExported(null);
    const today = getTodayISO();
    if (preset === "all") {
      setConfig((prev) => ({ ...prev, startDate: "", endDate: "" }));
    } else if (preset === "this-month") {
      setConfig((prev) => ({
        ...prev,
        startDate: getMonthStartISO(),
        endDate: today,
      }));
    } else if (preset === "30d") {
      setConfig((prev) => ({
        ...prev,
        startDate: getDateOffsetISO(30),
        endDate: today,
      }));
    } else if (preset === "90d") {
      setConfig((prev) => ({
        ...prev,
        startDate: getDateOffsetISO(90),
        endDate: today,
      }));
    } else {
      setConfig((prev) => ({
        ...prev,
        startDate: getYearStartISO(),
        endDate: today,
      }));
    }
  };

  const handleReset = () => {
    setConfig(createDefaultConfig());
    setLastExported(null);
  };

  const handleExport = async () => {
    if (dateRangeInvalid || filteredExpenses.length === 0 || isExporting) return;
    setIsExporting(true);
    setLastExported(null);
    try {
      const result = await executeExport(expenses, config);
      setLastExported(result);
      onExportComplete(result);
    } catch {
      onExportError("Export failed while generating the file. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const renderFormatIcon = (format: ExportFormat) => {
    switch (format) {
      case "csv":
        return <FileSpreadsheet className="h-5 w-5" />;
      case "json":
        return <FileJson className="h-5 w-5" />;
      case "pdf":
        return <FileText className="h-5 w-5" />;
    }
  };

  const previewRows = filteredExpenses.slice(0, PREVIEW_ROW_LIMIT);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExporting) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-5xl flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="export-drawer-title"
                className="text-lg font-semibold text-slate-900"
              >
                Export Expense Report
              </h2>
              <p className="text-xs text-slate-500">
                Configure format, date range, categories, and preview records
                before downloading.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isExporting}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              aria-label="Close export drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Main Split Content */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* Left Pane: Export Configuration */}
          <div className="space-y-6 border-b border-slate-200 bg-slate-50/60 p-6 lg:col-span-5 lg:overflow-y-auto lg:border-b-0 lg:border-r">
            {/* 1. Format Selection */}
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                1. Export Format
              </h3>
              <div className="mt-2.5 space-y-2">
                {EXPORT_FORMATS.map((fmt) => {
                  const selected = config.format === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      disabled={isExporting}
                      onClick={() => {
                        setLastExported(null);
                        setConfig((prev) => ({ ...prev, format: fmt.id }));
                      }}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-indigo-500 bg-white ring-2 ring-indigo-500/20"
                          : "border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          selected
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {renderFormatIcon(fmt.id)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {fmt.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              selected
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {fmt.extension}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {fmt.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2. Date Range Filter */}
            <section>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  2. Date Range
                </h3>
                {(config.startDate || config.endDate) && (
                  <button
                    type="button"
                    onClick={() => applyDatePreset("all")}
                    className="text-xs font-medium text-indigo-600 hover:underline"
                  >
                    Clear dates
                  </button>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="export-start-date"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Start Date
                  </label>
                  <input
                    id="export-start-date"
                    type="date"
                    disabled={isExporting}
                    value={config.startDate}
                    onChange={(e) => {
                      setLastExported(null);
                      setConfig((prev) => ({
                        ...prev,
                        startDate: e.target.value,
                      }));
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="export-end-date"
                    className="block text-xs font-medium text-slate-600"
                  >
                    End Date
                  </label>
                  <input
                    id="export-end-date"
                    type="date"
                    disabled={isExporting}
                    value={config.endDate}
                    onChange={(e) => {
                      setLastExported(null);
                      setConfig((prev) => ({
                        ...prev,
                        endDate: e.target.value,
                      }));
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {dateRangeInvalid && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  Start date must be on or before end date.
                </p>
              )}

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All Dates" },
                    { id: "this-month", label: "This Month" },
                    { id: "30d", label: "Last 30d" },
                    { id: "90d", label: "Last 90d" },
                    { id: "ytd", label: "This Year" },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isExporting}
                    onClick={() => applyDatePreset(preset.id)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </section>

            {/* 3. Category Filter */}
            <section>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Filter className="h-3.5 w-3.5" />
                  3. Categories ({config.categories.length}/
                  {EXPENSE_CATEGORIES.length})
                </h3>
                <div className="flex items-center gap-2 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setLastExported(null);
                      setConfig((prev) => ({
                        ...prev,
                        categories: [...EXPENSE_CATEGORIES],
                      }));
                    }}
                    className="text-indigo-600 hover:underline"
                  >
                    All
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLastExported(null);
                      setConfig((prev) => ({ ...prev, categories: [] }));
                    }}
                    className="text-slate-500 hover:text-slate-800 hover:underline"
                  >
                    None
                  </button>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {EXPENSE_CATEGORIES.map((category) => {
                  const selected = config.categories.includes(category);
                  const style = CATEGORY_STYLES[category];
                  const count = dateScopedCategoryCounts[category] ?? 0;

                  return (
                    <button
                      key={category}
                      type="button"
                      disabled={isExporting}
                      onClick={() => toggleCategory(category)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                        selected
                          ? `${style.borderClass} ${style.bgClass} ${style.textClass}`
                          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? "border-current bg-white/80"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                        <span className="truncate">{category}</span>
                      </span>
                      <span className="ml-1.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 4. Filename & Options */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                4. File Options
              </h3>

              <div>
                <label
                  htmlFor="export-filename"
                  className="block text-xs font-medium text-slate-600"
                >
                  Custom Filename
                </label>
                <div className="mt-1 flex overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                  <input
                    id="export-filename"
                    type="text"
                    disabled={isExporting}
                    value={config.filename}
                    onChange={(e) => {
                      setLastExported(null);
                      setConfig((prev) => ({
                        ...prev,
                        filename: e.target.value,
                      }));
                    }}
                    placeholder="expense-report"
                    className="w-full px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <span className="flex items-center border-l border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-500">
                    {activeFormatMeta.extension}
                  </span>
                </div>
              </div>

              {config.format !== "json" && (
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">
                      Include total summary row
                    </p>
                    <p className="text-slate-500">
                      Append record count & total spending at the bottom
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.includeSummaryRow}
                    disabled={isExporting}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        includeSummaryRow: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </label>
              )}
            </section>
          </div>

          {/* Right Pane: Export Summary & Live Preview */}
          <div className="flex flex-col p-6 lg:col-span-7 lg:overflow-hidden">
            {/* Export Summary KPI Strip */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Records to Export
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {summary.recordCount}
                  <span className="ml-1 text-xs font-medium text-slate-400">
                    / {expenses.length}
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Total Amount
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                  {formatCurrency(summary.totalAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Est. File Size
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {artifactPreview ? formatBytes(artifactPreview.byteSize) : "0 B"}
                </p>
              </div>
            </div>

            {/* Preview Toolbar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Data Preview
                </h3>
                <p className="text-xs text-slate-500">
                  {summary.recordCount > PREVIEW_ROW_LIMIT
                    ? `Showing first ${PREVIEW_ROW_LIMIT} of ${summary.recordCount} matching records`
                    : `Live preview of all ${summary.recordCount} matching ${
                        summary.recordCount === 1 ? "record" : "records"
                      }`}
                </p>
              </div>

              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode("table")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition ${
                    previewMode === "table"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("raw")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition ${
                    previewMode === "raw"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  {config.format.toUpperCase()} Output
                </button>
              </div>
            </div>

            {/* Preview Body */}
            <div className="mt-3 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {dateRangeInvalid ? (
                <div className="flex h-64 flex-col items-center justify-center p-6 text-center">
                  <AlertCircle className="h-8 w-8 text-rose-500" />
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    Invalid date range
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Adjust your start and end dates so start date comes first.
                  </p>
                </div>
              ) : filteredExpenses.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center p-6 text-center">
                  <Filter className="h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    No expenses match these filters
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Select at least one category or widen your date range to
                    preview data.
                  </p>
                </div>
              ) : previewMode === "table" ? (
                <div className="max-h-[420px] overflow-auto lg:h-full lg:max-h-none">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Category</th>
                        <th className="px-4 py-2.5">Description</th>
                        <th className="px-4 py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewRows.map((expense) => {
                        const style = CATEGORY_STYLES[expense.category];
                        return (
                          <tr key={expense.id} className="hover:bg-slate-50/70">
                            <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-600">
                              {formatDisplayDate(expense.date)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.borderClass} ${style.bgClass} ${style.textClass}`}
                              >
                                <CategoryIcon
                                  category={expense.category}
                                  className="h-3 w-3"
                                />
                                {expense.category}
                              </span>
                            </td>
                            <td className="max-w-[220px] truncate px-4 py-2.5 text-slate-800">
                              {expense.description}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                              {formatCurrency(expense.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : config.format === "pdf" ? (
                <div className="flex h-full flex-col justify-between bg-slate-50 p-5">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="rounded-lg bg-indigo-600 px-4 py-3 text-white">
                      <p className="text-sm font-bold">
                        LedgerFlow Expense Report
                      </p>
                      <p className="text-[11px] text-indigo-100">
                        {config.startDate || config.endDate
                          ? `Date filter: ${config.startDate || "Start"} to ${
                              config.endDate || "Present"
                            }`
                          : "All recorded dates"}{" "}
                        • {summary.recordCount} records
                      </p>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-slate-50 p-2">
                        <p className="text-[10px] font-semibold text-slate-500">
                          RECORDS
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          {summary.recordCount}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 p-2">
                        <p className="text-[10px] font-semibold text-slate-500">
                          TOTAL
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          {formatCurrency(summary.totalAmount)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 p-2">
                        <p className="text-[10px] font-semibold text-slate-500">
                          AVERAGE
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          {formatCurrency(summary.averageAmount)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 text-xs text-slate-500">
                      Print-ready multi-page PDF document with formatted table
                      headers, zebra-striped rows, category summary, and page
                      numbers.
                    </p>
                  </div>
                </div>
              ) : (
                <pre className="max-h-[420px] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200 lg:h-full lg:max-h-none">
                  {artifactPreview?.rawPreview ?? ""}
                </pre>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2 text-xs">
            {lastExported ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Downloaded {lastExported.filename} ({lastExported.recordCount}{" "}
                records, {formatBytes(lastExported.byteSize)})
              </span>
            ) : (
              <span className="text-slate-600">
                Output file:{" "}
                <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                  {resolvedFilename}
                </code>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isExporting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={
                isExporting || dateRangeInvalid || filteredExpenses.length === 0
              }
              className="inline-flex min-w-[170px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating {config.format.toUpperCase()}...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>
                    Export {summary.recordCount}{" "}
                    {summary.recordCount === 1 ? "Record" : "Records"}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
