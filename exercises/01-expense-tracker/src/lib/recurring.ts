import { isValidIsoCalendarDate, offsetIsoDateUTC } from "@/lib/dates";
import { StorageResult } from "@/lib/storage";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";
import {
  DetectedRecurringCandidate,
  RECURRING_FREQUENCIES,
  RecurringExpense,
  RecurringExpenseFormErrors,
  RecurringExpenseFormValues,
  RecurringExpenseInput,
  RecurringFrequency,
  RecurringSummary,
} from "@/types/recurring";

export const RECURRING_STORAGE_KEY = "expense-tracker:v1:recurring";

export const RECURRING_FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  weekly: "Weekly",
  biweekly: "Biweekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

const MAX_AMOUNT = 1_000_000;
const MAX_STORED_DESCRIPTION_LENGTH = 500;
const MS_PER_DAY = 86_400_000;

const FREQUENCY_INTERVAL_BANDS: ReadonlyArray<{
  frequency: RecurringFrequency;
  minDays: number;
  maxDays: number;
}> = [
  { frequency: "weekly", minDays: 5, maxDays: 9 },
  { frequency: "biweekly", minDays: 11, maxDays: 17 },
  { frequency: "monthly", minDays: 25, maxDays: 35 },
  { frequency: "quarterly", minDays: 80, maxDays: 100 },
  { frequency: "yearly", minDays: 350, maxDays: 380 },
];

const MONTHLY_MULTIPLIERS: Record<RecurringFrequency, number> = {
  weekly: 52 / 12,
  biweekly: 26 / 12,
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
};

const ANNUAL_MULTIPLIERS: Record<RecurringFrequency, number> = {
  weekly: 52,
  biweekly: 26,
  monthly: 12,
  quarterly: 4,
  yearly: 1,
};

function roundToCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function getDaysInUtcMonth(year: number, monthIndexZeroBased: number): number {
  const date = new Date(Date.UTC(2000, 0, 1));
  date.setUTCFullYear(year, monthIndexZeroBased + 1, 0);
  return date.getUTCDate();
}

function addMonthsClampedUTC(isoDate: string, monthsToAdd: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const totalMonths = year * 12 + (month - 1) + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const maxDay = getDaysInUtcMonth(targetYear, targetMonthIndex);
  const clampedDay = Math.min(day, maxDay);

  const formattedYear = String(targetYear).padStart(4, "0");
  const formattedMonth = String(targetMonthIndex + 1).padStart(2, "0");
  const formattedDay = String(clampedDay).padStart(2, "0");
  return `${formattedYear}-${formattedMonth}-${formattedDay}`;
}

function parseUtcMidnightMs(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(2000, 0, 1));
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime();
}

function normalizePatternDescription(description: string): string {
  return description.trim().toLowerCase().replace(/\s+/g, " ");
}

function buildPatternKey(category: ExpenseCategory, description: string): string {
  return `${category}::${normalizePatternDescription(description)}`;
}

export function advanceRecurringDate(
  isoDate: string,
  frequency: RecurringFrequency
): string {
  if (!isValidIsoCalendarDate(isoDate, 1, 9999)) {
    throw new Error(`Invalid ISO calendar date: ${isoDate}`);
  }

  switch (frequency) {
    case "weekly":
      return offsetIsoDateUTC(isoDate, 7);
    case "biweekly":
      return offsetIsoDateUTC(isoDate, 14);
    case "monthly":
      return addMonthsClampedUTC(isoDate, 1);
    case "quarterly":
      return addMonthsClampedUTC(isoDate, 3);
    case "yearly":
      return addMonthsClampedUTC(isoDate, 12);
  }
}

export function computeInitialNextDueDate(
  startDate: string,
  _frequency: RecurringFrequency,
  _referenceDate?: string
): string {
  if (!isValidIsoCalendarDate(startDate, 1, 9999)) {
    throw new Error(`Invalid ISO calendar date: ${startDate}`);
  }
  return startDate;
}

export function isRecurringDue(
  item: RecurringExpense,
  referenceDate: string
): boolean {
  if (!item.isActive) {
    return false;
  }
  if (item.nextDueDate > referenceDate) {
    return false;
  }
  if (item.endDate && item.nextDueDate > item.endDate) {
    return false;
  }
  return true;
}

export function validateRecurringForm(
  values: RecurringExpenseFormValues
): RecurringExpenseFormErrors {
  const errors: RecurringExpenseFormErrors = {};

  const trimmedDescription = values.description.trim();
  if (!trimmedDescription) {
    errors.description = "Description is required.";
  } else if (trimmedDescription.length < 2) {
    errors.description = "Description must be at least 2 characters.";
  } else if (trimmedDescription.length > 140) {
    errors.description = "Description must be 140 characters or fewer.";
  }

  const trimmedAmount = values.amount.trim();
  if (!trimmedAmount) {
    errors.amount = "Amount is required.";
  } else if (!/^\d+(\.\d{1,2})?$/.test(trimmedAmount)) {
    errors.amount = "Enter a positive number with up to 2 decimal places.";
  } else {
    const numeric = Number(trimmedAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      errors.amount = "Amount must be greater than $0.00.";
    } else if (numeric > MAX_AMOUNT) {
      errors.amount = "Amount cannot exceed $1,000,000.";
    }
  }

  if (!EXPENSE_CATEGORIES.includes(values.category as ExpenseCategory)) {
    errors.category = "Please select a valid category.";
  }

  if (!RECURRING_FREQUENCIES.includes(values.frequency as RecurringFrequency)) {
    errors.frequency = "Please select a valid frequency.";
  }

  const startDateValid = isValidIsoCalendarDate(values.startDate, 2000, 2100);
  if (!values.startDate || !isValidIsoCalendarDate(values.startDate, 1, 9999)) {
    errors.startDate = "Please choose a valid start date.";
  } else if (!startDateValid) {
    errors.startDate = "Start date must be between 2000 and 2100.";
  }

  const trimmedEndDate = values.endDate.trim();
  if (trimmedEndDate) {
    const endDateValid = isValidIsoCalendarDate(trimmedEndDate, 2000, 2100);
    if (!isValidIsoCalendarDate(trimmedEndDate, 1, 9999)) {
      errors.endDate = "Please choose a valid end date.";
    } else if (!endDateValid) {
      errors.endDate = "End date must be between 2000 and 2100.";
    } else if (startDateValid && trimmedEndDate < values.startDate) {
      errors.endDate = "End date must be on or after the start date.";
    }
  }

  return errors;
}

export function hasRecurringFormErrors(
  errors: RecurringExpenseFormErrors
): boolean {
  return Object.keys(errors).length > 0;
}

export function isValidRecurringInput(input: RecurringExpenseInput): boolean {
  if (!input || typeof input !== "object") {
    return false;
  }

  if (typeof input.description !== "string") {
    return false;
  }
  const trimmedDescription = input.description.trim();
  if (trimmedDescription.length < 2 || trimmedDescription.length > 140) {
    return false;
  }

  if (
    typeof input.amount !== "number" ||
    !Number.isFinite(input.amount) ||
    input.amount <= 0 ||
    input.amount > MAX_AMOUNT
  ) {
    return false;
  }

  if (
    typeof input.category !== "string" ||
    !EXPENSE_CATEGORIES.includes(input.category)
  ) {
    return false;
  }

  if (
    typeof input.frequency !== "string" ||
    !RECURRING_FREQUENCIES.includes(input.frequency)
  ) {
    return false;
  }

  if (
    typeof input.startDate !== "string" ||
    !isValidIsoCalendarDate(input.startDate, 2000, 2100)
  ) {
    return false;
  }

  if (input.endDate !== undefined && input.endDate !== null && input.endDate !== "") {
    if (
      typeof input.endDate !== "string" ||
      !isValidIsoCalendarDate(input.endDate, 2000, 2100) ||
      input.endDate < input.startDate
    ) {
      return false;
    }
  }

  if (input.isActive !== undefined && typeof input.isActive !== "boolean") {
    return false;
  }

  return true;
}

function normalizeStoredRecurring(item: unknown): RecurringExpense | null {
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

  if (
    typeof candidate.amount !== "number" ||
    !Number.isFinite(candidate.amount) ||
    candidate.amount <= 0 ||
    candidate.amount > MAX_AMOUNT
  ) {
    return null;
  }
  const normalizedAmount = roundToCents(candidate.amount);
  if (normalizedAmount <= 0 || normalizedAmount > MAX_AMOUNT) {
    return null;
  }

  if (
    typeof candidate.category !== "string" ||
    !EXPENSE_CATEGORIES.includes(candidate.category as ExpenseCategory)
  ) {
    return null;
  }

  if (
    typeof candidate.frequency !== "string" ||
    !RECURRING_FREQUENCIES.includes(candidate.frequency as RecurringFrequency)
  ) {
    return null;
  }

  if (
    typeof candidate.startDate !== "string" ||
    !isValidIsoCalendarDate(candidate.startDate, 1900, 2100)
  ) {
    return null;
  }

  if (
    typeof candidate.nextDueDate !== "string" ||
    !isValidIsoCalendarDate(candidate.nextDueDate, 1900, 2100)
  ) {
    return null;
  }

  let endDate: string | null = null;
  if (
    candidate.endDate !== undefined &&
    candidate.endDate !== null &&
    candidate.endDate !== ""
  ) {
    if (
      typeof candidate.endDate !== "string" ||
      !isValidIsoCalendarDate(candidate.endDate, 1900, 2100) ||
      candidate.endDate < candidate.startDate
    ) {
      return null;
    }
    endDate = candidate.endDate;
  }

  if (typeof candidate.isActive !== "boolean") {
    return null;
  }

  let lastGeneratedDate: string | null = null;
  if (
    candidate.lastGeneratedDate !== undefined &&
    candidate.lastGeneratedDate !== null &&
    candidate.lastGeneratedDate !== ""
  ) {
    if (
      typeof candidate.lastGeneratedDate !== "string" ||
      !isValidIsoCalendarDate(candidate.lastGeneratedDate, 1900, 2100)
    ) {
      return null;
    }
    lastGeneratedDate = candidate.lastGeneratedDate;
  }

  const fallbackTimestamp = `${candidate.startDate}T00:00:00.000Z`;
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
    description: trimmedDescription,
    amount: normalizedAmount,
    category: candidate.category as ExpenseCategory,
    frequency: candidate.frequency as RecurringFrequency,
    startDate: candidate.startDate,
    nextDueDate: candidate.nextDueDate,
    endDate,
    isActive: candidate.isActive,
    lastGeneratedDate,
    createdAt,
    updatedAt,
  };
}

export function parseStoredRecurring(
  raw: string | null
): StorageResult<RecurringExpense[] | null> {
  if (raw === null) {
    return { data: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      data: [],
      error: "Unable to read recurring expenses from localStorage.",
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      data: [],
      error: "Stored recurring expense data was malformed and has been reset.",
    };
  }

  const seenIds = new Set<string>();
  const valid: RecurringExpense[] = [];

  for (const item of parsed) {
    const normalized = normalizeStoredRecurring(item);
    if (!normalized || seenIds.has(normalized.id)) {
      continue;
    }
    seenIds.add(normalized.id);
    valid.push(normalized);
  }

  if (valid.length < parsed.length) {
    return {
      data: valid,
      error: "Some malformed stored recurring expense records were skipped.",
    };
  }

  return { data: valid };
}

export function loadRecurringFromStorage(): StorageResult<
  RecurringExpense[] | null
> {
  if (typeof window === "undefined") {
    return { data: null };
  }

  try {
    const raw = window.localStorage.getItem(RECURRING_STORAGE_KEY);
    return parseStoredRecurring(raw);
  } catch {
    return {
      data: [],
      error: "Unable to read recurring expenses from localStorage.",
    };
  }
}

export function saveRecurringToStorage(items: RecurringExpense[]): {
  error?: string;
} {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    window.localStorage.setItem(RECURRING_STORAGE_KEY, JSON.stringify(items));
    return {};
  } catch {
    return {
      error:
        "Could not save recurring expenses to localStorage. Storage may be full or restricted.",
    };
  }
}

function inferFrequencyFromIntervals(
  intervals: number[]
): RecurringFrequency | null {
  if (intervals.length === 0) {
    return null;
  }

  for (const band of FREQUENCY_INTERVAL_BANDS) {
    if (
      intervals.every(
        (days) => days >= band.minDays && days <= band.maxDays
      )
    ) {
      return band.frequency;
    }
  }

  return null;
}

export function detectRecurringPatterns(
  expenses: Expense[],
  existingRecurring: RecurringExpense[]
): DetectedRecurringCandidate[] {
  const existingKeys = new Set<string>();
  for (const item of existingRecurring) {
    existingKeys.add(buildPatternKey(item.category, item.description));
  }

  const grouped = new Map<string, Expense[]>();
  for (const expense of expenses) {
    const normalizedDesc = normalizePatternDescription(expense.description);
    if (!normalizedDesc || !isValidIsoCalendarDate(expense.date, 1900, 2100)) {
      continue;
    }
    const key = `${expense.category}::${normalizedDesc}`;
    if (existingKeys.has(key)) {
      continue;
    }
    const bucket = grouped.get(key);
    if (bucket) {
      bucket.push(expense);
    } else {
      grouped.set(key, [expense]);
    }
  }

  const candidates: DetectedRecurringCandidate[] = [];

  for (const [key, group] of Array.from(grouped.entries())) {
    if (group.length < 2) {
      continue;
    }

    const sorted = [...group].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
    );

    const distinctDates = new Set(sorted.map((item) => item.date));
    if (distinctDates.size < 2) {
      continue;
    }

    const intervals: number[] = [];
    for (let i = 1; i < sorted.length; i += 1) {
      const prevMs = parseUtcMidnightMs(sorted[i - 1].date);
      const currMs = parseUtcMidnightMs(sorted[i].date);
      intervals.push(Math.round((currMs - prevMs) / MS_PER_DAY));
    }

    const suggestedFrequency = inferFrequencyFromIntervals(intervals);
    if (!suggestedFrequency) {
      continue;
    }

    const totalAmount = sorted.reduce((sum, item) => sum + item.amount, 0);
    const rawAverage = totalAmount / sorted.length;
    if (rawAverage <= 0) {
      continue;
    }

    const maxDeviation = rawAverage * 0.25 + 1e-9;
    const amountsConsistent = sorted.every(
      (item) => Math.abs(item.amount - rawAverage) <= maxDeviation
    );
    if (!amountsConsistent) {
      continue;
    }

    const latest = sorted[sorted.length - 1];
    candidates.push({
      key,
      description: latest.description.trim(),
      category: latest.category,
      averageAmount: roundToCents(rawAverage),
      suggestedFrequency,
      occurrenceCount: sorted.length,
      lastDate: latest.date,
      nextEstimatedDate: advanceRecurringDate(latest.date, suggestedFrequency),
      matchingExpenseIds: sorted.map((item) => item.id),
    });
  }

  return candidates.sort(
    (a, b) =>
      b.occurrenceCount - a.occurrenceCount ||
      b.averageAmount - a.averageAmount ||
      a.description.localeCompare(b.description)
  );
}

export function computeRecurringSummary(
  items: RecurringExpense[],
  referenceDate: string
): RecurringSummary {
  let activeCount = 0;
  let pausedCount = 0;
  let dueCount = 0;
  let monthlyRaw = 0;
  let annualRaw = 0;

  for (const item of items) {
    if (item.isActive) {
      activeCount += 1;
      monthlyRaw += item.amount * MONTHLY_MULTIPLIERS[item.frequency];
      annualRaw += item.amount * ANNUAL_MULTIPLIERS[item.frequency];
      if (isRecurringDue(item, referenceDate)) {
        dueCount += 1;
      }
    } else {
      pausedCount += 1;
    }
  }

  return {
    activeCount,
    pausedCount,
    dueCount,
    estimatedMonthlyTotal: roundToCents(monthlyRaw),
    estimatedAnnualTotal: roundToCents(annualRaw),
  };
}

export function buildExpenseInputFromRecurring(item: RecurringExpense): {
  date: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
} {
  return {
    date: item.nextDueDate,
    amount: item.amount,
    category: item.category,
    description: item.description,
  };
}
