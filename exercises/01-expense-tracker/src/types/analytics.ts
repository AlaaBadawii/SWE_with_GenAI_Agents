import { Expense, ExpenseCategory } from "./expense";

export type DateRangePreset =
  | "7d"
  | "30d"
  | "this-month"
  | "last-month"
  | "90d"
  | "ytd"
  | "all"
  | "custom";

export type TrendGranularity = "auto" | "daily" | "weekly" | "monthly";
export type ResolvedGranularity = "daily" | "weekly" | "monthly";

export interface AnalyticsFilters {
  preset: DateRangePreset;
  startDate: string; // YYYY-MM-DD or ""
  endDate: string; // YYYY-MM-DD or ""
  categories: ExpenseCategory[]; // empty array represents all categories
  granularity: TrendGranularity;
}

export interface DateRangeWindow {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  dayCount: number; // inclusive calendar day count
  label: string;
}

export interface AnalyticsKpis {
  totalSpending: number;
  transactionCount: number;
  averageTransaction: number;
  medianTransaction: number;
  dailyAverage: number;
  activeDays: number;
  totalDaysInRange: number;
  largestExpense: Expense | null;
}

export interface CategoryAnalyticsItem {
  category: ExpenseCategory;
  total: number;
  count: number;
  percentage: number;
  averageTransaction: number;
  largestAmount: number;
  previousTotal: number | null;
  changeAmount: number | null;
  changePercent: number | null;
}

export interface TrendBucket {
  key: string;
  label: string;
  fullLabel: string;
  startDate: string;
  endDate: string;
  total: number;
  count: number;
  averageTransaction: number;
}

export interface TrendSeries {
  granularity: ResolvedGranularity;
  buckets: TrendBucket[];
  maxTotal: number;
  averagePerBucket: number;
  peakBucket: TrendBucket | null;
  activeBucketCount: number;
  isTruncated?: boolean;
}

export type ComparisonStatus =
  | "comparable"
  | "insufficient_previous_data"
  | "insufficient_current_data"
  | "insufficient_history";

export interface PeriodMetricsSnapshot {
  window: DateRangeWindow;
  totalSpending: number;
  transactionCount: number;
  averageTransaction: number;
  dailyAverage: number;
}

export interface CategoryShift {
  category: ExpenseCategory;
  currentTotal: number;
  previousTotal: number;
  deltaAmount: number;
  deltaPercent: number | null;
}

export interface PeriodComparison {
  status: ComparisonStatus;
  basisLabel: string;
  current: PeriodMetricsSnapshot | null;
  previous: PeriodMetricsSnapshot | null;
  totalDeltaAmount: number | null;
  totalDeltaPercent: number | null;
  countDelta: number | null;
  countDeltaPercent: number | null;
  averageDeltaAmount: number | null;
  averageDeltaPercent: number | null;
  dailyAverageDeltaAmount: number | null;
  dailyAverageDeltaPercent: number | null;
  categoryShifts: CategoryShift[];
  unavailableReason: string | null;
}

export type InsightTone = "positive" | "warning" | "alert" | "info";

export type InsightKind =
  | "period-change"
  | "category-concentration"
  | "category-mover"
  | "outlier-expense"
  | "day-of-week"
  | "spending-pace"
  | "insufficient-data";

export interface SpendingInsight {
  id: string;
  kind: InsightKind;
  tone: InsightTone;
  title: string;
  description: string;
  actionTip: string;
  metricBadge?: string;
}

export interface AnalyticsDashboardData {
  hasAnyExpenses: boolean;
  hasFilteredExpenses: boolean;
  isInvalidDateRange: boolean;
  effectiveRange: DateRangeWindow | null;
  filteredExpenses: Expense[];
  kpis: AnalyticsKpis;
  categoryBreakdown: CategoryAnalyticsItem[];
  topCategories: CategoryAnalyticsItem[];
  trend: TrendSeries;
  comparison: PeriodComparison;
  insights: SpendingInsight[];
}
