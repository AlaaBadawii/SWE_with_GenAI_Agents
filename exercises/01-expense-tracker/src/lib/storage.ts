import { STORAGE_KEY } from "@/lib/constants";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";

export interface StorageResult<T> {
  data: T;
  error?: string;
}

function isValidExpense(item: unknown): item is Expense {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.date) &&
    typeof candidate.amount === "number" &&
    Number.isFinite(candidate.amount) &&
    candidate.amount > 0 &&
    typeof candidate.category === "string" &&
    EXPENSE_CATEGORIES.includes(candidate.category as ExpenseCategory) &&
    typeof candidate.description === "string"
  );
}

export function loadExpensesFromStorage(): StorageResult<Expense[] | null> {
  if (typeof window === "undefined") {
    return { data: null };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return { data: null };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        data: [],
        error: "Stored expense data was malformed and has been reset.",
      };
    }
    const valid = parsed.filter(isValidExpense);
    return { data: valid };
  } catch {
    return {
      data: [],
      error: "Unable to read expenses from localStorage.",
    };
  }
}

export function saveExpensesToStorage(expenses: Expense[]): { error?: string } {
  if (typeof window === "undefined") {
    return {};
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    return {};
  } catch {
    return {
      error: "Could not save changes to localStorage. Storage may be full or restricted.",
    };
  }
}
