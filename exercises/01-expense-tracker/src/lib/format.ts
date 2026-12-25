import { Expense } from "@/types/expense";
import {
  getIsoMonthKey,
  getTodayLocalISO,
  isValidIsoCalendarDate,
} from "@/lib/dates";
import {
  computeExportSummary,
  EXPORT_MIME_TYPES,
  triggerBrowserDownload,
} from "@/lib/export";
import { escapeCsvCell } from "@/lib/export/csv";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const displayDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

export function formatCompactCurrency(amount: number): string {
  if (Math.abs(amount) < 1000) {
    return currencyFormatter.format(amount);
  }
  return compactCurrencyFormatter.format(amount);
}

export function getTodayISO(): string {
  return getTodayLocalISO();
}

export function formatDisplayDate(isoDate: string): string {
  if (!isValidIsoCalendarDate(isoDate, 1, 9999)) {
    return isoDate;
  }
  const [year, month, day] = isoDate.split("-").map(Number);
  const utcDate = new Date(Date.UTC(2000, 0, 1));
  utcDate.setUTCFullYear(year, month - 1, day);
  return displayDateFormatter.format(utcDate);
}

export function getMonthKey(isoDate: string): string {
  return getIsoMonthKey(isoDate);
}

export function buildExpensesCsv(expenses: Expense[]): string {
  const headers = ["Date", "Category", "Description", "Amount (USD)"];
  const rows = expenses.map((expense) => [
    escapeCsvCell(expense.date),
    escapeCsvCell(expense.category),
    escapeCsvCell(expense.description),
    escapeCsvCell(expense.amount.toFixed(2)),
  ]);
  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
}

export function downloadCsv(expenses: Expense[], filename?: string): void {
  const csv = buildExpensesCsv(expenses);
  const summary = computeExportSummary(expenses);
  triggerBrowserDownload({
    format: "csv",
    filename: filename ?? `expenses-${getTodayISO()}.csv`,
    mimeType: EXPORT_MIME_TYPES.csv,
    content: csv,
    sizeBytes: new TextEncoder().encode(csv).byteLength,
    expenseCount: expenses.length,
    summary,
    generatedAt: new Date().toISOString(),
  });
}
