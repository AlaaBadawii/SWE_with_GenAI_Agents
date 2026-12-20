import type { Expense } from "@/types/expense";
import type { ExportConfig, ExportSummary } from "./types";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvContent(
  expenses: Expense[],
  config: ExportConfig,
  summary: ExportSummary
): string {
  const headers = ["Date", "Category", "Amount (USD)", "Description"];
  const rows = expenses.map((expense) => [
    escapeCsvCell(expense.date),
    escapeCsvCell(expense.category),
    escapeCsvCell(expense.amount.toFixed(2)),
    escapeCsvCell(expense.description),
  ]);

  if (config.includeSummaryRow && expenses.length > 0) {
    rows.push([
      "TOTAL",
      `${summary.recordCount} records`,
      summary.totalAmount.toFixed(2),
      "",
    ]);
  }

  // Prefix UTF-8 BOM for clean Excel compatibility
  return "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
}
