import { getMonthKey } from "@/lib/format";
import {
  BudgetStatus,
  CategoryBudgetMap,
  CategoryBudgetProgress,
  MonthlyBudgetSummary,
} from "@/types/budget";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";

export const BUDGETS_STORAGE_KEY = "expense-tracker:v1:budgets";
export const BUDGET_WARNING_THRESHOLD = 80;
export const BUDGET_MAX_AMOUNT = 1_000_000;

const VALID_AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

const STATUS_SORT_ORDER: Record<BudgetStatus, number> = {
  exceeded: 0,
  warning: 1,
  ok: 2,
  unset: 3,
};

function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100);
}

function fromCents(cents: number): number {
  return cents / 100;
}

function isExpenseCategory(value: string): value is ExpenseCategory {
  return EXPENSE_CATEGORIES.includes(value as ExpenseCategory);
}

function normalizeValidBudgetLimit(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value <= 0 ||
    value > BUDGET_MAX_AMOUNT
  ) {
    return null;
  }
  const rounded = fromCents(toCents(value));
  if (rounded <= 0 || rounded > BUDGET_MAX_AMOUNT) {
    return null;
  }
  return rounded;
}

export function validateBudgetAmount(raw: string): {
  valid: boolean;
  value?: number;
  error?: string;
} {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { valid: true, value: undefined };
  }

  if (!VALID_AMOUNT_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: "Enter a positive amount with up to 2 decimal places.",
    };
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return {
      valid: false,
      error: "Budget limit must be greater than $0.00.",
    };
  }

  const rounded = fromCents(toCents(numeric));
  if (rounded <= 0) {
    return {
      valid: false,
      error: "Budget limit must be greater than $0.00.",
    };
  }

  if (rounded > BUDGET_MAX_AMOUNT) {
    return {
      valid: false,
      error: `Budget limit cannot exceed $${BUDGET_MAX_AMOUNT.toLocaleString("en-US")}.`,
    };
  }

  return { valid: true, value: rounded };
}

export function parseStoredBudgets(raw: string | null): {
  data: CategoryBudgetMap;
  error?: string;
} {
  if (raw === null) {
    return { data: {} };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      data: {},
      error: "Unable to read budgets from localStorage.",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      data: {},
      error: "Stored budget data was malformed and has been reset.",
    };
  }

  const entries = Object.entries(parsed as Record<string, unknown>);
  const data: CategoryBudgetMap = {};
  let skippedCount = 0;

  for (const [key, value] of entries) {
    if (!isExpenseCategory(key)) {
      skippedCount += 1;
      continue;
    }

    const normalized = normalizeValidBudgetLimit(value);
    if (normalized === null) {
      skippedCount += 1;
      continue;
    }

    data[key] = normalized;
  }

  if (skippedCount > 0) {
    return {
      data,
      error: "Some malformed stored budget entries were skipped.",
    };
  }

  return { data };
}

export function loadBudgetsFromStorage(): {
  data: CategoryBudgetMap;
  error?: string;
} {
  if (typeof window === "undefined") {
    return { data: {} };
  }

  try {
    const raw = window.localStorage.getItem(BUDGETS_STORAGE_KEY);
    return parseStoredBudgets(raw);
  } catch {
    return {
      data: {},
      error: "Unable to read budgets from localStorage.",
    };
  }
}

export function saveBudgetsToStorage(budgets: CategoryBudgetMap): {
  error?: string;
} {
  if (typeof window === "undefined") {
    return {};
  }

  const sanitized: CategoryBudgetMap = {};
  for (const category of EXPENSE_CATEGORIES) {
    const normalized = normalizeValidBudgetLimit(budgets[category]);
    if (normalized !== null) {
      sanitized[category] = normalized;
    }
  }

  try {
    window.localStorage.setItem(BUDGETS_STORAGE_KEY, JSON.stringify(sanitized));
    return {};
  } catch {
    return {
      error:
        "Could not save budgets to localStorage. Storage may be full or restricted.",
    };
  }
}

export function computeMonthlyBudgetSummary(
  expenses: Expense[],
  budgets: CategoryBudgetMap,
  monthKey: string
): MonthlyBudgetSummary {
  const spentByCategory = new Map<
    ExpenseCategory,
    { spentCents: number; transactionCount: number }
  >();
  for (const category of EXPENSE_CATEGORIES) {
    spentByCategory.set(category, { spentCents: 0, transactionCount: 0 });
  }

  let totalSpentAllCents = 0;

  for (const expense of expenses) {
    if (getMonthKey(expense.date) !== monthKey) {
      continue;
    }
    const amountCents = toCents(expense.amount);
    totalSpentAllCents += amountCents;
    const entry = spentByCategory.get(expense.category);
    if (entry) {
      entry.spentCents += amountCents;
      entry.transactionCount += 1;
    }
  }

  let totalBudgetCents = 0;
  let totalSpentInBudgetedCents = 0;
  let budgetedCategoryCount = 0;
  let warningCount = 0;
  let exceededCount = 0;

  const items: CategoryBudgetProgress[] = EXPENSE_CATEGORIES.map((category) => {
    const entry = spentByCategory.get(category) ?? {
      spentCents: 0,
      transactionCount: 0,
    };
    const spent = fromCents(entry.spentCents);
    const normalizedLimit = normalizeValidBudgetLimit(budgets[category]);

    if (normalizedLimit === null) {
      return {
        category,
        limit: null,
        spent,
        remaining: null,
        percentage: null,
        status: "unset",
        transactionCount: entry.transactionCount,
      };
    }

    const limitCents = toCents(normalizedLimit);
    const limit = fromCents(limitCents);
    const remaining = fromCents(limitCents - entry.spentCents);
    const percentage = (entry.spentCents / limitCents) * 100;

    let status: BudgetStatus;
    if (entry.spentCents > limitCents) {
      status = "exceeded";
      exceededCount += 1;
    } else if (percentage >= BUDGET_WARNING_THRESHOLD) {
      status = "warning";
      warningCount += 1;
    } else {
      status = "ok";
    }

    totalBudgetCents += limitCents;
    totalSpentInBudgetedCents += entry.spentCents;
    budgetedCategoryCount += 1;

    return {
      category,
      limit,
      spent,
      remaining,
      percentage,
      status,
      transactionCount: entry.transactionCount,
    };
  });

  items.sort((a, b) => {
    const rankDiff = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
    if (rankDiff !== 0) {
      return rankDiff;
    }
    if (a.status !== "unset" && b.status !== "unset") {
      const pctDiff = (b.percentage ?? 0) - (a.percentage ?? 0);
      if (pctDiff !== 0) {
        return pctDiff;
      }
    }
    const spentDiff = b.spent - a.spent;
    if (spentDiff !== 0) {
      return spentDiff;
    }
    return a.category.localeCompare(b.category);
  });

  return {
    monthKey,
    totalBudget: fromCents(totalBudgetCents),
    totalSpentInBudgetedCategories: fromCents(totalSpentInBudgetedCents),
    totalSpentAllCategories: fromCents(totalSpentAllCents),
    overallPercentage:
      totalBudgetCents > 0
        ? (totalSpentInBudgetedCents / totalBudgetCents) * 100
        : null,
    budgetedCategoryCount,
    warningCount,
    exceededCount,
    items,
  };
}
