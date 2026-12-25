"use client";

import type { ExportSummary } from "@/lib/export";
import { formatCurrency } from "@/lib/format";

interface ExportPreviewPanelProps {
  previewFilename: string;
  isEmptyMatch: boolean;
  hasValidationErrors: boolean;
  previewSummary: ExportSummary;
  onResetFilters: () => void;
  onExportAll: () => void;
}

export function ExportPreviewPanel({
  previewFilename,
  isEmptyMatch,
  hasValidationErrors,
  previewSummary,
  onResetFilters,
  onExportAll,
}: ExportPreviewPanelProps) {
  return (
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
              onClick={onResetFilters}
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={onExportAll}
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
            <span className="block text-[11px] text-slate-500">Records</span>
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
            <span className="block text-[11px] text-slate-500">Average</span>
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
  );
}
