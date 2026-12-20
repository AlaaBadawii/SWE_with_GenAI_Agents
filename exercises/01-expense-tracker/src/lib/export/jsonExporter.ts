import type { Expense } from "@/types/expense";
import type { ExportConfig, ExportSummary } from "./types";

export function generateJsonContent(
  expenses: Expense[],
  config: ExportConfig,
  summary: ExportSummary
): string {
  const payload = {
    meta: {
      application: "LedgerFlow Expense Tracker",
      exportedAt: new Date().toISOString(),
      filters: {
        startDate: config.startDate || null,
        endDate: config.endDate || null,
        categories: config.categories,
      },
      summary: {
        recordCount: summary.recordCount,
        totalAmount: Number(summary.totalAmount.toFixed(2)),
        averageAmount: Number(summary.averageAmount.toFixed(2)),
        dateRange:
          summary.earliestDate && summary.latestDate
            ? { from: summary.earliestDate, to: summary.latestDate }
            : null,
      },
    },
    expenses: expenses.map((expense) => ({
      id: expense.id,
      date: expense.date,
      category: expense.category,
      amount: Number(expense.amount.toFixed(2)),
      description: expense.description,
    })),
  };

  return JSON.stringify(payload, null, 2);
}
