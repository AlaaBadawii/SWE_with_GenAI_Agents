import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { STORAGE_KEY } from "@/lib/constants";
import {
  loadExpensesFromStorage,
  parseStoredExpenses,
  saveExpensesToStorage,
} from "@/lib/storage";
import {
  hasFormErrors,
  isValidCalendarDate,
  isValidExpenseInput,
  validateExpenseForm,
} from "@/lib/validation";
import type { Expense, ExpenseCategory } from "@/types/expense";

interface MockStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

function createMemoryStorage(options?: {
  throwOnSet?: Error;
  throwOnGet?: Error;
}): MockStorage {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      if (options?.throwOnGet) throw options.throwOnGet;
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      if (options?.throwOnSet) throw options.throwOnSet;
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "exp-1",
    date: "2026-12-25",
    amount: 42.5,
    category: "Food",
    description: "Lunch at cafe",
    createdAt: "2026-12-25T10:00:00.000Z",
    updatedAt: "2026-12-25T10:00:00.000Z",
    ...overrides,
  };
}

const originalWindow = globalThis.window;

afterEach(() => {
  if (originalWindow === undefined) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (globalThis as any).window;
  } else {
    globalThis.window = originalWindow;
  }
});

describe("storage.ts reliability and schema validation (SEC-1)", () => {
  it("returns { data: null } when raw storage value is null", () => {
    const result = parseStoredExpenses(null);
    assert.deepEqual(result, { data: null });
  });

  it("round-trips valid expenses through saveExpensesToStorage and loadExpensesFromStorage", () => {
    const mockStorage = createMemoryStorage();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).window = { localStorage: mockStorage };

    const items: Expense[] = [
      makeExpense({ id: "exp-1", amount: 19.99, description: "Coffee beans" }),
      makeExpense({
        id: "exp-2",
        date: "2024-02-29",
        amount: 120,
        category: "Bills",
        description: "Leap year utility bill",
      }),
    ];

    const saveResult = saveExpensesToStorage(items);
    assert.deepEqual(saveResult, {});

    const loadResult = loadExpensesFromStorage();
    assert.equal(loadResult.error, undefined);
    assert.deepEqual(loadResult.data, items);
  });

  it("rejects invalid calendar dates like 2026-02-31 and 9999-99-99", () => {
    const raw = JSON.stringify([
      makeExpense({ id: "bad-feb", date: "2026-02-31" }),
      makeExpense({ id: "bad-9999", date: "9999-99-99" }),
      makeExpense({ id: "too-old", date: "1899-12-31" }),
      makeExpense({ id: "too-new", date: "2101-01-01" }),
      makeExpense({ id: "good-leap", date: "2024-02-29" }),
    ]);

    const result = parseStoredExpenses(raw);
    assert.equal(result.data?.length, 1);
    assert.equal(result.data?.[0].id, "good-leap");
    assert.equal(
      result.error,
      "Some malformed stored expense records were skipped."
    );
  });

  it("backfills missing, empty, or non-string createdAt and updatedAt fields", () => {
    const raw = JSON.stringify([
      {
        id: "legacy-1",
        date: "2026-05-14",
        amount: 25,
        category: "Food",
        description: "Legacy record without timestamps",
      },
      {
        id: "legacy-2",
        date: "2026-05-15",
        amount: 30,
        category: "Other",
        description: "Legacy record with invalid timestamps",
        createdAt: "",
        updatedAt: 12345,
      },
    ]);

    const result = parseStoredExpenses(raw);
    assert.equal(result.error, undefined);
    assert.equal(result.data?.length, 2);
    assert.equal(result.data?.[0].createdAt, "2026-05-14T00:00:00.000Z");
    assert.equal(result.data?.[0].updatedAt, "2026-05-14T00:00:00.000Z");
    assert.equal(result.data?.[1].createdAt, "2026-05-15T00:00:00.000Z");
    assert.equal(result.data?.[1].updatedAt, "2026-05-15T00:00:00.000Z");
    // Ensure localeCompare works safely on backfilled timestamps
    assert.equal(
      typeof result.data?.[0].createdAt.localeCompare(
        result.data?.[1].createdAt ?? ""
      ),
      "number"
    );
  });

  it("deduplicates duplicate IDs keeping the first valid record and warns", () => {
    const raw = JSON.stringify([
      makeExpense({ id: "dup-1", description: "First version", amount: 10 }),
      makeExpense({ id: "dup-1", description: "Second version", amount: 20 }),
      makeExpense({ id: "  dup-1  ", description: "Whitespace dup", amount: 30 }),
      makeExpense({ id: "   ", description: "Blank id", amount: 15 }),
    ]);

    const result = parseStoredExpenses(raw);
    assert.equal(result.data?.length, 1);
    assert.equal(result.data?.[0].id, "dup-1");
    assert.equal(result.data?.[0].description, "First version");
    assert.equal(result.data?.[0].amount, 10);
    assert.equal(
      result.error,
      "Some malformed stored expense records were skipped."
    );
  });

  it("enforces amount bounds and normalizes amounts to cents", () => {
    const raw = JSON.stringify([
      makeExpense({ id: "zero", amount: 0 }),
      makeExpense({ id: "neg", amount: -5 }),
      makeExpense({ id: "over-max", amount: 1_000_000.01 }),
      makeExpense({ id: "sub-cent", amount: 0.001 }),
      makeExpense({ id: "exact-max", amount: 1_000_000 }),
      makeExpense({ id: "float-precision", amount: 1.005 }),
    ]);

    const result = parseStoredExpenses(raw);
    assert.equal(result.data?.length, 2);
    assert.equal(result.data?.[0].id, "exact-max");
    assert.equal(result.data?.[0].amount, 1_000_000);
    assert.equal(result.data?.[1].id, "float-precision");
    assert.equal(result.data?.[1].amount, 1.01);
    assert.equal(
      result.error,
      "Some malformed stored expense records were skipped."
    );
  });

  it("validates category and description bounds (1..500 trimmed)", () => {
    const raw = JSON.stringify([
      makeExpense({
        id: "bad-cat",
        category: "InvalidCat" as ExpenseCategory,
      }),
      makeExpense({ id: "empty-desc", description: "   " }),
      makeExpense({ id: "long-desc", description: "x".repeat(501) }),
      makeExpense({ id: "ok-desc", description: "  " + "a".repeat(500) + "  " }),
    ]);

    const result = parseStoredExpenses(raw);
    assert.equal(result.data?.length, 1);
    assert.equal(result.data?.[0].id, "ok-desc");
    assert.equal(result.data?.[0].description.length, 500);
    assert.equal(
      result.error,
      "Some malformed stored expense records were skipped."
    );
  });

  it("handles malformed JSON and non-array root payloads gracefully", () => {
    const badJson = parseStoredExpenses("{not valid json");
    assert.deepEqual(badJson.data, []);
    assert.ok(badJson.error);

    const nonArray = parseStoredExpenses(JSON.stringify({ expenses: [] }));
    assert.deepEqual(nonArray.data, []);
    assert.equal(
      nonArray.error,
      "Stored expense data was malformed and has been reset."
    );
  });

  it("returns an error when localStorage throws QuotaExceededError on save", () => {
    const quotaError = new Error("QuotaExceededError");
    quotaError.name = "QuotaExceededError";
    const mockStorage = createMemoryStorage({ throwOnSet: quotaError });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).window = { localStorage: mockStorage };

    const result = saveExpensesToStorage([makeExpense()]);
    assert.ok(result.error);
    assert.match(result.error, /localStorage/i);
  });

  it("loads directly from window.localStorage using STORAGE_KEY", () => {
    const mockStorage = createMemoryStorage();
    mockStorage.setItem(STORAGE_KEY, JSON.stringify([makeExpense()]));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).window = { localStorage: mockStorage };

    const result = loadExpensesFromStorage();
    assert.equal(result.error, undefined);
    assert.equal(result.data?.length, 1);
  });
});

describe("validation.ts helpers and form validation (SEC-4)", () => {
  it("validates real UTC calendar dates and year bounds via isValidCalendarDate", () => {
    assert.equal(isValidCalendarDate("2026-12-25"), true);
    assert.equal(isValidCalendarDate("2024-02-29"), true);
    assert.equal(isValidCalendarDate("2025-02-29"), false);
    assert.equal(isValidCalendarDate("2026-02-31"), false);
    assert.equal(isValidCalendarDate("9999-99-99"), false);
    assert.equal(isValidCalendarDate("1999-12-31"), false);
    assert.equal(isValidCalendarDate("1999-12-31", 1900, 2100), true);
    assert.equal(isValidCalendarDate("2101-01-01"), false);
    assert.equal(isValidCalendarDate("not-a-date"), false);
  });

  it("validates programmatic inputs via isValidExpenseInput", () => {
    assert.equal(
      isValidExpenseInput({
        date: "2026-12-25",
        amount: 25.5,
        category: "Food",
        description: "Team lunch",
      }),
      true
    );

    assert.equal(
      isValidExpenseInput({
        date: "2026-02-31",
        amount: 25.5,
        category: "Food",
        description: "Invalid date",
      }),
      false
    );

    assert.equal(
      isValidExpenseInput({
        date: "2026-12-25",
        amount: 0,
        category: "Food",
        description: "Zero amount",
      }),
      false
    );

    assert.equal(
      isValidExpenseInput({
        date: "2026-12-25",
        amount: Number.NaN,
        category: "Food",
        description: "NaN amount",
      }),
      false
    );

    assert.equal(
      isValidExpenseInput({
        date: "2026-12-25",
        amount: 1_000_000.01,
        category: "Food",
        description: "Over max",
      }),
      false
    );

    assert.equal(
      isValidExpenseInput({
        date: "2026-12-25",
        amount: 10,
        category: "Bogus" as ExpenseCategory,
        description: "Bad category",
      }),
      false
    );

    assert.equal(
      isValidExpenseInput({
        date: "2026-12-25",
        amount: 10,
        category: "Food",
        description: "a",
      }),
      false
    );

    assert.equal(
      isValidExpenseInput({
        date: "2026-12-25",
        amount: 10,
        category: "Food",
        description: "x".repeat(141),
      }),
      false
    );
  });

  it("preserves validateExpenseForm exact error messages and hasFormErrors behavior", () => {
    const validErrors = validateExpenseForm({
      date: "2026-12-25",
      amount: "45.50",
      category: "Food",
      description: "Holiday dinner",
    });
    assert.equal(hasFormErrors(validErrors), false);

    const invalidDateErrors = validateExpenseForm({
      date: "2026-02-31",
      amount: "0",
      category: "Invalid" as ExpenseCategory,
      description: "A",
    });
    assert.equal(hasFormErrors(invalidDateErrors), true);
    assert.equal(invalidDateErrors.date, "Please enter a valid calendar date.");
    assert.equal(invalidDateErrors.amount, "Amount must be greater than $0.00.");
    assert.equal(invalidDateErrors.category, "Please select a valid category.");
    assert.equal(
      invalidDateErrors.description,
      "Description must be at least 2 characters."
    );

    const outOfRangeDateErrors = validateExpenseForm({
      date: "1999-05-01",
      amount: "1000001",
      category: "Bills",
      description: "x".repeat(141),
    });
    assert.equal(
      outOfRangeDateErrors.date,
      "Date must be between 2000 and 2100."
    );
    assert.equal(
      outOfRangeDateErrors.amount,
      "Amount cannot exceed $1,000,000."
    );
    assert.equal(
      outOfRangeDateErrors.description,
      "Description must be 140 characters or fewer."
    );
  });
});
