"use client";

import { Download, Plus, Wallet } from "lucide-react";

export type ActiveTab = "overview" | "analytics" | "expenses" | "recurring";

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onAddClick: () => void;
  onExportClick: () => void;
  totalCount: number;
  dueRecurringCount?: number;
}

export function Header({
  activeTab,
  onTabChange,
  onAddClick,
  onExportClick,
  totalCount,
  dueRecurringCount = 0,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
              LedgerFlow
            </h1>
            <p className="hidden text-xs text-slate-500 sm:block">
              Personal Expense Tracker
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Primary"
          className="hidden items-center rounded-xl bg-slate-100/90 p-1 md:flex"
        >
          <button
            type="button"
            onClick={() => onTabChange("overview")}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              activeTab === "overview"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => onTabChange("analytics")}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              activeTab === "analytics"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Analytics
          </button>
          <button
            type="button"
            onClick={() => onTabChange("expenses")}
            className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              activeTab === "expenses"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Expenses
            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-semibold text-slate-700">
              {totalCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange("recurring")}
            className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              activeTab === "recurring"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Recurring
            {dueRecurringCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                {dueRecurringCount}
              </span>
            )}
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExportClick}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-soft transition hover:bg-slate-50 hover:text-slate-900"
            title="Export expenses as CSV, JSON, or PDF"
          >
            <Download className="h-4 w-4 text-slate-500" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            type="button"
            onClick={onAddClick}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="border-t border-slate-100 px-4 py-2 md:hidden">
        <div className="grid grid-cols-4 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onTabChange("overview")}
            className={`rounded-lg py-1.5 text-center text-xs font-medium transition sm:text-sm ${
              activeTab === "overview"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600"
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => onTabChange("analytics")}
            className={`rounded-lg py-1.5 text-center text-xs font-medium transition sm:text-sm ${
              activeTab === "analytics"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600"
            }`}
          >
            Analytics
          </button>
          <button
            type="button"
            onClick={() => onTabChange("expenses")}
            className={`rounded-lg py-1.5 text-center text-xs font-medium transition sm:text-sm ${
              activeTab === "expenses"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600"
            }`}
          >
            Expenses ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => onTabChange("recurring")}
            className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-center text-xs font-medium transition sm:text-sm ${
              activeTab === "recurring"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600"
            }`}
          >
            <span>Recurring</span>
            {dueRecurringCount > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-amber-800">
                {dueRecurringCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
