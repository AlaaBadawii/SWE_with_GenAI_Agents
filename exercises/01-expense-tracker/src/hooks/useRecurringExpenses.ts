"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getTodayISO } from "@/lib/format";
import {
  advanceRecurringDate,
  computeInitialNextDueDate,
  computeRecurringSummary,
  detectRecurringPatterns,
  isValidRecurringInput,
  loadRecurringFromStorage,
  RECURRING_STORAGE_KEY,
  saveRecurringToStorage,
} from "@/lib/recurring";
import { Expense } from "@/types/expense";
import {
  RecurringExpense,
  RecurringExpenseInput,
} from "@/types/recurring";

function roundToCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function createRecurringRecord(input: RecurringExpenseInput): RecurringExpense {
  const now = new Date().toISOString();
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `rec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const endDate =
    input.endDate && input.endDate.trim().length > 0
      ? input.endDate.trim()
      : null;

  return {
    id,
    description: input.description.trim(),
    amount: roundToCents(input.amount),
    category: input.category,
    frequency: input.frequency,
    startDate: input.startDate,
    nextDueDate: computeInitialNextDueDate(input.startDate, input.frequency),
    endDate,
    isActive: input.isActive ?? true,
    lastGeneratedDate: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function useRecurringExpenses(expenses: Expense[] = []) {
  const [recurringExpenses, setRecurringExpenses] = useState<
    RecurringExpense[]
  >([]);
  const recurringRef = useRef<RecurringExpense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [recurringError, setRecurringError] = useState<string | null>(null);
  const [todayISO, setTodayISO] = useState<string>(() => getTodayISO());

  // Hydrate from localStorage on client mount
  useEffect(() => {
    const result = loadRecurringFromStorage();
    if (result.error) {
      setRecurringError(result.error);
    }
    const initial = result.data ?? [];
    recurringRef.current = initial;
    setRecurringExpenses(initial);
    setIsLoading(false);
  }, []);

  // Synchronize changes from other browser tabs/windows
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== RECURRING_STORAGE_KEY && event.key !== null) {
        return;
      }
      if (event.newValue === null) {
        recurringRef.current = [];
        setRecurringExpenses([]);
        setRecurringError(null);
        return;
      }
      const result = loadRecurringFromStorage();
      const next = result.data ?? [];
      recurringRef.current = next;
      setRecurringExpenses(next);
      setRecurringError(result.error ?? null);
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

  const persist = useCallback((next: RecurringExpense[]): boolean => {
    const { error } = saveRecurringToStorage(next);
    if (error) {
      setRecurringError(error);
      return false;
    }
    recurringRef.current = next;
    setRecurringExpenses(next);
    setRecurringError(null);
    return true;
  }, []);

  const dismissRecurringError = useCallback(() => {
    setRecurringError(null);
  }, []);

  const addRecurring = useCallback(
    (
      input: RecurringExpenseInput
    ): { item: RecurringExpense | null; saved: boolean } => {
      if (!isValidRecurringInput(input)) {
        setRecurringError(
          "Invalid recurring expense details. Please check the description, amount, category, frequency, and dates."
        );
        return { item: null, saved: false };
      }

      const created = createRecurringRecord(input);
      const saved = persist([created, ...recurringRef.current]);
      return {
        item: saved ? created : null,
        saved,
      };
    },
    [persist]
  );

  const updateRecurring = useCallback(
    (id: string, input: RecurringExpenseInput): boolean => {
      if (!isValidRecurringInput(input)) {
        setRecurringError(
          "Invalid recurring expense details. Please check the description, amount, category, frequency, and dates."
        );
        return false;
      }

      const current = recurringRef.current;
      if (!current.some((item) => item.id === id)) {
        setRecurringError(
          "Could not update recurring expense because it was not found."
        );
        return false;
      }

      const now = new Date().toISOString();
      const endDate =
        input.endDate && input.endDate.trim().length > 0
          ? input.endDate.trim()
          : null;

      const next = current.map((item) => {
        if (item.id !== id) {
          return item;
        }

        const nextDueDate =
          !item.lastGeneratedDate || item.nextDueDate < input.startDate
            ? input.startDate
            : item.nextDueDate;

        return {
          ...item,
          description: input.description.trim(),
          amount: roundToCents(input.amount),
          category: input.category,
          frequency: input.frequency,
          startDate: input.startDate,
          nextDueDate,
          endDate,
          isActive: input.isActive ?? item.isActive,
          updatedAt: now,
        };
      });

      return persist(next);
    },
    [persist]
  );

  const deleteRecurring = useCallback(
    (id: string): boolean => {
      const next = recurringRef.current.filter((item) => item.id !== id);
      return persist(next);
    },
    [persist]
  );

  const toggleRecurringActive = useCallback(
    (id: string): boolean => {
      const current = recurringRef.current;
      if (!current.some((item) => item.id === id)) {
        setRecurringError(
          "Could not update recurring expense because it was not found."
        );
        return false;
      }

      const now = new Date().toISOString();
      const next = current.map((item) =>
        item.id === id
          ? {
              ...item,
              isActive: !item.isActive,
              updatedAt: now,
            }
          : item
      );

      return persist(next);
    },
    [persist]
  );

  const markOccurrenceLogged = useCallback(
    (id: string): boolean => {
      const current = recurringRef.current;
      const target = current.find((item) => item.id === id);
      if (!target) {
        setRecurringError(
          "Could not log recurring occurrence because the rule was not found."
        );
        return false;
      }

      const now = new Date().toISOString();
      const loggedDate = target.nextDueDate;
      const nextDueDate = advanceRecurringDate(loggedDate, target.frequency);
      const shouldPause = Boolean(target.endDate && nextDueDate > target.endDate);

      const next = current.map((item) =>
        item.id === id
          ? {
              ...item,
              lastGeneratedDate: loggedDate,
              nextDueDate,
              isActive: shouldPause ? false : item.isActive,
              updatedAt: now,
            }
          : item
      );

      return persist(next);
    },
    [persist]
  );

  const summary = useMemo(
    () => computeRecurringSummary(recurringExpenses, todayISO),
    [recurringExpenses, todayISO]
  );

  const detectedCandidates = useMemo(
    () => detectRecurringPatterns(expenses, recurringExpenses),
    [expenses, recurringExpenses]
  );

  return {
    recurringExpenses,
    isLoading,
    recurringError,
    dismissRecurringError,
    summary,
    detectedCandidates,
    addRecurring,
    updateRecurring,
    deleteRecurring,
    toggleRecurringActive,
    markOccurrenceLogged,
  };
}
