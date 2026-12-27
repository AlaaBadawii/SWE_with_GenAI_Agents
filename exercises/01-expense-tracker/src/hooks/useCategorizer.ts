"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  predictCategory,
  trainCategorizer,
} from "@/lib/categorization";
import { getTodayLocalISO } from "@/lib/dates";
import { CategorySuggestion } from "@/types/categorization";
import { Expense } from "@/types/expense";

export const SMART_CATEGORIZATION_STORAGE_KEY =
  "expense-tracker:v1:smart-categorization-enabled";

export interface UseCategorizerResult {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  toggleEnabled: () => void;
  predict: (description: string) => CategorySuggestion | null;
}

export function readSmartCategorizationPreference(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(SMART_CATEGORIZATION_STORAGE_KEY);
    return raw === "false" ? false : true;
  } catch {
    return true;
  }
}

export function writeSmartCategorizationPreference(enabled: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      SMART_CATEGORIZATION_STORAGE_KEY,
      enabled ? "true" : "false"
    );
  } catch {
    // Best-effort preference persistence: never block Expense CRUD on QuotaExceededError
  }
}

export function resolvePreferenceFromStorageEvent(
  event: Pick<StorageEvent, "key" | "newValue">
): boolean | null {
  if (
    event.key !== SMART_CATEGORIZATION_STORAGE_KEY &&
    event.key !== null
  ) {
    return null;
  }
  if (event.newValue === null) {
    return true;
  }
  return event.newValue !== "false";
}

export function useCategorizer(
  expenses: readonly Expense[],
  isActive: boolean
): UseCategorizerResult {
  const [enabled, setEnabledState] = useState<boolean>(true);
  const [referenceDate, setReferenceDate] = useState<string>(() =>
    getTodayLocalISO()
  );

  // Hydrate preference on client mount (SSR-safe)
  useEffect(() => {
    setEnabledState(readSmartCategorizationPreference());
  }, []);

  // Refresh referenceDate whenever the modal opens so long-lived tabs stay accurate past midnight (VN-4)
  useEffect(() => {
    if (!isActive) return;
    const today = getTodayLocalISO();
    setReferenceDate((prev) => (prev === today ? prev : today));
  }, [isActive]);

  // Cross-tab synchronization for the single optional boolean preference key
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const handleStorage = (event: StorageEvent) => {
      const next = resolvePreferenceFromStorageEvent(event);
      if (next !== null) {
        setEnabledState(next);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    writeSmartCategorizationPreference(next);
  }, []);

  const toggleEnabled = useCallback(() => {
    setEnabledState((prev) => {
      const next = !prev;
      writeSmartCategorizationPreference(next);
      return next;
    });
  }, []);

  // Lazy model build: zero CPU cost on mount or while ExpenseFormModal is closed
  const model = useMemo(() => {
    if (!isActive || !enabled) {
      return null;
    }
    return trainCategorizer(expenses, { referenceDate });
  }, [expenses, isActive, enabled, referenceDate]);

  const predict = useCallback(
    (description: string): CategorySuggestion | null => {
      if (!enabled || !model) {
        return null;
      }
      return predictCategory(model, { description });
    },
    [enabled, model]
  );

  return {
    enabled,
    setEnabled,
    toggleEnabled,
    predict,
  };
}
