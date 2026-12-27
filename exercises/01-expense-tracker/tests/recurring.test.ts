import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  advanceRecurringDate,
  buildExpenseInputFromRecurring,
  computeInitialNextDueDate,
  computeRecurringSummary,
  detectRecurringPatterns,
  isRecurringDue,
  isValidRecurringInput,
  loadRecurringFromStorage,
  parseStoredRecurring,
  RECURRING_STORAGE_KEY,
  saveRecurringToStorage,
  validateRecurringForm,
} from "@/lib/recurring";
import { Expense } from "@/types/expense";
import {
  RecurringExpense,
  RecurringExpenseFormValues,
  RecurringExpenseInput,
} from "@/types/recurring";

function makeRecurring(
  overrides: Partial<RecurringExpense> = {}
): RecurringExpense {
  return {
    id: "rec-1",
    description: "Fiber Internet",
    amount: 79.99,
    category: "Bills",
    frequency: "monthly",
    startDate: "2026-01-15",
    nextDueDate: "2026-02-15",
    endDate: null,
    isActive: true,
    lastGeneratedDate: null,
    createdAt: "2026-01-15T00:00:00.000Z",
    updatedAt: "2026-01-15T00:00:00.000Z",
    ...overrides,
  };
}

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "exp-1",
    date: "2026-01-10",
    amount: 15.99,
    category: "Entertainment",
    description: "Streaming Plan",
    createdAt: "2026-01-10T00:00:00.000Z",
    updatedAt: "2026-01-10T00:00:00.000Z",
    ...overrides,
  };
}

function withMockWindow(
  storage: Partial<Storage>,
  fn: () => void
): void {
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: storage,
  };
  try {
    fn();
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
}

describe("advanceRecurringDate", () => {
  it("advances all 5 frequencies accurately in UTC", () => {
    assert.equal(advanceRecurringDate("2026-03-01", "weekly"), "2026-03-08");
    assert.equal(advanceRecurringDate("2026-03-01", "biweekly"), "2026-03-15");
    assert.equal(advanceRecurringDate("2026-03-01", "monthly"), "2026-04-01");
    assert.equal(advanceRecurringDate("2026-03-01", "quarterly"), "2026-06-01");
    assert.equal(advanceRecurringDate("2026-03-01", "yearly"), "2027-03-01");
  });

  it("clamps end-of-month dates for monthly and quarterly schedules", () => {
    assert.equal(advanceRecurringDate("2026-01-31", "monthly"), "2026-02-28");
    assert.equal(advanceRecurringDate("2024-01-31", "monthly"), "2024-02-29");
    assert.equal(advanceRecurringDate("2026-03-31", "monthly"), "2026-04-30");
    assert.equal(advanceRecurringDate("2026-11-30", "quarterly"), "2027-02-28");
    assert.equal(advanceRecurringDate("2023-11-30", "quarterly"), "2024-02-29");
  });

  it("clamps leap-day yearly schedules", () => {
    assert.equal(advanceRecurringDate("2024-02-29", "yearly"), "2025-02-28");
  });

  it("throws on invalid ISO calendar dates", () => {
    assert.throws(() => advanceRecurringDate("2026-02-30", "monthly"));
    assert.throws(() => advanceRecurringDate("not-a-date", "weekly"));
  });
});

describe("computeInitialNextDueDate and isRecurringDue", () => {
  it("returns startDate for computeInitialNextDueDate", () => {
    assert.equal(
      computeInitialNextDueDate("2026-04-10", "monthly", "2026-04-20"),
      "2026-04-10"
    );
  });

  it("evaluates due status against active flag, referenceDate, and endDate", () => {
    const base = makeRecurring({ nextDueDate: "2026-04-10", isActive: true });
    assert.equal(isRecurringDue(base, "2026-04-10"), true);
    assert.equal(isRecurringDue(base, "2026-04-15"), true);
    assert.equal(isRecurringDue(base, "2026-04-09"), false);

    assert.equal(
      isRecurringDue({ ...base, isActive: false }, "2026-04-15"),
      false
    );
    assert.equal(
      isRecurringDue({ ...base, endDate: "2026-04-10" }, "2026-04-15"),
      true
    );
    assert.equal(
      isRecurringDue({ ...base, endDate: "2026-04-09" }, "2026-04-15"),
      false
    );
  });
});

describe("validateRecurringForm and isValidRecurringInput", () => {
  const validForm: RecurringExpenseFormValues = {
    description: "Cloud Storage",
    amount: "9.99",
    category: "Bills",
    frequency: "monthly",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    isActive: true,
  };

  it("accepts valid form values and inputs", () => {
    assert.deepEqual(validateRecurringForm(validForm), {});
    assert.deepEqual(validateRecurringForm({ ...validForm, endDate: "" }), {});
    assert.deepEqual(
      validateRecurringForm({ ...validForm, endDate: "2026-01-01" }),
      {}
    );

    const validInput: RecurringExpenseInput = {
      description: "Cloud Storage",
      amount: 9.99,
      category: "Bills",
      frequency: "monthly",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      isActive: true,
    };
    assert.equal(isValidRecurringInput(validInput), true);
  });

  it("rejects endDate earlier than startDate and invalid fields", () => {
    const errors = validateRecurringForm({
      ...validForm,
      description: "A",
      amount: "0",
      startDate: "2026-05-10",
      endDate: "2026-05-09",
    });
    assert.ok(errors.description);
    assert.ok(errors.amount);
    assert.ok(errors.endDate);

    assert.equal(
      isValidRecurringInput({
        description: "Gym Membership",
        amount: 45,
        category: "Other",
        frequency: "monthly",
        startDate: "2026-05-10",
        endDate: "2026-05-09",
      }),
      false
    );

    assert.equal(
      isValidRecurringInput({
        description: "Over Limit",
        amount: 1_000_000.01,
        category: "Bills",
        frequency: "monthly",
        startDate: "2026-05-10",
      }),
      false
    );
  });
});

describe("recurring storage helpers", () => {
  it("handles null, malformed JSON, non-array payloads, backfill, dedup, and partial corruption", () => {
    assert.deepEqual(parseStoredRecurring(null), { data: null });

    const invalidJson = parseStoredRecurring("{broken");
    assert.deepEqual(invalidJson.data, []);
    assert.ok(invalidJson.error);

    const nonArray = parseStoredRecurring(JSON.stringify({ id: "rec-1" }));
    assert.deepEqual(nonArray.data, []);
    assert.ok(nonArray.error);

    const payload = [
      {
        id: "rec-1",
        description: "  Gym Membership ",
        amount: 49.994,
        category: "Other",
        frequency: "monthly",
        startDate: "2026-01-05",
        nextDueDate: "2026-02-05",
        isActive: true,
      },
      {
        id: "rec-1",
        description: "Duplicate ID",
        amount: 20,
        category: "Bills",
        frequency: "monthly",
        startDate: "2026-01-05",
        nextDueDate: "2026-02-05",
        isActive: true,
      },
      {
        id: "rec-bad-dates",
        description: "End Before Start",
        amount: 20,
        category: "Bills",
        frequency: "monthly",
        startDate: "2026-03-05",
        nextDueDate: "2026-03-05",
        endDate: "2026-03-01",
        isActive: true,
      },
    ];

    const parsed = parseStoredRecurring(JSON.stringify(payload));
    assert.equal(parsed.data?.length, 1);
    assert.equal(parsed.data?.[0].description, "Gym Membership");
    assert.equal(parsed.data?.[0].amount, 49.99);
    assert.equal(parsed.data?.[0].createdAt, "2026-01-05T00:00:00.000Z");
    assert.equal(parsed.data?.[0].updatedAt, "2026-01-05T00:00:00.000Z");
    assert.ok(parsed.error);
  });

  it("loads and saves via localStorage and reports quota errors gracefully", () => {
    const store = new Map<string, string>();
    const sample = [makeRecurring()];

    withMockWindow(
      {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
      () => {
        const saveRes = saveRecurringToStorage(sample);
        assert.equal(saveRes.error, undefined);
        assert.ok(store.has(RECURRING_STORAGE_KEY));

        const loadRes = loadRecurringFromStorage();
        assert.equal(loadRes.error, undefined);
        assert.equal(loadRes.data?.length, 1);
        assert.equal(loadRes.data?.[0].id, "rec-1");
      }
    );

    withMockWindow(
      {
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      },
      () => {
        const quotaRes = saveRecurringToStorage(sample);
        assert.ok(quotaRes.error);
      }
    );
  });
});

describe("detectRecurringPatterns", () => {
  it("detects monthly and weekly repeating patterns while excluding already-tracked and irregular items", () => {
    const expenses: Expense[] = [
      // Monthly pattern (3 occurrences, slight amount variation within 25%)
      makeExpense({
        id: "m1",
        date: "2026-01-05",
        amount: 15.99,
        category: "Entertainment",
        description: "Music Streaming",
      }),
      makeExpense({
        id: "m2",
        date: "2026-02-05",
        amount: 15.99,
        category: "Entertainment",
        description: "  music   streaming ",
      }),
      makeExpense({
        id: "m3",
        date: "2026-03-05",
        amount: 16.99,
        category: "Entertainment",
        description: "Music Streaming",
      }),
      // Weekly pattern (2 occurrences, 7 days apart)
      makeExpense({
        id: "w1",
        date: "2026-03-01",
        amount: 12.0,
        category: "Food",
        description: "Monday Lunch Club",
      }),
      makeExpense({
        id: "w2",
        date: "2026-03-08",
        amount: 13.0,
        category: "Food",
        description: "Monday Lunch Club",
      }),
      // Already tracked pattern (should be excluded)
      makeExpense({
        id: "t1",
        date: "2026-01-15",
        amount: 79.99,
        category: "Bills",
        description: "Fiber Internet",
      }),
      makeExpense({
        id: "t2",
        date: "2026-02-15",
        amount: 79.99,
        category: "Bills",
        description: "Fiber Internet",
      }),
      // Irregular intervals (should be ignored)
      makeExpense({
        id: "i1",
        date: "2026-01-01",
        amount: 40,
        category: "Shopping",
        description: "Random Bookstore",
      }),
      makeExpense({
        id: "i2",
        date: "2026-01-03",
        amount: 40,
        category: "Shopping",
        description: "Random Bookstore",
      }),
      makeExpense({
        id: "i3",
        date: "2026-03-20",
        amount: 40,
        category: "Shopping",
        description: "Random Bookstore",
      }),
      // Excess amount variance >25% (should be ignored)
      makeExpense({
        id: "v1",
        date: "2026-01-10",
        amount: 20,
        category: "Food",
        description: "Variable Dinner",
      }),
      makeExpense({
        id: "v2",
        date: "2026-02-10",
        amount: 100,
        category: "Food",
        description: "Variable Dinner",
      }),
      // One-off expense (should be ignored)
      makeExpense({
        id: "o1",
        date: "2026-02-20",
        amount: 250,
        category: "Other",
        description: "One-Time Repair",
      }),
    ];

    const existing = [
      makeRecurring({
        description: "fiber internet",
        category: "Bills",
      }),
    ];

    const detected = detectRecurringPatterns(expenses, existing);
    assert.equal(detected.length, 2);

    const monthly = detected.find((c) => c.suggestedFrequency === "monthly");
    assert.ok(monthly);
    assert.equal(monthly.description, "Music Streaming");
    assert.equal(monthly.occurrenceCount, 3);
    assert.equal(monthly.averageAmount, 16.32);
    assert.equal(monthly.lastDate, "2026-03-05");
    assert.equal(monthly.nextEstimatedDate, "2026-04-05");
    assert.deepEqual(monthly.matchingExpenseIds, ["m1", "m2", "m3"]);

    const weekly = detected.find((c) => c.suggestedFrequency === "weekly");
    assert.ok(weekly);
    assert.equal(weekly.description, "Monday Lunch Club");
    assert.equal(weekly.occurrenceCount, 2);
    assert.equal(weekly.averageAmount, 12.5);
    assert.equal(weekly.nextEstimatedDate, "2026-03-15");
    assert.deepEqual(weekly.matchingExpenseIds, ["w1", "w2"]);
  });
});

describe("computeRecurringSummary and buildExpenseInputFromRecurring", () => {
  it("computes cent-rounded monthly/annual totals and counts for active/paused/due rules", () => {
    const items: RecurringExpense[] = [
      makeRecurring({
        id: "r-weekly",
        amount: 10,
        frequency: "weekly",
        nextDueDate: "2026-04-01",
        isActive: true,
      }),
      makeRecurring({
        id: "r-biweekly",
        amount: 20,
        frequency: "biweekly",
        nextDueDate: "2026-04-20",
        isActive: true,
      }),
      makeRecurring({
        id: "r-monthly",
        amount: 100,
        frequency: "monthly",
        nextDueDate: "2026-04-10",
        isActive: true,
      }),
      makeRecurring({
        id: "r-quarterly",
        amount: 90,
        frequency: "quarterly",
        nextDueDate: "2026-05-01",
        isActive: true,
      }),
      makeRecurring({
        id: "r-yearly",
        amount: 120,
        frequency: "yearly",
        nextDueDate: "2026-12-01",
        isActive: true,
      }),
      makeRecurring({
        id: "r-paused",
        amount: 500,
        frequency: "monthly",
        nextDueDate: "2026-04-01",
        isActive: false,
      }),
    ];

    const summary = computeRecurringSummary(items, "2026-04-10");
    assert.equal(summary.activeCount, 5);
    assert.equal(summary.pausedCount, 1);
    assert.equal(summary.dueCount, 2);
    // Monthly: 10*(52/12) + 20*(26/12) + 100 + 90/3 + 120/12
    // = 43.3333... + 43.3333... + 100 + 30 + 10 = 226.6666... -> 226.67
    assert.equal(summary.estimatedMonthlyTotal, 226.67);
    // Annual: 520 + 520 + 1200 + 360 + 120 = 2720
    assert.equal(summary.estimatedAnnualTotal, 2720);
  });

  it("builds an expense input using nextDueDate as date", () => {
    const item = makeRecurring({
      description: "Streaming Bundle",
      amount: 24.5,
      category: "Entertainment",
      nextDueDate: "2026-06-01",
    });
    assert.deepEqual(buildExpenseInputFromRecurring(item), {
      date: "2026-06-01",
      amount: 24.5,
      category: "Entertainment",
      description: "Streaming Bundle",
    });
  });
});
