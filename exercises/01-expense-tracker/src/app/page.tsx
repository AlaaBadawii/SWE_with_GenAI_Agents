"use client";

import { useCallback, useDeferredValue, useState } from "react";
import {
  AlertCircle,
  Database,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AnalyticsDashboard } from "@/components/analytics/AnalyticsDashboard";
import { DeleteConfirmModal } from "@/components/DeleteConfirmModal";
import { ExportModal } from "@/components/export/ExportModal";
import { ExpenseFiltersBar } from "@/components/ExpenseFiltersBar";
import { ExpenseFormModal } from "@/components/ExpenseFormModal";
import { ExpenseList } from "@/components/ExpenseList";
import { ActiveTab, Header } from "@/components/Header";
import { SpendingCharts } from "@/components/SpendingCharts";
import { SummaryCards } from "@/components/SummaryCards";
import { ToastContainer } from "@/components/Toast";
import { useCategorizer } from "@/hooks/useCategorizer";
import { useExpenses } from "@/hooks/useExpenses";
import { useToasts } from "@/hooks/useToasts";
import { formatCurrency } from "@/lib/format";
import { Expense, ExpenseCategory } from "@/types/expense";

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-32 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-32 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-40 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-72 rounded-2xl border border-slate-200 bg-white lg:col-span-7" />
        <div className="h-72 rounded-2xl border border-slate-200 bg-white lg:col-span-5" />
      </div>
      <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
    </div>
  );
}

export default function HomePage() {
  const {
    expenses,
    filteredExpenses,
    filters,
    setFilters,
    resetFilters,
    hasActiveFilters,
    isLoading,
    storageError,
    dismissStorageError,
    tryAddExpense,
    updateExpense,
    deleteExpense,
    clearAllExpenses,
    loadSampleData,
    analytics,
  } = useExpenses();

  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const { toasts, pushToast, dismissToast } = useToasts();
  const categorizer = useCategorizer(expenses, isFormOpen);

  const deferredExpenses = useDeferredValue(filteredExpenses);
  const deferredFilteredTotal = useDeferredValue(analytics.filteredTotal);

  const handleOpenAdd = useCallback(() => {
    setEditingExpense(null);
    setIsFormOpen(true);
  }, []);

  const handleOpenEdit = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setIsFormOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    setIsFormOpen(false);
    setEditingExpense(null);
  }, []);

  const handleCloseExport = useCallback(() => {
    setIsExportOpen(false);
  }, []);

  const handleCancelDelete = useCallback(() => {
    setExpenseToDelete(null);
  }, []);

  const handleCancelClearAll = useCallback(() => {
    setConfirmClearAll(false);
  }, []);

  const handleFormSubmit = useCallback(
    (values: {
      date: string;
      amount: number;
      category: ExpenseCategory;
      description: string;
    }) => {
      if (editingExpense) {
        const updated = updateExpense(editingExpense.id, values);
        if (updated) {
          pushToast(
            "success",
            `Updated "${values.description}" (${formatCurrency(values.amount)})`
          );
        }
      } else {
        const { saved } = tryAddExpense(values);
        if (saved) {
          pushToast(
            "success",
            `Added "${values.description}" (${formatCurrency(values.amount)})`
          );
        }
      }
    },
    [editingExpense, updateExpense, tryAddExpense, pushToast]
  );

  const handleConfirmDelete = useCallback(() => {
    if (!expenseToDelete) return;
    const deleted = deleteExpense(expenseToDelete.id);
    if (deleted) {
      pushToast("info", `Deleted "${expenseToDelete.description}"`);
    }
    setExpenseToDelete(null);
  }, [expenseToDelete, deleteExpense, pushToast]);

  const handleOpenExport = useCallback(() => {
    setIsExportOpen(true);
  }, []);

  const handleSelectCategoryFromChart = useCallback(
    (category: ExpenseCategory | "All") => {
      setFilters((prev) => ({ ...prev, category }));
    },
    [setFilters]
  );

  const handleLoadSample = useCallback(() => {
    const result = loadSampleData();
    resetFilters();
    if ((result as unknown) !== false) {
      pushToast("success", "Loaded sample expense dataset.");
    }
  }, [loadSampleData, resetFilters, pushToast]);

  const handleConfirmClearAll = useCallback(() => {
    const result = clearAllExpenses();
    resetFilters();
    setConfirmClearAll(false);
    if ((result as unknown) !== false) {
      pushToast("info", "Cleared all expenses from local storage.");
    }
  }, [clearAllExpenses, resetFilters, pushToast]);

  const handleExportSuccess = useCallback(
    (message: string) => {
      pushToast("success", message);
    },
    [pushToast]
  );

  const handleExportError = useCallback(
    (message: string) => {
      pushToast("error", message);
    },
    [pushToast]
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onAddClick={handleOpenAdd}
        onExportClick={handleOpenExport}
        totalCount={expenses.length}
      />

      <main className="flex-1">
        {isLoading ? (
          <DashboardSkeleton />
        ) : (
          <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            {/* Storage Error Banner */}
            {storageError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p className="flex-1">{storageError}</p>
                <button
                  type="button"
                  onClick={dismissStorageError}
                  className="rounded-lg p-1 text-rose-500 hover:bg-rose-100"
                  aria-label="Dismiss error"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Overview Tab: Summary + Charts + Filterable List */}
            {activeTab === "overview" && (
              <>
                <SummaryCards
                  totalSpending={analytics.totalSpending}
                  totalCount={analytics.totalCount}
                  currentMonthTotal={analytics.currentMonthTotal}
                  currentMonthCount={analytics.currentMonthCount}
                  monthOverMonthChange={analytics.monthOverMonthChange}
                  averageExpense={analytics.averageExpense}
                  topCategory={analytics.topCategory}
                />

                <SpendingCharts
                  monthlyTrend={analytics.monthlyTrend}
                  categoryBreakdown={analytics.categoryBreakdown}
                  totalSpending={analytics.totalSpending}
                  selectedCategory={filters.category}
                  onSelectCategory={handleSelectCategoryFromChart}
                />
              </>
            )}

            {/* Analytics Tab: Dedicated Analytics Dashboard */}
            {activeTab === "analytics" && (
              <AnalyticsDashboard
                expenses={expenses}
                onAddExpense={handleOpenAdd}
                onLoadSample={handleLoadSample}
              />
            )}

            {/* Expenses Section (visible in Overview and Expenses tabs) */}
            {activeTab !== "analytics" && (
              <section aria-label="Expenses List" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {activeTab === "overview"
                        ? "Transactions"
                        : "All Expenses"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Search, filter by date or category, edit, or export your
                      transactions.
                    </p>
                  </div>
                </div>

                <ExpenseFiltersBar
                  filters={filters}
                  onChange={setFilters}
                  onReset={resetFilters}
                  hasActiveFilters={hasActiveFilters}
                />

                <ExpenseList
                  expenses={deferredExpenses}
                  totalExpenseCount={expenses.length}
                  filteredTotal={deferredFilteredTotal}
                  hasActiveFilters={hasActiveFilters}
                  onEdit={handleOpenEdit}
                  onDeleteRequest={setExpenseToDelete}
                  onAddClick={handleOpenAdd}
                  onResetFilters={resetFilters}
                />
              </section>
            )}
          </div>
        )}
      </main>

      {/* Footer with Demo Storage Controls */}
      <footer className="mt-8 border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-slate-400" />
            <span>Data is saved locally in your browser via localStorage.</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={categorizer.toggleEnabled}
              aria-pressed={categorizer.enabled}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <Sparkles
                className={`h-3.5 w-3.5 ${
                  categorizer.enabled ? "text-indigo-500" : "text-slate-400"
                }`}
                aria-hidden="true"
              />
              Smart suggestions: {categorizer.enabled ? "On" : "Off"}
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Load sample data
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              disabled={expenses.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all data
            </button>
          </div>
        </div>
      </footer>

      {/* Add / Edit Modal */}
      <ExpenseFormModal
        isOpen={isFormOpen}
        editingExpense={editingExpense}
        onClose={handleCloseForm}
        onSubmit={handleFormSubmit}
        suggestCategory={categorizer.predict}
        categorizationEnabled={categorizer.enabled}
      />

      {/* Delete Single Expense Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(expenseToDelete)}
        title="Delete expense?"
        description={
          expenseToDelete
            ? `Are you sure you want to delete "${expenseToDelete.description}" (${formatCurrency(
                expenseToDelete.amount
              )})? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Expense"
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />

      {/* Clear All Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={confirmClearAll}
        title="Clear all expenses?"
        description="This will permanently remove all recorded expenses from localStorage on this browser."
        confirmLabel="Clear All"
        onCancel={handleCancelClearAll}
        onConfirm={handleConfirmClearAll}
      />

      {/* Export Data Modal */}
      <ExportModal
        isOpen={isExportOpen}
        expenses={expenses}
        activeViewFilters={filters}
        onClose={handleCloseExport}
        onExportSuccess={handleExportSuccess}
        onExportError={handleExportError}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
