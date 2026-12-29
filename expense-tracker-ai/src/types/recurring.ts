import { ExpenseCategory } from "@/types/expense";

export const RECURRING_FREQUENCIES = [
  "weekly",
  "biweekly",
  "monthly",
  "quarterly",
  "yearly",
] as const;

export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];

export interface RecurringExpense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  frequency: RecurringFrequency;
  startDate: string;
  nextDueDate: string;
  endDate?: string | null;
  isActive: boolean;
  lastGeneratedDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringExpenseInput {
  description: string;
  amount: number;
  category: ExpenseCategory;
  frequency: RecurringFrequency;
  startDate: string;
  endDate?: string | null;
  isActive?: boolean;
}

export interface RecurringExpenseFormValues {
  description: string;
  amount: string;
  category: ExpenseCategory;
  frequency: RecurringFrequency;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface RecurringExpenseFormErrors {
  description?: string;
  amount?: string;
  category?: string;
  frequency?: string;
  startDate?: string;
  endDate?: string;
}

export interface DetectedRecurringCandidate {
  key: string;
  description: string;
  category: ExpenseCategory;
  averageAmount: number;
  suggestedFrequency: RecurringFrequency;
  occurrenceCount: number;
  lastDate: string;
  nextEstimatedDate: string;
  matchingExpenseIds: string[];
}

export interface RecurringSummary {
  activeCount: number;
  pausedCount: number;
  dueCount: number;
  estimatedMonthlyTotal: number;
  estimatedAnnualTotal: number;
}
