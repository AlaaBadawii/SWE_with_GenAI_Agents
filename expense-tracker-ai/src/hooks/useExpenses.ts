"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createSampleExpenses, STORAGE_KEY } from "@/lib/constants";
import { getMonthKey, getTodayISO } from "@/lib/format";
import { loadExpensesFromStorage, saveExpensesToStorage } from "@/lib/storage";
import { isValidExpenseInput } from "@/lib/validation";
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

const SHORT_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

const SHORT_MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100);
}

function fromCents(cents: number): number {
  return cents / 100;
}

function createExpenseRecord(input: ExpenseInput): Expense {
  const now = new Date().toISOString();
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    date: input.date,
    amount: fromCents(toCents(input.amount)),
    category: input.category,
    description: input.description.trim(),
    createdAt: now,
    updatedAt: now,
  };
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const expensesRef = useRef<Expense[]>([]);
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [todayISO, setTodayISO] = useState<string>(() => getTodayISO());

  // Hydrate from localStorage on client mount
  useEffect(() => {
    const result = loadExpensesFromStorage();
    if (result.error) {
      setStorageError(result.error);
    }
    if (result.data === null) {
      // First visit: seed with realistic demo data so dashboard & charts shine immediately
      const seeded = createSampleExpenses();
      expensesRef.current = seeded;
      setExpenses(seeded);
      const saveResult = saveExpensesToStorage(seeded);
      if (saveResult.error) {
        setStorageError(saveResult.error);
      }
    } else {
      expensesRef.current = result.data;
      setExpenses(result.data);
    }
    setIsLoading(false);
  }, []);

  // Synchronize changes from other browser tabs/windows
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) {
        return;
      }
      if (event.newValue === null) {
        expensesRef.current = [];
        setExpenses([]);
        setStorageError(null);
        return;
      }
      const result = loadExpensesFromStorage();
      const next = result.data ?? [];
      expensesRef.current = next;
      setExpenses(next);
      setStorageError(result.error ?? null);
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Refresh todayISO on focus / visibility change to handle midnight rollovers
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const syncToday = () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      const current = getTodayISO();
      setTodayISO((prev) => (prev === current ? prev : current));
    };

    window.addEventListener("focus", syncToday);
    document.addEventListener("visibilitychange", syncToday);
    return () => {
      window.removeEventListener("focus", syncToday);
      document.removeEventListener("visibilitychange", syncToday);
    };
  }, []);

  const persist = useCallback((next: Expense[]): boolean => {
    const { error } = saveExpensesToStorage(next);
    if (error) {
      setStorageError(error);
      return false;
    }
    expensesRef.current = next;
    setExpenses(next);
    setStorageError(null);
    return true;
  }, []);

  const tryAddExpense = useCallback(
    (input: ExpenseInput): { expense: Expense | null; saved: boolean } => {
      if (!isValidExpenseInput(input)) {
        setStorageError(
          "Invalid expense details. Please check the date, amount, category, and description."
        );
        return { expense: null, saved: false };
      }

      const created = createExpenseRecord(input);
      const saved = persist([created, ...expensesRef.current]);
      return {
        expense: saved ? created : null,
        saved,
      };
    },
    [persist]
  );

  const addExpense = useCallback(
    (input: ExpenseInput): Expense => {
      const created = createExpenseRecord(input);
      if (!isValidExpenseInput(input)) {
        setStorageError(
          "Invalid expense details. Please check the date, amount, category, and description."
        );
        return created;
      }
      persist([created, ...expensesRef.current]);
      return created;
    },
    [persist]
  );

  const updateExpense = useCallback(
    (id: string, input: ExpenseInput): boolean => {
      if (!isValidExpenseInput(input)) {
        setStorageError(
          "Invalid expense details. Please check the date, amount, category, and description."
        );
        return false;
      }
      const current = expensesRef.current;
      if (!current.some((item) => item.id === id)) {
        setStorageError("Could not update expense because it was not found.");
        return false;
      }
      const now = new Date().toISOString();
      const next = current.map((item) =>
        item.id === id
          ? {
              ...item,
              date: input.date,
              amount: fromCents(toCents(input.amount)),
              category: input.category,
              description: input.description.trim(),
              updatedAt: now,
            }
          : item
      );
      return persist(next);
    },
    [persist]
  );

  const deleteExpense = useCallback(
    (id: string): boolean => {
      const next = expensesRef.current.filter((item) => item.id !== id);
      return persist(next);
    },
    [persist]
  );

  const clearAllExpenses = useCallback((): boolean => {
    return persist([]);
  }, [persist]);

  const loadSampleData = useCallback((): boolean => {
    const sample = createSampleExpenses();
    return persist(sample);
  }, [persist]);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const dismissStorageError = useCallback(() => {
    setStorageError(null);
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

  // Overview analytics computed across all expenses using integer cent math
  const overviewAnalytics = useMemo(() => {
    let totalSpendingCents = 0;

    const [todayYear, todayMonth] = todayISO.split("-").map(Number);
    const currentMonthDate = new Date(Date.UTC(todayYear, todayMonth - 1, 1));
    const currentMonthKey = `${currentMonthDate.getUTCFullYear()}-${String(
      currentMonthDate.getUTCMonth() + 1
    ).padStart(2, "0")}`;
    const prevMonthDate = new Date(Date.UTC(todayYear, todayMonth - 2, 1));
    const prevMonthKey = `${prevMonthDate.getUTCFullYear()}-${String(
      prevMonthDate.getUTCMonth() + 1
    ).padStart(2, "0")}`;

    let currentMonthCents = 0;
    let currentMonthCount = 0;
    let prevMonthCents = 0;

    const categoryTotals = new Map<
      ExpenseCategory,
      { totalCents: number; count: number }
    >();
    for (const cat of EXPENSE_CATEGORIES) {
      categoryTotals.set(cat, { totalCents: 0, count: 0 });
    }

    // Last 6 months trend buckets derived from todayISO via UTC math
    const monthlyTrendBuckets: Array<{
      key: string;
      label: string;
      fullLabel: string;
      totalCents: number;
      count: number;
    }> = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const d = new Date(Date.UTC(todayYear, todayMonth - 1 - offset, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(
        2,
        "0"
      )}`;
      const label = SHORT_MONTH_FORMATTER.format(d);
      const fullLabel = SHORT_MONTH_YEAR_FORMATTER.format(d);
      monthlyTrendBuckets.push({
        key,
        label,
        fullLabel,
        totalCents: 0,
        count: 0,
      });
    }
    const monthMap = new Map(monthlyTrendBuckets.map((m) => [m.key, m]));

    for (const expense of expenses) {
      const amountCents = toCents(expense.amount);
      totalSpendingCents += amountCents;

      const mKey = getMonthKey(expense.date);
      if (mKey === currentMonthKey) {
        currentMonthCents += amountCents;
        currentMonthCount += 1;
      } else if (mKey === prevMonthKey) {
        prevMonthCents += amountCents;
      }

      const entry = categoryTotals.get(expense.category);
      if (entry) {
        entry.totalCents += amountCents;
        entry.count += 1;
      }

      const bucket = monthMap.get(mKey);
      if (bucket) {
        bucket.totalCents += amountCents;
        bucket.count += 1;
      }
    }

    const totalSpending = fromCents(totalSpendingCents);
    const currentMonthTotal = fromCents(currentMonthCents);
    const prevMonthTotal = fromCents(prevMonthCents);

    const monthOverMonthChange =
      prevMonthCents > 0
        ? ((currentMonthCents - prevMonthCents) / prevMonthCents) * 100
        : null;

    const averageExpense =
      expenses.length > 0 ? totalSpending / expenses.length : 0;

    const categoryBreakdown: CategorySummary[] = EXPENSE_CATEGORIES.map(
      (category) => {
        const entry = categoryTotals.get(category) ?? {
          totalCents: 0,
          count: 0,
        };
        return {
          category,
          total: fromCents(entry.totalCents),
          count: entry.count,
          percentage:
            totalSpendingCents > 0
              ? (entry.totalCents / totalSpendingCents) * 100
              : 0,
        };
      }
    ).sort((a, b) => b.total - a.total);

    const topCategory =
      categoryBreakdown.length > 0 && categoryBreakdown[0].total > 0
        ? categoryBreakdown[0]
        : null;

    const monthlyTrend: MonthlyPoint[] = monthlyTrendBuckets.map((bucket) => ({
      key: bucket.key,
      label: bucket.label,
      fullLabel: bucket.fullLabel,
      total: fromCents(bucket.totalCents),
      count: bucket.count,
    }));

    return {
      totalSpending,
      totalCount: expenses.length,
      currentMonthTotal,
      currentMonthCount,
      prevMonthTotal,
      monthOverMonthChange,
      averageExpense,
      categoryBreakdown,
      topCategory,
      monthlyTrend,
    };
  }, [expenses, todayISO]);

  // Filtered subtotal isolated from overview analytics
  const filteredSummary = useMemo(() => {
    const filteredTotalCents = filteredExpenses.reduce(
      (sum, e) => sum + toCents(e.amount),
      0
    );
    return {
      filteredTotal: fromCents(filteredTotalCents),
      filteredCount: filteredExpenses.length,
    };
  }, [filteredExpenses]);

  const analytics = useMemo(
    () => ({
      ...overviewAnalytics,
      ...filteredSummary,
    }),
    [overviewAnalytics, filteredSummary]
  );

  return {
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
    tryAddExpense,
    updateExpense,
    deleteExpense,
    clearAllExpenses,
    loadSampleData,
    analytics,
  };
}
