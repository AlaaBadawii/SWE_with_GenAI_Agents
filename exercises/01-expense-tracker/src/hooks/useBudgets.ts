"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BUDGET_MAX_AMOUNT,
  BUDGETS_STORAGE_KEY,
  loadBudgetsFromStorage,
  saveBudgetsToStorage,
} from "@/lib/budgets";
import { CategoryBudgetMap } from "@/types/budget";
import { EXPENSE_CATEGORIES, ExpenseCategory } from "@/types/expense";

function roundToCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isValidLimit(value: number): boolean {
  if (!Number.isFinite(value) || value <= 0 || value > BUDGET_MAX_AMOUNT) {
    return false;
  }
  const rounded = roundToCents(value);
  return rounded > 0 && rounded <= BUDGET_MAX_AMOUNT;
}

export function useBudgets() {
  const [budgets, setBudgets] = useState<CategoryBudgetMap>({});
  const budgetsRef = useRef<CategoryBudgetMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const [budgetError, setBudgetError] = useState<string | null>(null);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    const result = loadBudgetsFromStorage();
    budgetsRef.current = result.data;
    setBudgets(result.data);
    setBudgetError(result.error ?? null);
    setIsLoading(false);
  }, []);

  // Synchronize changes from other browser tabs/windows
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== BUDGETS_STORAGE_KEY && event.key !== null) {
        return;
      }

      if (event.newValue === null) {
        budgetsRef.current = {};
        setBudgets({});
        setBudgetError(null);
        return;
      }

      const result = loadBudgetsFromStorage();
      budgetsRef.current = result.data;
      setBudgets(result.data);
      setBudgetError(result.error ?? null);
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const persist = useCallback((next: CategoryBudgetMap): boolean => {
    const { error } = saveBudgetsToStorage(next);
    if (error) {
      setBudgetError(error);
      return false;
    }

    budgetsRef.current = next;
    setBudgets(next);
    setBudgetError(null);
    return true;
  }, []);

  const setCategoryBudget = useCallback(
    (category: ExpenseCategory, limit: number | null): boolean => {
      if (!EXPENSE_CATEGORIES.includes(category)) {
        setBudgetError("Invalid budget category.");
        return false;
      }

      const next: CategoryBudgetMap = { ...budgetsRef.current };

      if (limit === null) {
        delete next[category];
        return persist(next);
      }

      if (!isValidLimit(limit)) {
        setBudgetError(
          `Budget limit must be greater than $0.00 and no more than $${BUDGET_MAX_AMOUNT.toLocaleString("en-US")}.`
        );
        return false;
      }

      next[category] = roundToCents(limit);
      return persist(next);
    },
    [persist]
  );

  const saveBudgets = useCallback(
    (next: CategoryBudgetMap): boolean => {
      const normalized: CategoryBudgetMap = {};

      for (const category of EXPENSE_CATEGORIES) {
        const value = next[category];
        if (value === undefined) {
          continue;
        }
        if (typeof value !== "number" || !isValidLimit(value)) {
          setBudgetError(
            `Invalid budget limit for ${category}. Enter an amount between $0.01 and $${BUDGET_MAX_AMOUNT.toLocaleString("en-US")}.`
          );
          return false;
        }
        normalized[category] = roundToCents(value);
      }

      return persist(normalized);
    },
    [persist]
  );

  const clearAllBudgets = useCallback((): boolean => {
    return persist({});
  }, [persist]);

  const dismissBudgetError = useCallback(() => {
    setBudgetError(null);
  }, []);

  return {
    budgets,
    isLoading,
    budgetError,
    dismissBudgetError,
    setCategoryBudget,
    saveBudgets,
    clearAllBudgets,
  };
}
