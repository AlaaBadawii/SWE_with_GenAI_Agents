import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "../../types/expense";
import {
  AnalyticsFilters,
  AnalyticsKpis,
  CategoryAnalyticsItem,
  CategoryShift,
  DateRangeWindow,
  PeriodComparison,
  PeriodMetricsSnapshot,
  ResolvedGranularity,
  TrendBucket,
  TrendGranularity,
  TrendSeries,
} from "../../types/analytics";
import {
  addDaysISO,
  buildDateRangeWindow,
  formatMonthLabelUTC,
  formatShortDateUTC,
  getLocalTodayISO,
  getMonthEndISO,
  getMonthKeyISO,
  getWeekStartMondayISO,
  isValidISODate,
  parseISODateToUTC,
  resolvePresetDateRange,
  resolvePreviousComparisonWindow,
} from "./dateUtils";

const MAX_DAILY_BUCKETS = 366;
const MAX_WEEKLY_BUCKETS = 260;
const MAX_MONTHLY_BUCKETS = 240;

function normalizeReferenceDate(referenceDate: string): string {
  return isValidISODate(referenceDate) ? referenceDate : getLocalTodayISO();
}

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function roundToCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function sumExpenseAmounts(expenses: Expense[]): number {
  const totalCents = expenses.reduce((sum, item) => sum + toCents(item.amount), 0);
  return fromCents(totalCents);
}

export function calculatePercentChange(
  current: number,
  previous: number
): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) {
    return null;
  }
  return ((current - previous) / previous) * 100;
}

export function calculateMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return roundToCents(sorted[mid]);
  }
  return roundToCents((sorted[mid - 1] + sorted[mid]) / 2);
}

export function filterByCategories(
  expenses: Expense[],
  categories: ExpenseCategory[]
): Expense[] {
  if (categories.length === 0) return expenses;
  const allowed = new Set<ExpenseCategory>(categories);
  return expenses.filter((expense) => allowed.has(expense.category));
}

export function filterByDateWindow(
  expenses: Expense[],
  startDate: string,
  endDate: string
): Expense[] {
  return expenses.filter((expense) => {
    if (!isValidISODate(expense.date)) return false;
    if (startDate && expense.date < startDate) return false;
    if (endDate && expense.date > endDate) return false;
    return true;
  });
}

export function resolveActiveDateBounds(
  filters: AnalyticsFilters,
  referenceDate: string
): { startDate: string; endDate: string; isInvalid: boolean } {
  const safeReferenceDate = normalizeReferenceDate(referenceDate);

  if (filters.preset !== "custom" && filters.preset !== "all") {
    const resolved = resolvePresetDateRange(filters.preset, safeReferenceDate);
    return { ...resolved, isInvalid: false };
  }

  if (filters.preset === "all") {
    return { startDate: "", endDate: "", isInvalid: false };
  }

  const start = isValidISODate(filters.startDate) ? filters.startDate : "";
  const end = isValidISODate(filters.endDate) ? filters.endDate : "";
  const isInvalid = Boolean(start && end && start > end);
  return { startDate: start, endDate: end, isInvalid };
}

export function resolveEffectiveRange(
  bounds: { startDate: string; endDate: string },
  filteredExpenses: Expense[],
  referenceDate: string
): DateRangeWindow | null {
  const safeReferenceDate = normalizeReferenceDate(referenceDate);

  if (bounds.startDate && bounds.endDate) {
    return buildDateRangeWindow(bounds.startDate, bounds.endDate);
  }

  const validExpenses = filteredExpenses.filter((expense) =>
    isValidISODate(expense.date)
  );

  if (validExpenses.length === 0) {
    if (bounds.startDate) {
      const end =
        bounds.startDate > safeReferenceDate
          ? bounds.startDate
          : safeReferenceDate;
      return buildDateRangeWindow(bounds.startDate, end);
    }
    if (bounds.endDate) {
      return buildDateRangeWindow(bounds.endDate, bounds.endDate);
    }
    return null;
  }

  let minDate = validExpenses[0].date;
  let maxDate = validExpenses[0].date;
  for (const expense of validExpenses) {
    if (expense.date < minDate) minDate = expense.date;
    if (expense.date > maxDate) maxDate = expense.date;
  }

  const start = bounds.startDate || minDate;
  const end = bounds.endDate || maxDate;
  if (start > end) return null;
  return buildDateRangeWindow(start, end);
}

export function computeKpis(
  expenses: Expense[],
  effectiveRange: DateRangeWindow | null
): AnalyticsKpis {
  const transactionCount = expenses.length;
  const totalSpending = sumExpenseAmounts(expenses);
  const averageTransaction =
    transactionCount > 0 ? roundToCents(totalSpending / transactionCount) : 0;
  const medianTransaction = calculateMedian(expenses.map((e) => e.amount));

  const distinctDays = new Set(expenses.map((e) => e.date));
  const activeDays = distinctDays.size;
  const totalDaysInRange = effectiveRange ? effectiveRange.dayCount : activeDays;
  const dailyAverage =
    totalDaysInRange > 0 ? roundToCents(totalSpending / totalDaysInRange) : 0;

  let largestExpense: Expense | null = null;
  for (const expense of expenses) {
    if (
      !largestExpense ||
      expense.amount > largestExpense.amount ||
      (expense.amount === largestExpense.amount &&
        expense.date > largestExpense.date)
    ) {
      largestExpense = expense;
    }
  }

  return {
    totalSpending,
    transactionCount,
    averageTransaction,
    medianTransaction,
    dailyAverage,
    activeDays,
    totalDaysInRange,
    largestExpense,
  };
}

export function buildPeriodSnapshot(
  expenses: Expense[],
  window: DateRangeWindow
): PeriodMetricsSnapshot {
  const totalSpending = sumExpenseAmounts(expenses);
  const transactionCount = expenses.length;
  const averageTransaction =
    transactionCount > 0 ? roundToCents(totalSpending / transactionCount) : 0;
  const dailyAverage =
    window.dayCount > 0 ? roundToCents(totalSpending / window.dayCount) : 0;

  return {
    window,
    totalSpending,
    transactionCount,
    averageTransaction,
    dailyAverage,
  };
}

export function computePeriodComparison(
  allExpenses: Expense[],
  filters: AnalyticsFilters,
  effectiveRange: DateRangeWindow | null,
  referenceDate: string
): PeriodComparison {
  const safeReferenceDate = normalizeReferenceDate(referenceDate);
  const categoryFiltered = filterByCategories(
    allExpenses,
    filters.categories
  ).filter((expense) => isValidISODate(expense.date));

  if (categoryFiltered.length === 0) {
    return {
      status: "insufficient_history",
      basisLabel: "Period comparison",
      current: null,
      previous: null,
      totalDeltaAmount: null,
      totalDeltaPercent: null,
      countDelta: null,
      countDeltaPercent: null,
      averageDeltaAmount: null,
      averageDeltaPercent: null,
      dailyAverageDeltaAmount: null,
      dailyAverageDeltaPercent: null,
      categoryShifts: [],
      unavailableReason:
        "Add expenses across multiple periods to compare spending trends over time.",
    };
  }

  let currentWindow: DateRangeWindow;
  let previousWindow: DateRangeWindow;
  let basisLabel: string;

  const isBoundedCustom =
    filters.preset === "custom" &&
    isValidISODate(filters.startDate) &&
    isValidISODate(filters.endDate) &&
    filters.startDate <= filters.endDate;

  if (filters.preset !== "all" && (filters.preset !== "custom" || isBoundedCustom) && effectiveRange) {
    currentWindow = effectiveRange;
    const prev = resolvePreviousComparisonWindow(filters.preset, currentWindow);
    previousWindow = prev.window;
    basisLabel = prev.basisLabel;
  } else {
    // For "all" or open-ended custom ranges, compare the most recent 30-day window
    // against the immediately preceding 30-day window.
    const recent30Start = addDaysISO(safeReferenceDate, -29);
    const hasRecentActivity = categoryFiltered.some(
      (e) => e.date >= recent30Start && e.date <= safeReferenceDate
    );

    let anchorDate = safeReferenceDate;
    if (!hasRecentActivity) {
      anchorDate = categoryFiltered.reduce(
        (latest, e) => (e.date > latest ? e.date : latest),
        categoryFiltered[0].date
      );
    }

    currentWindow = buildDateRangeWindow(addDaysISO(anchorDate, -29), anchorDate);
    previousWindow = buildDateRangeWindow(
      addDaysISO(anchorDate, -59),
      addDaysISO(anchorDate, -30)
    );
    basisLabel = "Recent 30 days vs. prior 30 days";
  }

  const currentExpenses = filterByDateWindow(
    categoryFiltered,
    currentWindow.startDate,
    currentWindow.endDate
  );
  const previousExpenses = filterByDateWindow(
    categoryFiltered,
    previousWindow.startDate,
    previousWindow.endDate
  );

  const currentSnapshot = buildPeriodSnapshot(currentExpenses, currentWindow);
  const previousSnapshot = buildPeriodSnapshot(previousExpenses, previousWindow);

  if (currentExpenses.length === 0 && previousExpenses.length === 0) {
    return {
      status: "insufficient_history",
      basisLabel,
      current: currentSnapshot,
      previous: previousSnapshot,
      totalDeltaAmount: null,
      totalDeltaPercent: null,
      countDelta: null,
      countDeltaPercent: null,
      averageDeltaAmount: null,
      averageDeltaPercent: null,
      dailyAverageDeltaAmount: null,
      dailyAverageDeltaPercent: null,
      categoryShifts: [],
      unavailableReason: `No matching expenses found in ${currentWindow.label} or ${previousWindow.label}.`,
    };
  }

  if (previousExpenses.length === 0) {
    return {
      status: "insufficient_previous_data",
      basisLabel,
      current: currentSnapshot,
      previous: previousSnapshot,
      totalDeltaAmount: null,
      totalDeltaPercent: null,
      countDelta: null,
      countDeltaPercent: null,
      averageDeltaAmount: null,
      averageDeltaPercent: null,
      dailyAverageDeltaAmount: null,
      dailyAverageDeltaPercent: null,
      categoryShifts: [],
      unavailableReason: `No recorded expenses in the comparison period (${previousWindow.label}). Add earlier transactions or choose a wider range to unlock period-over-period deltas.`,
    };
  }

  if (currentExpenses.length === 0) {
    return {
      status: "insufficient_current_data",
      basisLabel,
      current: currentSnapshot,
      previous: previousSnapshot,
      totalDeltaAmount: roundToCents(-previousSnapshot.totalSpending),
      totalDeltaPercent: -100,
      countDelta: -previousSnapshot.transactionCount,
      countDeltaPercent: -100,
      averageDeltaAmount: null,
      averageDeltaPercent: null,
      dailyAverageDeltaAmount: roundToCents(-previousSnapshot.dailyAverage),
      dailyAverageDeltaPercent: -100,
      categoryShifts: [],
      unavailableReason: `No recorded expenses in the current window (${currentWindow.label}) to compare against ${previousWindow.label}.`,
    };
  }

  const currentByCat = new Map<ExpenseCategory, number>();
  const prevByCat = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) {
    currentByCat.set(cat, 0);
    prevByCat.set(cat, 0);
  }
  for (const e of currentExpenses) {
    currentByCat.set(e.category, (currentByCat.get(e.category) ?? 0) + toCents(e.amount));
  }
  for (const e of previousExpenses) {
    prevByCat.set(e.category, (prevByCat.get(e.category) ?? 0) + toCents(e.amount));
  }

  const categoryShifts: CategoryShift[] = EXPENSE_CATEGORIES.map((category) => {
    const currVal = fromCents(currentByCat.get(category) ?? 0);
    const prevVal = fromCents(prevByCat.get(category) ?? 0);
    const deltaAmount = roundToCents(currVal - prevVal);
    return {
      category,
      currentTotal: currVal,
      previousTotal: prevVal,
      deltaAmount,
      deltaPercent: calculatePercentChange(currVal, prevVal),
    };
  })
    .filter((shift) => shift.currentTotal > 0 || shift.previousTotal > 0)
    .sort((a, b) => Math.abs(b.deltaAmount) - Math.abs(a.deltaAmount));

  return {
    status: "comparable",
    basisLabel,
    current: currentSnapshot,
    previous: previousSnapshot,
    totalDeltaAmount: roundToCents(
      currentSnapshot.totalSpending - previousSnapshot.totalSpending
    ),
    totalDeltaPercent: calculatePercentChange(
      currentSnapshot.totalSpending,
      previousSnapshot.totalSpending
    ),
    countDelta:
      currentSnapshot.transactionCount - previousSnapshot.transactionCount,
    countDeltaPercent: calculatePercentChange(
      currentSnapshot.transactionCount,
      previousSnapshot.transactionCount
    ),
    averageDeltaAmount: roundToCents(
      currentSnapshot.averageTransaction - previousSnapshot.averageTransaction
    ),
    averageDeltaPercent: calculatePercentChange(
      currentSnapshot.averageTransaction,
      previousSnapshot.averageTransaction
    ),
    dailyAverageDeltaAmount: roundToCents(
      currentSnapshot.dailyAverage - previousSnapshot.dailyAverage
    ),
    dailyAverageDeltaPercent: calculatePercentChange(
      currentSnapshot.dailyAverage,
      previousSnapshot.dailyAverage
    ),
    categoryShifts,
    unavailableReason: null,
  };
}

export function computeCategoryBreakdown(
  filteredExpenses: Expense[],
  comparison: PeriodComparison,
  useComparisonForCategoryDeltas: boolean
): CategoryAnalyticsItem[] {
  const totalSpendingCents = filteredExpenses.reduce(
    (sum, item) => sum + toCents(item.amount),
    0
  );

  const stats = new Map<
    ExpenseCategory,
    { totalCents: number; count: number; largestCents: number }
  >();
  for (const cat of EXPENSE_CATEGORIES) {
    stats.set(cat, { totalCents: 0, count: 0, largestCents: 0 });
  }

  for (const expense of filteredExpenses) {
    const entry = stats.get(expense.category);
    if (!entry) continue;
    const cents = toCents(expense.amount);
    entry.totalCents += cents;
    entry.count += 1;
    if (cents > entry.largestCents) {
      entry.largestCents = cents;
    }
  }

  const shiftByCategory = new Map<ExpenseCategory, CategoryShift>();
  if (useComparisonForCategoryDeltas && comparison.status === "comparable") {
    for (const shift of comparison.categoryShifts) {
      shiftByCategory.set(shift.category, shift);
    }
  }

  return EXPENSE_CATEGORIES.map((category) => {
    const entry = stats.get(category) ?? {
      totalCents: 0,
      count: 0,
      largestCents: 0,
    };
    const total = fromCents(entry.totalCents);
    const percentage =
      totalSpendingCents > 0 ? (entry.totalCents / totalSpendingCents) * 100 : 0;
    const averageTransaction =
      entry.count > 0 ? roundToCents(total / entry.count) : 0;
    const largestAmount = fromCents(entry.largestCents);

    let previousTotal: number | null = null;
    let changeAmount: number | null = null;
    let changePercent: number | null = null;

    if (useComparisonForCategoryDeltas && comparison.status === "comparable") {
      const shift = shiftByCategory.get(category);
      previousTotal = shift ? shift.previousTotal : 0;
      changeAmount = roundToCents(total - previousTotal);
      changePercent = calculatePercentChange(total, previousTotal);
    }

    return {
      category,
      total,
      count: entry.count,
      percentage,
      averageTransaction,
      largestAmount,
      previousTotal,
      changeAmount,
      changePercent,
    };
  }).sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.count !== a.count) return b.count - a.count;
    return a.category.localeCompare(b.category);
  });
}

export function resolveTrendGranularity(
  requested: TrendGranularity,
  effectiveRange: DateRangeWindow | null
): ResolvedGranularity {
  if (requested !== "auto") {
    return requested;
  }
  if (!effectiveRange) {
    return "monthly";
  }
  if (effectiveRange.dayCount <= 31) {
    return "daily";
  }
  if (effectiveRange.dayCount <= 120) {
    return "weekly";
  }
  return "monthly";
}

export function computeTrendSeries(
  filteredExpenses: Expense[],
  effectiveRange: DateRangeWindow | null,
  requestedGranularity: TrendGranularity
): TrendSeries {
  const granularity = resolveTrendGranularity(
    requestedGranularity,
    effectiveRange
  );

  const validExpenses = filteredExpenses.filter((expense) =>
    isValidISODate(expense.date)
  );

  if (!effectiveRange || validExpenses.length === 0) {
    return {
      granularity,
      buckets: [],
      maxTotal: 0,
      averagePerBucket: 0,
      peakBucket: null,
      activeBucketCount: 0,
      isTruncated: false,
    };
  }

  const buckets: TrendBucket[] = [];
  const bucketMap = new Map<string, TrendBucket>();
  let isTruncated = false;

  if (granularity === "daily") {
    // Protect against extreme multi-year spans if daily is forced manually
    isTruncated = effectiveRange.dayCount > MAX_DAILY_BUCKETS;
    const startDate = isTruncated
      ? addDaysISO(effectiveRange.endDate, -(MAX_DAILY_BUCKETS - 1))
      : effectiveRange.startDate;

    let cursor = startDate;
    while (cursor <= effectiveRange.endDate) {
      const bucket: TrendBucket = {
        key: cursor,
        label: formatShortDateUTC(cursor, false),
        fullLabel: formatShortDateUTC(cursor, true),
        startDate: cursor,
        endDate: cursor,
        total: 0,
        count: 0,
        averageTransaction: 0,
      };
      buckets.push(bucket);
      bucketMap.set(cursor, bucket);
      cursor = addDaysISO(cursor, 1);
    }

    for (const expense of validExpenses) {
      const bucket = bucketMap.get(expense.date);
      if (bucket) {
        bucket.total = fromCents(toCents(bucket.total) + toCents(expense.amount));
        bucket.count += 1;
      }
    }
  } else if (granularity === "weekly") {
    const firstWeekStart = getWeekStartMondayISO(effectiveRange.startDate);
    const lastWeekStart = getWeekStartMondayISO(effectiveRange.endDate);
    const minAllowedWeekStart = addDaysISO(
      lastWeekStart,
      -(MAX_WEEKLY_BUCKETS - 1) * 7
    );
    isTruncated = firstWeekStart < minAllowedWeekStart;
    let cursor = isTruncated ? minAllowedWeekStart : firstWeekStart;
    while (cursor <= lastWeekStart) {
      const weekEnd = addDaysISO(cursor, 6);
      const clippedStart =
        cursor < effectiveRange.startDate ? effectiveRange.startDate : cursor;
      const clippedEnd =
        weekEnd > effectiveRange.endDate ? effectiveRange.endDate : weekEnd;
      const bucket: TrendBucket = {
        key: cursor,
        label: formatShortDateUTC(clippedStart, false),
        fullLabel:
          clippedStart === clippedEnd
            ? formatShortDateUTC(clippedStart, true)
            : `${formatShortDateUTC(clippedStart, false)} – ${formatShortDateUTC(
                clippedEnd,
                true
              )}`,
        startDate: clippedStart,
        endDate: clippedEnd,
        total: 0,
        count: 0,
        averageTransaction: 0,
      };
      buckets.push(bucket);
      bucketMap.set(cursor, bucket);
      cursor = addDaysISO(cursor, 7);
    }

    for (const expense of validExpenses) {
      const weekKey = getWeekStartMondayISO(expense.date);
      const bucket = bucketMap.get(weekKey);
      if (bucket) {
        bucket.total = fromCents(toCents(bucket.total) + toCents(expense.amount));
        bucket.count += 1;
      }
    }
  } else {
    const startUTC = parseISODateToUTC(effectiveRange.startDate);
    const endUTC = parseISODateToUTC(effectiveRange.endDate);
    let startYear = startUTC.getUTCFullYear();
    let startMonth = startUTC.getUTCMonth();
    const endYear = endUTC.getUTCFullYear();
    const endMonth = endUTC.getUTCMonth();
    const totalMonths =
      (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
    if (totalMonths > MAX_MONTHLY_BUCKETS) {
      isTruncated = true;
      const clampedStartUTC = new Date(
        Date.UTC(endYear, endMonth - (MAX_MONTHLY_BUCKETS - 1), 1)
      );
      startYear = clampedStartUTC.getUTCFullYear();
      startMonth = clampedStartUTC.getUTCMonth();
    }
    const spansMultipleYears = startYear !== endYear;

    let y = startYear;
    let m = startMonth;
    while (y < endYear || (y === endYear && m <= endMonth)) {
      const key = `${y}-${String(m + 1).padStart(2, "0")}`;
      const monthStart = `${key}-01`;
      const monthEnd = getMonthEndISO(y, m);
      const shortYear = String(y).slice(-2);
      const label = spansMultipleYears
        ? `${formatMonthLabelUTC(y, m, false)} '${shortYear}`
        : formatMonthLabelUTC(y, m, false);
      const bucket: TrendBucket = {
        key,
        label,
        fullLabel: formatMonthLabelUTC(y, m, true),
        startDate: monthStart,
        endDate: monthEnd,
        total: 0,
        count: 0,
        averageTransaction: 0,
      };
      buckets.push(bucket);
      bucketMap.set(key, bucket);

      const next = new Date(Date.UTC(y, m + 1, 1));
      y = next.getUTCFullYear();
      m = next.getUTCMonth();
    }

    for (const expense of validExpenses) {
      const mKey = getMonthKeyISO(expense.date);
      const bucket = bucketMap.get(mKey);
      if (bucket) {
        bucket.total = fromCents(toCents(bucket.total) + toCents(expense.amount));
        bucket.count += 1;
      }
    }
  }

  let maxTotal = 0;
  let totalAcrossBucketsCents = 0;
  let peakBucket: TrendBucket | null = null;
  let activeBucketCount = 0;

  for (const bucket of buckets) {
    bucket.averageTransaction =
      bucket.count > 0 ? roundToCents(bucket.total / bucket.count) : 0;
    totalAcrossBucketsCents += toCents(bucket.total);
    if (bucket.total > 0) {
      activeBucketCount += 1;
    }
    if (bucket.total > maxTotal) {
      maxTotal = bucket.total;
      peakBucket = bucket;
    }
  }

  const averagePerBucket =
    buckets.length > 0
      ? roundToCents(fromCents(totalAcrossBucketsCents) / buckets.length)
      : 0;

  return {
    granularity,
    buckets,
    maxTotal,
    averagePerBucket,
    peakBucket,
    activeBucketCount,
    isTruncated,
  };
}
