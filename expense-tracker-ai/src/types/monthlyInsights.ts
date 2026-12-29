import { ExpenseCategory } from "@/types/expense";

export type BudgetStreakStatus = "no-budget" | "active" | "broken";

export interface MonthlyInsightCategoryItem {
  category: ExpenseCategory;
  total: number;
  count: number;
  percentage: number;
}

export interface MonthlyBudgetStreak {
  status: BudgetStreakStatus;
  /** Consecutive days in current month up to referenceDate with daily spend <= prorated daily budget. */
  streakDays: number;
  /** Calendar day of month for referenceDate (1..daysInMonth, or 0 when referenceDate is invalid). */
  elapsedDaysInMonth: number;
  /** Total calendar days in the month (28..31, UTC leap-year safe; 0 when referenceDate is invalid). */
  daysInMonth: number;
  /** Progress ratio (streakDays / daysInMonth) * 100 clamped to [0, 100]. */
  progressPercentage: number;
  /** Sum of valid configured monthly category budgets (0 when none configured or when referenceDate is invalid). */
  totalMonthlyBudget: number;
  /** Exact prorated daily budget (totalMonthlyBudget / daysInMonth), or null when no budget configured. */
  dailyBudget: number | null;
  /** Floor-rounded cent target (Math.floor(totalBudgetCents / daysInMonth) / 100) matching exact pass/fail cutoff, or null when no budget configured. */
  safeDailyTarget: number | null;
  /** Total spending recorded on validated referenceDate (USD; 0 when referenceDate is invalid). */
  todaySpent: number;
  /** Whether todaySpent stayed within the prorated daily budget, or null when no budget configured. */
  todayWithinBudget: boolean | null;
  /** Most recent ISO date (<= referenceDate) in the current month that exceeded dailyBudget, or null if none. */
  lastExceededDate: string | null;
}

export interface MonthlyInsightsData {
  monthKey: string;
  referenceDate: string;
  totalSpending: number;
  transactionCount: number;
  categoryBreakdown: MonthlyInsightCategoryItem[];
  topCategories: MonthlyInsightCategoryItem[];
  otherCategoriesCount: number;
  budgetStreak: MonthlyBudgetStreak;
}
