"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createSampleExpenses } from "@/lib/constants";
import { getMonthKey } from "@/lib/format";
import { loadExpensesFromStorage, saveExpensesToStorage } from "@/lib/storage";
import {
  CategorySummary,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseFilters,
  MonthlyPoint,
} from "@/types/expense";

export const DEFAULT_FILTERS: ExpenseFilters = {
  search: "",
  category: "All",
  startDate: "",
  endDate: "",
  sortBy: "date-desc",
};

export interface ExpenseInput {
  date: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    const result = loadExpensesFromStorage();
    if (result.error) {
      setStorageError(result.error);
    }
    if (result.data === null) {
      // First visit: seed with realistic demo data so dashboard & charts shine immediately
      const seeded = createSampleExpenses();
      setExpenses(seeded);
      const saveResult = saveExpensesToStorage(seeded);
      if (saveResult.error) {
        setStorageError(saveResult.error);
      }
    } else {
      setExpenses(result.data);
    }
    setIsLoading(false);
  }, []);

  const persist = useCallback((next: Expense[]) => {
    setExpenses(next);
    const { error } = saveExpensesToStorage(next);
    setStorageError(error ?? null);
    return !error;
  }, []);

  const addExpense = useCallback(
    (input: ExpenseInput): Expense => {
      const now = new Date().toISOString();
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const created: Expense = {
        id,
        date: input.date,
        amount: Math.round(input.amount * 100) / 100,
        category: input.category,
        description: input.description.trim(),
        createdAt: now,
        updatedAt: now,
      };
      persist([created, ...expenses]);
      return created;
    },
    [expenses, persist]
  );

  const updateExpense = useCallback(
    (id: string, input: ExpenseInput): boolean => {
      const now = new Date().toISOString();
      const next = expenses.map((item) =>
        item.id === id
          ? {
              ...item,
              date: input.date,
              amount: Math.round(input.amount * 100) / 100,
              category: input.category,
              description: input.description.trim(),
              updatedAt: now,
            }
          : item
      );
      return persist(next);
    },
    [expenses, persist]
  );

  const deleteExpense = useCallback(
    (id: string): boolean => {
      const next = expenses.filter((item) => item.id !== id);
      return persist(next);
    },
    [expenses, persist]
  );

  const clearAllExpenses = useCallback(() => {
    persist([]);
  }, [persist]);

  const loadSampleData = useCallback(() => {
    const sample = createSampleExpenses();
    persist(sample);
  }, [persist]);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  // Filtered and sorted list
  const filteredExpenses = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    const filtered = expenses.filter((expense) => {
      if (filters.category !== "All" && expense.category !== filters.category) {
        return false;
      }
      if (filters.startDate && expense.date < filters.startDate) {
        return false;
      }
      if (filters.endDate && expense.date > filters.endDate) {
        return false;
      }
      if (query) {
        const matchesDescription = expense.description.toLowerCase().includes(query);
        const matchesCategory = expense.category.toLowerCase().includes(query);
        const matchesAmount = expense.amount.toFixed(2).includes(query);
        if (!matchesDescription && !matchesCategory && !matchesAmount) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (filters.sortBy) {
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
  }, [expenses, filters]);

  const hasActiveFilters = useMemo(() => {
    return (
      filters.search.trim() !== "" ||
      filters.category !== "All" ||
      filters.startDate !== "" ||
      filters.endDate !== ""
    );
  }, [filters]);

  // Analytics & summaries (computed across all expenses, plus filtered subtotal)
  const analytics = useMemo(() => {
    const totalSpending = expenses.reduce((sum, e) => sum + e.amount, 0);
    const filteredTotal = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

    let currentMonthTotal = 0;
    let currentMonthCount = 0;
    let prevMonthTotal = 0;

    const categoryTotals = new Map<ExpenseCategory, { total: number; count: number }>();
    for (const cat of EXPENSE_CATEGORIES) {
      categoryTotals.set(cat, { total: 0, count: 0 });
    }

    for (const expense of expenses) {
      const mKey = getMonthKey(expense.date);
      if (mKey === currentMonthKey) {
        currentMonthTotal += expense.amount;
        currentMonthCount += 1;
      } else if (mKey === prevMonthKey) {
        prevMonthTotal += expense.amount;
      }
      const entry = categoryTotals.get(expense.category);
      if (entry) {
        entry.total += expense.amount;
        entry.count += 1;
      }
    }

    const monthOverMonthChange =
      prevMonthTotal > 0
        ? ((currentMonthTotal - prevMonthTotal) / prevMonthTotal) * 100
        : null;

    const averageExpense = expenses.length > 0 ? totalSpending / expenses.length : 0;

    const categoryBreakdown: CategorySummary[] = EXPENSE_CATEGORIES.map((category) => {
      const entry = categoryTotals.get(category) ?? { total: 0, count: 0 };
      return {
        category,
        total: entry.total,
        count: entry.count,
        percentage: totalSpending > 0 ? (entry.total / totalSpending) * 100 : 0,
      };
    }).sort((a, b) => b.total - a.total);

    const topCategory =
      categoryBreakdown.length > 0 && categoryBreakdown[0].total > 0
        ? categoryBreakdown[0]
        : null;

    // Last 6 months trend
    const monthlyTrend: MonthlyPoint[] = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = new Intl.DateTimeFormat("en-US", { month: "short" }).format(d);
      const fullLabel = new Intl.DateTimeFormat("en-US", {
        month: "short",
        year: "numeric",
      }).format(d);
      monthlyTrend.push({ key, label, fullLabel, total: 0, count: 0 });
    }

    const monthMap = new Map(monthlyTrend.map((m) => [m.key, m]));
    for (const expense of expenses) {
      const bucket = monthMap.get(getMonthKey(expense.date));
      if (bucket) {
        bucket.total += expense.amount;
        bucket.count += 1;
      }
    }

    return {
      totalSpending,
      totalCount: expenses.length,
      filteredTotal,
      filteredCount: filteredExpenses.length,
      currentMonthTotal,
      currentMonthCount,
      prevMonthTotal,
      monthOverMonthChange,
      averageExpense,
      categoryBreakdown,
      topCategory,
      monthlyTrend,
    };
  }, [expenses, filteredExpenses]);

  return {
    expenses,
    filteredExpenses,
    filters,
    setFilters,
    resetFilters,
    hasActiveFilters,
    isLoading,
    storageError,
    dismissStorageError: () => setStorageError(null),
    addExpense,
    updateExpense,
    deleteExpense,
    clearAllExpenses,
    loadSampleData,
    analytics,
  };
}
