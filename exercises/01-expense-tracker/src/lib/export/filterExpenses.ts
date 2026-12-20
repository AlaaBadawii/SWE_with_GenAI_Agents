import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";
import type { ExportConfig, ExportSummary } from "./types";

export function filterExpensesForExport(
  expenses: Expense[],
  config: Pick<ExportConfig, "startDate" | "endDate" | "categories">
): Expense[] {
  const allowedCategories = new Set(config.categories);
  if (allowedCategories.size === 0) return [];

  return expenses
    .filter((expense) => {
      if (!allowedCategories.has(expense.category)) return false;
      if (config.startDate && expense.date < config.startDate) return false;
      if (config.endDate && expense.date > config.endDate) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export function computeExportSummary(expenses: Expense[]): ExportSummary {
  const categoryCounts = {} as Record<ExpenseCategory, number>;
  for (const cat of EXPENSE_CATEGORIES) {
    categoryCounts[cat] = 0;
  }

  let totalAmount = 0;
  let earliestDate: string | null = null;
  let latestDate: string | null = null;

  for (const expense of expenses) {
    totalAmount += expense.amount;
    categoryCounts[expense.category] = (categoryCounts[expense.category] ?? 0) + 1;
    if (!earliestDate || expense.date < earliestDate) {
      earliestDate = expense.date;
    }
    if (!latestDate || expense.date > latestDate) {
      latestDate = expense.date;
    }
  }

  const recordCount = expenses.length;
  return {
    recordCount,
    totalAmount,
    averageAmount: recordCount > 0 ? totalAmount / recordCount : 0,
    earliestDate,
    latestDate,
    categoryCounts,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
