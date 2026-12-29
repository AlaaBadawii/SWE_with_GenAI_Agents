"use client";

import { Calendar, Filter, RotateCcw } from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { EXPENSE_CATEGORIES, ExpenseCategory } from "@/types/expense";
import { AnalyticsFilters, DateRangePreset } from "@/types/analytics";
import { CategoryIcon } from "@/components/CategoryIcon";

interface AnalyticsFiltersBarProps {
  filters: AnalyticsFilters;
  onChange: (next: AnalyticsFilters) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  isInvalidDateRange: boolean;
}

const DATE_PRESETS: Array<{ id: DateRangePreset; label: string }> = [
  { id: "all", label: "All time" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "this-month", label: "This month" },
  { id: "last-month", label: "Last month" },
  { id: "90d", label: "90D" },
  { id: "ytd", label: "YTD" },
];

export function AnalyticsFiltersBar({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
  isInvalidDateRange,
}: AnalyticsFiltersBarProps) {
  const handlePresetClick = (preset: DateRangePreset) => {
    onChange({
      ...filters,
      preset,
      startDate: "",
      endDate: "",
    });
  };

  const handleDateChange = (field: "startDate" | "endDate", value: string) => {
    const nextStart = field === "startDate" ? value : filters.startDate;
    const nextEnd = field === "endDate" ? value : filters.endDate;
    const nextPreset: DateRangePreset =
      nextStart || nextEnd ? "custom" : "all";
    onChange({
      ...filters,
      preset: nextPreset,
      startDate: nextStart,
      endDate: nextEnd,
    });
  };

  const handleToggleCategory = (category: ExpenseCategory) => {
    const exists = filters.categories.includes(category);
    const nextCategories = exists
      ? filters.categories.filter((c) => c !== category)
      : [...filters.categories, category];
    onChange({
      ...filters,
      categories: nextCategories,
    });
  };

  const handleSelectAllCategories = () => {
    if (filters.categories.length === 0) return;
    onChange({ ...filters, categories: [] });
  };

  return (
    <section
      aria-label="Analytics Filters"
      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5"
    >
      {/* Row 1: Date Range Presets + Custom Dates */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            Period
          </span>
          <div
            role="group"
            aria-label="Date range presets"
            className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1"
          >
            {DATE_PRESETS.map((preset) => {
              const isActive = filters.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.id)}
                  aria-pressed={isActive}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    isActive
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Start/End Dates */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="analytics-start-date" className="sr-only">
              Analytics start date
            </label>
            <input
              id="analytics-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleDateChange("startDate", e.target.value)}
              aria-label="Analytics start date"
              title="Custom start date"
              className={`rounded-xl border bg-slate-50/60 px-2.5 py-1.5 text-xs text-slate-800 transition focus:bg-white focus:outline-none focus:ring-2 ${
                isInvalidDateRange
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
              }`}
            />
            <span className="text-xs text-slate-400">to</span>
            <label htmlFor="analytics-end-date" className="sr-only">
              Analytics end date
            </label>
            <input
              id="analytics-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleDateChange("endDate", e.target.value)}
              aria-label="Analytics end date"
              title="Custom end date"
              className={`rounded-xl border bg-slate-50/60 px-2.5 py-1.5 text-xs text-slate-800 transition focus:bg-white focus:outline-none focus:ring-2 ${
                isInvalidDateRange
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
              }`}
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100/80"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Category Filter Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <span className="mr-0.5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          Categories
        </span>

        <button
          type="button"
          onClick={handleSelectAllCategories}
          aria-pressed={filters.categories.length === 0}
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium transition ${
            filters.categories.length === 0
              ? "border-indigo-200 bg-indigo-50 text-indigo-700"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
          }`}
        >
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
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                isSelected
                  ? `${style.borderClass} ${style.bgClass} ${style.textClass} ring-2 ${style.ringClass}`
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <CategoryIcon category={category} className="h-3 w-3" />
              {category}
            </button>
          );
        })}
      </div>

      {isInvalidDateRange && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          Start date cannot be after end date. Adjust the custom range or click
          Reset.
        </p>
      )}
    </section>
  );
}
