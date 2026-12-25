import type { Expense } from "@/types/expense";
import { describeFilterScope } from "./filters";
import type { ExportFilterCriteria, ExportSummary } from "./types";

export interface JsonExportDocument {
  schemaVersion: string;
  application: string;
  exportedAt: string;
  currency: string;
  filters: {
    scope: ExportFilterCriteria["scope"];
    startDate: string | null;
    endDate: string | null;
    categories: string[];
    sortBy: ExportFilterCriteria["sortBy"];
    description: string;
  };
  summary?: {
    totalExpenses: number;
    totalAmount: number;
    averageAmount: number;
    minAmount: number;
    maxAmount: number;
    dateRange: {
      earliest: string | null;
      latest: string | null;
    };
    topCategory: ExportSummary["topCategory"];
    categoryBreakdown: ExportSummary["categoryBreakdown"];
  };
  expenses: Array<{
    id: string;
    date: string;
    category: Expense["category"];
    description: string;
    amount: number;
    currency: string;
    createdAt: string;
    updatedAt: string;
  }>;
}

export function buildJsonExport(
  expenses: Expense[],
  summary: ExportSummary,
  options: {
    includeSummary: boolean;
    filters: ExportFilterCriteria;
    generatedAt: string;
  }
): string {
  const { includeSummary, filters, generatedAt } = options;

  const doc: JsonExportDocument = {
    schemaVersion: "1.0",
    application: "LedgerFlow Expense Tracker",
    exportedAt: generatedAt,
    currency: "USD",
    filters: {
      scope: filters.scope,
      startDate: filters.scope === "filtered" && filters.startDate ? filters.startDate : null,
      endDate: filters.scope === "filtered" && filters.endDate ? filters.endDate : null,
      categories:
        filters.scope === "filtered" && filters.categories.length > 0
          ? [...filters.categories]
          : ["All"],
      sortBy: filters.sortBy,
      description: describeFilterScope(filters),
    },
    ...(includeSummary
      ? {
          summary: {
            totalExpenses: summary.totalExpenses,
            totalAmount: summary.totalAmount,
            averageAmount: summary.averageAmount,
            minAmount: summary.minAmount,
            maxAmount: summary.maxAmount,
            dateRange: summary.dateRange,
            topCategory: summary.topCategory,
            categoryBreakdown: summary.categoryBreakdown,
          },
        }
      : {}),
    expenses: expenses.map((expense) => ({
      id: expense.id,
      date: expense.date,
      category: expense.category,
      description: expense.description,
      amount: expense.amount,
      currency: "USD",
      createdAt: expense.createdAt,
      updatedAt: expense.updatedAt,
    })),
  };

  return JSON.stringify(doc, null, 2);
}
