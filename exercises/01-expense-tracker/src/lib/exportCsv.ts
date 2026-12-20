import type { Expense } from "@/types/expense";

function escapeCsvField(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function expensesToCsv(expenses: Expense[]): string {
  const headers = ["Date", "Category", "Amount", "Description"];
  const rows = expenses.map((expense) => [
    escapeCsvField(expense.date),
    escapeCsvField(expense.category),
    escapeCsvField(expense.amount.toFixed(2)),
    escapeCsvField(expense.description),
  ]);
  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
}

export function exportExpensesToCsv(expenses: Expense[]): void {
  const csvContent = expensesToCsv(expenses);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `expenses-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
