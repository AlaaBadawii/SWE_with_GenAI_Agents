import { ExpenseCategory } from "@/types/expense";

export type CategoryBudgetMap = Partial<Record<ExpenseCategory, number>>;

export type BudgetStatus = "ok" | "warning" | "exceeded" | "unset";

export interface CategoryBudgetProgress {
  category: ExpenseCategory;
  limit: number | null;
  spent: number;
  remaining: number | null;
  percentage: number | null;
  status: BudgetStatus;
  transactionCount: number;
}

export interface MonthlyBudgetSummary {
  monthKey: string;
  totalBudget: number;
  totalSpentInBudgetedCategories: number;
  totalSpentAllCategories: number;
  overallPercentage: number | null;
  budgetedCategoryCount: number;
  warningCount: number;
  exceededCount: number;
  items: CategoryBudgetProgress[];
}
