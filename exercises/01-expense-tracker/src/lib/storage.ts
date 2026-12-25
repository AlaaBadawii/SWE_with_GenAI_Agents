import { STORAGE_KEY } from "@/lib/constants";
import { isValidCalendarDate } from "@/lib/validation";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";

export interface StorageResult<T> {
  data: T;
  error?: string;
}

const MAX_STORED_AMOUNT = 1_000_000;
const MAX_STORED_DESCRIPTION_LENGTH = 500;

function normalizeStoredExpense(item: unknown): Expense | null {
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return null;
  }
  const candidate = item as Record<string, unknown>;

  if (typeof candidate.id !== "string") {
    return null;
  }
  const trimmedId = candidate.id.trim();
  if (trimmedId.length === 0) {
    return null;
  }

  if (
    typeof candidate.date !== "string" ||
    !isValidCalendarDate(candidate.date, 1900, 2100)
  ) {
    return null;
  }

  if (
    typeof candidate.amount !== "number" ||
    !Number.isFinite(candidate.amount) ||
    candidate.amount <= 0 ||
    candidate.amount > MAX_STORED_AMOUNT
  ) {
    return null;
  }
  const normalizedAmount =
    Math.round((candidate.amount + Number.EPSILON) * 100) / 100;
  if (normalizedAmount <= 0 || normalizedAmount > MAX_STORED_AMOUNT) {
    return null;
  }

  if (
    typeof candidate.category !== "string" ||
    !EXPENSE_CATEGORIES.includes(candidate.category as ExpenseCategory)
  ) {
    return null;
  }

  if (typeof candidate.description !== "string") {
    return null;
  }
  const trimmedDescription = candidate.description.trim();
  if (
    trimmedDescription.length < 1 ||
    trimmedDescription.length > MAX_STORED_DESCRIPTION_LENGTH
  ) {
    return null;
  }

  const fallbackTimestamp = `${candidate.date}T00:00:00.000Z`;
  const createdAt =
    typeof candidate.createdAt === "string" &&
    candidate.createdAt.trim().length > 0
      ? candidate.createdAt
      : fallbackTimestamp;
  const updatedAt =
    typeof candidate.updatedAt === "string" &&
    candidate.updatedAt.trim().length > 0
      ? candidate.updatedAt
      : fallbackTimestamp;

  return {
    id: trimmedId,
    date: candidate.date,
    amount: normalizedAmount,
    category: candidate.category as ExpenseCategory,
    description: trimmedDescription,
    createdAt,
    updatedAt,
  };
}

export function parseStoredExpenses(
  raw: string | null
): StorageResult<Expense[] | null> {
  if (raw === null) {
    return { data: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      data: [],
      error: "Unable to read expenses from localStorage.",
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      data: [],
      error: "Stored expense data was malformed and has been reset.",
    };
  }

  const seenIds = new Set<string>();
  const valid: Expense[] = [];

  for (const item of parsed) {
    const normalized = normalizeStoredExpense(item);
    if (!normalized || seenIds.has(normalized.id)) {
      continue;
    }
    seenIds.add(normalized.id);
    valid.push(normalized);
  }

  if (valid.length < parsed.length) {
    return {
      data: valid,
      error: "Some malformed stored expense records were skipped.",
    };
  }

  return { data: valid };
}

export function loadExpensesFromStorage(): StorageResult<Expense[] | null> {
  if (typeof window === "undefined") {
    return { data: null };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return parseStoredExpenses(raw);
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
