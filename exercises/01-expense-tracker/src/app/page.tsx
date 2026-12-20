"use client";

import { useCallback, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  Cloud,
  Database,
  FileSpreadsheet,
  History,
  QrCode,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  CloudExportHub,
  HubSection,
} from "@/components/cloudExport/CloudExportHub";
import { DeleteConfirmModal } from "@/components/DeleteConfirmModal";
import { ExpenseFiltersBar } from "@/components/ExpenseFiltersBar";
import { ExpenseFormModal } from "@/components/ExpenseFormModal";
import { ExpenseList } from "@/components/ExpenseList";
import { ActiveTab, Header } from "@/components/Header";
import { SpendingCharts } from "@/components/SpendingCharts";
import { SummaryCards } from "@/components/SummaryCards";
import { ToastContainer } from "@/components/Toast";
import { useCloudExport } from "@/hooks/useCloudExport";
import { useExpenses } from "@/hooks/useExpenses";
import { formatCurrency } from "@/lib/format";
import { Expense, ExpenseCategory, ToastMessage } from "@/types/expense";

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
    addExpense,
    updateExpense,
    deleteExpense,
    clearAllExpenses,
    loadSampleData,
    analytics,
  } = useExpenses();

  const cloud = useCloudExport();

  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isCloudHubOpen, setIsCloudHubOpen] = useState(false);
  const [cloudHubSection, setCloudHubSection] =
    useState<HubSection>("templates");
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage["type"], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setIsFormOpen(true);
  };

  const handleFormSubmit = (values: {
    date: string;
    amount: number;
    category: ExpenseCategory;
    description: string;
  }) => {
    if (editingExpense) {
      updateExpense(editingExpense.id, values);
      pushToast(
        "success",
        `Updated "${values.description}" (${formatCurrency(values.amount)})`
      );
    } else {
      addExpense(values);
      pushToast(
        "success",
        `Added "${values.description}" (${formatCurrency(values.amount)})`
      );
    }
  };

  const handleConfirmDelete = () => {
    if (!expenseToDelete) return;
    deleteExpense(expenseToDelete.id);
    pushToast("info", `Deleted "${expenseToDelete.description}"`);
    setExpenseToDelete(null);
  };

  const openCloudHub = (section: HubSection = "templates") => {
    setCloudHubSection(section);
    setIsCloudHubOpen(true);
  };

  const handleSelectCategoryFromChart = (category: ExpenseCategory | "All") => {
    setFilters((prev) => ({ ...prev, category }));
  };

  const handleLoadSample = () => {
    loadSampleData();
    resetFilters();
    pushToast("success", "Loaded sample expense dataset.");
  };

  const handleConfirmClearAll = () => {
    clearAllExpenses();
    resetFilters();
    setConfirmClearAll(false);
    pushToast("info", "Cleared all expenses from local storage.");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onAddClick={handleOpenAdd}
        onOpenCloudHub={() => openCloudHub("templates")}
        activeJobs={cloud.activeJobs}
        connectedCount={cloud.connectedCount}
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

                {/* Cloud Connectivity & Quick Actions Bar */}
                <section
                  aria-label="Cloud Export & Sync Status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/70 px-5 py-3.5 shadow-soft"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                      <Cloud className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Cloud Sync & Sharing
                      </p>
                      <p className="text-xs text-slate-600">
                        {cloud.connectedCount} connected service
                        {cloud.connectedCount === 1 ? "" : "s"} •{" "}
                        {cloud.activeSchedulesCount} active backup schedule
                        {cloud.activeSchedulesCount === 1 ? "" : "s"} •{" "}
                        {cloud.state.history.length} exports logged
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openCloudHub("integrations")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      Google Sheets
                    </button>
                    <button
                      type="button"
                      onClick={() => openCloudHub("share")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <QrCode className="h-3.5 w-3.5 text-indigo-600" />
                      Share QR
                    </button>
                    <button
                      type="button"
                      onClick={() => openCloudHub("schedules")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <CalendarClock className="h-3.5 w-3.5 text-violet-600" />
                      Auto-Backup
                    </button>
                    <button
                      type="button"
                      onClick={() => openCloudHub("history")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <History className="h-3.5 w-3.5 text-slate-500" />
                      History
                    </button>
                  </div>
                </section>

                <SpendingCharts
                  monthlyTrend={analytics.monthlyTrend}
                  categoryBreakdown={analytics.categoryBreakdown}
                  totalSpending={analytics.totalSpending}
                  selectedCategory={filters.category}
                  onSelectCategory={handleSelectCategoryFromChart}
                />
              </>
            )}

            {/* Expenses Section (visible in both tabs; focused in Expenses tab) */}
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
                expenses={filteredExpenses}
                totalExpenseCount={expenses.length}
                filteredTotal={analytics.filteredTotal}
                hasActiveFilters={hasActiveFilters}
                onEdit={handleOpenEdit}
                onDeleteRequest={setExpenseToDelete}
                onAddClick={handleOpenAdd}
                onResetFilters={resetFilters}
              />
            </section>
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
          <div className="flex items-center gap-3">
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
        onClose={() => {
          setIsFormOpen(false);
          setEditingExpense(null);
        }}
        onSubmit={handleFormSubmit}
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
        onCancel={() => setExpenseToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Clear All Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={confirmClearAll}
        title="Clear all expenses?"
        description="This will permanently remove all recorded expenses from localStorage on this browser."
        confirmLabel="Clear All"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={handleConfirmClearAll}
      />

      {/* Cloud Export & Sync Hub */}
      <CloudExportHub
        isOpen={isCloudHubOpen}
        initialSection={cloudHubSection}
        expenses={expenses}
        cloudState={cloud.state}
        activeJobs={cloud.activeJobs}
        connectedCount={cloud.connectedCount}
        onClose={() => setIsCloudHubOpen(false)}
        onDownloadTemplate={(templateId) => {
          const out = cloud.downloadTemplate(templateId, expenses);
          pushToast("success", `Downloaded ${out.filename}.`);
        }}
        onConnectIntegration={async (id, email, path) => {
          await cloud.connectIntegration(id, email, path);
          pushToast("success", `Connected ${id} as ${email}.`);
        }}
        onDisconnectIntegration={(id) => {
          cloud.disconnectIntegration(id);
          pushToast("info", `Disconnected ${id}.`);
        }}
        onToggleAutoSync={cloud.toggleAutoSync}
        onSyncIntegration={async (id, templateId, customTarget) => {
          const res = await cloud.syncIntegration(
            id,
            templateId,
            expenses,
            customTarget
          );
          pushToast("success", `Synced ${expenses.length} expenses to ${res.serviceName}.`);
          return { referenceUrl: res.referenceUrl };
        }}
        onSendEmail={async (params) => {
          const res = await cloud.sendEmailExport({ ...params, expenses });
          pushToast("success", `Emailed ${res.filename} to ${res.recipients}.`);
        }}
        onCreateShareLink={async (params) => {
          const link = await cloud.createShareLink({ ...params, expenses });
          pushToast("success", `Created share link for "${link.title}".`);
          return link;
        }}
        onRevokeShareLink={cloud.revokeShareLink}
        onAddSchedule={cloud.addSchedule}
        onToggleSchedule={cloud.toggleSchedule}
        onDeleteSchedule={cloud.deleteSchedule}
        onRunScheduleNow={(id) => cloud.runScheduleNow(id, expenses)}
        onClearHistory={cloud.clearHistory}
        onNotify={pushToast}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
