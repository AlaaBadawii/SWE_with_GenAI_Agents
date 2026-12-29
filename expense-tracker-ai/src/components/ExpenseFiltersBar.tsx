"use client";

import { ArrowUpDown, Calendar, Filter, RotateCcw, Search, X } from "lucide-react";
import { getTodayISO } from "@/lib/format";
import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseFilters,
  SortOption,
} from "@/types/expense";

interface ExpenseFiltersBarProps {
  filters: ExpenseFilters;
  onChange: (next: ExpenseFilters) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

function getDateOffsetISO(daysAgo: number, todayISO: string = getTodayISO()): string {
  const [year, month, day] = todayISO.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day - daysAgo));
  const y = utcDate.getUTCFullYear();
  const m = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utcDate.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMonthStartISO(todayISO: string = getTodayISO()): string {
  return `${todayISO.slice(0, 7)}-01`;
}

export function ExpenseFiltersBar({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
}: ExpenseFiltersBarProps) {
  const applyPreset = (preset: "all" | "this-month" | "30d" | "90d") => {
    const today = getTodayISO();
    if (preset === "all") {
      onChange({ ...filters, startDate: "", endDate: "" });
    } else if (preset === "this-month") {
      onChange({ ...filters, startDate: getMonthStartISO(today), endDate: today });
    } else if (preset === "30d") {
      onChange({ ...filters, startDate: getDateOffsetISO(29, today), endDate: today });
    } else {
      onChange({ ...filters, startDate: getDateOffsetISO(89, today), endDate: today });
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        {/* Search */}
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search descriptions, categories, amounts..."
            aria-label="Search expenses"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: "" })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Category Select */}
        <div className="relative md:col-span-3">
          <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select
            value={filters.category}
            onChange={(e) =>
              onChange({
                ...filters,
                category: e.target.value as ExpenseCategory | "All",
              })
            }
            aria-label="Filter by category"
            className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-8 text-sm text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="All">All Categories</option>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-2 md:col-span-3">
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                onChange({ ...filters, startDate: e.target.value })
              }
              aria-label="Start date"
              title="From date"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-8 pr-2 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                onChange({ ...filters, endDate: e.target.value })
              }
              aria-label="End date"
              title="To date"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-8 pr-2 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Sort */}
        <div className="relative md:col-span-2">
          <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select
            value={filters.sortBy}
            onChange={(e) =>
              onChange({ ...filters, sortBy: e.target.value as SortOption })
            }
            aria-label="Sort expenses"
            className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-4 text-sm text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="date-desc">Newest</option>
            <option value="date-asc">Oldest</option>
            <option value="amount-desc">Highest $</option>
            <option value="amount-asc">Lowest $</option>
          </select>
        </div>
      </div>

      {/* Quick Date Presets & Reset */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-slate-500">
            Quick range:
          </span>
          {(
            [
              { id: "all", label: "All time" },
              { id: "this-month", label: "This month" },
              { id: "30d", label: "Last 30 days" },
              { id: "90d", label: "Last 90 days" },
            ] as const
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
}
