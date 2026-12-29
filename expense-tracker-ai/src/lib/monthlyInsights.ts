import { BUDGET_MAX_AMOUNT } from "@/lib/budgets";
import { getIsoMonthKey, isValidIsoCalendarDate } from "@/lib/dates";
import { CategoryBudgetMap } from "@/types/budget";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";
import {
  BudgetStreakStatus,
  MonthlyBudgetStreak,
  MonthlyInsightCategoryItem,
  MonthlyInsightsData,
} from "@/types/monthlyInsights";

const MS_PER_DAY = 86_400_000;

const CATEGORY_ORDER = new Map<ExpenseCategory, number>(
  EXPENSE_CATEGORIES.map((category, index) => [category, index])
);

function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100);
}

function fromCents(cents: number): number {
  return cents / 100;
}

function isValidExpenseCategory(value: unknown): value is ExpenseCategory {
  return (
    typeof value === "string" &&
    CATEGORY_ORDER.has(value as ExpenseCategory)
  );
}

function normalizeValidBudgetLimitCents(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value <= 0 ||
    value > BUDGET_MAX_AMOUNT
  ) {
    return null;
  }
  const cents = toCents(value);
  const rounded = fromCents(cents);
  if (cents <= 0 || rounded <= 0 || rounded > BUDGET_MAX_AMOUNT) {
    return null;
  }
  return cents;
}

function createEmptySentinel(): MonthlyInsightsData {
  return {
    monthKey: "",
    referenceDate: "",
    totalSpending: 0,
    transactionCount: 0,
    categoryBreakdown: [],
    topCategories: [],
    otherCategoriesCount: 0,
    budgetStreak: {
      status: "no-budget",
      streakDays: 0,
      elapsedDaysInMonth: 0,
      daysInMonth: 0,
      progressPercentage: 0,
      totalMonthlyBudget: 0,
      dailyBudget: null,
      safeDailyTarget: null,
      todaySpent: 0,
      todayWithinBudget: null,
      lastExceededDate: null,
    },
  };
}

/**
 * Returns the exact number of calendar days in the given UTC year and 1-based month (1..12).
 * Returns 0 for out-of-range or non-integer inputs.
 */
export function getDaysInMonthUTC(year: number, month: number): number {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    year < 1 ||
    year > 9999 ||
    month < 1 ||
    month > 12
  ) {
    return 0;
  }
  // Use Date.UTC with year >= 100 offset safety via explicit UTC epoch math
  if (year < 100) {
    const start = new Date(Date.UTC(2000, 0, 1));
    start.setUTCFullYear(year, month - 1, 1);
    const end = new Date(Date.UTC(2000, 0, 1));
    end.setUTCFullYear(year, month, 1);
    return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
  }
  return Math.round(
    (Date.UTC(year, month, 1) - Date.UTC(year, month - 1, 1)) / MS_PER_DAY
  );
}

/**
 * Computes deterministic, cent-exact monthly spending breakdown, Top 3 categories,
 * and prorated daily Budget Streak for the calendar month of `referenceDate`.
 *
 * Strictly pure and clock-free: never reads the system clock and never mutates inputs.
 * Returns the canonical empty sentinel if `referenceDate` is not a valid ISO calendar date.
 */
export function computeMonthlyInsights(
  expenses: readonly Expense[],
  budgets: CategoryBudgetMap,
  referenceDate: string
): MonthlyInsightsData {
  if (
    typeof referenceDate !== "string" ||
    !isValidIsoCalendarDate(referenceDate)
  ) {
    return createEmptySentinel();
  }

  const [year, month, elapsedDaysInMonth] = referenceDate
    .split("-")
    .map(Number);
  const daysInMonth = getDaysInMonthUTC(year, month);
  if (daysInMonth <= 0) {
    return createEmptySentinel();
  }

  const monthKey = getIsoMonthKey(referenceDate);
  const categoryTotals = new Map<
    ExpenseCategory,
    { cents: number; count: number }
  >();
  const dailySpentCents = new Map<string, number>();

  let totalSpendingCents = 0;
  let transactionCount = 0;

  if (Array.isArray(expenses)) {
    for (const expense of expenses) {
      if (!expense || typeof expense !== "object") {
        continue;
      }
      if (
        typeof expense.date !== "string" ||
        !isValidIsoCalendarDate(expense.date) ||
        getIsoMonthKey(expense.date) !== monthKey
      ) {
        continue;
      }
      if (!isValidExpenseCategory(expense.category)) {
        continue;
      }
      if (
        typeof expense.amount !== "number" ||
        !Number.isFinite(expense.amount) ||
        expense.amount <= 0
      ) {
        continue;
      }

      const amountCents = toCents(expense.amount);
      if (amountCents <= 0) {
        continue;
      }

      totalSpendingCents += amountCents;
      transactionCount += 1;

      const existingCategory = categoryTotals.get(expense.category);
      if (existingCategory) {
        existingCategory.cents += amountCents;
        existingCategory.count += 1;
      } else {
        categoryTotals.set(expense.category, {
          cents: amountCents,
          count: 1,
        });
      }

      dailySpentCents.set(
        expense.date,
        (dailySpentCents.get(expense.date) ?? 0) + amountCents
      );
    }
  }

  const sortableCategories: Array<{
    category: ExpenseCategory;
    cents: number;
    count: number;
  }> = [];

  categoryTotals.forEach((value, category) => {
    if (value.cents > 0) {
      sortableCategories.push({
        category,
        cents: value.cents,
        count: value.count,
      });
    }
  });

  sortableCategories.sort((a, b) => {
    if (b.cents !== a.cents) {
      return b.cents - a.cents;
    }
    if (b.count !== a.count) {
      return b.count - a.count;
    }
    return (
      (CATEGORY_ORDER.get(a.category) ?? 0) -
      (CATEGORY_ORDER.get(b.category) ?? 0)
    );
  });

  const categoryBreakdown: MonthlyInsightCategoryItem[] =
    sortableCategories.map((item) => ({
      category: item.category,
      total: fromCents(item.cents),
      count: item.count,
      percentage:
        totalSpendingCents > 0 ? (item.cents / totalSpendingCents) * 100 : 0,
    }));

  const topCategories = categoryBreakdown.slice(0, 3);
  const otherCategoriesCount = Math.max(0, categoryBreakdown.length - 3);

  let totalBudgetCents = 0;
  if (budgets && typeof budgets === "object") {
    for (const category of EXPENSE_CATEGORIES) {
      const limitCents = normalizeValidBudgetLimitCents(budgets[category]);
      if (limitCents !== null) {
        totalBudgetCents += limitCents;
      }
    }
  }

  const todaySpentCents = dailySpentCents.get(referenceDate) ?? 0;
  const todaySpent = fromCents(todaySpentCents);

  let budgetStreak: MonthlyBudgetStreak;

  if (totalBudgetCents <= 0) {
    budgetStreak = {
      status: "no-budget",
      streakDays: 0,
      elapsedDaysInMonth,
      daysInMonth,
      progressPercentage: 0,
      totalMonthlyBudget: 0,
      dailyBudget: null,
      safeDailyTarget: null,
      todaySpent,
      todayWithinBudget: null,
      lastExceededDate: null,
    };
  } else {
    const totalMonthlyBudget = fromCents(totalBudgetCents);
    const dailyBudget = totalMonthlyBudget / daysInMonth;
    const safeDailyTarget = fromCents(
      Math.floor(totalBudgetCents / daysInMonth)
    );
    const isDayWithinBudget = (spentCents: number): boolean =>
      spentCents * daysInMonth <= totalBudgetCents;

    let streakDays = 0;
    let lastExceededDate: string | null = null;

    for (let day = elapsedDaysInMonth; day >= 1; day -= 1) {
      const isoDate = `${monthKey}-${String(day).padStart(2, "0")}`;
      const daySpent = dailySpentCents.get(isoDate) ?? 0;
      if (isDayWithinBudget(daySpent)) {
        streakDays += 1;
      } else {
        lastExceededDate = isoDate;
        break;
      }
    }

    const todayWithinBudget = isDayWithinBudget(todaySpentCents);
    const status: BudgetStreakStatus = streakDays > 0 ? "active" : "broken";
    const progressPercentage = Math.min(
      100,
      Math.max(0, (streakDays / daysInMonth) * 100)
    );

    budgetStreak = {
      status,
      streakDays,
      elapsedDaysInMonth,
      daysInMonth,
      progressPercentage,
      totalMonthlyBudget,
      dailyBudget,
      safeDailyTarget,
      todaySpent,
      todayWithinBudget,
      lastExceededDate,
    };
  }

  return {
    monthKey,
    referenceDate,
    totalSpending: fromCents(totalSpendingCents),
    transactionCount,
    categoryBreakdown,
    topCategories,
    otherCategoriesCount,
    budgetStreak,
  };
}
