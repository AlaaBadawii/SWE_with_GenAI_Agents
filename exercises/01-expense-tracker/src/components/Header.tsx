"use client";

import { Download, Plus, Wallet } from "lucide-react";

export type ActiveTab = "overview" | "analytics" | "expenses";

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onAddClick: () => void;
  onExportCsv: () => void;
  canExport: boolean;
  totalCount: number;
}

export function Header({
  activeTab,
  onTabChange,
  onAddClick,
  onExportCsv,
  canExport,
  totalCount,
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
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExportCsv}
            disabled={!canExport}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-soft transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            title={canExport ? "Export visible expenses as CSV" : "No expenses to export"}
          >
            <Download className="h-4 w-4 text-slate-500" />
            <span className="hidden sm:inline">Export CSV</span>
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
        <div className="grid grid-cols-3 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onTabChange("overview")}
            className={`rounded-lg py-1.5 text-center text-sm font-medium transition ${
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
            className={`rounded-lg py-1.5 text-center text-sm font-medium transition ${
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
            className={`rounded-lg py-1.5 text-center text-sm font-medium transition ${
              activeTab === "expenses"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600"
            }`}
          >
            Expenses ({totalCount})
          </button>
        </div>
      </div>
    </header>
  );
}
