import {
  EXPENSE_CATEGORIES,
  type CategorySummary,
  type Expense,
  type ExpenseCategory,
  type SortOption,
} from "@/types/expense";
import type {
  ExportFilterCriteria,
  ExportSummary,
  ExportValidationError,
} from "./types";

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900 || year > 2100) {
    return false;
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function validateExportFilters(
  filters: ExportFilterCriteria
): ExportValidationError[] {
  const errors: ExportValidationError[] = [];

  if (filters.scope !== "all" && filters.scope !== "filtered") {
    errors.push({
      code: "INVALID_SCOPE",
      field: "scope",
      message: "Export scope must be either 'all' or 'filtered'.",
    });
    return errors;
  }

  if (filters.scope === "all") {
    return errors;
  }

  const startTrimmed = filters.startDate.trim();
  const endTrimmed = filters.endDate.trim();

  const startValid = startTrimmed === "" || isValidIsoDate(startTrimmed);
  const endValid = endTrimmed === "" || isValidIsoDate(endTrimmed);

  if (!startValid) {
    errors.push({
      code: "INVALID_START_DATE",
      field: "startDate",
      message: "Start date must be a valid calendar date (YYYY-MM-DD).",
    });
  }

  if (!endValid) {
    errors.push({
      code: "INVALID_END_DATE",
      field: "endDate",
      message: "End date must be a valid calendar date (YYYY-MM-DD).",
    });
  }

  if (startTrimmed && endTrimmed && startValid && endValid && startTrimmed > endTrimmed) {
    errors.push({
      code: "DATE_RANGE_INVERTED",
      field: "endDate",
      message: "Start date cannot be later than end date.",
    });
  }

  const invalidCategories = filters.categories.filter(
    (cat) => !EXPENSE_CATEGORIES.includes(cat as ExpenseCategory)
  );
  if (invalidCategories.length > 0) {
    errors.push({
      code: "INVALID_CATEGORY",
      field: "categories",
      message: `Unsupported category selection: ${invalidCategories.join(", ")}.`,
    });
  }

  return errors;
}

export function sortExpenses(expenses: Expense[], sortBy: SortOption): Expense[] {
  return [...expenses].sort((a, b) => {
    switch (sortBy) {
      case "date-asc":
        return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      case "amount-desc":
        return b.amount - a.amount || b.date.localeCompare(a.date);
      case "amount-asc":
        return a.amount - b.amount || b.date.localeCompare(a.date);
      case "date-desc":
      default:
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    }
  });
}

export function filterExpensesForExport(
  expenses: Expense[],
  filters: ExportFilterCriteria
): Expense[] {
  if (filters.scope === "all") {
    return sortExpenses(expenses, filters.sortBy);
  }

  const startDate = filters.startDate.trim();
  const endDate = filters.endDate.trim();
  const selectedCategories = new Set(filters.categories);
  const restrictByCategory =
    selectedCategories.size > 0 &&
    selectedCategories.size < EXPENSE_CATEGORIES.length;

  const filtered = expenses.filter((expense) => {
    if (restrictByCategory && !selectedCategories.has(expense.category)) {
      return false;
    }
    if (startDate && expense.date < startDate) {
      return false;
    }
    if (endDate && expense.date > endDate) {
      return false;
    }
    return true;
  });

  return sortExpenses(filtered, filters.sortBy);
}

export function computeExportSummary(expenses: Expense[]): ExportSummary {
  if (expenses.length === 0) {
    return {
      totalExpenses: 0,
      totalAmount: 0,
      averageAmount: 0,
      minAmount: 0,
      maxAmount: 0,
      dateRange: {
        earliest: null,
        latest: null,
      },
      categoryBreakdown: [],
      topCategory: null,
    };
  }

  let totalCents = 0;
  let minAmount = Infinity;
  let maxAmount = -Infinity;
  let earliest = expenses[0].date;
  let latest = expenses[0].date;

  const categoryMap = new Map<ExpenseCategory, { totalCents: number; count: number }>();

  for (const expense of expenses) {
    const cents = Math.round(expense.amount * 100);
    totalCents += cents;
    if (expense.amount < minAmount) minAmount = expense.amount;
    if (expense.amount > maxAmount) maxAmount = expense.amount;
    if (expense.date < earliest) earliest = expense.date;
    if (expense.date > latest) latest = expense.date;

    const current = categoryMap.get(expense.category) ?? { totalCents: 0, count: 0 };
    current.totalCents += cents;
    current.count += 1;
    categoryMap.set(expense.category, current);
  }

  const totalAmount = totalCents / 100;
  const averageAmount = roundCurrency(totalAmount / expenses.length);

  const categoryBreakdown: CategorySummary[] = Array.from(categoryMap.entries())
    .map(([category, entry]) => {
      const total = entry.totalCents / 100;
      const percentage =
        totalAmount > 0
          ? Math.round(((total / totalAmount) * 100 + Number.EPSILON) * 10) / 10
          : 0;
      return {
        category,
        total,
        count: entry.count,
        percentage,
      };
    })
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));

  return {
    totalExpenses: expenses.length,
    totalAmount,
    averageAmount,
    minAmount: roundCurrency(minAmount),
    maxAmount: roundCurrency(maxAmount),
    dateRange: {
      earliest,
      latest,
    },
    categoryBreakdown,
    topCategory: categoryBreakdown.length > 0 ? categoryBreakdown[0] : null,
  };
}

export function describeFilterScope(filters: ExportFilterCriteria): string {
  if (filters.scope === "all") {
    return "All expenses (no filters applied)";
  }

  const parts: string[] = [];

  if (
    filters.categories.length > 0 &&
    filters.categories.length < EXPENSE_CATEGORIES.length
  ) {
    parts.push(`Categories: ${filters.categories.join(", ")}`);
  } else {
    parts.push("Categories: All");
  }

  if (filters.startDate && filters.endDate) {
    parts.push(`Date range: ${filters.startDate} to ${filters.endDate}`);
  } else if (filters.startDate) {
    parts.push(`From: ${filters.startDate}`);
  } else if (filters.endDate) {
    parts.push(`Through: ${filters.endDate}`);
  } else {
    parts.push("Date range: All dates");
  }

  return parts.join(" | ");
}
