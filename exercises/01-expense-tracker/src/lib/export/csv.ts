import type { Expense } from "@/types/expense";
import { describeFilterScope } from "./filters";
import type { ExportFilterCriteria, ExportSummary } from "./types";

const FORMULA_TRIGGER_PATTERN = /^(?:[\t\r]|[\s\u00A0]*[=+\-@|])/;

export function escapeCsvCell(value: string | number): string {
  if (typeof value === "number") {
    return String(value);
  }

  let normalized = value;
  if (FORMULA_TRIGGER_PATTERN.test(normalized)) {
    normalized = `'${normalized}`;
  }

  if (/[",\n\r]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function formatCsvRow(cells: Array<string | number>): string {
  return cells.map((cell) => escapeCsvCell(cell)).join(",");
}

export function buildCsvExport(
  expenses: Expense[],
  summary: ExportSummary,
  options: {
    includeSummary: boolean;
    filters: ExportFilterCriteria;
    generatedAt: string;
  }
): string {
  const lines: string[] = [];

  lines.push(
    formatCsvRow([
      "Date",
      "Category",
      "Description",
      "Amount (USD)",
      "Expense ID",
      "Created At",
      "Updated At",
    ])
  );

  for (const expense of expenses) {
    lines.push(
      formatCsvRow([
        expense.date,
        expense.category,
        expense.description,
        expense.amount.toFixed(2),
        expense.id,
        expense.createdAt,
        expense.updatedAt,
      ])
    );
  }

  if (options.includeSummary) {
    lines.push("");
    lines.push(formatCsvRow(["Financial Summary"]));
    lines.push(formatCsvRow(["Metric", "Value"]));
    lines.push(formatCsvRow(["Exported At", options.generatedAt]));
    lines.push(formatCsvRow(["Filter Scope", describeFilterScope(options.filters)]));
    lines.push(formatCsvRow(["Total Expenses", summary.totalExpenses]));
    lines.push(formatCsvRow(["Total Spending (USD)", summary.totalAmount.toFixed(2)]));
    lines.push(formatCsvRow(["Average Expense (USD)", summary.averageAmount.toFixed(2)]));
    lines.push(formatCsvRow(["Minimum Expense (USD)", summary.minAmount.toFixed(2)]));
    lines.push(formatCsvRow(["Maximum Expense (USD)", summary.maxAmount.toFixed(2)]));
    lines.push(
      formatCsvRow([
        "Covered Date Range",
        summary.dateRange.earliest && summary.dateRange.latest
          ? `${summary.dateRange.earliest} to ${summary.dateRange.latest}`
          : "N/A",
      ])
    );
    lines.push(
      formatCsvRow([
        "Top Category",
        summary.topCategory
          ? `${summary.topCategory.category} ($${summary.topCategory.total.toFixed(
              2
            )}, ${summary.topCategory.percentage.toFixed(1)}%)`
          : "N/A",
      ])
    );

    if (summary.categoryBreakdown.length > 0) {
      lines.push("");
      lines.push(formatCsvRow(["Category Breakdown"]));
      lines.push(
        formatCsvRow(["Category", "Transactions", "Total (USD)", "Share (%)"])
      );
      for (const item of summary.categoryBreakdown) {
        lines.push(
          formatCsvRow([
            item.category,
            item.count,
            item.total.toFixed(2),
            item.percentage.toFixed(1),
          ])
        );
      }
    }
  }

  return lines.join("\r\n");
}
